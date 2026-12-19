import fs from 'fs';
import path from 'path';
import { asc, eq } from 'drizzle-orm';
import { db, isNeonDatabaseActive } from './index.ts';
import { ensureDatabaseReady } from './neonSchemaInit.ts';
import { plants } from './schema.ts';

export interface PlantRegistryEntry {
  id: string;
  nome: string;
  azienda: string;
  numeroStabilimento: number;
  sito?: string | null;
  endpoint?: string | null;
  plcIp?: string | null;
  topologyJson?: Record<string, any> | null;
  updatedAt?: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const PLANTS_REGISTRY_PATH = path.join(DATA_DIR, 'plants_registry.json');

export const SEEDED_CANONICAL_PLANTS: PlantRegistryEntry[] = [
  { id: 'barilla', nome: 'Barilla - Stabilimento Pedrignano', azienda: 'Barilla G. e R. Fratelli', numeroStabilimento: 1, sito: 'Pedrignano, Parma (PR)' },
  { id: 'barilla-novara', nome: 'Barilla - Stabilimento Novara', azienda: 'Barilla G. e R. Fratelli', numeroStabilimento: 2, sito: 'Novara, Piemonte (NO)' },
  { id: 'barilla-foggia', nome: 'Barilla - Stabilimento Foggia', azienda: 'Barilla G. e R. Fratelli', numeroStabilimento: 3, sito: 'Foggia, Puglia (FG)' },
  { id: 'nestle', nome: 'Nestlé - Stabilimento Assago', azienda: 'Nestlé Italiana', numeroStabilimento: 1, sito: 'Assago, Milano (MI)' },
  { id: 'nestle-benevento', nome: 'Nestlé - Stabilimento Benevento', azienda: 'Nestlé Italiana', numeroStabilimento: 2, sito: 'Benevento, Campania (BN)' },
  { id: 'nestle-perugia', nome: 'Nestlé - Stabilimento San Sisto (Perugia)', azienda: 'Nestlé Italiana', numeroStabilimento: 3, sito: 'San Sisto, Perugia (PG)' },
  { id: 'santanna', nome: "Acqua Sant'Anna - Stabilimento Vinadio", azienda: "Acqua Sant'Anna", numeroStabilimento: 1, sito: 'Vinadio, Cuneo (CN)' },
  { id: 'santanna-lanzo', nome: "Acqua Sant'Anna - Stabilimento Valli di Lanzo", azienda: "Acqua Sant'Anna", numeroStabilimento: 2, sito: 'Lanzo Torinese, Torino (TO)' },
  { id: 'ferrero-alba', nome: 'Ferrero - Stabilimento Alba', azienda: 'Ferrero S.p.A.', numeroStabilimento: 1, sito: 'Alba, Cuneo (CN)' },
  { id: 'ferrero-pozzuolo', nome: 'Ferrero - Stabilimento Pozzuolo Martesana', azienda: 'Ferrero S.p.A.', numeroStabilimento: 2, sito: 'Pozzuolo Martesana, Milano (MI)' },
  { id: 'granarolo-bologna', nome: 'Granarolo - Stabilimento Cadriano (Bologna)', azienda: 'Granarolo Group', numeroStabilimento: 1, sito: 'Cadriano di Granarolo, Bologna (BO)' },
  { id: 'granarolo-pasturana', nome: 'Granarolo - Stabilimento Pasturana', azienda: 'Granarolo Group', numeroStabilimento: 2, sito: 'Pasturana, Alessandria (AL)' },
  { id: 'local', nome: 'Hub Viano - Sede Centrale R&D', azienda: 'Elettric80 / SM.I.LE80', numeroStabilimento: 1, sito: 'Viano, Reggio Emilia (RE)' },
  { id: 'e80-bema-dolo', nome: 'Hub Bema - Centro Robotica Silkworm', azienda: 'Elettric80 / SM.I.LE80', numeroStabilimento: 2, sito: 'Dolo, Venezia (VE)' },
];

function sanitizePlantId(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
  return cleaned || `plant-${Date.now().toString().slice(-4)}`;
}

function normalizePlantEntry(raw: Partial<PlantRegistryEntry>): PlantRegistryEntry {
  const id = sanitizePlantId(raw.id || raw.nome || 'plant');
  const seedMatch = SEEDED_CANONICAL_PLANTS.find(s => s.id === id);
  return {
    id,
    nome: String(raw.nome || seedMatch?.nome || `Stabilimento ${id}`).slice(0, 160),
    azienda: String(raw.azienda || seedMatch?.azienda || 'Azienda Industriale').slice(0, 120),
    numeroStabilimento: Math.max(1, Math.floor(Number(raw.numeroStabilimento || seedMatch?.numeroStabilimento || 1))),
    sito: raw.sito !== undefined ? (raw.sito ? String(raw.sito).slice(0, 160) : null) : (seedMatch?.sito || null),
    endpoint: raw.endpoint ? String(raw.endpoint).slice(0, 240) : null,
    plcIp: raw.plcIp ? String(raw.plcIp).slice(0, 80) : null,
    topologyJson: raw.topologyJson && typeof raw.topologyJson === 'object' ? raw.topologyJson : null,
    updatedAt: new Date().toISOString(),
  };
}

function readPlantsDiskFile(): PlantRegistryEntry[] {
  const map = new Map<string, PlantRegistryEntry>();
  for (const s of SEEDED_CANONICAL_PLANTS) {
    map.set(s.id, { ...s });
  }
  try {
    if (fs.existsSync(PLANTS_REGISTRY_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(PLANTS_REGISTRY_PATH, 'utf-8'));
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item?.id) {
            const prev = map.get(item.id);
            map.set(item.id, {
              ...prev,
              ...normalizePlantEntry(item),
              topologyJson: item.topologyJson || prev?.topologyJson || null,
            });
          }
        }
      }
    }
  } catch {
    // fallback to seeded
  }
  return Array.from(map.values());
}

