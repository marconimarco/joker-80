export const LOCAL_CHECK_INTERVAL_SEC = 5 as const;
export const MIN_NORMAL_SUMMARY_MINUTES = 20 as const;
export const ALLOWED_SUMMARY_PRESETS_MIN = [20, 30, 45, 60] as const;

export type PacketType = 'ALERT_5S' | 'SUMMARY_20M' | 'WEEKLY_SYNTHETIC' | 'SNAPSHOT';

export interface CustomParamRule {
  key: string;
  label: string;
  machineKey?: string;
  unit?: string;
  enabled: boolean;
  deltaPct: number;
  maxAbsolute?: number;
}

export interface DaemonAlertRulesConfig {
  vibrations: {
    enabled: boolean;
    deltaPct: number;
    maxAbsoluteG: number;
  };
  temperatures: {
    enabled: boolean;
    deltaPct: number;
    maxAbsoluteC: number;
  };
  powerCurrent: {
    enabled: boolean;
    deltaPct: number;
    maxAbsoluteKw: number;
    maxAbsoluteA: number;
  };
  plcErrors: {
    enabled: boolean;
    immediateBypassAntiNoise: boolean;
  };
  customParams: CustomParamRule[];
}

export interface WeeklyReportScheduleConfig {
  enabled: boolean;
  dayOfWeek: 0; // 0 = Domenica
  hourUtc: number; // default 22 (domenica notte)
  recipientsByPlant: Record<string, string[]>;
}

export interface TelemetryDaemonPolicyConfig {
  localCheckIntervalSec: 5;
  normalSummaryIntervalMinutes: number;
  intervalValue: number;
  intervalUnit: 'minutes' | 'hours';
  intervalSeconds: number;
  antiNoiseConsecutiveReadings: number;
  alertRules: DaemonAlertRulesConfig;
  weeklyReport: WeeklyReportScheduleConfig;
  updatedAt: string;
  updatedBy: string;
  activePlant: string;
  description: string;
}

export const MACHINE_CUSTOM_PARAM_CATALOG: CustomParamRule[] = [
  {
    key: 'velocitaRotazioneRpm',
    label: 'Velocità Rotazione Braccio BEMA (RPM)',
    machineKey: 'BEMA_FASCIATORE',
    unit: 'RPM',
    enabled: true,
    deltaPct: 20,
    maxAbsolute: 60,
  },
  {
    key: 'tensioneFilmPreStiroPct',
    label: 'Pre-Stiro / Tensione Film BEMA (%)',
    machineKey: 'BEMA_FASCIATORE',
    unit: '%',
    enabled: true,
    deltaPct: 20,
    maxAbsolute: 340,
  },
  {
    key: 'pressioneAriaBar',
    label: 'Pressione Aria Compressa Linea (bar)',
    machineKey: 'BEMA_FASCIATORE',
    unit: 'bar',
    enabled: false,
    deltaPct: 20,
    maxAbsolute: 8.5,
  },
  {
    key: 'pressioneVuotoBar',
    label: 'Pressione Vuoto Ventose Robot (bar)',
    machineKey: 'ISOLA_ROBOT',
    unit: 'bar',
    enabled: false,
    deltaPct: 20,
    maxAbsolute: -0.65,
  },
  {
    key: 'palletOra',
    label: 'Throughput Produzione (Pallet/Ora)',
    machineKey: 'BEMA_FASCIATORE',
    unit: 'plt/h',
    enabled: false,
    deltaPct: 25,
  },
  {
    key: 'batteriaSoC',
    label: 'Livello Batteria Flotta LGV SoC (%)',
    machineKey: 'FLOTTA_LGV',
    unit: '%',
    enabled: false,
    deltaPct: 20,
    maxAbsolute: 25,
  },
  {
    key: 'ritardoMinuti',
    label: 'Ritardo Accodamento Baie Inbound/Outbound (min)',
    machineKey: 'BAIE_INBOUND_OUTBOUND',
    unit: 'min',
    enabled: false,
    deltaPct: 30,
    maxAbsolute: 30,
  },
  {
    key: 'forzaDeformazionePattiniN',
    label: 'Forza Deformazione Pattini Woodpecker (N)',
    machineKey: 'WOODPECKER',
    unit: 'N',
    enabled: false,
    deltaPct: 20,
    maxAbsolute: 2600,
  },
  {
    key: 'umiditaLegnoPct',
    label: 'Umidità Pallet Woodpecker (%)',
    machineKey: 'WOODPECKER',
    unit: '%',
    enabled: false,
    deltaPct: 20,
    maxAbsolute: 17.5,
  },
];

