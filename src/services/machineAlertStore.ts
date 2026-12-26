import { FactoryTenant } from '../types/quantum';
import {
  extractPlantMachineProfiles,
  PLANT_MACHINERY_NODES,
  PlantMachineProfile,
} from '../data/plantNodeCalculations';
import { UniversalCsvTemplateCode } from '../data/universalCsvTemplates';

export type MachineAlertSeverity = 'WARNING' | 'CRITICAL';
export type MachineAlertSource = 'DEMONE_5S' | 'CSV_MANUALE';
export type MachineAlertStatus = 'ATTIVO' | 'PRESO_IN_CARICO' | 'RISOLTO';

export interface MachineAlertEvent {
  id: string;
  timestamp: string;
  timestampIso: string;
  ultimo_rilevamento: string;
  ultimo_rilevamento_iso: string;
  occorrenze: number;
  machine_instance_id: string;
  machine_name: string;
  template_code: UniversalCsvTemplateCode | string;
  severity: MachineAlertSeverity;
  operational_state: string;
  alarm_code: string;
  alarm_description: string;
  parametro_anomalo: string;
  valore_rilevato: string | number;
  soglia_superata: string;
  azione_suggerita: string;
  sorgente: MachineAlertSource;
  stato_gestione: MachineAlertStatus;
}

export type IncomingMachineAlert = Omit<
  MachineAlertEvent,
  'id' | 'ultimo_rilevamento' | 'ultimo_rilevamento_iso' | 'occorrenze' | 'stato_gestione'
>;

export interface CrossFlowDepartmentStatus {
  calcId: number;
  nome: string;
  modulo: string;
  livello: 'NORMALE' | 'ATTENZIONE' | 'CRITICO';
  motivo?: string;
}

export interface CrossFlowMachineAlarm {
  machine_instance_id: string;
  machine_name: string;
  template_code: string;
  severity: MachineAlertSeverity;
  operational_state: string;
  alarm_code: string;
  parametro_anomalo: string;
  valore_rilevato: string | number;
}

export const MACHINE_ALERTS_STORAGE_PREFIX = 'joker_machine_alerts_';

export const PLC_CRITICAL_STATE_KEYWORDS = [
  'FAULT',
  'ALARM',
  'ALLARME',
  'ERROR',
  'ERRORE',
  'STOP',
  'BLOCCO',
  'EMERGENZA',
  'CRITICAL',
  'CRITICO',
] as const;

const BENIGN_ALARM_CODES = new Set([
  '',
  'OK',
  '0',
  '00',
  '000',
  'NONE',
  'NULL',
  'N/A',
  'N/D',
  'NA',
  'ND',
  '-',
  '--',
  'NO_ALARM',
  'NO_FAULT',
  'NESSUNO',
  'NORMALE',
  'RUN',
  'RUNNING',
  'IN_MARCIA',
]);

interface MetricThresholdRule {
  aliases: string[];
  label: string;
  unit: string;
  direction: 'gt' | 'lt';
  warnThreshold: number;
  critThreshold: number;
  minValid?: number;
  maxValid?: number;
  action: string;
}

