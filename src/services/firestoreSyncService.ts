import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { INDUSTRIAL_THRESHOLDS } from '../data/industrialThresholds';
import { finiteOr } from '../utils/inputParser';
import type { PlantTelemetryRecord, TelemetryDataSource } from './plantTelemetryHistory';

const ADMIN_BOOTSTRAP_EMAIL = 'mrcmrcn@gmail.com';
const MAX_LOCAL_SYNC_RECORDS = 250;
const syncedTelemetryIdsCache = new Set<string>();
const lastSyncedOverrideSignatureByPlant = new Map<string, string>();

function sanitizeDocId(raw: string, fallbackPrefix: string): string {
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

function clampString(val: unknown, fallback: string, maxLen: number): string {
  const str = String(val ?? fallback).trim() || fallback;
  return str.slice(0, maxLen);
}

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  const n = finiteOr(val, fallback);
  return Math.min(max, Math.max(min, n));
}

function isAuthVerified(): boolean {
  return Boolean(auth.currentUser && auth.currentUser.uid && auth.currentUser.emailVerified);
}

export async function syncUserProfileToFirestore(
  user: User,
  tenantId: string,
  azienda: string
): Promise<void> {
  if (!user?.uid || !user.emailVerified) return;

  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const cleanTenant = sanitizePlantId(tenantId);
  const cleanAzienda = clampString(azienda, 'Barilla G. e R. Fratelli', 120);
  const cleanName = clampString(user.displayName || user.email?.split('@')[0], 'Utente JOKER 80', 120);
  const cleanEmail = clampString(user.email, 'utente@joker80.local', 160);
  const assignedRole = user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL ? 'admin' : 'operator';

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: cleanEmail,
        displayName: cleanName,
        role: assignedRole,
        tenantId: cleanTenant,
        azienda: cleanAzienda,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: cleanName,
        tenantId: cleanTenant,
        azienda: cleanAzienda,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function syncTelemetryRecordToFirestore(
  record: PlantTelemetryRecord
): Promise<void> {
  if (!isAuthVerified() || !auth.currentUser) return;

  const docId = sanitizeDocId(record.id, 'rec');
  const docPath = `telemetryRecords/${docId}`;
  const ref = doc(db, 'telemetryRecords', docId);

  const allowedSources: TelemetryDataSource[] = [
    'DAEMON_PYTHON_MTLS',
    'UPLOAD_CSV_EVENTI',
    'UPLOAD_CSV_TELEMETRIA',
    'GATEWAY_AUTOSCAN',
  ];
  const fonte: TelemetryDataSource = allowedSources.includes(record.fonte)
    ? record.fonte
    : 'GATEWAY_AUTOSCAN';

  const bema = record.macchinari?.BEMA_FASCIATORE;
  const lgv = record.macchinari?.FLOTTA_LGV;
  const baie = record.macchinari?.BAIE_INBOUND_OUTBOUND;

  const payload = {
    id: docId,
    ownerUid: auth.currentUser.uid,
    stabilimentoId: sanitizePlantId(record.stabilimentoId),
    stabilimentoNome: clampString(record.stabilimentoNome, 'Stabilimento JOKER 80', 160),
    azienda: clampString(record.azienda, 'Azienda Industriale', 120),
    fonte,
    timestampFormatted: clampString(record.timestamp, new Date().toLocaleString('it-IT'), 40),
    timestampIso: clampString(record.timestampIso, new Date().toISOString(), 40),
    timestampEpoch: clampNum(record.timestampEpoch, Date.now(), 0, 9999999999999),
    indiceSaluteGlobale: clampNum(record.indiceSaluteGlobale, 85, 0, 100),
    oee: clampNum(record.oee, 80, 0, 100),
    criticiCount: clampNum(record.criticiCount, 0, 0, 100),
    attenzioneCount: clampNum(record.attenzioneCount, 0, 0, 100),
    normaliCount: clampNum(record.normaliCount, 21, 0, 100),
    throughputPalletOra: clampNum(record.throughputPalletOra, 80, 0, 100000),
    potenzaAssorbitaKw: clampNum(record.potenzaAssorbitaKw, 88, 0, 100000),
    bemaVibrazioneG: clampNum(bema?.vibrazioneG, 0.34, 0, 100),
    bemaRpm: clampNum(bema?.velocitaRpm, 48.5, 0, 10000),
    lgvSoc: clampNum(lgv?.batteriaSoC, 80, 0, 100),
    baieRitardoMin: clampNum(baie?.ritardoMinuti, 12, 0, 10000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, payload);
    }
    syncedTelemetryIdsCache.add(docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function syncTelemetryBatchToFirestore(
  records: PlantTelemetryRecord[]
): Promise<void> {
  if (!isAuthVerified() || !Array.isArray(records) || records.length === 0) return;

  const recentNonSeed = records
    .filter(r => r && !String(r.id).startsWith('seed-'))
    .slice(-MAX_LOCAL_SYNC_RECORDS);

  for (const rec of recentNonSeed) {
    const docId = sanitizeDocId(rec.id, 'rec');
    if (syncedTelemetryIdsCache.has(docId)) continue;
    await syncTelemetryRecordToFirestore(rec);
  }
}

function mapDocToPlantTelemetryRecord(data: Record<string, any>): PlantTelemetryRecord {
  const vib = finiteOr(data.bemaVibrazioneG, 0.34);
  const rpm = finiteOr(data.bemaRpm, 48.5);
  const soc = finiteOr(data.lgvSoc, 80);
  const delay = finiteOr(data.baieRitardoMin, 12);
  const throughput = Math.round(finiteOr(data.throughputPalletOra, 82));
  const potenza = Math.round(finiteOr(data.potenzaAssorbitaKw, 88));

  return {
    id: String(data.id || ''),
    timestamp: String(data.timestampFormatted || ''),
    timestampIso: String(data.timestampIso || new Date().toISOString()),
    timestampEpoch: finiteOr(data.timestampEpoch, Date.now()),
    stabilimentoId: String(data.stabilimentoId || 'barilla'),
    stabilimentoNome: String(data.stabilimentoNome || 'Stabilimento'),
    azienda: String(data.azienda || 'Azienda'),
    fonte: (data.fonte as TelemetryDataSource) || 'GATEWAY_AUTOSCAN',
    indiceSaluteGlobale: finiteOr(data.indiceSaluteGlobale, 85),
    oee: finiteOr(data.oee, 80),
    criticiCount: finiteOr(data.criticiCount, 0),
    attenzioneCount: finiteOr(data.attenzioneCount, 0),
    normaliCount: finiteOr(data.normaliCount, 21),
    throughputPalletOra: throughput,
    potenzaAssorbitaKw: potenza,
    macchinari: {
      BEMA_FASCIATORE: {
        machineKey: 'BEMA_FASCIATORE',
        nome: 'Fasciatore Robotico Bema Silkworm 01',
        stato: vib > INDUSTRIAL_THRESHOLDS.BEMA_VIBRAZIONE_CRIT_G ? 'ALLARME' : 'IN_MARCIA',
        vibrazioneG: vib,
        temperaturaC: 48,
        velocitaRpm: rpm,
        batteriaSoC: 100,
        pressioneVuotoBar: -0.85,
        cicliOra: throughput,
        ritardoMinuti: 0,
      },
      FLOTTA_LGV: {
        machineKey: 'FLOTTA_LGV',
        nome: 'Flotta Navette Laser LGV E80 (4 Unità)',
        stato: soc < INDUSTRIAL_THRESHOLDS.LGV_SOC_CRIT_PCT ? 'ALLARME' : 'IN_MARCIA',
        vibrazioneG: 0.18,
        temperaturaC: 38,
        velocitaRpm: 1200,
        batteriaSoC: soc,
        pressioneVuotoBar: -0.85,
        cicliOra: 115,
        ritardoMinuti: 0,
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
      },
      BAIE_INBOUND_OUTBOUND: {
        machineKey: 'BAIE_INBOUND_OUTBOUND',
        nome: 'Baie di Carico & Scarico WMS',
        stato: delay > INDUSTRIAL_THRESHOLDS.BUFFER_TEMPO_ATTESA_CRIT_MIN ? 'ALLARME' : 'IN_MARCIA',
        vibrazioneG: 0.08,
        temperaturaC: 22,
        velocitaRpm: 0,
        batteriaSoC: 100,
        pressioneVuotoBar: -0.80,
        cicliOra: 22,
        ritardoMinuti: delay,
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
      },
    },
    calcoli: [],
  };
}

export async function fetchTelemetryRecordsFromFirestore(): Promise<PlantTelemetryRecord[]> {
  if (!isAuthVerified() || !auth.currentUser) return [];

  const pathForList = 'telemetryRecords';
  try {
    const q = query(
      collection(db, pathForList),
      where('ownerUid', '==', auth.currentUser.uid)
    );
    const snap = await getDocs(q);
    const results = snap.docs.map(d => {
      syncedTelemetryIdsCache.add(d.id);
      return mapDocToPlantTelemetryRecord(d.data());
    });
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, pathForList);
  }
}

export function subscribeTelemetryRecords(
  onRecords: (records: PlantTelemetryRecord[]) => void
): Unsubscribe | null {
  if (!isAuthVerified() || !auth.currentUser) return null;

  const pathForSnap = 'telemetryRecords';
  const q = query(
    collection(db, pathForSnap),
    where('ownerUid', '==', auth.currentUser.uid)
  );

  return onSnapshot(
    q,
    snapshot => {
      const records = snapshot.docs.map(d => {
        syncedTelemetryIdsCache.add(d.id);
        return mapDocToPlantTelemetryRecord(d.data());
      });
      onRecords(records);
    },
    error => {
      handleFirestoreError(error, OperationType.LIST, pathForSnap);
    }
  );
}

export async function syncPlantOverrideToFirestore(
  stabilimentoId: string,
  sourceLabel: string,
  fileNames: string[],
  inputsMap: Record<string, any>
): Promise<void> {
  if (!isAuthVerified() || !auth.currentUser) return;

  const cleanPlant = sanitizePlantId(stabilimentoId);
  const docId = sanitizeDocId(`${auth.currentUser.uid}_${cleanPlant}`, 'ov');
  const docPath = `plantOverrides/${docId}`;
  const ref = doc(db, 'plantOverrides', docId);

  const boundedFiles = (Array.isArray(fileNames) ? fileNames : [])
    .slice(0, 10)
    .map(f => clampString(f, 'telemetry.csv', 120));

  const payload: Record<string, any> = {
    ownerUid: auth.currentUser.uid,
    stabilimentoId: cleanPlant,
    sourceLabel: clampString(sourceLabel, 'CSV Impianto', 80),
    paramCount: clampNum(Object.keys(inputsMap || {}).length, 0, 0, 500),
    updatedAt: serverTimestamp(),
  };

  if (boundedFiles.length > 0) {
    payload.fileNames = boundedFiles;
  }

  const numericMap: Array<[string, any]> = [
    ['rpmTavolaBema', inputsMap?.rpm_tavola_bema ?? inputsMap?.giri_minuto ?? inputsMap?.giri_minuto_rpm],
    ['vibrazioneCuscinettiG', inputsMap?.vibrazione_cuscinetti_g ?? inputsMap?.vibrazione_g ?? inputsMap?.accelerazione_g ?? inputsMap?.vibrazione_cuscinetti_bema_g],
    ['tensioneNewton', inputsMap?.tensione_newton ?? inputsMap?.tensione_film_n],
    ['socMedioFlottaPct', inputsMap?.soc_medio_flotta_pct ?? inputsMap?.stato_carica_medio_soc ?? inputsMap?.batteria_soc],
    ['minutiRitardo', inputsMap?.ritardo_stimato_minuti ?? inputsMap?.minuti_ritardo],
    ['saturazioneWms', inputsMap?.saturazione_wms],
    ['potenzaKw', inputsMap?.potenza_erogata_totale_kw],
    ['throughputPalletOra', inputsMap?.throughput_pallet_ora],
  ];

  for (const [fieldName, rawVal] of numericMap) {
    if (rawVal !== undefined && rawVal !== null && rawVal !== '') {
      const n = Number(rawVal);
      if (Number.isFinite(n)) {
        payload[fieldName] = n;
      }
    }
  }

  const sigObj = { ...payload };
  delete sigObj.updatedAt;
  const signature = JSON.stringify(sigObj);
  if (lastSyncedOverrideSignatureByPlant.get(docId) === signature) {
    return;
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data();
      await updateDoc(ref, {
        ...payload,
        ownerUid: existingData.ownerUid,
        stabilimentoId: existingData.stabilimentoId,
        createdAt: existingData.createdAt,
      });
    }
    lastSyncedOverrideSignatureByPlant.set(docId, signature);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function fetchPlantOverrideFromFirestore(stabilimentoId: string): Promise<{
  inputsMap: Record<string, any>;
  fileNames: string[];
  sourceLabel: string;
} | null> {
  if (!isAuthVerified() || !auth.currentUser) return null;

  const cleanPlant = sanitizePlantId(stabilimentoId);
  const docId = sanitizeDocId(`${auth.currentUser.uid}_${cleanPlant}`, 'ov');
  const docPath = `plantOverrides/${docId}`;
  const ref = doc(db, 'plantOverrides', docId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data() || {};
    const inputsMap: Record<string, any> = {};

    if (typeof data.rpmTavolaBema === 'number') {
      inputsMap.rpm_tavola_bema = data.rpmTavolaBema;
      inputsMap.giri_minuto = data.rpmTavolaBema;
    }
    if (typeof data.vibrazioneCuscinettiG === 'number') {
      inputsMap.vibrazione_cuscinetti_g = data.vibrazioneCuscinettiG;
    }
    if (typeof data.tensioneNewton === 'number') {
      inputsMap.tensione_newton = data.tensioneNewton;
    }
    if (typeof data.socMedioFlottaPct === 'number') {
      inputsMap.soc_medio_flotta_pct = data.socMedioFlottaPct;
    }
    if (typeof data.minutiRitardo === 'number') {
      inputsMap.minuti_ritardo = data.minutiRitardo;
      inputsMap.ritardo_stimato_minuti = data.minutiRitardo;
    }
    if (typeof data.saturazioneWms === 'number') {
      inputsMap.saturazione_wms = data.saturazioneWms;
    }
    if (typeof data.potenzaKw === 'number') {
      inputsMap.potenza_erogata_totale_kw = data.potenzaKw;
    }
    if (typeof data.throughputPalletOra === 'number') {
      inputsMap.throughput_pallet_ora = data.throughputPalletOra;
    }

    if (Object.keys(inputsMap).length === 0) return null;

    return {
      inputsMap,
      fileNames: Array.isArray(data.fileNames) ? data.fileNames.map(String) : [],
      sourceLabel: typeof data.sourceLabel === 'string' ? data.sourceLabel : 'Cloud Firestore',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function clearPlantOverrideInFirestore(stabilimentoId: string): Promise<void> {
  if (!isAuthVerified() || !auth.currentUser) return;

  const cleanPlant = sanitizePlantId(stabilimentoId);
  const docId = sanitizeDocId(`${auth.currentUser.uid}_${cleanPlant}`, 'ov');
  const docPath = `plantOverrides/${docId}`;
  const ref = doc(db, 'plantOverrides', docId);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await deleteDoc(ref);
    }
    lastSyncedOverrideSignatureByPlant.delete(docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function pruneOldTelemetryInFirestore(
  maxAgeDays: number
): Promise<{ deletedCount: number }> {
  if (!isAuthVerified() || !auth.currentUser) return { deletedCount: 0 };

  const days = Math.max(1, Math.floor(maxAgeDays));
  const cutoffEpoch = Date.now() - days * 24 * 3600 * 1000;
  const pathForList = 'telemetryRecords';
  let deletedCount = 0;

  try {
    const q = query(
      collection(db, pathForList),
      where('ownerUid', '==', auth.currentUser.uid)
    );
    const snap = await getDocs(q);

    for (const d of snap.docs) {
      if (d.id.startsWith('seed-')) continue;
      const data = d.data() || {};
      const epoch = typeof data.timestampEpoch === 'number' ? data.timestampEpoch : Number(data.timestampEpoch);
      if (Number.isFinite(epoch) && epoch < cutoffEpoch) {
        await deleteDoc(doc(db, pathForList, d.id));
        syncedTelemetryIdsCache.delete(d.id);
        deletedCount++;
      }
    }
    return { deletedCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, pathForList);
  }
}

export async function compactOldTelemetryInFirestore(
  olderThanDays = 90
): Promise<{ removedCount: number; createdCount: number }> {
  if (!isAuthVerified() || !auth.currentUser) return { removedCount: 0, createdCount: 0 };

  const days = Math.max(1, Math.floor(olderThanDays));
  const cutoffEpoch = Date.now() - days * 24 * 3600 * 1000;
  const pathForList = 'telemetryRecords';
  let removedCount = 0;
  let createdCount = 0;

  try {
    const q = query(
      collection(db, pathForList),
      where('ownerUid', '==', auth.currentUser.uid)
    );
    const snap = await getDocs(q);

    const groups = new Map<string, Array<{ id: string; data: Record<string, any> }>>();
    for (const d of snap.docs) {
      if (d.id.startsWith('seed-')) continue;
      const data = d.data() || {};
      const epoch = typeof data.timestampEpoch === 'number' ? data.timestampEpoch : Number(data.timestampEpoch);
      if (!Number.isFinite(epoch) || epoch >= cutoffEpoch) continue;

      const plantId = sanitizePlantId(String(data.stabilimentoId || 'barilla'));
      const dayIso = new Date(epoch).toISOString().slice(0, 10);
      const groupKey = `${plantId}__${dayIso}`;
      const list = groups.get(groupKey) || [];
      list.push({ id: d.id, data });
      groups.set(groupKey, list);
    }

    for (const [groupKey, items] of groups.entries()) {
      if (items.length <= 1) continue;

      const [plantId, dayIso] = groupKey.split('__');
      const yyyymmdd = dayIso.replace(/-/g, '');
      const dailyDocId = sanitizeDocId(`daily_${plantId}_${yyyymmdd}`, 'daily');
      const dailyRef = doc(db, pathForList, dailyDocId);

      const n = items.length;
      const avg = (key: string, fb: number) =>
        items.reduce((s, it) => s + finiteOr(it.data[key], fb), 0) / n;
      const maxOf = (key: string, fb: number) =>
        Math.max(...items.map(it => finiteOr(it.data[key], fb)));
      const minOf = (key: string, fb: number) =>
        Math.min(...items.map(it => finiteOr(it.data[key], fb)));

      const firstData = items[0].data;
      const midEpoch = Math.round(avg('timestampEpoch', cutoffEpoch));
      const midDate = new Date(midEpoch);
      const dayFormatted =
        midDate.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: '2-digit' }) +
        ' 23:59';

      const hasCsv = items.some(
        it => it.data.fonte === 'UPLOAD_CSV_TELEMETRIA' || it.data.fonte === 'UPLOAD_CSV_EVENTI'
      );
      const fonte: TelemetryDataSource = hasCsv
        ? 'UPLOAD_CSV_TELEMETRIA'
        : items.some(it => it.data.fonte === 'DAEMON_PYTHON_MTLS')
          ? 'DAEMON_PYTHON_MTLS'
          : 'GATEWAY_AUTOSCAN';

      const metricsFields = {
        indiceSaluteGlobale: clampNum(Math.round(avg('indiceSaluteGlobale', 85)), 85, 0, 100),
        oee: clampNum(Math.round(avg('oee', 80)), 80, 0, 100),
        criticiCount: clampNum(Math.round(maxOf('criticiCount', 0)), 0, 0, 100),
        attenzioneCount: clampNum(Math.round(maxOf('attenzioneCount', 0)), 0, 0, 100),
        normaliCount: clampNum(Math.round(minOf('normaliCount', 21)), 21, 0, 100),
        throughputPalletOra: clampNum(Math.round(avg('throughputPalletOra', 80)), 80, 0, 100000),
        potenzaAssorbitaKw: clampNum(Math.round(avg('potenzaAssorbitaKw', 88)), 88, 0, 100000),
        bemaVibrazioneG: clampNum(Number(avg('bemaVibrazioneG', 0.34).toFixed(2)), 0.34, 0, 100),
        bemaRpm: clampNum(Number(avg('bemaRpm', 48.5).toFixed(1)), 48.5, 0, 10000),
        lgvSoc: clampNum(Math.round(minOf('lgvSoc', 80)), 80, 0, 100),
        baieRitardoMin: clampNum(Math.round(maxOf('baieRitardoMin', 12)), 12, 0, 10000),
      };

      const existingSnap = await getDoc(dailyRef);
      if (existingSnap.exists()) {
        await updateDoc(dailyRef, {
          ...metricsFields,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(dailyRef, {
          id: dailyDocId,
          ownerUid: auth.currentUser.uid,
          stabilimentoId: sanitizePlantId(plantId),
          stabilimentoNome: clampString(firstData.stabilimentoNome, 'Stabilimento JOKER 80', 160),
          azienda: clampString(firstData.azienda, 'Azienda Industriale', 120),
          fonte,
          timestampFormatted: clampString(dayFormatted, dayIso, 40),
          timestampIso: clampString(`${dayIso}T23:59:00.000Z`, midDate.toISOString(), 40),
          timestampEpoch: clampNum(midEpoch, Date.now(), 0, 9999999999999),
          ...metricsFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        createdCount++;
      }
      syncedTelemetryIdsCache.add(dailyDocId);

      for (const item of items) {
        if (item.id !== dailyDocId) {
          await deleteDoc(doc(db, pathForList, item.id));
          syncedTelemetryIdsCache.delete(item.id);
          removedCount++;
        }
      }
    }

    return { removedCount, createdCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, pathForList);
  }
}

