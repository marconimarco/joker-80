import { and, asc, desc, eq, gte, inArray, lt, lte, ne, notLike, or } from 'drizzle-orm';
import { db } from './index.ts';
import { ensureDatabaseReady } from './neonSchemaInit.ts';
import { plantOverrides, telemetryRecords, weeklyReports } from './schema.ts';
import { finiteOr } from '../utils/inputParser.ts';

export interface TelemetryRecordInput {
  id: string;
  timestamp: string;
  timestampIso: string;
  timestampEpoch: number;
  stabilimentoId: string;
  stabilimentoNome: string;
  azienda: string;
  fonte: string;
  packetType?: string;
  signatureVerified?: boolean;
  payloadHash?: string;
  alertedParams?: Record<string, any>;
  summaryStats?: Record<string, any>;
  indiceSaluteGlobale: number;
  oee: number;
  criticiCount: number;
  attenzioneCount: number;
  normaliCount: number;
  throughputPalletOra: number;
  potenzaAssorbitaKw: number;
  macchinari?: Record<string, any>;
  calcoli?: Array<Record<string, any>>;
  encyclopediaId?: string;
  templateCode?: string;
  machineInstanceId?: string;
  universalMetrics?: Record<string, any>;
}

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_\-]/g, '_')
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}_${Date.now()}`;
}

function sanitizePlantId(raw: string): string {
  const cleaned = String(raw || 'barilla')
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .slice(0, 64);
  return cleaned.length > 0 ? cleaned : 'barilla';
}

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  const n = finiteOr(val, fallback);
  return Math.min(max, Math.max(min, n));
}

function mapRowToTelemetryRecord(row: typeof telemetryRecords.$inferSelect) {
  const vib = finiteOr(row.bemaVibrazioneG, 0.34);
  const rpm = finiteOr(row.bemaRpm, 48.5);
  const soc = finiteOr(row.lgvSoc, 80);
  const delay = finiteOr(row.baieRitardoMin, 12);
  const throughput = Math.round(finiteOr(row.throughputPalletOra, 82));
  const potenza = Math.round(finiteOr(row.potenzaAssorbitaKw, 88));

  const storedMac =
    row.macchinariJson && typeof row.macchinariJson === 'object' ? row.macchinariJson : {};

  const macchinari = {
    BEMA_FASCIATORE: {
      machineKey: 'BEMA_FASCIATORE',
      nome: 'Fasciatore Robotico Bema Silkworm 01',
      stato: vib > 0.65 ? 'ALLARME' : 'IN_MARCIA',
      vibrazioneG: vib,
      temperaturaC: 48,
      velocitaRpm: rpm,
      batteriaSoC: 100,
      pressioneVuotoBar: -0.85,
      cicliOra: throughput,
      ritardoMinuti: 0,
      ...(storedMac.BEMA_FASCIATORE || {}),
    },
    FLOTTA_LGV: {
      machineKey: 'FLOTTA_LGV',
      nome: 'Flotta Navette Laser LGV E80 (4 Unità)',
      stato: soc < 25 ? 'ALLARME' : 'IN_MARCIA',
      vibrazioneG: 0.18,
      temperaturaC: 38,
      velocitaRpm: 1200,
      batteriaSoC: soc,
      pressioneVuotoBar: -0.85,
      cicliOra: 115,
      ritardoMinuti: 0,
      ...(storedMac.FLOTTA_LGV || {}),
    },
    SMARTSTORE: {
      machineKey: 'SMARTSTORE',
      nome: 'Magazzino Intensivo SmartStore 3D',
      stato: 'IN_MARCIA',
      vibrazioneG: 0.12,
      temperaturaC: 24,
      velocitaRpm: 1800,
      batteriaSoC: 100,
      pressioneVuotoBar: -0.88,
      cicliOra: 145,
      ritardoMinuti: 1,
      ...(storedMac.SMARTSTORE || {}),
    },
    BAIE_INBOUND_OUTBOUND: {
      machineKey: 'BAIE_INBOUND_OUTBOUND',
      nome: 'Baie di Carico & Scarico WMS',
      stato: delay > 40 ? 'ALLARME' : 'IN_MARCIA',
      vibrazioneG: 0.08,
      temperaturaC: 22,
      velocitaRpm: 0,
      batteriaSoC: 100,
      pressioneVuotoBar: -0.80,
      cicliOra: 22,
      ritardoMinuti: delay,
      ...(storedMac.BAIE_INBOUND_OUTBOUND || {}),
    },
    ISOLA_ROBOT: {
      machineKey: 'ISOLA_ROBOT',
      nome: 'Isola Robotica di Pallettizzazione',
      stato: 'IN_MARCIA',
      vibrazioneG: 0.22,
      temperaturaC: 44,
      velocitaRpm: 900,
      batteriaSoC: 100,
      pressioneVuotoBar: -0.82,
      cicliOra: 88,
      ritardoMinuti: 0,
      ...(storedMac.ISOLA_ROBOT || {}),
    },
    WOODPECKER: {
      machineKey: 'WOODPECKER',
      nome: 'Stazione Ispezione Pallet Woodpecker',
      stato: 'IN_MARCIA',
      vibrazioneG: 0.15,
      temperaturaC: 26,
      velocitaRpm: 0,
      batteriaSoC: 100,
      pressioneVuotoBar: -0.85,
      cicliOra: throughput,
      ritardoMinuti: 0,
      ...(storedMac.WOODPECKER || {}),
    },
    RAPTOR: {
      machineKey: 'RAPTOR',
      nome: 'Etichettatrice Robotizzata E80 Raptor',
      stato: 'IN_MARCIA',
      vibrazioneG: 0.10,
      temperaturaC: 36,
      velocitaRpm: 0,
      batteriaSoC: 100,
      pressioneVuotoBar: -0.80,
      cicliOra: 90,
      ritardoMinuti: 0,
      ...(storedMac.RAPTOR || {}),
    },
  };

  return {
    id: row.id,
    timestamp: row.timestampFormatted,
    timestampIso: row.timestampIso,
    timestampEpoch: row.timestampEpoch,
    stabilimentoId: row.stabilimentoId,
    stabilimentoNome: row.stabilimentoNome,
    azienda: row.azienda,
    fonte: row.fonte,
    packetType: row.packetType,
    signatureVerified: row.signatureVerified,
    payloadHash: row.payloadHash || undefined,
    alertedParams: row.alertedParamsJson || undefined,
    summaryStats: row.summaryStatsJson || undefined,
    indiceSaluteGlobale: row.indiceSaluteGlobale,
    oee: row.oee,
    criticiCount: row.criticiCount,
    attenzioneCount: row.attenzioneCount,
    normaliCount: row.normaliCount,
    throughputPalletOra: throughput,
    potenzaAssorbitaKw: potenza,
    macchinari,
    calcoli: Array.isArray(row.calcoliJson) ? row.calcoliJson : [],
    encyclopediaId: row.encyclopediaId || undefined,
    templateCode: row.templateCode || undefined,
    machineInstanceId: row.machineInstanceId || undefined,
    universalMetrics: row.universalMetricsJson || undefined,
  };
}

export async function upsertTelemetryRecordsSql(
  records: TelemetryRecordInput[],
  ownerUid: string,
  userId: number | null
): Promise<{ inserted: number }> {
  if (!Array.isArray(records) || records.length === 0) {
    return { inserted: 0 };
  }

  try {
    await ensureDatabaseReady();
    let inserted = 0;
    for (const rec of records) {
      if (!rec || !rec.id || String(rec.id).startsWith('seed-')) continue;
      const docId = sanitizeId(rec.id, 'rec');
      const bema = rec.macchinari?.BEMA_FASCIATORE;
      const lgv = rec.macchinari?.FLOTTA_LGV;
      const baie = rec.macchinari?.BAIE_INBOUND_OUTBOUND;

      const compactCalcoli = Array.isArray(rec.calcoli)
        ? rec.calcoli.filter((c: any) => [1, 2, 14, 15, 16, 17, 19, 20].includes(c?.calcId))
        : [];

      const rowValues = {
        id: docId,
        userId,
        ownerUid,
        stabilimentoId: sanitizePlantId(rec.stabilimentoId),
        stabilimentoNome: String(rec.stabilimentoNome || 'Stabilimento JOKER 80').slice(0, 160),
        azienda: String(rec.azienda || 'Azienda Industriale').slice(0, 120),
        fonte: String(rec.fonte || 'GATEWAY_AUTOSCAN').slice(0, 40),
        packetType: String(rec.packetType || 'SUMMARY_20M').slice(0, 32),
        signatureVerified: Boolean(rec.signatureVerified),
        payloadHash: rec.payloadHash ? String(rec.payloadHash).slice(0, 128) : null,
        alertedParamsJson: rec.alertedParams && typeof rec.alertedParams === 'object' ? rec.alertedParams : null,
        summaryStatsJson: rec.summaryStats && typeof rec.summaryStats === 'object' ? rec.summaryStats : null,
        timestampFormatted: String(rec.timestamp || new Date().toLocaleString('it-IT')).slice(0, 40),
        timestampIso: String(rec.timestampIso || new Date().toISOString()).slice(0, 40),
        timestampEpoch: Math.round(clampNum(rec.timestampEpoch, Date.now(), 0, 9999999999999)),
        indiceSaluteGlobale: clampNum(rec.indiceSaluteGlobale, 85, 0, 100),
        oee: clampNum(rec.oee, 80, 0, 100),
        criticiCount: Math.round(clampNum(rec.criticiCount, 0, 0, 100)),
        attenzioneCount: Math.round(clampNum(rec.attenzioneCount, 0, 0, 100)),
        normaliCount: Math.round(clampNum(rec.normaliCount, 27, 0, 100)),
        throughputPalletOra: clampNum(rec.throughputPalletOra, 80, 0, 100000),
        potenzaAssorbitaKw: clampNum(rec.potenzaAssorbitaKw, 88, 0, 100000),
        bemaVibrazioneG: clampNum(bema?.vibrazioneG, 0.34, 0, 100),
        bemaRpm: clampNum(bema?.velocitaRpm, 48.5, 0, 10000),
        lgvSoc: clampNum(lgv?.batteriaSoC, 80, 0, 100),
        baieRitardoMin: clampNum(baie?.ritardoMinuti, 12, 0, 10000),
        macchinariJson: rec.macchinari || {},
        calcoliJson: compactCalcoli,
        encyclopediaId: rec.encyclopediaId ? String(rec.encyclopediaId).slice(0, 64) : null,
        templateCode: rec.templateCode ? String(rec.templateCode).slice(0, 40) : null,
        machineInstanceId: rec.machineInstanceId ? String(rec.machineInstanceId).slice(0, 80) : null,
        universalMetricsJson:
          rec.universalMetrics && typeof rec.universalMetrics === 'object' ? rec.universalMetrics : null,
      };

      const res = await db
        .insert(telemetryRecords)
        .values(rowValues)
        .onConflictDoNothing({ target: telemetryRecords.id })
        .returning({ id: telemetryRecords.id });
      inserted += res.length;
    }

    return { inserted };
  } catch (error) {
    console.error('Database query failed in upsertTelemetryRecordsSql:', error);
    throw new Error('Database error while saving telemetry records.', { cause: error });
  }
}

export async function listTelemetryRecordsSql(ownerUid: string, stabilimentoId?: string) {
  try {
    await ensureDatabaseReady();
    const scopeFilter = or(
      eq(telemetryRecords.ownerUid, ownerUid),
      eq(telemetryRecords.ownerUid, 'daemon_gateway')
    );

    const rows =
      stabilimentoId && stabilimentoId !== 'all'
        ? await db
            .select()
            .from(telemetryRecords)
            .where(and(scopeFilter, eq(telemetryRecords.stabilimentoId, sanitizePlantId(stabilimentoId))))
            .orderBy(asc(telemetryRecords.timestampEpoch))
        : await db
            .select()
            .from(telemetryRecords)
            .where(scopeFilter)
            .orderBy(asc(telemetryRecords.timestampEpoch));

    return rows.map(mapRowToTelemetryRecord);
  } catch (error) {
    console.error('Database query failed in listTelemetryRecordsSql:', error);
    throw new Error('Database error while reading telemetry history.', { cause: error });
  }
}

export async function pruneTelemetryRecordsSql(
  ownerUid: string,
  maxAgeDays: number
): Promise<{ deletedCount: number }> {
  try {
    await ensureDatabaseReady();
    const days = Math.max(1, Math.floor(maxAgeDays));
    const cutoffEpoch = Date.now() - days * 24 * 3600 * 1000;
    const scopeFilter = or(
      eq(telemetryRecords.ownerUid, ownerUid),
      eq(telemetryRecords.ownerUid, 'daemon_gateway')
    );

    const deleted = await db
      .delete(telemetryRecords)
      .where(
        and(
          scopeFilter,
          lt(telemetryRecords.timestampEpoch, cutoffEpoch),
          notLike(telemetryRecords.id, 'seed-%')
        )
      )
      .returning({ id: telemetryRecords.id });

    return { deletedCount: deleted.length };
  } catch (error) {
    console.error('Database query failed in pruneTelemetryRecordsSql:', error);
    throw new Error('Database error while pruning old telemetry records.', { cause: error });
  }
}

export async function compactTelemetryRecordsSql(
  ownerUid: string,
  userId: number | null,
  olderThanDays = 90
): Promise<{ removedCount: number; createdCount: number }> {
  try {
    await ensureDatabaseReady();
    const days = Math.max(1, Math.floor(olderThanDays));
    const cutoffEpoch = Date.now() - days * 24 * 3600 * 1000;
    const scopeFilter = or(
      eq(telemetryRecords.ownerUid, ownerUid),
      eq(telemetryRecords.ownerUid, 'daemon_gateway')
    );

    const oldRows = await db
      .select()
      .from(telemetryRecords)
      .where(
        and(
          scopeFilter,
          lt(telemetryRecords.timestampEpoch, cutoffEpoch),
          notLike(telemetryRecords.id, 'seed-%')
        )
      )
      .orderBy(asc(telemetryRecords.timestampEpoch));

    const groups = new Map<string, Array<typeof telemetryRecords.$inferSelect>>();
    for (const row of oldRows) {
      const dayIso = new Date(row.timestampEpoch).toISOString().slice(0, 10);
      const key = `${sanitizePlantId(row.stabilimentoId)}__${dayIso}`;
      const list = groups.get(key) || [];
      list.push(row);
      groups.set(key, list);
    }

    let removedCount = 0;
    let createdCount = 0;

    for (const [groupKey, items] of groups.entries()) {
      if (items.length <= 1) continue;
      const [plantId, dayIso] = groupKey.split('__');
      const yyyymmdd = dayIso.replace(/-/g, '');
      const dailyId = sanitizeId(`daily_${plantId}_${yyyymmdd}`, 'daily');
      const n = items.length;

      const avg = (fn: (r: typeof telemetryRecords.$inferSelect) => number) =>
        items.reduce((s, r) => s + fn(r), 0) / n;
      const maxOf = (fn: (r: typeof telemetryRecords.$inferSelect) => number) =>
        Math.max(...items.map(fn));
      const minOf = (fn: (r: typeof telemetryRecords.$inferSelect) => number) =>
        Math.min(...items.map(fn));

      const first = items[0];
      const midEpoch = Math.round(avg(r => finiteOr(r.timestampEpoch, cutoffEpoch)));
      const midDate = new Date(midEpoch);
      const dayFormatted =
        midDate.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: '2-digit' }) +
        ' 23:59';

      const hasCsv = items.some(
        r => r.fonte === 'UPLOAD_CSV_TELEMETRIA' || r.fonte === 'UPLOAD_CSV_EVENTI'
      );
      const fonte = hasCsv
        ? 'UPLOAD_CSV_TELEMETRIA'
        : items.some(r => r.fonte === 'DAEMON_PYTHON_MTLS')
          ? 'DAEMON_PYTHON_MTLS'
          : 'GATEWAY_AUTOSCAN';

      const summaryValues = {
        id: dailyId,
        userId,
        ownerUid,
        stabilimentoId: plantId,
        stabilimentoNome: first.stabilimentoNome,
        azienda: first.azienda,
        fonte,
        timestampFormatted: dayFormatted,
        timestampIso: `${dayIso}T23:59:00.000Z`,
        timestampEpoch: midEpoch,
        indiceSaluteGlobale: clampNum(Math.round(avg(r => r.indiceSaluteGlobale)), 85, 0, 100),
        oee: clampNum(Math.round(avg(r => r.oee)), 80, 0, 100),
        criticiCount: Math.round(clampNum(maxOf(r => r.criticiCount), 0, 0, 100)),
        attenzioneCount: Math.round(clampNum(maxOf(r => r.attenzioneCount), 0, 0, 100)),
        normaliCount: Math.round(clampNum(minOf(r => r.normaliCount), 27, 0, 100)),
        throughputPalletOra: clampNum(Math.round(avg(r => r.throughputPalletOra)), 80, 0, 100000),
        potenzaAssorbitaKw: clampNum(Math.round(avg(r => r.potenzaAssorbitaKw)), 88, 0, 100000),
        bemaVibrazioneG: clampNum(Number(avg(r => r.bemaVibrazioneG).toFixed(2)), 0.34, 0, 100),
        bemaRpm: clampNum(Number(avg(r => r.bemaRpm).toFixed(1)), 48.5, 0, 10000),
        lgvSoc: clampNum(Math.round(minOf(r => r.lgvSoc)), 80, 0, 100),
        baieRitardoMin: clampNum(Math.round(maxOf(r => r.baieRitardoMin)), 12, 0, 10000),
        macchinariJson: items[items.length - 1].macchinariJson || {},
        calcoliJson: items[items.length - 1].calcoliJson || [],
        encyclopediaId: items[items.length - 1].encyclopediaId || null,
        templateCode: items[items.length - 1].templateCode || null,
        machineInstanceId: items[items.length - 1].machineInstanceId || null,
        universalMetricsJson: items[items.length - 1].universalMetricsJson || null,
      };

      await db
        .insert(telemetryRecords)
        .values(summaryValues)
        .onConflictDoUpdate({
          target: telemetryRecords.id,
          set: {
            indiceSaluteGlobale: summaryValues.indiceSaluteGlobale,
            oee: summaryValues.oee,
            criticiCount: summaryValues.criticiCount,
            attenzioneCount: summaryValues.attenzioneCount,
            normaliCount: summaryValues.normaliCount,
            throughputPalletOra: summaryValues.throughputPalletOra,
            potenzaAssorbitaKw: summaryValues.potenzaAssorbitaKw,
            bemaVibrazioneG: summaryValues.bemaVibrazioneG,
            bemaRpm: summaryValues.bemaRpm,
            lgvSoc: summaryValues.lgvSoc,
            baieRitardoMin: summaryValues.baieRitardoMin,
            updatedAt: new Date(),
          },
        });

      if (!items.some(r => r.id === dailyId)) {
        createdCount++;
      }

      const toDelete = items.map(r => r.id).filter(id => id !== dailyId);
      if (toDelete.length > 0) {
        await db.delete(telemetryRecords).where(inArray(telemetryRecords.id, toDelete));
        removedCount += toDelete.length;
      }
    }

    return { removedCount, createdCount };
  } catch (error) {
    console.error('Database query failed in compactTelemetryRecordsSql:', error);
    throw new Error('Database error while compacting historical telemetry records.', { cause: error });
  }
}

export async function upsertPlantOverrideSql(params: {
  ownerUid: string;
  userId: number | null;
  stabilimentoId: string;
  sourceLabel: string;
  fileNames: string[];
  inputsMap: Record<string, any>;
  machineOverrides?: Record<string, any>;
}): Promise<void> {
  try {
    await ensureDatabaseReady();
    const cleanPlant = sanitizePlantId(params.stabilimentoId);
    const id = sanitizeId(`${params.ownerUid}_${cleanPlant}`, 'ov');
    const boundedFiles = (Array.isArray(params.fileNames) ? params.fileNames : [])
      .slice(0, 10)
      .map(f => String(f || 'telemetry.csv').slice(0, 120));
    const cleanInputs = params.inputsMap && typeof params.inputsMap === 'object' ? params.inputsMap : {};
    const cleanMachineOverrides =
      params.machineOverrides && typeof params.machineOverrides === 'object'
        ? params.machineOverrides
        : null;

    await db
      .insert(plantOverrides)
      .values({
        id,
        userId: params.userId,
        ownerUid: params.ownerUid,
        stabilimentoId: cleanPlant,
        sourceLabel: String(params.sourceLabel || 'CSV Impianto').slice(0, 80),
        fileNames: boundedFiles,
        paramCount: Object.keys(cleanInputs).length,
        inputsJson: cleanInputs,
        machineOverridesJson: cleanMachineOverrides,
      })
      .onConflictDoUpdate({
        target: plantOverrides.id,
        set: {
          sourceLabel: String(params.sourceLabel || 'CSV Impianto').slice(0, 80),
          fileNames: boundedFiles,
          paramCount: Object.keys(cleanInputs).length,
          inputsJson: cleanInputs,
          ...(cleanMachineOverrides ? { machineOverridesJson: cleanMachineOverrides } : {}),
          updatedAt: new Date(),
        },
      });
  } catch (error) {
    console.error('Database query failed in upsertPlantOverrideSql:', error);
    throw new Error('Database error while saving plant overrides.', { cause: error });
  }
}

export async function getPlantOverrideSql(
  ownerUid: string,
  stabilimentoId: string
): Promise<{
  inputsMap: Record<string, any>;
  machineOverrides?: Record<string, any>;
  fileNames: string[];
  sourceLabel: string;
} | null> {
  try {
    await ensureDatabaseReady();
    const cleanPlant = sanitizePlantId(stabilimentoId);
    const userOvId = sanitizeId(`${ownerUid}_${cleanPlant}`, 'ov');
    const daemonOvId = sanitizeId(`daemon_gateway_${cleanPlant}`, 'ov');

    const rows = await db
      .select()
      .from(plantOverrides)
      .where(or(eq(plantOverrides.id, userOvId), eq(plantOverrides.id, daemonOvId)));

    if (rows.length === 0) return null;

    // Prefer user's most recently updated override or latest daemon override
    const sorted = [...rows].sort((a, b) => {
      const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return tb - ta;
    });
    const latest = sorted[0];
    const inputsMap =
      latest.inputsJson && typeof latest.inputsJson === 'object' ? latest.inputsJson : {};
    const machineOverrides =
      latest.machineOverridesJson && typeof latest.machineOverridesJson === 'object'
        ? latest.machineOverridesJson
        : undefined;

    if (Object.keys(inputsMap).length === 0 && (!machineOverrides || Object.keys(machineOverrides).length === 0)) {
      return null;
    }

    return {
      inputsMap,
      machineOverrides,
      fileNames: Array.isArray(latest.fileNames) ? latest.fileNames.map(String) : [],
      sourceLabel: latest.sourceLabel || 'Cloud SQL',
    };
  } catch (error) {
    console.error('Database query failed in getPlantOverrideSql:', error);
    throw new Error('Database error while loading plant overrides.', { cause: error });
  }
}

export async function deletePlantOverrideSql(
  ownerUid: string,
  stabilimentoId: string
): Promise<void> {
  try {
    await ensureDatabaseReady();
    const cleanPlant = sanitizePlantId(stabilimentoId);
    const userOvId = sanitizeId(`${ownerUid}_${cleanPlant}`, 'ov');
    const daemonOvId = sanitizeId(`daemon_gateway_${cleanPlant}`, 'ov');

    await db
      .delete(plantOverrides)
      .where(or(eq(plantOverrides.id, userOvId), eq(plantOverrides.id, daemonOvId)));
  } catch (error) {
    console.error('Database query failed in deletePlantOverrideSql:', error);
    throw new Error('Database error while clearing plant overrides.', { cause: error });
  }
}

export interface WeeklyPlantAggregation {
  stabilimentoId: string;
  stabilimentoNome: string;
  azienda: string;
  weekStartEpoch: number;
  weekEndEpoch: number;
  weekStartIso: string;
  weekEndIso: string;
  totalPacketsAnalyzed: number;
  alertsCount: number;
  summariesCount: number;
  verifiedCount: number;
  avgHealth: number;
  minHealth: number;
  avgOee: number;
  avgThroughput: number;
  peakThroughput: number;
  avgPowerKw: number;
  peakPowerKw: number;
  avgVibrationG: number;
  peakVibrationG: number;
  avgRpm: number;
  peakRpm: number;
  minLgvSoc: number;
  avgLgvSoc: number;
  peakBayDelayMin: number;
  avgBayDelayMin: number;
  criticalEventsTotal: number;
  warningEventsTotal: number;
  machineryStats: Array<{
    machineKey: string;
    nome: string;
    encyclopediaId?: string;
    templateCode?: string;
    machineInstanceId?: string;
    avgVibG: number;
    peakVibG: number;
    avgTempC: number;
    peakTempC: number;
    avgRpm: number;
    peakRpm: number;
    minSoc: number;
    alarmHits: number;
    universalSummary?: Record<string, { avg: number; max: number }>;
  }>;
  machineAlarmBreakdown?: Array<{
    machineInstanceId: string;
    nome: string;
    templateCode?: string;
    totalAlerts5sOrStops: number;
    plcErrorCodes: string[];
    mostCriticalParam: string;
    source: string;
  }>;
  latestMacchinari: Record<string, any>;
}

export async function aggregateWeeklyPlantDataSql(
  stabilimentoId: string,
  weekStartEpoch: number,
  weekEndEpoch: number,
  fallbackMeta?: { stabilimentoNome?: string; azienda?: string }
): Promise<WeeklyPlantAggregation> {
  await ensureDatabaseReady();
  const cleanPlant = sanitizePlantId(stabilimentoId);
  const rows = await db
    .select()
    .from(telemetryRecords)
    .where(
      and(
        eq(telemetryRecords.stabilimentoId, cleanPlant),
        gte(telemetryRecords.timestampEpoch, weekStartEpoch),
        lte(telemetryRecords.timestampEpoch, weekEndEpoch),
        ne(telemetryRecords.packetType, 'WEEKLY_SYNTHETIC'),
        notLike(telemetryRecords.id, 'seed-%')
      )
    )
    .orderBy(asc(telemetryRecords.timestampEpoch));

  const first = rows[0];
  const last = rows[rows.length - 1];
  const stabilimentoNome =
    last?.stabilimentoNome || fallbackMeta?.stabilimentoNome || `Stabilimento ${cleanPlant}`;
  const azienda = last?.azienda || fallbackMeta?.azienda || 'Azienda Industriale';

  if (rows.length === 0) {
    return {
      stabilimentoId: cleanPlant,
      stabilimentoNome,
      azienda,
      weekStartEpoch,
      weekEndEpoch,
      weekStartIso: new Date(weekStartEpoch).toISOString(),
      weekEndIso: new Date(weekEndEpoch).toISOString(),
      totalPacketsAnalyzed: 0,
      alertsCount: 0,
      summariesCount: 0,
      verifiedCount: 0,
      avgHealth: 0,
      minHealth: 0,
      avgOee: 0,
      avgThroughput: 0,
      peakThroughput: 0,
      avgPowerKw: 0,
      peakPowerKw: 0,
      avgVibrationG: 0,
      peakVibrationG: 0,
      avgRpm: 0,
      peakRpm: 0,
      minLgvSoc: 0,
      avgLgvSoc: 0,
      peakBayDelayMin: 0,
      avgBayDelayMin: 0,
      criticalEventsTotal: 0,
      warningEventsTotal: 0,
      machineryStats: [],
      machineAlarmBreakdown: [],
      latestMacchinari: {},
    };
  }

  const n = rows.length;
  const avg = (fn: (r: typeof telemetryRecords.$inferSelect) => number) =>
    rows.reduce((sum, r) => sum + fn(r), 0) / n;
  const maxOf = (fn: (r: typeof telemetryRecords.$inferSelect) => number) =>
    Math.max(...rows.map(fn));
  const minOf = (fn: (r: typeof telemetryRecords.$inferSelect) => number) =>
    Math.min(...rows.map(fn));

  const macMap = new Map<
    string,
    {
      nome: string;
      encyclopediaId?: string;
      templateCode?: string;
      machineInstanceId?: string;
      vibs: number[];
      temps: number[];
      rpms: number[];
      socs: number[];
      alarms: number;
      plcCodes: Set<string>;
      criticalParams: Map<string, number>;
      universalNums: Map<string, number[]>;
    }
  >();

  const ensureMacEntry = (
    mKey: string,
    defaults: { nome?: string; encyclopediaId?: string; templateCode?: string; machineInstanceId?: string }
  ) => {
    const existing = macMap.get(mKey);
    if (existing) {
      if (defaults.encyclopediaId && !existing.encyclopediaId) existing.encyclopediaId = defaults.encyclopediaId;
      if (defaults.templateCode && !existing.templateCode) existing.templateCode = defaults.templateCode;
      if (defaults.machineInstanceId && !existing.machineInstanceId) existing.machineInstanceId = defaults.machineInstanceId;
      if (defaults.nome && existing.nome === mKey) existing.nome = defaults.nome;
      return existing;
    }
    const created = {
      nome: String(defaults.nome || mKey),
      encyclopediaId: defaults.encyclopediaId,
      templateCode: defaults.templateCode,
      machineInstanceId: defaults.machineInstanceId,
      vibs: [] as number[],
      temps: [] as number[],
      rpms: [] as number[],
      socs: [] as number[],
      alarms: 0,
      plcCodes: new Set<string>(),
      criticalParams: new Map<string, number>(),
      universalNums: new Map<string, number[]>(),
    };
    macMap.set(mKey, created);
    return created;
  };

  const recordCriticalParam = (entry: { criticalParams: Map<string, number> }, label: string) => {
    const clean = String(label || '').trim();
    if (!clean) return;
    entry.criticalParams.set(clean, (entry.criticalParams.get(clean) || 0) + 1);
  };

  const isFaultStateStr = (s: unknown) =>
    /FAULT|ALARM|ALLARM|ERROR|ERRORE|STOP|BLOCCO|EMERGENZA|CRITICAL/i.test(String(s || ''));

  const isRealPlcCode = (c: unknown) => {
    const up = String(c ?? '').trim().toUpperCase();
    return Boolean(up && !['OK', '0', 'NONE', 'NULL', 'N/A', 'N/D', '-', '--'].includes(up));
  };

  for (const row of rows) {
    const macObj = row.macchinariJson && typeof row.macchinariJson === 'object' ? row.macchinariJson : {};
    for (const [mKey, mVal] of Object.entries(macObj)) {
      if (!mVal || typeof mVal !== 'object') continue;
      const mv = mVal as any;
      const entry = ensureMacEntry(mKey, {
        nome: String(mv.nome || mKey),
        encyclopediaId: mv.encyclopediaId ? String(mv.encyclopediaId) : undefined,
        templateCode: mv.templateCode ? String(mv.templateCode) : undefined,
        machineInstanceId: mv.machineInstanceId ? String(mv.machineInstanceId) : undefined,
      });
      if (typeof mv.vibrazioneG === 'number') {
        entry.vibs.push(mv.vibrazioneG);
        if (mv.vibrazioneG > 0.5) recordCriticalParam(entry, `vibrazione_cuscinetti_g (${mv.vibrazioneG}g)`);
      }
      if (typeof mv.temperaturaC === 'number') {
        entry.temps.push(mv.temperaturaC);
        if (mv.temperaturaC > 65) recordCriticalParam(entry, `temperatura_inverter_c (${mv.temperaturaC}°C)`);
      }
      if (typeof mv.velocitaRpm === 'number') entry.rpms.push(mv.velocitaRpm);
      if (typeof mv.batteriaSoC === 'number') {
        entry.socs.push(mv.batteriaSoC);
        if (mv.batteriaSoC < 25) recordCriticalParam(entry, `livello_batteria_soc_pct (${mv.batteriaSoC}%)`);
      }
      if (isFaultStateStr(mv.stato)) {
        entry.alarms += 1;
        recordCriticalParam(entry, `stato_plc (${mv.stato})`);
      }
      if (isRealPlcCode(mv.alarmCode || mv.alarm_code)) {
        entry.plcCodes.add(String(mv.alarmCode || mv.alarm_code).trim());
      }
    }

    // Extract selective 5s daemon alertedParams per machine
    const alertedObj =
      row.alertedParamsJson && typeof row.alertedParamsJson === 'object'
        ? (row.alertedParamsJson as Record<string, any>)
        : null;
    if (alertedObj) {
      for (const [paramKey, rawDet] of Object.entries(alertedObj)) {
        const det = rawDet && typeof rawDet === 'object' ? (rawDet as Record<string, any>) : {};
        const mId = String(
          det.machine_instance_id || det.machineId || row.machineInstanceId || 'IMPIANTO_GLOBALE'
        );
        const entry = ensureMacEntry(mId, {
          nome: String(det.machine_name || det.nome || mId),
          encyclopediaId: row.encyclopediaId || undefined,
          templateCode: row.templateCode || undefined,
          machineInstanceId: mId,
        });
        entry.alarms += 1;
        const valStr = det.value ?? det.valore ?? '';
        recordCriticalParam(entry, valStr !== '' ? `${paramKey} (${valStr})` : paramKey);
        if (isRealPlcCode(det.alarm_code || det.code)) {
          entry.plcCodes.add(String(det.alarm_code || det.code).trim());
        }
      }
    }

    const uMetrics =
      row.universalMetricsJson && typeof row.universalMetricsJson === 'object'
        ? (row.universalMetricsJson as Record<string, any>)
        : null;
    if (uMetrics) {
      const machinesMap =
        uMetrics.machines && typeof uMetrics.machines === 'object' && !Array.isArray(uMetrics.machines)
          ? (uMetrics.machines as Record<string, any>)
          : null;

      if (machinesMap) {
        for (const [mKey, bucket] of Object.entries(machinesMap)) {
          if (!bucket || typeof bucket !== 'object') continue;
          const entry = ensureMacEntry(mKey, {
            nome: String(bucket.machineName || bucket.nome || mKey),
            encyclopediaId: bucket.encyclopediaId ? String(bucket.encyclopediaId) : row.encyclopediaId || undefined,
            templateCode: bucket.templateCode ? String(bucket.templateCode) : row.templateCode || undefined,
            machineInstanceId: bucket.machineInstanceId ? String(bucket.machineInstanceId) : mKey,
          });
          const metricsObj = bucket.metrics && typeof bucket.metrics === 'object' ? bucket.metrics : {};
          for (const [metricKey, rawVal] of Object.entries(metricsObj)) {
            if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
              const arr = entry.universalNums.get(metricKey) || [];
              arr.push(rawVal);
              entry.universalNums.set(metricKey, arr);
              if (metricKey.includes('vibraz')) {
                entry.vibs.push(rawVal);
                if (rawVal > 0.5) recordCriticalParam(entry, `${metricKey} (${rawVal}g)`);
              } else if (metricKey.includes('temp')) {
                entry.temps.push(rawVal);
                if (rawVal > 65) recordCriticalParam(entry, `${metricKey} (${rawVal}°C)`);
              } else if (metricKey.includes('rpm')) {
                entry.rpms.push(rawVal);
              } else if (metricKey.includes('soc')) {
                entry.socs.push(rawVal);
                if (rawVal < 25) recordCriticalParam(entry, `${metricKey} (${rawVal}%)`);
              } else if (metricKey.includes('scan_time') && rawVal > 20) {
                recordCriticalParam(entry, `scan_time_ms (${rawVal}ms)`);
              } else if (metricKey.includes('corrente_inverter') && rawVal > 48) {
                recordCriticalParam(entry, `corrente_inverter_a (${rawVal}A)`);
              } else if (metricKey.includes('pressione_aria') && rawVal > 8.5) {
                recordCriticalParam(entry, `pressione_aria_bar (${rawVal} bar)`);
              } else if (metricKey.includes('pressione_vuoto') && rawVal > -0.65 && rawVal < 0) {
                recordCriticalParam(entry, `pressione_vuoto_bar (${rawVal} bar)`);
              }
            }
          }
          if (isFaultStateStr(bucket.operationalState || bucket.operational_state)) {
            entry.alarms += 1;
            recordCriticalParam(
              entry,
              `operational_state (${bucket.operationalState || bucket.operational_state})`
            );
          }
          if (isRealPlcCode(bucket.alarmCode || bucket.alarm_code)) {
            entry.plcCodes.add(String(bucket.alarmCode || bucket.alarm_code).trim());
          }
        }
      } else if (row.machineInstanceId || row.encyclopediaId || row.templateCode) {
        const key = String(row.machineInstanceId || row.encyclopediaId || row.templateCode);
        const entry = ensureMacEntry(key, {
          nome: String(uMetrics.machineName || key),
          encyclopediaId: row.encyclopediaId || undefined,
          templateCode: row.templateCode || undefined,
          machineInstanceId: row.machineInstanceId || undefined,
        });
        for (const [metricKey, rawVal] of Object.entries(uMetrics)) {
          if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
            const arr = entry.universalNums.get(metricKey) || [];
            arr.push(rawVal);
            entry.universalNums.set(metricKey, arr);
            if (metricKey.includes('vibraz')) entry.vibs.push(rawVal);
            else if (metricKey.includes('temp')) entry.temps.push(rawVal);
            else if (metricKey.includes('rpm')) entry.rpms.push(rawVal);
            else if (metricKey.includes('soc')) entry.socs.push(rawVal);
          }
        }
      }
    }
  }

  const avgArr = (arr: number[], fb = 0) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : fb);
  const machineryStats = Array.from(macMap.entries()).map(([machineKey, item]) => {
    const universalSummary: Record<string, { avg: number; max: number }> = {};
    for (const [k, nums] of item.universalNums.entries()) {
      if (nums.length > 0 && Object.keys(universalSummary).length < 6) {
        universalSummary[k] = {
          avg: Number(avgArr(nums, 0).toFixed(2)),
          max: Number(Math.max(...nums).toFixed(2)),
        };
      }
    }
    return {
      machineKey,
      nome: item.nome,
      encyclopediaId: item.encyclopediaId,
      templateCode: item.templateCode,
      machineInstanceId: item.machineInstanceId,
      avgVibG: Number(avgArr(item.vibs, 0).toFixed(2)),
      peakVibG: item.vibs.length ? Number(Math.max(...item.vibs).toFixed(2)) : 0,
      avgTempC: Number(avgArr(item.temps, 0).toFixed(1)),
      peakTempC: item.temps.length ? Number(Math.max(...item.temps).toFixed(1)) : 0,
      avgRpm: Number(avgArr(item.rpms, 0).toFixed(1)),
      peakRpm: item.rpms.length ? Number(Math.max(...item.rpms).toFixed(1)) : 0,
      minSoc: item.socs.length ? Math.round(Math.min(...item.socs)) : 100,
      alarmHits: item.alarms,
      ...(Object.keys(universalSummary).length > 0 ? { universalSummary } : {}),
    };
  });

  const machineAlarmBreakdown = Array.from(macMap.entries())
    .map(([machineKey, item]) => {
      const sortedParams = Array.from(item.criticalParams.entries()).sort((a, b) => b[1] - a[1]);
      return {
        machineInstanceId: item.machineInstanceId || machineKey,
        nome: item.nome,
        templateCode: item.templateCode,
        totalAlerts5sOrStops: item.alarms,
        plcErrorCodes: Array.from(item.plcCodes).slice(0, 8),
        mostCriticalParam: sortedParams[0]?.[0] || (item.vibs.length && Math.max(...item.vibs) > 0.5 ? `vibrazione (${Math.max(...item.vibs).toFixed(2)}g)` : 'Nessuna soglia superata'),
        source: 'DEMONE_5S',
      };
    })
    .sort((a, b) => b.totalAlerts5sOrStops - a.totalAlerts5sOrStops);

  return {
    stabilimentoId: cleanPlant,
    stabilimentoNome,
    azienda,
    weekStartEpoch,
    weekEndEpoch,
    weekStartIso: new Date(weekStartEpoch).toISOString(),
    weekEndIso: new Date(weekEndEpoch).toISOString(),
    totalPacketsAnalyzed: n,
    alertsCount: rows.filter(r => r.packetType === 'ALERT_5S' || r.criticiCount > 0).length,
    summariesCount: rows.filter(r => r.packetType === 'SUMMARY_20M').length,
    verifiedCount: rows.filter(r => r.signatureVerified).length,
    avgHealth: Math.round(avg(r => finiteOr(r.indiceSaluteGlobale, 85))),
    minHealth: Math.round(minOf(r => finiteOr(r.indiceSaluteGlobale, 85))),
    avgOee: Math.round(avg(r => finiteOr(r.oee, 80))),
    avgThroughput: Math.round(avg(r => finiteOr(r.throughputPalletOra, 80))),
    peakThroughput: Math.round(maxOf(r => finiteOr(r.throughputPalletOra, 80))),
    avgPowerKw: Number(avg(r => finiteOr(r.potenzaAssorbitaKw, 85)).toFixed(1)),
    peakPowerKw: Number(maxOf(r => finiteOr(r.potenzaAssorbitaKw, 85)).toFixed(1)),
    avgVibrationG: Number(avg(r => finiteOr(r.bemaVibrazioneG, 0.34)).toFixed(2)),
    peakVibrationG: Number(maxOf(r => finiteOr(r.bemaVibrazioneG, 0.34)).toFixed(2)),
    avgRpm: Number(avg(r => finiteOr(r.bemaRpm, 48)).toFixed(1)),
    peakRpm: Number(maxOf(r => finiteOr(r.bemaRpm, 48)).toFixed(1)),
    minLgvSoc: Math.round(minOf(r => finiteOr(r.lgvSoc, 80))),
    avgLgvSoc: Math.round(avg(r => finiteOr(r.lgvSoc, 80))),
    peakBayDelayMin: Math.round(maxOf(r => finiteOr(r.baieRitardoMin, 10))),
    avgBayDelayMin: Number(avg(r => finiteOr(r.baieRitardoMin, 10)).toFixed(1)),
    criticalEventsTotal: rows.reduce((s, r) => s + (r.criticiCount || 0), 0),
    warningEventsTotal: rows.reduce((s, r) => s + (r.attenzioneCount || 0), 0),
    machineryStats,
    machineAlarmBreakdown,
    latestMacchinari: (last?.macchinariJson && typeof last.macchinariJson === 'object' ? last.macchinariJson : first?.macchinariJson) || {},
  };
}

export async function saveWeeklyReportSql(entry: {
  id: string;
  stabilimentoId: string;
  stabilimentoNome: string;
  azienda: string;
  weekStartIso: string;
  weekEndIso: string;
  weekStartEpoch: number;
  weekEndEpoch: number;
  totalPacketsAnalyzed: number;
  alertsCount: number;
  summariesCount: number;
  aggregatesJson: Record<string, any>;
  recipientsJson: string[];
  pdfHashSha256: string;
  pdfBase64: string;
  emailSent: boolean;
  emailMessageId?: string | null;
  emailError?: string | null;
  detailedRowsDeleted: number;
  syntheticRecordId?: string | null;
}) {
  await ensureDatabaseReady();
  await db
    .insert(weeklyReports)
    .values({
      id: sanitizeId(entry.id, 'wrep'),
      stabilimentoId: sanitizePlantId(entry.stabilimentoId),
      stabilimentoNome: entry.stabilimentoNome.slice(0, 160),
      azienda: entry.azienda.slice(0, 120),
      weekStartIso: entry.weekStartIso,
      weekEndIso: entry.weekEndIso,
      weekStartEpoch: entry.weekStartEpoch,
      weekEndEpoch: entry.weekEndEpoch,
      totalPacketsAnalyzed: entry.totalPacketsAnalyzed,
      alertsCount: entry.alertsCount,
      summariesCount: entry.summariesCount,
      aggregatesJson: entry.aggregatesJson,
      recipientsJson: entry.recipientsJson,
      pdfHashSha256: entry.pdfHashSha256,
      pdfBase64: entry.pdfBase64,
      emailSent: entry.emailSent,
      emailMessageId: entry.emailMessageId || null,
      emailError: entry.emailError || null,
      detailedRowsDeleted: entry.detailedRowsDeleted,
      syntheticRecordId: entry.syntheticRecordId || null,
    })
    .onConflictDoUpdate({
      target: weeklyReports.id,
      set: {
        recipientsJson: entry.recipientsJson,
        pdfHashSha256: entry.pdfHashSha256,
        pdfBase64: entry.pdfBase64,
        emailSent: entry.emailSent,
        emailMessageId: entry.emailMessageId || null,
        emailError: entry.emailError || null,
        detailedRowsDeleted: entry.detailedRowsDeleted,
        syntheticRecordId: entry.syntheticRecordId || null,
      },
    });
}

/**
 * STRICT SAFETY GUARD:
 * Deletes weekly detailed telemetry rows and preserves 1 synthetic weekly summary row
 * ONLY AFTER explicit confirmation that the certified PDF email was dispatched cleanly.
 */
export async function finalizeWeeklyCleanupAfterEmailSql(params: {
  emailSentConfirmed: boolean;
  emailMessageId: string;
  reportId: string;
  aggregation: WeeklyPlantAggregation;
  pdfHashSha256: string;
}): Promise<{ detailedRowsDeleted: number; syntheticRecordId: string; syntheticRecord: TelemetryRecordInput }> {
  if (!params.emailSentConfirmed || !params.emailMessageId) {
    throw new Error(
      'Sicurezza Integrità Dati: impossibile svuotare i record dettagliati senza conferma di invio email riuscito.'
    );
  }

  await ensureDatabaseReady();
  const agg = params.aggregation;
  const cleanPlant = sanitizePlantId(agg.stabilimentoId);
  const yyyymmdd = agg.weekEndIso.slice(0, 10).replace(/-/g, '');
  const syntheticRecordId = sanitizeId(`weekly_${cleanPlant}_${yyyymmdd}`, 'weekly');
  const endDt = new Date(agg.weekEndEpoch);
  const formatted =
    endDt.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: '2-digit' }) + ' 23:59';

  const syntheticRecord: TelemetryRecordInput = {
    id: syntheticRecordId,
    timestamp: formatted,
    timestampIso: agg.weekEndIso,
    timestampEpoch: agg.weekEndEpoch,
    stabilimentoId: cleanPlant,
    stabilimentoNome: agg.stabilimentoNome,
    azienda: agg.azienda,
    fonte: 'WEEKLY_CERTIFIED_ARCHIVE',
    packetType: 'WEEKLY_SYNTHETIC',
    signatureVerified: true,
    payloadHash: params.pdfHashSha256,
    summaryStats: {
      reportId: params.reportId,
      totalPacketsAnalyzed: agg.totalPacketsAnalyzed,
      alertsCount: agg.alertsCount,
      summariesCount: agg.summariesCount,
      avgPowerKw: agg.avgPowerKw,
      peakPowerKw: agg.peakPowerKw,
      peakVibrationG: agg.peakVibrationG,
      peakRpm: agg.peakRpm,
    },
    indiceSaluteGlobale: agg.avgHealth,
    oee: agg.avgOee,
    criticiCount: agg.alertsCount,
    attenzioneCount: agg.warningEventsTotal,
    normaliCount: Math.max(0, 27 - Math.min(27, agg.alertsCount)),
    throughputPalletOra: agg.avgThroughput,
    potenzaAssorbitaKw: agg.avgPowerKw,
    macchinari: {
      ...(agg.latestMacchinari || {}),
      BEMA_FASCIATORE: {
        machineKey: 'BEMA_FASCIATORE',
        nome: 'Fasciatore Robotico Bema Silkworm 01',
        stato: agg.peakVibrationG > 0.65 ? 'ALLARME' : 'IN_MARCIA',
        vibrazioneG: agg.peakVibrationG || agg.avgVibrationG,
        velocitaRpm: agg.peakRpm || agg.avgRpm,
        cicliOra: agg.avgThroughput,
      },
      FLOTTA_LGV: {
        machineKey: 'FLOTTA_LGV',
        nome: 'Flotta Navette Laser LGV E80',
        stato: agg.minLgvSoc < 25 ? 'ALLARME' : 'IN_MARCIA',
        batteriaSoC: agg.minLgvSoc,
      },
      BAIE_INBOUND_OUTBOUND: {
        machineKey: 'BAIE_INBOUND_OUTBOUND',
        nome: 'Baie di Carico & Scarico WMS',
        stato: agg.peakBayDelayMin > 40 ? 'ALLARME' : 'IN_MARCIA',
        ritardoMinuti: agg.peakBayDelayMin,
      },
    },
    calcoli: [],
  };

  return await db.transaction(async tx => {
    const deletedRows = await tx
      .delete(telemetryRecords)
      .where(
        and(
          eq(telemetryRecords.stabilimentoId, cleanPlant),
          gte(telemetryRecords.timestampEpoch, agg.weekStartEpoch),
          lte(telemetryRecords.timestampEpoch, agg.weekEndEpoch),
          ne(telemetryRecords.packetType, 'WEEKLY_SYNTHETIC'),
          ne(telemetryRecords.id, syntheticRecordId),
          notLike(telemetryRecords.id, 'seed-%')
        )
      )
      .returning({ id: telemetryRecords.id });

    await tx
      .insert(telemetryRecords)
      .values({
        id: syntheticRecordId,
        userId: null,
        ownerUid: 'daemon_gateway',
        stabilimentoId: cleanPlant,
        stabilimentoNome: agg.stabilimentoNome.slice(0, 160),
        azienda: agg.azienda.slice(0, 120),
        fonte: 'WEEKLY_CERTIFIED_ARCHIVE',
        packetType: 'WEEKLY_SYNTHETIC',
        signatureVerified: true,
        payloadHash: params.pdfHashSha256,
        alertedParamsJson: null,
        summaryStatsJson: syntheticRecord.summaryStats || null,
        timestampFormatted: formatted,
        timestampIso: agg.weekEndIso,
        timestampEpoch: agg.weekEndEpoch,
        indiceSaluteGlobale: clampNum(agg.avgHealth, 85, 0, 100),
        oee: clampNum(agg.avgOee, 80, 0, 100),
        criticiCount: Math.round(clampNum(agg.alertsCount, 0, 0, 10000)),
        attenzioneCount: Math.round(clampNum(agg.warningEventsTotal, 0, 0, 10000)),
        normaliCount: Math.round(clampNum(Math.max(0, 27 - Math.min(27, agg.alertsCount)), 27, 0, 100)),
        throughputPalletOra: clampNum(agg.avgThroughput, 80, 0, 100000),
        potenzaAssorbitaKw: clampNum(agg.avgPowerKw, 88, 0, 100000),
        bemaVibrazioneG: clampNum(agg.peakVibrationG || agg.avgVibrationG, 0.34, 0, 100),
        bemaRpm: clampNum(agg.peakRpm || agg.avgRpm, 48.5, 0, 10000),
        lgvSoc: clampNum(agg.minLgvSoc, 80, 0, 100),
        baieRitardoMin: clampNum(agg.peakBayDelayMin, 12, 0, 10000),
        macchinariJson: syntheticRecord.macchinari || {},
        calcoliJson: [],
      })
      .onConflictDoUpdate({
        target: telemetryRecords.id,
        set: {
          payloadHash: params.pdfHashSha256,
          summaryStatsJson: syntheticRecord.summaryStats || null,
          indiceSaluteGlobale: clampNum(agg.avgHealth, 85, 0, 100),
          oee: clampNum(agg.avgOee, 80, 0, 100),
          updatedAt: new Date(),
        },
      });

    await tx
      .update(weeklyReports)
      .set({
        emailSent: true,
        emailMessageId: params.emailMessageId,
        emailError: null,
        detailedRowsDeleted: deletedRows.length,
        syntheticRecordId,
      })
      .where(eq(weeklyReports.id, sanitizeId(params.reportId, 'wrep')));

    return {
      detailedRowsDeleted: deletedRows.length,
      syntheticRecordId,
      syntheticRecord,
    };
  });
}

export async function listWeeklyReportsSql(stabilimentoId?: string) {
  await ensureDatabaseReady();
  const rows =
    stabilimentoId && stabilimentoId !== 'all'
      ? await db
          .select({
            id: weeklyReports.id,
            stabilimentoId: weeklyReports.stabilimentoId,
            stabilimentoNome: weeklyReports.stabilimentoNome,
            azienda: weeklyReports.azienda,
            weekStartIso: weeklyReports.weekStartIso,
            weekEndIso: weeklyReports.weekEndIso,
            weekStartEpoch: weeklyReports.weekStartEpoch,
            weekEndEpoch: weeklyReports.weekEndEpoch,
            totalPacketsAnalyzed: weeklyReports.totalPacketsAnalyzed,
            alertsCount: weeklyReports.alertsCount,
            summariesCount: weeklyReports.summariesCount,
            aggregatesJson: weeklyReports.aggregatesJson,
            recipientsJson: weeklyReports.recipientsJson,
            pdfHashSha256: weeklyReports.pdfHashSha256,
            emailSent: weeklyReports.emailSent,
            emailMessageId: weeklyReports.emailMessageId,
            emailError: weeklyReports.emailError,
            detailedRowsDeleted: weeklyReports.detailedRowsDeleted,
            syntheticRecordId: weeklyReports.syntheticRecordId,
            createdAt: weeklyReports.createdAt,
          })
          .from(weeklyReports)
          .where(eq(weeklyReports.stabilimentoId, sanitizePlantId(stabilimentoId)))
          .orderBy(desc(weeklyReports.createdAt))
      : await db
          .select({
            id: weeklyReports.id,
            stabilimentoId: weeklyReports.stabilimentoId,
            stabilimentoNome: weeklyReports.stabilimentoNome,
            azienda: weeklyReports.azienda,
            weekStartIso: weeklyReports.weekStartIso,
            weekEndIso: weeklyReports.weekEndIso,
            weekStartEpoch: weeklyReports.weekStartEpoch,
            weekEndEpoch: weeklyReports.weekEndEpoch,
            totalPacketsAnalyzed: weeklyReports.totalPacketsAnalyzed,
            alertsCount: weeklyReports.alertsCount,
            summariesCount: weeklyReports.summariesCount,
            aggregatesJson: weeklyReports.aggregatesJson,
            recipientsJson: weeklyReports.recipientsJson,
            pdfHashSha256: weeklyReports.pdfHashSha256,
            emailSent: weeklyReports.emailSent,
            emailMessageId: weeklyReports.emailMessageId,
            emailError: weeklyReports.emailError,
            detailedRowsDeleted: weeklyReports.detailedRowsDeleted,
            syntheticRecordId: weeklyReports.syntheticRecordId,
            createdAt: weeklyReports.createdAt,
          })
          .from(weeklyReports)
          .orderBy(desc(weeklyReports.createdAt));

  return rows;
}

export async function getWeeklyReportByIdSql(reportId: string) {
  await ensureDatabaseReady();
  const rows = await db
    .select()
    .from(weeklyReports)
    .where(eq(weeklyReports.id, sanitizeId(reportId, 'wrep')))
    .limit(1);
  return rows[0] || null;
}

export async function hasClosedWeeklyReportSql(
  stabilimentoId: string,
  weekEndDateIsoPrefix: string
): Promise<boolean> {
  await ensureDatabaseReady();
  const rows = await db
    .select({ id: weeklyReports.id, weekEndIso: weeklyReports.weekEndIso, emailSent: weeklyReports.emailSent })
    .from(weeklyReports)
    .where(and(eq(weeklyReports.stabilimentoId, sanitizePlantId(stabilimentoId)), eq(weeklyReports.emailSent, true)))
    .orderBy(desc(weeklyReports.createdAt))
    .limit(10);

  return rows.some(r => String(r.weekEndIso || '').startsWith(weekEndDateIsoPrefix));
}