export const MACHINE_METRIC_THRESHOLDS: MetricThresholdRule[] = [
  {
    aliases: ['temperatura_inverter_c', 'temp_inverter_c', 'inverter_temp_c'],
    label: 'temperatura_inverter_c',
    unit: '°C',
    direction: 'gt',
    warnThreshold: 65,
    critThreshold: 75,
    action: 'Verificare ventilazione quadro inverter, assorbimento motore e riduzione carico ciclo.',
  },
  {
    aliases: ['corrente_inverter_a', 'corrente_assorbita_a', 'corrente_motore_a'],
    label: 'corrente_inverter_a',
    unit: 'A',
    direction: 'gt',
    warnThreshold: 48,
    critThreshold: 56,
    action: 'Controllare sovraccarico meccanico, attriti cuscinetti e coppia richiesta dall’inverter.',
  },
  {
    aliases: [
      'vibrazione_cuscinetti_g',
      'vibrazione_g',
      'accelerazione_g',
      'vibrazione_cuscinetti_bema_g',
      'vibrazione_pompa_g',
    ],
    label: 'vibrazione_cuscinetti_g',
    unit: 'g',
    direction: 'gt',
    warnThreshold: 0.5,
    critThreshold: 0.7,
    action: 'Ispezionare cuscinetti/supporti rotanti e programmare equilibratura/sostituzione.',
  },
  {
    aliases: ['pressione_vuoto_bar', 'vuoto_pinza_bar', 'vacuum_bar'],
    label: 'pressione_vuoto_bar',
    unit: 'bar',
    direction: 'gt',
    warnThreshold: -0.65,
    critThreshold: -0.55,
    minValid: -2.0,
    maxValid: -0.01,
    action: 'Verificare tenuta ventose, eiettore vuoto e tubazioni pneumatiche della pinza.',
  },
  {
    aliases: [
      'livello_batteria_soc_pct',
      'soc_medio_flotta_pct',
      'stato_carica_medio_soc',
      'batteria_soc',
      'soc_pct',
    ],
    label: 'livello_batteria_soc_pct',
    unit: '%',
    direction: 'lt',
    warnThreshold: 25,
    critThreshold: 15,
    minValid: 0,
    maxValid: 100,
    action: 'Inviare immediatamente il veicolo LGV/AGV alla stazione di ricarica più vicina.',
  },
  {
    aliases: ['scan_time_ms', 'plc_scan_time_ms'],
    label: 'scan_time_ms',
    unit: 'ms',
    direction: 'gt',
    warnThreshold: 20,
    critThreshold: 25,
    action: 'Ottimizzare task ciclici PLC/IPC e diagnosticare jitter o colli di bottiglia sul fieldbus.',
  },
  {
    aliases: ['pressione_aria_bar', 'aria_compressa_bar', 'pressione_pneumatica_bar'],
    label: 'pressione_aria_bar',
    unit: 'bar',
    direction: 'gt',
    warnThreshold: 8.5,
    critThreshold: 9.5,
    action: 'Verificare regolatore di pressione di linea, valvola di sicurezza e compressore.',
  },
  {
    aliases: ['temp_statore_c'],
    label: 'temp_statore_c',
    unit: '°C',
    direction: 'gt',
    warnThreshold: 70,
    critThreshold: 82,
    action: 'Ridurre accelerazione mover e ispezionare raffreddamento bobine statore Smart Track.',
  },
  {
    aliases: ['temp_quadro_o_igbt_c', 'temp_igbt_c', 'temp_quadro_c'],
    label: 'temp_quadro_o_igbt_c',
    unit: '°C',
    direction: 'gt',
    warnThreshold: 55,
    critThreshold: 65,
    action: 'Pulire filtri ventilazione armadio elettrico e verificare condizionatore quadro PLC.',
  },
  {
    aliases: ['temp_testina_termica_c'],
    label: 'temp_testina_termica_c',
    unit: '°C',
    direction: 'gt',
    warnThreshold: 78,
    critThreshold: 85,
    action: 'Ridurre densità di stampa e lasciare raffreddare la testina termica etichettatrice.',
  },
  {
    aliases: ['errori_bus', 'fieldbus_errors'],
    label: 'errori_bus',
    unit: 'err',
    direction: 'gt',
    warnThreshold: 0,
    critThreshold: 3,
    action: 'Verificare cavi, connettori e diagnostica switch PROFINET/EtherCAT.',
  },
  {
    aliases: ['errore_inseguimento_um'],
    label: 'errore_inseguimento_um',
    unit: 'µm',
    direction: 'gt',
    warnThreshold: 50,
    critThreshold: 90,
    action: 'Ricalibrare encoder lineari e verificare interferenze magnetiche sui binari.',
  },
  {
    aliases: ['perdita_aria_nl_min'],
    label: 'perdita_aria_nl_min',
    unit: 'Nl/min',
    direction: 'gt',
    warnThreshold: 12,
    critThreshold: 25,
    action: 'Ispezionare raccordi pneumatici e valvole per eliminare trafilamenti d’aria.',
  },
];

