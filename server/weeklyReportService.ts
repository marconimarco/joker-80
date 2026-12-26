import crypto from 'crypto';
import PDFDocument from 'pdfkit';
import nodemailer from 'nodemailer';
import {
  aggregateWeeklyPlantDataSql,
  finalizeWeeklyCleanupAfterEmailSql,
  hasClosedWeeklyReportSql,
  saveWeeklyReportSql,
  type TelemetryRecordInput,
  type WeeklyPlantAggregation,
} from '../src/db/telemetry.ts';
import { sanitizeEmailList } from '../src/types/telemetryPolicy.ts';

export interface WeeklyReportDispatchResult {
  success: boolean;
  reportId: string;
  stabilimentoId: string;
  stabilimentoNome: string;
  weekStartIso: string;
  weekEndIso: string;
  totalPacketsAnalyzed: number;
  alertsCount: number;
  summariesCount: number;
  pdfHashSha256: string;
  emailSent: boolean;
  emailMessageId?: string | null;
  detailedRowsDeleted: number;
  syntheticRecordId?: string | null;
  error?: string;
}

function canonicalSortJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(v => canonicalSortJson(v)).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter(k => obj[k] !== undefined)
    .sort();
  return `{${keys.map(k => `${JSON.stringify(k)}:${canonicalSortJson(obj[k])}`).join(',')}}`;
}