export function createDefaultTelemetryPolicyConfig(): TelemetryDaemonPolicyConfig {
  return {
    localCheckIntervalSec: 5,
    normalSummaryIntervalMinutes: 20,
    intervalValue: 20,
    intervalUnit: 'minutes',
    intervalSeconds: 20 * 60,
    antiNoiseConsecutiveReadings: 2,
    alertRules: {
      vibrations: {
        enabled: true,
        deltaPct: 20,
        maxAbsoluteG: 0.5,
      },
      temperatures: {
        enabled: true,
        deltaPct: 15,
        maxAbsoluteC: 65,
      },
      powerCurrent: {
        enabled: true,
        deltaPct: 25,
        maxAbsoluteKw: 120,
        maxAbsoluteA: 48,
      },
      plcErrors: {
        enabled: true,
        immediateBypassAntiNoise: true,
      },
      customParams: MACHINE_CUSTOM_PARAM_CATALOG.map(p => ({ ...p })),
    },
    weeklyReport: {
      enabled: true,
      dayOfWeek: 0,
      hourUtc: 22,
      recipientsByPlant: {},
    },
    updatedAt: new Date().toISOString(),
    updatedBy: 'Amministratore (Admin)',
    activePlant: 'Barilla - Stabilimento Pedrignano',
    description:
      'Controllo locale fisso ogni 5s (nessun invio se normale); invio selettivo immediato su anomalia; riepilogo periodico minimo 20 minuti',
  };
}

export function sanitizeEmailList(raw: unknown): string[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(/[;,\s]+/)
      : [];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const unique = new Set<string>();
  for (const item of list) {
    const cleaned = String(item || '').trim().toLowerCase();
    if (emailRegex.test(cleaned)) {
      unique.add(cleaned);
    }
  }
  return Array.from(unique);
}