// Mapping between template code and calculation IDs linked to that technology family
const TEMPLATE_TO_CALC_IDS: Record<string, number[]> = {
  TPL_01_ROBOTICA: [18, 27],
  TPL_02_VEICOLI_MOBILI: [16, 17, 19, 8, 9, 27],
  TPL_03_INTRALOGISTICA: [1, 2, 3, 6, 7, 8, 9, 10, 12, 13, 19, 27],
  TPL_04_FINE_LINEA: [14, 15, 21, 4, 27],
  TPL_05_SMART_TRACK: [22, 16, 19, 27],
  TPL_06_MACCHINE_OEM: [23, 14, 4, 19, 27],
  TPL_07_CONTROLLO_QUALITA: [20, 21, 4, 5, 27],
  TPL_08_FLUIDI_PROCESSO: [24, 14, 4, 27],
  TPL_09_STRUMENTAZIONE: [25, 4, 27],
  TPL_10_CONTROLLO_SW: [26, 5, 9, 27],
};

function getStorageKey(tenantId: string): string {
  return `${MACHINE_ALERTS_STORAGE_PREFIX}${tenantId || 'default'}`;
}

function nowTimeIt(): string {
  return new Date().toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function isCriticalOperationalState(rawState: unknown): boolean {
  if (!rawState) return false;
  const upper = String(rawState).trim().toUpperCase();
  if (!upper) return false;
  return PLC_CRITICAL_STATE_KEYWORDS.some(kw => upper.includes(kw));
}

function isNonOkAlarmCode(rawCode: unknown): boolean {
  if (rawCode === undefined || rawCode === null) return false;
  const upper = String(rawCode).trim().toUpperCase();
  return !BENIGN_ALARM_CODES.has(upper);
}

function parseNum(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const cleaned = v.trim().replace(',', '.');
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function buildDedupeKey(alert: {
  machine_instance_id: string;
  parametro_anomalo: string;
  alarm_code: string;
  sorgente: MachineAlertSource;
}): string {
  return [
    String(alert.machine_instance_id || 'UNKNOWN').trim().toUpperCase(),
    String(alert.parametro_anomalo || '').trim().toLowerCase(),
    String(alert.alarm_code || 'OK').trim().toUpperCase(),
    alert.sorgente,
  ].join('::');
}

function findMatchingProfile(
  profiles: PlantMachineProfile[],
  rawId?: string,
  rawEnc?: string,
  rawName?: string
): PlantMachineProfile | undefined {
  const idLower = String(rawId || '').trim().toLowerCase();
  const encLower = String(rawEnc || '').trim().toLowerCase();
  const nameLower = String(rawName || '').trim().toLowerCase();
  return profiles.find(
    p =>
      (idLower && p.id.toLowerCase() === idLower) ||
      (idLower && p.nome.toLowerCase().includes(idLower)) ||
      (encLower && p.encyclopediaId?.toLowerCase() === encLower) ||
      (nameLower && p.nome.toLowerCase().includes(nameLower))
  );
}

function severityRank(s: MachineAlertSeverity): number {
  return s === 'CRITICAL' ? 2 : 1;
}

function statusRank(s: MachineAlertStatus): number {
  if (s === 'ATTIVO') return 3;
  if (s === 'PRESO_IN_CARICO') return 2;
  return 1;
}

export function sortMachineAlerts(alerts: MachineAlertEvent[]): MachineAlertEvent[] {
  return [...alerts].sort((a, b) => {
    const stDiff = statusRank(b.stato_gestione) - statusRank(a.stato_gestione);
    if (stDiff !== 0) return stDiff;
    const sevDiff = severityRank(b.severity) - severityRank(a.severity);
    if (sevDiff !== 0) return sevDiff;
    const ta = Date.parse(a.ultimo_rilevamento_iso || a.timestampIso || '') || 0;
    const tb = Date.parse(b.ultimo_rilevamento_iso || b.timestampIso || '') || 0;
    return tb - ta;
  });
}

export function getMachineAlerts(tenantId: string): MachineAlertEvent[] {
  if (!tenantId) return [];
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(getStorageKey(tenantId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? sortMachineAlerts(parsed) : [];
  } catch {
    return [];
  }
}

export function saveMachineAlerts(tenantId: string, alerts: MachineAlertEvent[]): void {
  if (!tenantId) return;
  try {
    if (typeof localStorage !== 'undefined') {
      const trimmed = sortMachineAlerts(alerts).slice(0, 250);
      localStorage.setItem(getStorageKey(tenantId), JSON.stringify(trimmed));
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('machine-alerts-updated', { detail: { tenantId } }));
    }
  } catch {
    // Ignore quota or non-browser errors
  }
}

export function mergeMachineAlerts(
  existing: MachineAlertEvent[],
  incoming: IncomingMachineAlert[],
  dedupeWindowMs: number = 6 * 60 * 60 * 1000
): MachineAlertEvent[] {
  const next = [...existing];
  const nowMs = Date.now();

  for (const item of incoming) {
    const key = buildDedupeKey(item);
    const matchIdx = next.findIndex(prev => {
      if (prev.stato_gestione === 'RISOLTO') {
        const resolvedAge = nowMs - (Date.parse(prev.ultimo_rilevamento_iso || prev.timestampIso) || 0);
        // Only reopen a brand new event if previously resolved
        return resolvedAge < 0;
      }
      if (buildDedupeKey(prev) !== key) return false;
      const prevMs = Date.parse(prev.ultimo_rilevamento_iso || prev.timestampIso) || 0;
      return !prevMs || nowMs - prevMs <= dedupeWindowMs;
    });

    if (matchIdx >= 0) {
      const prev = next[matchIdx];
      next[matchIdx] = {
        ...prev,
        ultimo_rilevamento: item.timestamp,
        ultimo_rilevamento_iso: item.timestampIso,
        occorrenze: (prev.occorrenze || 1) + 1,
        valore_rilevato: item.valore_rilevato,
        severity:
          severityRank(item.severity) >= severityRank(prev.severity) ? item.severity : prev.severity,
        operational_state: item.operational_state || prev.operational_state,
        alarm_description: item.alarm_description || prev.alarm_description,
        soglia_superata: item.soglia_superata || prev.soglia_superata,
        azione_suggerita: item.azione_suggerita || prev.azione_suggerita,
      };
    } else {
      const safeId = `malert_${String(item.machine_instance_id).replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      next.push({
        ...item,
        id: safeId,
        ultimo_rilevamento: item.timestamp,
        ultimo_rilevamento_iso: item.timestampIso,
        occorrenze: 1,
        stato_gestione: 'ATTIVO',
      });
    }
  }

  return sortMachineAlerts(next);
}

export function upsertMachineAlerts(
  tenantId: string,
  incoming: IncomingMachineAlert[]
): MachineAlertEvent[] {
  if (!tenantId || incoming.length === 0) return getMachineAlerts(tenantId);
  const current = getMachineAlerts(tenantId);
  const merged = mergeMachineAlerts(current, incoming);
  saveMachineAlerts(tenantId, merged);
  return merged;
}

export function updateMachineAlertStatus(
  tenantId: string,
  alertId: string,
  newStatus: MachineAlertStatus
): MachineAlertEvent[] {
  const current = getMachineAlerts(tenantId);
  const updated = current.map(a =>
    a.id === alertId
      ? {
          ...a,
          stato_gestione: newStatus,
          ultimo_rilevamento: nowTimeIt(),
          ultimo_rilevamento_iso: new Date().toISOString(),
        }
      : a
  );
  saveMachineAlerts(tenantId, updated);
  return updated;
}

export function clearResolvedMachineAlerts(tenantId: string): MachineAlertEvent[] {
  const current = getMachineAlerts(tenantId);
  const kept = current.filter(a => a.stato_gestione !== 'RISOLTO');
  saveMachineAlerts(tenantId, kept);
  return kept;
}

/**
 * Evaluates a single machine bucket (metrics, operationalState, alarmCode, alarmDescription)
 * and emits all triggered IncomingMachineAlert events.
 */
export function evaluateMachineBucketAlerts(params: {
  machineKey: string;
  bucket: Record<string, any>;
  source: MachineAlertSource;
  profiles: PlantMachineProfile[];
  timestamp?: string;
  timestampIso?: string;
}): IncomingMachineAlert[] {
  const { machineKey, bucket, source, profiles } = params;
  if (!bucket || typeof bucket !== 'object') return [];

  const iso = params.timestampIso || new Date().toISOString();
  const timeFmt = params.timestamp || nowTimeIt();

  const rawId = String(bucket.machineInstanceId || bucket.machine_instance_id || machineKey || 'NODO_PLC');
  const rawEnc = bucket.encyclopediaId || bucket.encyclopedia_id;
  const rawName = bucket.machineName || bucket.nome || bucket.machine_name;
  const profile = findMatchingProfile(profiles, rawId, rawEnc, rawName);

  const machine_instance_id = profile?.id || rawId;
  const machine_name = String(rawName || profile?.nome || rawId);
  const template_code = String(
    bucket.templateCode || bucket.template_code || profile?.templateCode || 'TPL_04_FINE_LINEA'
  );

  const metrics: Record<string, any> =
    bucket.metrics && typeof bucket.metrics === 'object' ? { ...bucket.metrics } : { ...bucket };

  const operationalState = String(
    bucket.operationalState ||
      bucket.operational_state ||
      metrics.operational_state ||
      metrics.stato_operativo ||
      metrics.stato ||
      profile?.telemetria?.stato ||
      'IN_MARCIA'
  )
    .trim()
    .toUpperCase();

  const alarmCodeRaw =
    bucket.alarmCode ??
    bucket.alarm_code ??
    bucket.faultcode ??
    metrics.alarm_code ??
    metrics.faultcode ??
    metrics.codice_errore_plc ??
    metrics.codice_allarme;
  const alarmCode = alarmCodeRaw !== undefined && alarmCodeRaw !== null ? String(alarmCodeRaw).trim() : '';

  const alarmDescription = String(
    bucket.alarmDescription ||
      bucket.alarm_description ||
      metrics.alarm_description ||
      metrics.evento_o_allarme ||
      metrics.descrizione_allarme ||
      metrics.note ||
      ''
  ).trim();

  const alerts: IncomingMachineAlert[] = [];

  // 1. Critical PLC operational state
  if (isCriticalOperationalState(operationalState)) {
    const code = isNonOkAlarmCode(alarmCode) ? alarmCode : `STATE_${operationalState}`;
    alerts.push({
      timestamp: timeFmt,
      timestampIso: iso,
      machine_instance_id,
      machine_name,
      template_code,
      severity: 'CRITICAL',
      operational_state: operationalState,
      alarm_code: code,
      alarm_description:
        alarmDescription || `Macchinario in stato critico PLC: ${operationalState}`,
      parametro_anomalo: 'operational_state',
      valore_rilevato: operationalState,
      soglia_superata: 'Atteso: IN_MARCIA / OK',
      azione_suggerita: `Verificare immediatamente il quadro PLC di ${machine_name} (${code}) e ripristinare la sicurezza prima del riavvio.`,
      sorgente: source,
    });
  } else if (isNonOkAlarmCode(alarmCode)) {
    // 2. Non-OK PLC alarm code even if state not marked FAULT
    alerts.push({
      timestamp: timeFmt,
      timestampIso: iso,
      machine_instance_id,
      machine_name,
      template_code,
      severity: 'CRITICAL',
      operational_state: operationalState || 'ALLARME',
      alarm_code: alarmCode,
      alarm_description:
        alarmDescription || `Codice errore PLC rilevato: ${alarmCode}`,
      parametro_anomalo: 'alarm_code',
      valore_rilevato: alarmCode,
      soglia_superata: 'Atteso: OK / 0 / NONE',
      azione_suggerita: `Consultare la diagnostica errori OEM per il codice ${alarmCode} sul nodo ${machine_instance_id}.`,
      sorgente: source,
    });
  }

  // 3. Numeric metric threshold breaches
  const seenLabels = new Set<string>();
  for (const rule of MACHINE_METRIC_THRESHOLDS) {
    if (seenLabels.has(rule.label)) continue;
    let matchedValue: number | null = null;
    for (const alias of rule.aliases) {
      if (metrics[alias] !== undefined) {
        const parsed = parseNum(metrics[alias]);
        if (parsed !== null) {
          matchedValue = parsed;
          break;
        }
      }
    }
    if (matchedValue === null) continue;
    if (rule.minValid !== undefined && matchedValue < rule.minValid) continue;
    if (rule.maxValid !== undefined && matchedValue > rule.maxValid) continue;

    let severity: MachineAlertSeverity | null = null;
    let thresholdText = '';

    if (rule.direction === 'gt') {
      if (matchedValue > rule.critThreshold) {
        severity = 'CRITICAL';
        thresholdText = `> ${rule.critThreshold} ${rule.unit} (critico)`;
      } else if (matchedValue > rule.warnThreshold) {
        severity = 'WARNING';
        thresholdText = `> ${rule.warnThreshold} ${rule.unit}`;
      }
    } else {
      if (matchedValue < rule.critThreshold) {
        severity = 'CRITICAL';
        thresholdText = `< ${rule.critThreshold} ${rule.unit} (critico)`;
      } else if (matchedValue < rule.warnThreshold) {
        severity = 'WARNING';
        thresholdText = `< ${rule.warnThreshold} ${rule.unit}`;
      }
    }

    if (severity) {
      seenLabels.add(rule.label);
      alerts.push({
        timestamp: timeFmt,
        timestampIso: iso,
        machine_instance_id,
        machine_name,
        template_code,
        severity,
        operational_state: operationalState || (severity === 'CRITICAL' ? 'ALLARME' : 'ATTENZIONE'),
        alarm_code: isNonOkAlarmCode(alarmCode)
          ? alarmCode
          : `THR_${rule.label.toUpperCase()}`,
        alarm_description:
          alarmDescription ||
          `${rule.label} fuori soglia: ${matchedValue} ${rule.unit} (${thresholdText})`,
        parametro_anomalo: rule.label,
        valore_rilevato: `${matchedValue} ${rule.unit}`,
        soglia_superata: thresholdText,
        azione_suggerita: rule.action,
        sorgente: source,
      });
    }
  }

  return alerts;
}

/**
 * Extracts MachineAlertEvent candidates from a map of per-machine buckets
 * (used by both CSV upload modal and daemon overrides).
 */
export function extractMachineAlertsFromBuckets(
  buckets: Record<string, any> | null | undefined,
  tenant: FactoryTenant,
  source: MachineAlertSource,
  timestampIso?: string
): IncomingMachineAlert[] {
  if (!buckets || typeof buckets !== 'object') return [];
  const profiles = extractPlantMachineProfiles(tenant);
  const iso = timestampIso || new Date().toISOString();
  const timeFmt = nowTimeIt();
  const collected: IncomingMachineAlert[] = [];

  for (const [mKey, bucket] of Object.entries(buckets)) {
    if (!bucket || typeof bucket !== 'object') continue;
    collected.push(
      ...evaluateMachineBucketAlerts({
        machineKey: mKey,
        bucket: bucket as Record<string, any>,
        source,
        profiles,
        timestamp: timeFmt,
        timestampIso: iso,
      })
    );
  }

  return collected;
}

/**
 * Extracts MachineAlertEvent candidates from a live daemon packet's `alertedParams`
 * and top-level `operational_state`/`alarm_code`.
 */
export function extractMachineAlertsFromDaemonPacket(
  packet: Record<string, any> | null | undefined,
  tenant: FactoryTenant,
  machineOverrides?: Record<string, any> | null
): IncomingMachineAlert[] {
  const profiles = extractPlantMachineProfiles(tenant);
  const iso = String(packet?.timestampIso || new Date().toISOString());
  const timeFmt = nowTimeIt();
  const collected: IncomingMachineAlert[] = [];

  // 1. Inspect machine-level buckets first (richest per-node metadata)
  if (machineOverrides && typeof machineOverrides === 'object') {
    collected.push(
      ...extractMachineAlertsFromBuckets(machineOverrides, tenant, 'DEMONE_5S', iso)
    );
  }

  // 2. Inspect daemon packet `alertedParams`
  const alerted = packet?.alertedParams;
  if (alerted && typeof alerted === 'object') {
    for (const [paramKey, details] of Object.entries(alerted)) {
      const detObj = details && typeof details === 'object' ? (details as Record<string, any>) : {};
      const rawMachine = String(
        detObj.machine_instance_id ||
          detObj.machineId ||
          detObj.macchina ||
          packet?.machineInstanceId ||
          packet?.machine_instance_id ||
          ''
      ).trim();

      const profile = findMatchingProfile(profiles, rawMachine, packet?.encyclopediaId);
      const machine_instance_id =
        profile?.id ||
        rawMachine ||
        (paramKey.toLowerCase().includes('bema') || paramKey.toLowerCase().includes('vib')
          ? profiles.find(p => p.associatedNodeKey === 'BEMA_FASCIATORE')?.id
          : paramKey.toLowerCase().includes('soc') || paramKey.toLowerCase().includes('batt')
            ? profiles.find(p => p.associatedNodeKey === 'FLOTTA_LGV')?.id
            : profiles[0]?.id) ||
        'GATEWAY_IMPIANTO';

      const matchedProfile = profile || profiles.find(p => p.id === machine_instance_id);
      const val =
        detObj.value ??
        detObj.valore ??
        detObj.current ??
        (typeof details === 'number' || typeof details === 'string' ? details : 'FUORI_SOGLIA');
      const threshold =
        detObj.threshold ?? detObj.soglia ?? detObj.limit ?? 'Soglia policy 5s superata';
      const sev: MachineAlertSeverity =
        String(detObj.severity || '').toUpperCase().includes('CRIT') ||
        String(paramKey).toLowerCase().includes('plc') ||
        String(paramKey).toLowerCase().includes('fault') ||
        String(paramKey).toLowerCase().includes('alarm')
          ? 'CRITICAL'
          : 'WARNING';
      const alarmCode = String(
        detObj.alarm_code || detObj.code || packet?.alarm_code || `DAEMON_${paramKey.toUpperCase()}`
      );
      const desc = String(
        detObj.message || detObj.reason || `Allerta selettiva 5s su ${paramKey}: ${val}`
      );

      collected.push({
        timestamp: timeFmt,
        timestampIso: iso,
        machine_instance_id,
        machine_name: matchedProfile?.nome || machine_instance_id,
        template_code: matchedProfile?.templateCode || String(packet?.templateCode || 'TPL_04_FINE_LINEA'),
        severity: sev,
        operational_state: String(
          detObj.operational_state || packet?.operational_state || (sev === 'CRITICAL' ? 'ALARM' : 'ATTENZIONE')
        ).toUpperCase(),
        alarm_code: alarmCode,
        alarm_description: desc,
        parametro_anomalo: paramKey,
        valore_rilevato: typeof val === 'number' || typeof val === 'string' ? val : JSON.stringify(val),
        soglia_superata: String(threshold),
        azione_suggerita: `Verificare il parametro ${paramKey} sul nodo ${machine_instance_id} (rilevato dal demone locale 5s).`,
        sorgente: 'DEMONE_5S',
      });
    }
  }

  return collected;
}

/**
 * Returns active (non-RISOLTO) MachineAlertEvent entries linked to a specific calculation (#1–#27).
 */
export function getAlertsForCalculation(
  calcId: number,
  tenant: FactoryTenant | undefined,
  alerts?: MachineAlertEvent[]
): MachineAlertEvent[] {
  const sourceAlerts = alerts ?? (tenant?.id ? getMachineAlerts(tenant.id) : []);
  const active = sourceAlerts.filter(a => a.stato_gestione !== 'RISOLTO');
  if (active.length === 0) return [];

  // #27 aggregates plant-wide cross-flow alarms
  if (calcId === 27) {
    return sortMachineAlerts(active);
  }

  const profiles = tenant ? extractPlantMachineProfiles(tenant) : [];

  return sortMachineAlerts(
    active.filter(alert => {
      // Check template_code mapping first
      const mappedByTemplate = TEMPLATE_TO_CALC_IDS[String(alert.template_code || '').toUpperCase()];
      if (mappedByTemplate && mappedByTemplate.includes(calcId)) {
        return true;
      }

      // Check machine node key mapping from PLANT_MACHINERY_NODES
      const profile = findMatchingProfile(profiles, alert.machine_instance_id, undefined, alert.machine_name);
      if (profile) {
        const nodeDef = PLANT_MACHINERY_NODES.find(n => n.key === profile.associatedNodeKey);
        if (nodeDef && nodeDef.calcIds.includes(calcId)) {
          return true;
        }
      }

      // Specific metric fallback mapping
      const param = alert.parametro_anomalo.toLowerCase();
      if (calcId === 14 && (param.includes('vibraz') || param.includes('rpm'))) return true;
      if (calcId === 16 && (param.includes('lgv') || param.includes('agv') || param.includes('velocit'))) return true;
      if (calcId === 17 && (param.includes('batteria') || param.includes('soc'))) return true;
      if (calcId === 18 && (param.includes('vuoto') || param.includes('pinza') || param.includes('coppia'))) return true;
      if (calcId === 19 && (param.includes('corrente_inverter') || param.includes('potenza') || param.includes('temperatura_inverter'))) return true;
      if (calcId === 24 && param.includes('pressione_aria')) return true;
      if (calcId === 26 && (param.includes('scan_time') || param.includes('errori_bus') || param.includes('quadro'))) return true;

      return false;
    })
  );
}

/**
 * Counts active (non-RISOLTO) machine alerts for badge display.
 */
export function countActiveMachineAlerts(tenantId: string): number {
  return getMachineAlerts(tenantId).filter(a => a.stato_gestione !== 'RISOLTO').length;
}

/**
 * Builds the cross-department alert context passed into calculation #27 (Quantum Cross-Flow Optimizer).
 */
export function buildCrossFlowAlertContext(
  deptStatuses: CrossFlowDepartmentStatus[],
  allActiveAlerts: MachineAlertEvent[]
): {
  stato_reparti: CrossFlowDepartmentStatus[];
  macchine_in_allarme: CrossFlowMachineAlarm[];
} {
  const uniqueMachines = new Map<string, CrossFlowMachineAlarm>();
  for (const a of allActiveAlerts) {
    if (a.stato_gestione === 'RISOLTO') continue;
    const prev = uniqueMachines.get(a.machine_instance_id);
    if (!prev || severityRank(a.severity) > severityRank(prev.severity)) {
      uniqueMachines.set(a.machine_instance_id, {
        machine_instance_id: a.machine_instance_id,
        machine_name: a.machine_name,
        template_code: String(a.template_code),
        severity: a.severity,
        operational_state: a.operational_state,
        alarm_code: a.alarm_code,
        parametro_anomalo: a.parametro_anomalo,
        valore_rilevato: a.valore_rilevato,
      });
    }
  }
  return {
    stato_reparti: deptStatuses,
    macchine_in_allarme: Array.from(uniqueMachines.values()),
  };
}