function writePlantsDiskFile(list: PlantRegistryEntry[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(PLANTS_REGISTRY_PATH, JSON.stringify(list, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Plants Registry Disk Warning]', err);
  }
}

export function listRegisteredPlantsFromDiskSync(): PlantRegistryEntry[] {
  return readPlantsDiskFile();
}

export async function listRegisteredPlants(): Promise<PlantRegistryEntry[]> {
  const diskList = readPlantsDiskFile();
  if (!isNeonDatabaseActive()) {
    return diskList;
  }

  try {
    await ensureDatabaseReady();
    const rows = await db.select().from(plants).orderBy(asc(plants.azienda), asc(plants.numeroStabilimento));
    const map = new Map<string, PlantRegistryEntry>();
    for (const d of diskList) {
      map.set(d.id, d);
    }
    for (const r of rows) {
      map.set(r.id, {
        id: r.id,
        nome: r.nome,
        azienda: r.azienda,
        numeroStabilimento: r.numeroStabilimento,
        sito: r.sito,
        endpoint: r.endpoint,
        plcIp: r.plcIp,
        topologyJson: r.topologyJson || map.get(r.id)?.topologyJson || null,
        updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : undefined,
      });
    }
    return Array.from(map.values());
  } catch (err) {
    console.warn('[Plants Registry SQL Fallback]', err);
    return diskList;
  }
}

export async function getRegisteredPlantById(rawPlantId: string): Promise<PlantRegistryEntry | null> {
  const cleanId = sanitizePlantId(rawPlantId);
  if (isNeonDatabaseActive()) {
    try {
      await ensureDatabaseReady();
      const rows = await db.select().from(plants).where(eq(plants.id, cleanId)).limit(1);
      if (rows[0]) {
        const r = rows[0];
        return {
          id: r.id,
          nome: r.nome,
          azienda: r.azienda,
          numeroStabilimento: r.numeroStabilimento,
          sito: r.sito,
          endpoint: r.endpoint,
          plcIp: r.plcIp,
          topologyJson: r.topologyJson || null,
          updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : undefined,
        };
      }
    } catch {
      // Fallback to disk
    }
  }
  const disk = readPlantsDiskFile();
  return disk.find(p => p.id === cleanId) || null;
}

export async function upsertRegisteredPlants(items: Array<Partial<PlantRegistryEntry>>): Promise<PlantRegistryEntry[]> {
  if (!Array.isArray(items) || items.length === 0) {
    return await listRegisteredPlants();
  }

  const normalized = items
    .filter(item => item && (item.id || item.nome))
    .map(normalizePlantEntry);

  const diskMap = new Map<string, PlantRegistryEntry>();
  for (const existing of readPlantsDiskFile()) {
    diskMap.set(existing.id, existing);
  }
  for (const entry of normalized) {
    const prev = diskMap.get(entry.id);
    diskMap.set(entry.id, {
      ...prev,
      ...entry,
      topologyJson: entry.topologyJson || prev?.topologyJson || null,
    });
  }
  writePlantsDiskFile(Array.from(diskMap.values()));

  if (isNeonDatabaseActive()) {
    try {
      await ensureDatabaseReady();
      for (const entry of normalized) {
        const mergedEntry = diskMap.get(entry.id) || entry;
        await db
          .insert(plants)
          .values({
            id: mergedEntry.id,
            nome: mergedEntry.nome,
            azienda: mergedEntry.azienda,
            numeroStabilimento: mergedEntry.numeroStabilimento,
            sito: mergedEntry.sito || null,
            endpoint: mergedEntry.endpoint || null,
            plcIp: mergedEntry.plcIp || null,
            topologyJson: mergedEntry.topologyJson || null,
          })
          .onConflictDoUpdate({
            target: plants.id,
            set: {
              nome: mergedEntry.nome,
              azienda: mergedEntry.azienda,
              numeroStabilimento: mergedEntry.numeroStabilimento,
              sito: mergedEntry.sito || null,
              endpoint: mergedEntry.endpoint || null,
              plcIp: mergedEntry.plcIp || null,
              ...(mergedEntry.topologyJson ? { topologyJson: mergedEntry.topologyJson } : {}),
              updatedAt: new Date(),
            },
          });
      }
    } catch (err) {
      console.warn('[Plants Registry SQL Upsert Warning]', err);
    }
  }

  return await listRegisteredPlants();
}