export function normalizePolicyConfig(
  raw: any,
  current?: TelemetryDaemonPolicyConfig
): { config: TelemetryDaemonPolicyConfig; error?: string } {
  const base = current || createDefaultTelemetryPolicyConfig();

  // Enforce strict minimum of 20 minutes for normal periodic summary
  let summaryMinutes = base.normalSummaryIntervalMinutes;
  if (raw && raw.normalSummaryIntervalMinutes !== undefined) {
    const parsedMin = Math.floor(Number(raw.normalSummaryIntervalMinutes));
    if (!Number.isFinite(parsedMin) || parsedMin < MIN_NORMAL_SUMMARY_MINUTES) {
      return {
        config: base,
        error: `Intervallo minimo obbligatorio non rispettato: in condizioni normali l'invio riepilogativo deve essere almeno di ${MIN_NORMAL_SUMMARY_MINUTES} minuti.`,
      };
    }
    summaryMinutes = Math.min(10080, parsedMin);
  } else if (raw && (raw.intervalValue !== undefined || raw.intervalUnit !== undefined)) {
    const val = Math.floor(Number(raw.intervalValue ?? 20));
    const unit = raw.intervalUnit === 'hours' ? 'hours' : 'minutes';
    const computedMin = unit === 'hours' ? val * 60 : val;
    if (!Number.isFinite(computedMin) || computedMin < MIN_NORMAL_SUMMARY_MINUTES) {
      return {
        config: base,
        error: `Intervallo minimo obbligatorio non rispettato: impostare almeno ${MIN_NORMAL_SUMMARY_MINUTES} minuti.`,
      };
    }
    summaryMinutes = Math.min(10080, computedMin);
  }

  const antiNoiseRaw = raw?.antiNoiseConsecutiveReadings ?? base.antiNoiseConsecutiveReadings;
  const antiNoise = Math.max(1, Math.min(10, Math.floor(Number(antiNoiseRaw) || 2)));

  const incomingRules = raw?.alertRules || {};
  const clampPct = (v: unknown, def: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return def;
    return Math.max(1, Math.min(500, Math.round(n * 10) / 10));
  };
  const clampNum = (v: unknown, def: number, min: number, max: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return def;
    return Math.max(min, Math.min(max, n));
  };

  const incomingCustom = Array.isArray(incomingRules.customParams)
    ? incomingRules.customParams
    : base.alertRules.customParams;

  const customParams: CustomParamRule[] = [];
  const seenKeys = new Set<string>();
  for (const item of incomingCustom) {
    if (!item || typeof item !== 'object') continue;
    const key = String(item.key || '').trim().replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 64);
    if (!key || seenKeys.has(key)) continue;
    seenKeys.add(key);
    customParams.push({
      key,
      label: String(item.label || key).trim().slice(0, 100),
      machineKey: item.machineKey ? String(item.machineKey).slice(0, 48) : undefined,
      unit: item.unit ? String(item.unit).slice(0, 16) : undefined,
      enabled: Boolean(item.enabled),
      deltaPct: clampPct(item.deltaPct, 20),
      maxAbsolute:
        item.maxAbsolute !== undefined && item.maxAbsolute !== null && item.maxAbsolute !== ''
          ? clampNum(item.maxAbsolute, 0, -100000, 1000000)
          : undefined,
    });
  }

  const incomingWeekly = raw?.weeklyReport || {};
  const recipientsByPlant: Record<string, string[]> = {
    ...(base.weeklyReport?.recipientsByPlant || {}),
  };
  if (incomingWeekly.recipientsByPlant && typeof incomingWeekly.recipientsByPlant === 'object') {
    for (const [plantId, emails] of Object.entries(incomingWeekly.recipientsByPlant)) {
      const cleanPlant = String(plantId || '').trim().slice(0, 64);
      if (cleanPlant) {
        recipientsByPlant[cleanPlant] = sanitizeEmailList(emails);
      }
    }
  }

  const unit: 'minutes' | 'hours' =
    summaryMinutes >= 60 && summaryMinutes % 60 === 0 && raw?.intervalUnit === 'hours'
      ? 'hours'
      : 'minutes';
  const intervalValue = unit === 'hours' ? summaryMinutes / 60 : summaryMinutes;

  const updated: TelemetryDaemonPolicyConfig = {
    localCheckIntervalSec: 5, // IMMUTABLE
    normalSummaryIntervalMinutes: summaryMinutes,
    intervalValue,
    intervalUnit: unit,
    intervalSeconds: summaryMinutes * 60,
    antiNoiseConsecutiveReadings: antiNoise,
    alertRules: {
      vibrations: {
        enabled:
          incomingRules.vibrations?.enabled !== undefined
            ? Boolean(incomingRules.vibrations.enabled)
            : base.alertRules.vibrations.enabled,
        deltaPct: clampPct(incomingRules.vibrations?.deltaPct, base.alertRules.vibrations.deltaPct),
        maxAbsoluteG: clampNum(
          incomingRules.vibrations?.maxAbsoluteG,
          base.alertRules.vibrations.maxAbsoluteG,
          0.05,
          20
        ),
      },
      temperatures: {
        enabled:
          incomingRules.temperatures?.enabled !== undefined
            ? Boolean(incomingRules.temperatures.enabled)
            : base.alertRules.temperatures.enabled,
        deltaPct: clampPct(incomingRules.temperatures?.deltaPct, base.alertRules.temperatures.deltaPct),
        maxAbsoluteC: clampNum(
          incomingRules.temperatures?.maxAbsoluteC,
          base.alertRules.temperatures.maxAbsoluteC,
          10,
          350
        ),
      },
      powerCurrent: {
        enabled:
          incomingRules.powerCurrent?.enabled !== undefined
            ? Boolean(incomingRules.powerCurrent.enabled)
            : base.alertRules.powerCurrent.enabled,
        deltaPct: clampPct(incomingRules.powerCurrent?.deltaPct, base.alertRules.powerCurrent.deltaPct),
        maxAbsoluteKw: clampNum(
          incomingRules.powerCurrent?.maxAbsoluteKw,
          base.alertRules.powerCurrent.maxAbsoluteKw,
          1,
          10000
        ),
        maxAbsoluteA: clampNum(
          incomingRules.powerCurrent?.maxAbsoluteA,
          base.alertRules.powerCurrent.maxAbsoluteA,
          1,
          5000
        ),
      },
      plcErrors: {
        enabled:
          incomingRules.plcErrors?.enabled !== undefined
            ? Boolean(incomingRules.plcErrors.enabled)
            : base.alertRules.plcErrors.enabled,
        immediateBypassAntiNoise:
          incomingRules.plcErrors?.immediateBypassAntiNoise !== undefined
            ? Boolean(incomingRules.plcErrors.immediateBypassAntiNoise)
            : base.alertRules.plcErrors.immediateBypassAntiNoise,
      },
      customParams,
    },
    weeklyReport: {
      enabled:
        incomingWeekly.enabled !== undefined
          ? Boolean(incomingWeekly.enabled)
          : base.weeklyReport.enabled,
      dayOfWeek: 0,
      hourUtc: Math.max(0, Math.min(23, Math.floor(Number(incomingWeekly.hourUtc ?? base.weeklyReport.hourUtc ?? 22)))),
      recipientsByPlant,
    },
    updatedAt: new Date().toISOString(),
    updatedBy: String(raw?.updatedBy || base.updatedBy || 'Amministratore (Admin)').slice(0, 120),
    activePlant: String(raw?.activePlant || base.activePlant || 'Stabilimento').slice(0, 160),
    description: `Controllo locale fisso 5s | Riepilogo normale ogni ${summaryMinutes} minuti | Anti-rumore ${antiNoise} letture`,
  };

  return { config: updated };
}