export function generateWeeklyCertifiedPdfBuffer(
  agg: WeeklyPlantAggregation,
  reportId: string,
  dataIntegrityHash: string
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 42 });
      const chunks: Buffer[] = [];
      doc.on('data', chunk => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', err => reject(err));

      const startFmt = new Date(agg.weekStartEpoch).toLocaleString('it-IT');
      const endFmt = new Date(agg.weekEndEpoch).toLocaleString('it-IT');
      const generatedAt = new Date().toISOString();

      // Header Banner
      doc.rect(42, 36, 511, 68).fill('#0f172a');
      doc
        .fillColor('#22d3ee')
        .font('Helvetica-Bold')
        .fontSize(15)
        .text('JOKER 80 • SM.I.LE80 REPORT SETTIMANALE CERTIFICATO', 56, 50);
      doc
        .fillColor('#e2e8f0')
        .font('Helvetica')
        .fontSize(9.5)
        .text(`Stabilimento: ${agg.stabilimentoNome}  |  Azienda: ${agg.azienda}`, 56, 72)
        .text(`Periodo (7 giorni): ${startFmt}  ->  ${endFmt}`, 56, 86);

      doc.moveDown(3);

      // Summary Metadata
      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text('1. Riepilogo Esecutivo & Metriche Settimanali', 42, 122);

      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#334155')
        .text(`ID Report: ${reportId}`, 42, 140)
        .text(`Data Generazione (UTC): ${generatedAt}`, 42, 154)
        .text(
          `Pacchetti Elaborati: ${agg.totalPacketsAnalyzed}  (Allerte 5s: ${agg.alertsCount} | Riepiloghi >=20m: ${agg.summariesCount} | Firme Verificate: ${agg.verifiedCount})`,
          42,
          168
        );

      // KPI Grid Box
      const hasData = agg.totalPacketsAnalyzed > 0;
      doc.rect(42, 190, 511, 86).fillAndStroke('#f8fafc', '#cbd5e1');
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9.5);
      doc.text(
        hasData
          ? `Indice Salute Medio: ${agg.avgHealth}% (Min: ${agg.minHealth}%)`
          : 'Indice Salute Medio: — (nessun dato nel periodo)',
        56,
        204
      );
      doc.text(hasData ? `OEE Medio Impianto: ${agg.avgOee}%` : 'OEE Medio Impianto: —', 310, 204);
      doc.text(
        hasData
          ? `Throughput Medio: ${agg.avgThroughput} plt/h (Picco: ${agg.peakThroughput} plt/h)`
          : 'Throughput Medio: —',
        56,
        224
      );
      doc.text(
        hasData
          ? `Potenza Elettrica: ${agg.avgPowerKw} kW (Picco: ${agg.peakPowerKw} kW)`
          : 'Potenza Elettrica: —',
        310,
        224
      );
      doc.text(
        hasData
          ? `Vibrazioni BEMA: ${agg.avgVibrationG} g (Picco: ${agg.peakVibrationG} g)`
          : 'Vibrazioni BEMA: —',
        56,
        244
      );
      doc.text(
        hasData
          ? `SoC Min Flotta LGV: ${agg.minLgvSoc}%  |  Ritardo Max Baie: ${agg.peakBayDelayMin} min`
          : 'SoC Min Flotta LGV: —  |  Ritardo Max Baie: —',
        310,
        244
      );

      // Machinery Table
      let y = 296;
      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text('2. Dettaglio Medie e Picchi per Macchinario', 42, y);
      y += 20;

      doc.rect(42, y, 511, 20).fill('#1e293b');
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8.5);
      doc.text('Macchinario', 48, y + 6, { width: 175 });
      doc.text('Vib. Avg/Max (g)', 228, y + 6, { width: 78 });
      doc.text('Temp Avg/Max (°C)', 310, y + 6, { width: 85 });
      doc.text('RPM Avg/Max', 400, y + 6, { width: 78 });
      doc.text('Allerte', 486, y + 6, { width: 60 });
      y += 22;

      const rows = agg.machineryStats.length > 0
        ? agg.machineryStats
        : [
            {
              machineKey: 'IMPIANTO_GLOBALE',
              nome: hasData ? 'Aggregazione Globale Stabilimento' : 'Nessun dato registrato nel periodo',
              avgVibG: hasData ? agg.avgVibrationG : 0,
              peakVibG: hasData ? agg.peakVibrationG : 0,
              avgTempC: 0,
              peakTempC: 0,
              avgRpm: hasData ? agg.avgRpm : 0,
              peakRpm: hasData ? agg.peakRpm : 0,
              minSoc: hasData ? agg.minLgvSoc : 0,
              alarmHits: agg.alertsCount,
            },
          ];

      for (let i = 0; i < rows.length; i++) {
        const m = rows[i];
        const hasMeta = Boolean(m.encyclopediaId || m.templateCode);
        const uEntries = m.universalSummary ? Object.entries(m.universalSummary).slice(0, 3) : [];
        const rowHeight = hasMeta || uEntries.length > 0 ? 29 : 20;

        if (y + rowHeight > 690) {
          doc.addPage();
          y = 48;
        }
        if (i % 2 === 0) {
          doc.rect(42, y, 511, rowHeight).fill('#f1f5f9');
        }
        doc.fillColor('#0f172a').font('Helvetica').fontSize(8.5);
        doc.text(String(m.nome).slice(0, 38), 48, y + 5, { width: 175 });

        const vibText = m.avgVibG > 0 || m.peakVibG > 0 ? `${m.avgVibG} / ${m.peakVibG}` : '—';
        const tempText = m.avgTempC > 0 || m.peakTempC > 0 ? `${m.avgTempC} / ${m.peakTempC}` : '—';
        const rpmText = m.avgRpm > 0 || m.peakRpm > 0 ? `${m.avgRpm} / ${m.peakRpm}` : '—';

        doc.text(vibText, 228, y + 5, { width: 78 });
        doc.text(tempText, 310, y + 5, { width: 85 });
        doc.text(rpmText, 400, y + 5, { width: 78 });
        doc.text(hasData ? `${m.alarmHits}` : '—', 486, y + 5, { width: 60 });

        if (hasMeta) {
          doc.fillColor('#475569').font('Helvetica').fontSize(7);
          const metaLabel = [m.encyclopediaId || m.machineInstanceId, m.templateCode].filter(Boolean).join(' · ');
          doc.text(metaLabel.slice(0, 42), 48, y + 16, { width: 175 });
        }
        if (uEntries.length > 0) {
          doc.fillColor('#0e7490').font('Helvetica').fontSize(7);
          const uText = uEntries
            .map(([k, val]) => `${k}: ${val.avg} (max ${val.max})`)
            .join('  |  ');
          doc.text(uText.slice(0, 72), 228, y + 16, { width: 318 });
        }
        y += rowHeight;
      }

      y += 20;
      if (y > 650) {
        doc.addPage();
        y = 48;
      }

      // Section 3: Per-Machine Alarm & PLC Block Breakdown
      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text('3. Dettaglio Allarmi e Blocchi per Singola Macchina', 42, y);
      y += 18;

      doc.rect(42, y, 511, 20).fill('#7f1d1d');
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8);
      doc.text('ID Macchina', 48, y + 6, { width: 92 });
      doc.text('Nome Macchina', 142, y + 6, { width: 120 });
      doc.text('Allerte/Fermi', 264, y + 6, { width: 60 });
      doc.text('Codici Errore PLC', 326, y + 6, { width: 102 });
      doc.text('Parametro più critico', 430, y + 6, { width: 118 });
      y += 22;

      const alarmRows =
        Array.isArray(agg.machineAlarmBreakdown) && agg.machineAlarmBreakdown.length > 0
          ? agg.machineAlarmBreakdown
          : [];

      if (alarmRows.length === 0) {
        doc.rect(42, y, 511, 22).fill('#f8fafc');
        doc.fillColor('#475569').font('Helvetica').fontSize(8.5);
        doc.text(
          'Nessun blocco PLC o allerta per singola macchina registrati nella settimana selezionata.',
          48,
          y + 7,
          { width: 498 }
        );
        y += 24;
      } else {
        for (let i = 0; i < alarmRows.length; i++) {
          const ar = alarmRows[i];
          const rowH = 26;
          if (y + rowH > 710) {
            doc.addPage();
            y = 48;
          }
          if (i % 2 === 0) {
            doc.rect(42, y, 511, rowH).fill(ar.totalAlerts5sOrStops > 0 ? '#fff1f2' : '#f8fafc');
          }
          doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(7.5);
          doc.text(String(ar.machineInstanceId || 'NODO').slice(0, 20), 48, y + 6, { width: 92 });
          doc.font('Helvetica').fontSize(7.5);
          doc.text(String(ar.nome || '').slice(0, 28), 142, y + 6, { width: 120 });
          doc
            .fillColor(ar.totalAlerts5sOrStops > 0 ? '#b91c1c' : '#334155')
            .font('Helvetica-Bold')
            .text(`${ar.totalAlerts5sOrStops}`, 264, y + 6, { width: 60 });
          doc
            .fillColor('#334155')
            .font('Helvetica')
            .text(
              ar.plcErrorCodes && ar.plcErrorCodes.length > 0 ? ar.plcErrorCodes.join(', ').slice(0, 26) : '—',
              326,
              y + 6,
              { width: 102 }
            );
          doc.text(String(ar.mostCriticalParam || '—').slice(0, 32), 430, y + 6, { width: 118 });
          y += rowH;
        }
      }

      y += 20;
      if (y > 650) {
        doc.addPage();
        y = 48;
      }

      // Integrity Certification Box
      doc.rect(42, y, 511, 108).fillAndStroke('#ecfeff', '#0891b2');
      doc
        .fillColor('#0e7490')
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .text('4. Sigillo Crittografico di Integrità & Retention Database', 54, y + 12);

      doc
        .fillColor('#0f172a')
        .font('Helvetica')
        .fontSize(8.5)
        .text(
          'Tutti i pacchetti inclusi in questo report sono stati verificati tramite marca temporale e firma digitale HMAC-SHA256.',
          54,
          y + 30,
          { width: 486 }
        )
        .font('Helvetica-Bold')
        .text(`Hash Integrità Dati Aggregati (SHA-256): ${dataIntegrityHash}`, 54, y + 52, { width: 486 })
        .font('Helvetica')
        .text(
          'Politica di Chiusura: i record granulari della settimana vengono rimossi dal database solo dopo conferma SMTP di consegna della presente email, conservando una singola riga sintetica storica.',
          54,
          y + 72,
          { width: 486 }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

async function dispatchCertifiedEmail(params: {
  recipients: string[];
  subject: string;
  textBody: string;
  pdfFilename: string;
  pdfBuffer: Buffer;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const host = String(process.env.SMTP_HOST || '').trim();
  const port = Math.max(1, Math.min(65535, Number(process.env.SMTP_PORT || 587)));
  const secure = String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').trim();
  const from = String(process.env.SMTP_FROM || user || 'noreply@joker80.local').trim();

  if (!host) {
    return {
      ok: false,
      error:
        'Invio email non ancora attivo: configura le variabili segrete SMTP_HOST, SMTP_USER e SMTP_PASS sul server. Il PDF certificato è comunque stato creato ed è scaricabile subito.',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user ? { user, pass } : undefined,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    const info = await transporter.sendMail({
      from,
      to: params.recipients.join(', '),
      subject: params.subject,
      text: params.textBody,
      attachments: [
        {
          filename: params.pdfFilename,
          content: params.pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    const acceptedCount = Array.isArray(info.accepted) ? info.accepted.length : 0;
    if (acceptedCount === 0) {
      return {
        ok: false,
        error: 'Il server SMTP non ha confermato alcun destinatario accettato. Record dettagliati mantenuti integri.',
      };
    }

    return {
      ok: true,
      messageId: info.messageId || `smtp-${Date.now()}`,
    };
  } catch (err: any) {
    return {
      ok: false,
      error: `Errore invio SMTP (${err?.message || err}). Record dettagliati mantenuti integri nel database.`,
    };
  }
}

export async function runWeeklyClosureForPlant(params: {
  stabilimentoId: string;
  stabilimentoNome?: string;
  azienda?: string;
  recipients: string[];
  weekEndEpoch?: number;
  machineAlerts?: Array<Record<string, any>>;
  onAnnualHistoryCompacted?: (
    stabilimentoId: string,
    weekStartEpoch: number,
    weekEndEpoch: number,
    syntheticRecord: TelemetryRecordInput
  ) => void;
}): Promise<WeeklyReportDispatchResult> {
  const weekEndEpoch = params.weekEndEpoch ?? Date.now();
  const weekStartEpoch = weekEndEpoch - 7 * 24 * 3600 * 1000;

  const aggregation = await aggregateWeeklyPlantDataSql(
    params.stabilimentoId,
    weekStartEpoch,
    weekEndEpoch,
    { stabilimentoNome: params.stabilimentoNome, azienda: params.azienda }
  );

  // Merge client-tracked per-machine alerts (including CSV_MANUALE & DEMONE_5S events) into PDF breakdown
  if (Array.isArray(params.machineAlerts) && params.machineAlerts.length > 0) {
    const breakdownMap = new Map<
      string,
      {
        machineInstanceId: string;
        nome: string;
        templateCode?: string;
        totalAlerts5sOrStops: number;
        plcErrorCodes: string[];
        mostCriticalParam: string;
        source: string;
      }
    >();
    for (const existing of aggregation.machineAlarmBreakdown || []) {
      breakdownMap.set(existing.machineInstanceId, {
        ...existing,
        plcErrorCodes: [...(existing.plcErrorCodes || [])],
      });
    }
    for (const ev of params.machineAlerts) {
      if (!ev || typeof ev !== 'object') continue;
      const mId = String(ev.machine_instance_id || '').trim().slice(0, 80);
      if (!mId) continue;
      const occ = Math.max(1, Math.min(100000, Number(ev.occorrenze) || 1));
      const code = String(ev.alarm_code || '').trim().slice(0, 40);
      const paramStr = `${String(ev.parametro_anomalo || '').trim()} (${String(ev.valore_rilevato ?? '').trim()})`.trim();
      const prev = breakdownMap.get(mId);
      if (prev) {
        prev.totalAlerts5sOrStops += occ;
        if (code && !['OK', '0', 'NONE'].includes(code.toUpperCase()) && !prev.plcErrorCodes.includes(code)) {
          prev.plcErrorCodes.push(code);
        }
        if (paramStr && (prev.mostCriticalParam === 'Nessuna soglia superata' || !prev.mostCriticalParam)) {
          prev.mostCriticalParam = paramStr;
        }
      } else {
        breakdownMap.set(mId, {
          machineInstanceId: mId,
          nome: String(ev.machine_name || mId).slice(0, 80),
          templateCode: ev.template_code ? String(ev.template_code).slice(0, 40) : undefined,
          totalAlerts5sOrStops: occ,
          plcErrorCodes: code && !['OK', '0', 'NONE'].includes(code.toUpperCase()) ? [code] : [],
          mostCriticalParam: paramStr || 'Allarme PLC',
          source: String(ev.sorgente || 'DEMONE_5S'),
        });
      }
    }
    aggregation.machineAlarmBreakdown = Array.from(breakdownMap.values()).sort(
      (a, b) => b.totalAlerts5sOrStops - a.totalAlerts5sOrStops
    );
  }

  const reportId = `wrep_${aggregation.stabilimentoId}_${new Date(weekEndEpoch).toISOString().slice(0, 10).replace(/-/g, '')}_${Date.now().toString(36)}`;
  const dataIntegrityHash = crypto
    .createHash('sha256')
    .update(canonicalSortJson(aggregation))
    .digest('hex');

  const pdfBuffer = await generateWeeklyCertifiedPdfBuffer(aggregation, reportId, dataIntegrityHash);
  const pdfHashSha256 = crypto.createHash('sha256').update(pdfBuffer).digest('hex');
  const pdfBase64 = pdfBuffer.toString('base64');

  const cleanRecipients = sanitizeEmailList(params.recipients);
  const envRecipients = sanitizeEmailList(process.env.REPORT_WEEKLY_RECIPIENTS || '');
  const finalRecipients = cleanRecipients.length > 0 ? cleanRecipients : envRecipients;

  if (finalRecipients.length === 0) {
    const errMsg =
      'Nessun indirizzo email referente configurato per lo stabilimento. Report PDF generato, ma nessuna email inviata e nessun record eliminato.';
    await saveWeeklyReportSql({
      id: reportId,
      stabilimentoId: aggregation.stabilimentoId,
      stabilimentoNome: aggregation.stabilimentoNome,
      azienda: aggregation.azienda,
      weekStartIso: aggregation.weekStartIso,
      weekEndIso: aggregation.weekEndIso,
      weekStartEpoch: aggregation.weekStartEpoch,
      weekEndEpoch: aggregation.weekEndEpoch,
      totalPacketsAnalyzed: aggregation.totalPacketsAnalyzed,
      alertsCount: aggregation.alertsCount,
      summariesCount: aggregation.summariesCount,
      aggregatesJson: { ...aggregation, dataIntegrityHash },
      recipientsJson: [],
      pdfHashSha256,
      pdfBase64,
      emailSent: false,
      emailMessageId: null,
      emailError: errMsg,
      detailedRowsDeleted: 0,
      syntheticRecordId: null,
    });

    return {
      success: false,
      reportId,
      stabilimentoId: aggregation.stabilimentoId,
      stabilimentoNome: aggregation.stabilimentoNome,
      weekStartIso: aggregation.weekStartIso,
      weekEndIso: aggregation.weekEndIso,
      totalPacketsAnalyzed: aggregation.totalPacketsAnalyzed,
      alertsCount: aggregation.alertsCount,
      summariesCount: aggregation.summariesCount,
      pdfHashSha256,
      emailSent: false,
      detailedRowsDeleted: 0,
      error: errMsg,
    };
  }

  // Save initial unconfirmed record with full PDF
  await saveWeeklyReportSql({
    id: reportId,
    stabilimentoId: aggregation.stabilimentoId,
    stabilimentoNome: aggregation.stabilimentoNome,
    azienda: aggregation.azienda,
    weekStartIso: aggregation.weekStartIso,
    weekEndIso: aggregation.weekEndIso,
    weekStartEpoch: aggregation.weekStartEpoch,
    weekEndEpoch: aggregation.weekEndEpoch,
    totalPacketsAnalyzed: aggregation.totalPacketsAnalyzed,
    alertsCount: aggregation.alertsCount,
    summariesCount: aggregation.summariesCount,
    aggregatesJson: { ...aggregation, dataIntegrityHash },
    recipientsJson: finalRecipients,
    pdfHashSha256,
    pdfBase64,
    emailSent: false,
    emailMessageId: null,
    emailError: null,
    detailedRowsDeleted: 0,
    syntheticRecordId: null,
  });

  const dateTag = new Date(weekEndEpoch).toISOString().slice(0, 10);
  const pdfFilename = `Report_Settimanale_${aggregation.stabilimentoId}_${dateTag}.pdf`;
  const subject = `[JOKER 80] Report Settimanale Certificato - ${aggregation.stabilimentoNome} (${dateTag})`;
  const textBody = [
    `JOKER 80 • SM.I.LE80 Quantum Industrial Control Panel`,
    ``,
    `In allegato il Report Settimanale Certificato per:`,
    `- Azienda: ${aggregation.azienda}`,
    `- Stabilimento: ${aggregation.stabilimentoNome}`,
    `- Periodo: ${new Date(aggregation.weekStartEpoch).toLocaleString('it-IT')} -> ${new Date(aggregation.weekEndEpoch).toLocaleString('it-IT')}`,
    ``,
    `Sintesi Pacchetti:`,
    `- Pacchetti totali analizzati: ${aggregation.totalPacketsAnalyzed}`,
    `- Allerte selettive immediate (5s): ${aggregation.alertsCount}`,
    `- Riepiloghi periodici (>=20m): ${aggregation.summariesCount}`,
    aggregation.totalPacketsAnalyzed > 0
      ? `- Salute Media Impianto: ${aggregation.avgHealth}% | OEE Medio: ${aggregation.avgOee}%`
      : `- Salute Media Impianto: — | OEE Medio: — (nessun pacchetto nel periodo)`,
    ``,
    `Certificazione Crittografica:`,
    `- Hash Integrità PDF (SHA-256): ${pdfHashSha256}`,
    `- Hash Integrità Aggregati (SHA-256): ${dataIntegrityHash}`,
  ].join('\n');

  const emailRes = await dispatchCertifiedEmail({
    recipients: finalRecipients,
    subject,
    textBody,
    pdfFilename,
    pdfBuffer,
  });

  if (!emailRes.ok || !emailRes.messageId) {
    await saveWeeklyReportSql({
      id: reportId,
      stabilimentoId: aggregation.stabilimentoId,
      stabilimentoNome: aggregation.stabilimentoNome,
      azienda: aggregation.azienda,
      weekStartIso: aggregation.weekStartIso,
      weekEndIso: aggregation.weekEndIso,
      weekStartEpoch: aggregation.weekStartEpoch,
      weekEndEpoch: aggregation.weekEndEpoch,
      totalPacketsAnalyzed: aggregation.totalPacketsAnalyzed,
      alertsCount: aggregation.alertsCount,
      summariesCount: aggregation.summariesCount,
      aggregatesJson: { ...aggregation, dataIntegrityHash },
      recipientsJson: finalRecipients,
      pdfHashSha256,
      pdfBase64,
      emailSent: false,
      emailMessageId: null,
      emailError: emailRes.error || 'Invio email fallito',
      detailedRowsDeleted: 0,
      syntheticRecordId: null,
    });

    return {
      success: false,
      reportId,
      stabilimentoId: aggregation.stabilimentoId,
      stabilimentoNome: aggregation.stabilimentoNome,
      weekStartIso: aggregation.weekStartIso,
      weekEndIso: aggregation.weekEndIso,
      totalPacketsAnalyzed: aggregation.totalPacketsAnalyzed,
      alertsCount: aggregation.alertsCount,
      summariesCount: aggregation.summariesCount,
      pdfHashSha256,
      emailSent: false,
      detailedRowsDeleted: 0,
      error: emailRes.error,
    };
  }

  // Confirmed SMTP delivery -> perform DB cleanup and preserve 1 synthetic weekly summary row
  const cleanupRes = await finalizeWeeklyCleanupAfterEmailSql({
    emailSentConfirmed: true,
    emailMessageId: emailRes.messageId,
    reportId,
    aggregation,
    pdfHashSha256,
  });

  if (params.onAnnualHistoryCompacted) {
    params.onAnnualHistoryCompacted(
      aggregation.stabilimentoId,
      aggregation.weekStartEpoch,
      aggregation.weekEndEpoch,
      cleanupRes.syntheticRecord
    );
  }

  return {
    success: true,
    reportId,
    stabilimentoId: aggregation.stabilimentoId,
    stabilimentoNome: aggregation.stabilimentoNome,
    weekStartIso: aggregation.weekStartIso,
    weekEndIso: aggregation.weekEndIso,
    totalPacketsAnalyzed: aggregation.totalPacketsAnalyzed,
    alertsCount: aggregation.alertsCount,
    summariesCount: aggregation.summariesCount,
    pdfHashSha256,
    emailSent: true,
    emailMessageId: emailRes.messageId,
    detailedRowsDeleted: cleanupRes.detailedRowsDeleted,
    syntheticRecordId: cleanupRes.syntheticRecordId,
  };
}

export function startWeeklyReportScheduler(opts: {
  getScheduleConfig: () => {
    enabled: boolean;
    hourUtc: number;
    recipientsByPlant: Record<string, string[]>;
  };
  getPlants: () => Array<{ id: string; nome: string; azienda: string }>;
  onAnnualHistoryCompacted?: (
    stabilimentoId: string,
    weekStartEpoch: number,
    weekEndEpoch: number,
    syntheticRecord: TelemetryRecordInput
  ) => void;
}) {
  const CHECK_INTERVAL_MS = 60 * 60 * 1000; // check hourly

  const runTick = async () => {
    try {
      const cfg = opts.getScheduleConfig();
      if (!cfg.enabled) return;

      const now = new Date();
      // Trigger on Sunday night (day === 0 && hour >= configured hourUtc)
      if (now.getUTCDay() !== 0 || now.getUTCHours() < (cfg.hourUtc ?? 22)) {
        return;
      }

      const todayPrefix = now.toISOString().slice(0, 10);
      const plants = opts.getPlants();
      for (const plant of plants) {
        const recipients = sanitizeEmailList(cfg.recipientsByPlant?.[plant.id] || []);
        const envFallback = sanitizeEmailList(process.env.REPORT_WEEKLY_RECIPIENTS || '');
        if (recipients.length === 0 && envFallback.length === 0) {
          continue;
        }
        const alreadyClosed = await hasClosedWeeklyReportSql(plant.id, todayPrefix);
        if (alreadyClosed) continue;

        console.log(`[Weekly Report Scheduler] Avvio chiusura domenicale per ${plant.nome}...`);
        await runWeeklyClosureForPlant({
          stabilimentoId: plant.id,
          stabilimentoNome: plant.nome,
          azienda: plant.azienda,
          recipients: recipients.length > 0 ? recipients : envFallback,
          onAnnualHistoryCompacted: opts.onAnnualHistoryCompacted,
        });
      }
    } catch (err) {
      console.warn('[Weekly Report Scheduler Warning]', (err as any)?.message || err);
    }
  };

  const timer = setInterval(() => {
    void runTick();
  }, CHECK_INTERVAL_MS);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  return () => clearInterval(timer);
}
