import type { User } from 'firebase/auth';
import { auth, getFirebaseIdToken } from '../firebase';
import { finiteOr } from '../utils/inputParser';
import type { PlantTelemetryRecord } from './plantTelemetryHistory';

const MAX_LOCAL_SYNC_RECORDS = 250;
const syncedTelemetryIdsCache = new Set<string>();
const lastSyncedOverrideSignatureByPlant = new Map<string, string>();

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

function clampString(val: unknown, fallback: string, maxLen: number): string {
  const str = String(val ?? fallback).trim() || fallback;
  return str.slice(0, maxLen);
}

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  const n = finiteOr(val, fallback);
  return Math.min(max, Math.max(min, n));
}

async function getAuthHeaders(): Promise<Record<string, string> | null> {
  const token = await getFirebaseIdToken();
  if (!token) return null;
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function syncUserProfileToSql(
  user: User,
  tenantId: string,
  azienda: string
): Promise<void> {
  if (!user?.uid || !user.emailVerified) return;
  const headers = await getAuthHeaders();
  if (!headers) return;

  try {
    await fetch('/api/sql/user/sync', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        displayName: clampString(
          user.displayName || user.email?.split('@')[0],
          'Utente JOKER 80',
          120
        ),
        tenantId: sanitizePlantId(tenantId),
        azienda: clampString(azienda, 'Barilla G. e R. Fratelli', 120),
      }),
    });
  } catch {
    // Non-blocking sync
  }
}

export async function syncTelemetryRecordToSql(
  record: PlantTelemetryRecord
): Promise<void> {
  if (!record?.id || String(record.id).startsWith('seed-')) return;
  const headers = await getAuthHeaders();
  if (!headers) return;

  const docId = sanitizeId(record.id, 'rec');
  try {
    const res = await fetch('/api/sql/telemetry/sync', {
      method: 'POST',
      headers,
      body: JSON.stringify({ record }),
    });
    if (res.ok) {
      syncedTelemetryIdsCache.add(docId);
    }
  } catch {
    // Non-blocking sync
  }
}

export async function syncTelemetryBatchToSql(
  records: PlantTelemetryRecord[]
): Promise<void> {
  if (!Array.isArray(records) || records.length === 0) return;
  const headers = await getAuthHeaders();
  if (!headers) return;

  const unsynced = records
    .filter(r => r && r.id && !String(r.id).startsWith('seed-'))
    .slice(-MAX_LOCAL_SYNC_RECORDS)
    .filter(r => !syncedTelemetryIdsCache.has(sanitizeId(r.id, 'rec')));

  if (unsynced.length === 0) return;

  try {
    const res = await fetch('/api/sql/telemetry/sync', {
      method: 'POST',
      headers,
      body: JSON.stringify({ records: unsynced }),
    });
    if (res.ok) {
      for (const rec of unsynced) {
        syncedTelemetryIdsCache.add(sanitizeId(rec.id, 'rec'));
      }
    }
  } catch {
    // Non-blocking sync
  }
}

export async function fetchTelemetryRecordsFromSql(
  stabilimentoId?: string
): Promise<PlantTelemetryRecord[]> {
  const headers = await getAuthHeaders();
  if (!headers) return [];

  try {
    const url =
      stabilimentoId && stabilimentoId !== 'all'
        ? `/api/sql/telemetry?stabilimentoId=${encodeURIComponent(sanitizePlantId(stabilimentoId))}`
        : '/api/sql/telemetry';
    const res = await fetch(url, { headers });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return [];

    const data = await res.json();
    const list: PlantTelemetryRecord[] = Array.isArray(data?.records) ? data.records : [];
    for (const rec of list) {
      if (rec?.id) {
        syncedTelemetryIdsCache.add(sanitizeId(rec.id, 'rec'));
      }
    }
    return list;
  } catch {
    return [];
  }
}

