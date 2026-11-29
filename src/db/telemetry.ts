import { and, asc, eq, inArray, lt, notLike, or } from 'drizzle-orm';
import { db } from './index.ts';
import { plantOverrides, telemetryRecords } from './schema.ts';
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
  indiceSaluteGlobale: number;
  oee: number;
  criticiCount: number;
  attenzioneCount: number;
  normaliCount: number;
  throughputPalletOra: number;
  potenzaAssorbitaKw: number;
  macchinari?: Record<string, any>;
  calcoli?: Array<Record<string, any>>;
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
    indiceSaluteGlobale: row.indiceSaluteGlobale,
    oee: row.oee,
    criticiCount: row.criticiCount,
    attenzioneCount: row.attenzioneCount,
    normaliCount: row.normaliCount,
    throughputPalletOra: throughput,
    potenzaAssorbitaKw: potenza,
    macchinari,
    calcoli: Array.isArray(row.calcoliJson) ? row.calcoliJson : [],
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
        timestampFormatted: String(rec.timestamp || new Date().toLocaleString('it-IT')).slice(0, 40),
        timestampIso: String(rec.timestampIso || new Date().toISOString()).slice(0, 40),
        timestampEpoch: Math.round(clampNum(rec.timestampEpoch, Date.now(), 0, 9999999999999)),
        indiceSaluteGlobale: clampNum(rec.indiceSaluteGlobale, 85, 0, 100),
        oee: clampNum(rec.oee, 80, 0, 100),
        criticiCount: Math.round(clampNum(rec.criticiCount, 0, 0, 100)),
        attenzioneCount: Math.round(clampNum(rec.attenzioneCount, 0, 0, 100)),
        normaliCount: Math.round(clampNum(rec.normaliCount, 21, 0, 100)),
        throughputPalletOra: clampNum(rec.throughputPalletOra, 80, 0, 100000),
        potenzaAssorbitaKw: clampNum(rec.potenzaAssorbitaKw, 88, 0, 100000),
        bemaVibrazioneG: clampNum(bema?.vibrazioneG, 0.34, 0, 100),
        bemaRpm: clampNum(bema?.velocitaRpm, 48.5, 0, 10000),
        lgvSoc: clampNum(lgv?.batteriaSoC, 80, 0, 100),
        baieRitardoMin: clampNum(baie?.ritardoMinuti, 12, 0, 10000),
        macchinariJson: rec.macchinari || {},
        calcoliJson: compactCalcoli,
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
        normaliCount: Math.round(clampNum(minOf(r => r.normaliCount), 21, 0, 100)),
        throughputPalletOra: clampNum(Math.round(avg(r => r.throughputPalletOra)), 80, 0, 100000),
        potenzaAssorbitaKw: clampNum(Math.round(avg(r => r.potenzaAssorbitaKw)), 88, 0, 100000),
        bemaVibrazioneG: clampNum(Number(avg(r => r.bemaVibrazioneG).toFixed(2)), 0.34, 0, 100),
        bemaRpm: clampNum(Number(avg(r => r.bemaRpm).toFixed(1)), 48.5, 0, 10000),
        lgvSoc: clampNum(Math.round(minOf(r => r.lgvSoc)), 80, 0, 100),
        baieRitardoMin: clampNum(Math.round(maxOf(r => r.baieRitardoMin)), 12, 0, 10000),
        macchinariJson: items[items.length - 1].macchinariJson || {},
        calcoliJson: items[items.length - 1].calcoliJson || [],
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
}): Promise<void> {
  try {
    const cleanPlant = sanitizePlantId(params.stabilimentoId);
    const id = sanitizeId(`${params.ownerUid}_${cleanPlant}`, 'ov');
    const boundedFiles = (Array.isArray(params.fileNames) ? params.fileNames : [])
      .slice(0, 10)
      .map(f => String(f || 'telemetry.csv').slice(0, 120));
    const cleanInputs = params.inputsMap && typeof params.inputsMap === 'object' ? params.inputsMap : {};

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
      })
      .onConflictDoUpdate({
        target: plantOverrides.id,
        set: {
          sourceLabel: String(params.sourceLabel || 'CSV Impianto').slice(0, 80),
          fileNames: boundedFiles,
          paramCount: Object.keys(cleanInputs).length,
          inputsJson: cleanInputs,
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
  fileNames: string[];
  sourceLabel: string;
} | null> {
  try {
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

    if (Object.keys(inputsMap).length === 0) return null;

    return {
      inputsMap,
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