export async function syncPlantOverrideToSql(
  stabilimentoId: string,
  sourceLabel: string,
  fileNames: string[],
  inputsMap: Record<string, any>
): Promise<void> {
  const headers = await getAuthHeaders();
  if (!headers || !auth.currentUser) return;

  const cleanPlant = sanitizePlantId(stabilimentoId);
  const boundedFiles = (Array.isArray(fileNames) ? fileNames : [])
    .slice(0, 10)
    .map(f => clampString(f, 'telemetry.csv', 120));

  const payload = {
    sourceLabel: clampString(sourceLabel, 'CSV Impianto', 80),
    fileNames: boundedFiles,
    inputsMap: inputsMap && typeof inputsMap === 'object' ? inputsMap : {},
  };

  const sigKey = `${auth.currentUser.uid}_${cleanPlant}`;
  const signature = JSON.stringify({
    sourceLabel: payload.sourceLabel,
    fileNames: payload.fileNames,
    paramCount: clampNum(Object.keys(payload.inputsMap).length, 0, 0, 500),
    inputsMap: payload.inputsMap,
  });
  if (lastSyncedOverrideSignatureByPlant.get(sigKey) === signature) {
    return;
  }

  try {
    const res = await fetch(`/api/sql/overrides/${encodeURIComponent(cleanPlant)}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      lastSyncedOverrideSignatureByPlant.set(sigKey, signature);
    }
  } catch {
    // Non-blocking sync
  }
}

export async function fetchPlantOverrideFromSql(stabilimentoId: string): Promise<{
  inputsMap: Record<string, any>;
  fileNames: string[];
  sourceLabel: string;
} | null> {
  const headers = await getAuthHeaders();
  if (!headers) return null;

  const cleanPlant = sanitizePlantId(stabilimentoId);
  try {
    const res = await fetch(`/api/sql/overrides/${encodeURIComponent(cleanPlant)}`, { headers });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return null;

    const data = await res.json();
    const ov = data?.override;
    if (!ov || !ov.inputsMap || Object.keys(ov.inputsMap).length === 0) {
      return null;
    }

    return {
      inputsMap: ov.inputsMap,
      fileNames: Array.isArray(ov.fileNames) ? ov.fileNames.map(String) : [],
      sourceLabel: typeof ov.sourceLabel === 'string' ? ov.sourceLabel : 'Archivio Centrale',
    };
  } catch {
    return null;
  }
}

export async function clearPlantOverrideInSql(stabilimentoId: string): Promise<void> {
  const headers = await getAuthHeaders();
  if (!headers || !auth.currentUser) return;

  const cleanPlant = sanitizePlantId(stabilimentoId);
  const sigKey = `${auth.currentUser.uid}_${cleanPlant}`;
  try {
    await fetch(`/api/sql/overrides/${encodeURIComponent(cleanPlant)}`, {
      method: 'DELETE',
      headers,
    });
    lastSyncedOverrideSignatureByPlant.delete(sigKey);
  } catch {
    // Non-blocking
  }
}

export async function pruneOldTelemetryInSql(
  maxAgeDays: number
): Promise<{ deletedCount: number }> {
  const headers = await getAuthHeaders();
  if (!headers) return { deletedCount: 0 };

  const days = Math.max(1, Math.floor(maxAgeDays));
  try {
    const res = await fetch('/api/sql/telemetry/prune', {
      method: 'POST',
      headers,
      body: JSON.stringify({ mode: 'prune', maxAgeDays: days }),
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return { deletedCount: 0 };
    const data = await res.json();
    const deletedCount = finiteOr(data?.removedCount, 0);
    if (deletedCount > 0) {
      syncedTelemetryIdsCache.clear();
    }
    return { deletedCount };
  } catch {
    return { deletedCount: 0 };
  }
}

export async function compactOldTelemetryInSql(
  olderThanDays = 90
): Promise<{ removedCount: number; createdCount: number }> {
  const headers = await getAuthHeaders();
  if (!headers) return { removedCount: 0, createdCount: 0 };

  const days = Math.max(1, Math.floor(olderThanDays));
  try {
    const res = await fetch('/api/sql/telemetry/prune', {
      method: 'POST',
      headers,
      body: JSON.stringify({ mode: 'compact', maxAgeDays: days }),
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) {
      return { removedCount: 0, createdCount: 0 };
    }
    const data = await res.json();
    const removedCount = finiteOr(data?.removedCount, 0);
    const createdCount = finiteOr(data?.createdCount, 0);
    if (removedCount > 0 || createdCount > 0) {
      syncedTelemetryIdsCache.clear();
    }
    return { removedCount, createdCount };
  } catch {
    return { removedCount: 0, createdCount: 0 };
  }
}
