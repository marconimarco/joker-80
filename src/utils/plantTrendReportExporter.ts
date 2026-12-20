import { FactoryTenant, QuantumCalculationMeta, UserAccount } from '../types/quantum';
import { PlantTelemetryRecord } from '../services/plantTelemetryHistory';
import { MachineryNodeDefinition } from '../data/plantNodeCalculations';
import { evaluateCalculationStatus, extractDiagnosticSummary } from '../data/industrialThresholds';
import { finiteOr } from './inputParser';

export interface PlantFinalReportOptions {
  scopeLevel: 'azienda' | 'stabilimento' | 'macchinario';
  timeRange: 'ALL' | '365D' | '30D' | '7D' | '24H' | 'SHIFT';
  aziendaName: string;
  selectedPlant: FactoryTenant;
  companyPlants: FactoryTenant[];
  machineDef: MachineryNodeDefinition;
  records: PlantTelemetryRecord[];
  calculations: QuantumCalculationMeta[];
  results: Record<number, any>;
  formInputs: Record<number, Record<string, any>>;
  currentUser: UserAccount;
}

const TIME_RANGE_LABELS: Record<PlantFinalReportOptions['timeRange'], string> = {
  ALL: 'Storico Completo (Da inizio dati)',
  '365D': 'Ultimo Anno (365 giorni)',
  '30D': 'Ultimo Mese (30 giorni)',
  '7D': 'Ultimi 7 Giorni',
  '24H': 'Ultime 24 Ore',
  SHIFT: 'Turno Attuale (8 ore)',
};

const SCOPE_LABELS: Record<PlantFinalReportOptions['scopeLevel'], string> = {
  azienda: 'Totale Società (Tutti gli stabilimenti aziendali)',
  stabilimento: 'Singolo Stabilimento',
  macchinario: 'Singolo Macchinario / Nodo',
};

function getMachineMetricFromRecord(
  rec: PlantTelemetryRecord,
  machineKey: string
): { value: number; unit: string; label: string } {
  const mach = rec.macchinari?.[machineKey];
  if (machineKey === 'BEMA_FASCIATORE') {
    return { value: finiteOr(mach?.vibrazioneG, 0.34), unit: 'g', label: 'Vibrazione Cuscinetti' };
  }
  if (machineKey === 'FLOTTA_LGV') {
    return { value: finiteOr(mach?.batteriaSoC, 80), unit: '%', label: 'SoC Batterie Flotta' };
  }
  if (machineKey === 'BAIE_INBOUND_OUTBOUND') {
    return { value: finiteOr(mach?.ritardoMinuti, 12), unit: 'min', label: 'Ritardo Medio Baie' };
  }
  return { value: finiteOr(mach?.cicliOra, rec.throughputPalletOra || 85), unit: 'cicli/h', label: 'Cicli Orari Nodo' };
}

function getTargetCalculationsForScope(opts: PlantFinalReportOptions): QuantumCalculationMeta[] {
  if (opts.scopeLevel === 'macchinario') {
    const idSet = new Set(opts.machineDef.calcIds);
    const matched = opts.calculations.filter(c => idSet.has(c.id));
    return matched.length > 0 ? matched : opts.calculations;
  }
  return opts.calculations;
}

export function generatePlantFinalReportTxt(opts: PlantFinalReportOptions): string {
  const nowStr = new Date().toLocaleString('it-IT');
  const userName = opts.currentUser.nomeCompleto || opts.currentUser.username;
  const userRole = opts.currentUser.ruolo;
  const records = opts.records || [];

  const avgHealth = records.length > 0
    ? (records.reduce((s, r) => s + finiteOr(r.indiceSaluteGlobale, 85), 0) / records.length).toFixed(1)
    : 'N/D';
  const minHealth = records.length > 0
    ? Math.min(...records.map(r => finiteOr(r.indiceSaluteGlobale, 85))).toFixed(1)
    : 'N/D';
  const avgOee = records.length > 0
    ? (records.reduce((s, r) => s + finiteOr(r.oee, 80), 0) / records.length).toFixed(1)
    : 'N/D';
  const totalCritici = records.reduce((s, r) => s + finiteOr(r.criticiCount, 0), 0);
  const totalAttenzione = records.reduce((s, r) => s + finiteOr(r.attenzioneCount, 0), 0);
  const avgThroughput = records.length > 0
    ? Math.round(records.reduce((s, r) => s + finiteOr(r.throughputPalletOra, 80), 0) / records.length)
    : 0;

  let scopeSubject = opts.selectedPlant.nome;
  if (opts.scopeLevel === 'azienda') {
    scopeSubject = `${opts.aziendaName} (${opts.companyPlants.length} stabilimenti)`;
  } else if (opts.scopeLevel === 'macchinario') {
    scopeSubject = `${opts.selectedPlant.nome} -> ${opts.machineDef.label}`;
  }

  let machineStatsBlock = '';
  if (opts.scopeLevel === 'macchinario' && records.length > 0) {
    const vals = records.map(r => getMachineMetricFromRecord(r, opts.machineDef.key));
    const nums = vals.map(v => v.value);
    const avgM = (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2);
    const minM = Math.min(...nums).toFixed(2);
    const maxM = Math.max(...nums).toFixed(2);
    const unit = vals[0].unit;
    const label = vals[0].label;
    machineStatsBlock = `
Parametro Fisico Specifico (${label}):
  - Media Periodo: ${avgM} ${unit}
  - Valore Minimo: ${minM} ${unit}
  - Picco Massimo: ${maxM} ${unit}
`;
  }

  let companyBreakdownBlock = '';
  if (opts.scopeLevel === 'azienda') {
    const rows = opts.companyPlants.map(plant => {
      const pRecs = records.filter(r => r.stabilimentoId === plant.id);
      if (pRecs.length === 0) {
        return `  - ${plant.nome}: nessun campione nel periodo selezionato`;
      }
      const pHealth = (pRecs.reduce((s, r) => s + finiteOr(r.indiceSaluteGlobale, 85), 0) / pRecs.length).toFixed(1);
      const pOee = (pRecs.reduce((s, r) => s + finiteOr(r.oee, 80), 0) / pRecs.length).toFixed(1);
      const pCrit = pRecs.reduce((s, r) => s + finiteOr(r.criticiCount, 0), 0);
      const pAtt = pRecs.reduce((s, r) => s + finiteOr(r.attenzioneCount, 0), 0);
      return `  - ${plant.nome}: ${pRecs.length} campioni | Salute Media ${pHealth}% | OEE Medio ${pOee}% | Critici: ${pCrit} | Attenzione: ${pAtt}`;
    });
    companyBreakdownBlock = `
RIEPILOGO COMPARATIVO STABILIMENTI DELLA SOCIETÀ:
${rows.join('\n')}
`;
  }

  const targetCalcs = getTargetCalculationsForScope(opts);
  const calcResultSections = targetCalcs.map(calc => {
    const res = opts.results[calc.id];
    const inputs = opts.formInputs[calc.id] || calc.defaultInputs || {};
    if (!res || res.calcolo_id !== calc.id) {
      return `  • Calcolo #${calc.id} (${calc.name} - ${calc.subFunction}): In attesa di esecuzione`;
    }
    const status = evaluateCalculationStatus(calc.id, res, inputs, calc.subFunction);
    const diagnosi = extractDiagnosticSummary(res) || status.dettaglio;
    const azione =
      res.azione_correttiva_suggerita ||
      res.piano_azione ||
      res.azione_immediata ||
      res.azione_logistica_immediata ||
      status.azione;

    return `  • Calcolo #${calc.id} — ${calc.name} (${calc.subFunction})
    Stato: ${status.livelloAllarme} | Metrica Principale: ${res.metrica_principale_valore ?? status.valore} (${res.metrica_principale_etichetta || status.parametro})
    Diagnosi: ${diagnosi}
    Azione Operativa: ${azione}`;
  }).join('\n\n');

  const recentSamples = records.slice(-40).reverse().map(r => {
    const mInfo = opts.scopeLevel === 'macchinario'
      ? ` | ${getMachineMetricFromRecord(r, opts.machineDef.key).label}: ${getMachineMetricFromRecord(r, opts.machineDef.key).value} ${getMachineMetricFromRecord(r, opts.machineDef.key).unit}`
      : '';
    const univTag = r.encyclopediaId || r.templateCode
      ? ` | ID: ${r.encyclopediaId || 'N/D'} (${r.templateCode || 'CSV'})`
      : '';
    return `  ${r.timestamp} | ${r.stabilimentoNome} | Salute ${r.indiceSaluteGlobale}% | OEE ${r.oee}% | Critici ${r.criticiCount} | Att. ${r.attenzioneCount}${mInfo}${univTag} | Fonte: ${r.fonte}`;
  }).join('\n');

  let machineOverridesMap: Record<string, any> = {};
  try {
    if (typeof localStorage !== 'undefined') {
      const rawOv = localStorage.getItem(`joker_machine_telemetry_${opts.selectedPlant.id}`);
      if (rawOv) {
        const parsed = JSON.parse(rawOv);
        if (parsed && typeof parsed === 'object') machineOverridesMap = parsed;
      }
    }
  } catch {
    machineOverridesMap = {};
  }

  const registeredMachines = opts.selectedPlant.plantTopology?.macchinari || [];
  const fleetRegistryLines = registeredMachines.map(m => {
    const enc = m.encyclopediaId || 'STANDARD-E80';
    const tpl = m.templateCsv || 'LEGACY';
    const ov = machineOverridesMap[m.id];
    const metricEntries = ov?.metrics && typeof ov.metrics === 'object'
      ? Object.entries(ov.metrics).slice(0, 4).map(([k, v]) => `${k}=${v}`).join(', ')
      : '';
    const extra = metricEntries ? ` | Metriche: ${metricEntries}` : '';
    return `  - [${m.id}] ${m.nome} (${m.reparto}) | Encyclopedia_ID: ${enc} | Template: ${tpl} | Stato: ${m.stato}${extra}`;
  }).join('\n');

  return `================================================================================
JOKER 80 — REPORT FINALE ANDAMENTI E RISULTATI DEI CALCOLI
================================================================================
Livello Report: ${SCOPE_LABELS[opts.scopeLevel]}
Oggetto: ${scopeSubject}
Arco Temporale: ${TIME_RANGE_LABELS[opts.timeRange]}
Generato da: ${userName} (${userRole})
Data & Ora Report: ${nowStr}
Nota Archiviazione: Esportazione di sola lettura (nessun dato rimosso dal database)
================================================================================

1. SINTESI ANDAMENTO NEL PERIODO
--------------------------------------------------------------------------------
Punti Campionati Analizzati: ${records.length}
Primo Dato Registrato: ${records[0]?.timestamp || 'N/D'}
Ultimo Campionamento: ${records[records.length - 1]?.timestamp || 'N/D'}
Salute Globale Media: ${avgHealth}% (Minima rilevata: ${minHealth}%)
OEE Medio di Linea: ${avgOee}%
Throughput Medio: ${avgThroughput} pallet/ora
Allarmi Critici Accumulati: ${totalCritici}
Avvisi di Attenzione Accumulati: ${totalAttenzione}
${machineStatsBlock}${companyBreakdownBlock}
2. PARCO MACCHINARI ATTIVO & ID ENCICLOPEDIA (${registeredMachines.length} nodi censiti)
--------------------------------------------------------------------------------
${fleetRegistryLines || '  Nessun macchinario censito nello stabilimento.'}

3. RISULTATI FINALI DEI CALCOLI ATTIVI (${targetCalcs.length} moduli nel contesto)
--------------------------------------------------------------------------------
${calcResultSections || '  Nessun calcolo attivo per questo contesto.'}

4. ANDAMENTO CRONOLOGICO (ultimi ${Math.min(40, records.length)} punti del periodo)
--------------------------------------------------------------------------------
${recentSamples || '  Nessun campione registrato nel periodo selezionato.'}

================================================================================
FINE REPORT FINALE JOKER 80
================================================================================
`;
}

export function generatePlantFinalReportCsv(opts: PlantFinalReportOptions): string {
  const records = opts.records || [];
  const header = [
    'Data_Ora',
    'Azienda',
    'Stabilimento',
    'Fonte',
    'Salute_Globale_Pct',
    'OEE_Pct',
    'Critici',
    'Attenzione',
    'Normali',
    'Throughput_Pallet_Ora',
    'Potenza_kW',
    'Parametro_Macchina_Nome',
    'Parametro_Macchina_Valore',
    'Parametro_Macchina_Unita',
    'Encyclopedia_ID',
    'Template_CSV',
    'Universal_Metrics',
  ].join(';');

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = records.map(r => {
    const mInfo = getMachineMetricFromRecord(r, opts.machineDef.key);
    const univJson = r.universalMetrics ? JSON.stringify(r.universalMetrics) : '';
    return [
      escapeCsv(r.timestamp),
      escapeCsv(r.azienda),
      escapeCsv(r.stabilimentoNome),
      escapeCsv(r.fonte),
      finiteOr(r.indiceSaluteGlobale, 85),
      finiteOr(r.oee, 80),
      finiteOr(r.criticiCount, 0),
      finiteOr(r.attenzioneCount, 0),
      finiteOr(r.normaliCount, 27),
      finiteOr(r.throughputPalletOra, 80),
      finiteOr(r.potenzaAssorbitaKw, 88),
      escapeCsv(opts.scopeLevel === 'macchinario' ? mInfo.label : 'Vibrazione Bema'),
      opts.scopeLevel === 'macchinario' ? mInfo.value : finiteOr(r.macchinari?.BEMA_FASCIATORE?.vibrazioneG, 0.34),
      escapeCsv(opts.scopeLevel === 'macchinario' ? mInfo.unit : 'g'),
      escapeCsv(r.encyclopediaId || ''),
      escapeCsv(r.templateCode || ''),
      escapeCsv(univJson),
    ].join(';');
  });

  const targetCalcs = getTargetCalculationsForScope(opts);
  const calcHeader = ['', 'Calcolo_ID;Nome_Calcolo;Sottofunzione;Stato_Allarme;Metrica_Principale;Diagnosi;Azione_Consigliata'].join('\n');
  const calcRows = targetCalcs.map(calc => {
    const res = opts.results[calc.id];
    const inputs = opts.formInputs[calc.id] || calc.defaultInputs || {};
    if (!res || res.calcolo_id !== calc.id) {
      return `${calc.id};${escapeCsv(calc.name)};${escapeCsv(calc.subFunction)};"IN_ATTESA";"N/D";"In attesa di esecuzione";"-"`;
    }
    const status = evaluateCalculationStatus(calc.id, res, inputs, calc.subFunction);
    const diagnosi = extractDiagnosticSummary(res) || status.dettaglio;
    const azione =
      res.azione_correttiva_suggerita ||
      res.piano_azione ||
      res.azione_immediata ||
      res.azione_logistica_immediata ||
      status.azione;
    return [
      calc.id,
      escapeCsv(calc.name),
      escapeCsv(calc.subFunction),
      escapeCsv(status.livelloAllarme),
      escapeCsv(res.metrica_principale_valore ?? status.valore),
      escapeCsv(diagnosi),
      escapeCsv(azione),
    ].join(';');
  });

  return `\uFEFF${header}\n${rows.join('\n')}\n${calcHeader}\n${calcRows.join('\n')}\n`;
}

function buildSlug(opts: PlantFinalReportOptions): string {
  const raw =
    opts.scopeLevel === 'azienda'
      ? `societa_${opts.aziendaName}`
      : opts.scopeLevel === 'macchinario'
        ? `${opts.selectedPlant.id}_${opts.machineDef.key}`
        : opts.selectedPlant.id;
  return raw.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 60);
}

export function downloadPlantFinalReportTxt(opts: PlantFinalReportOptions): string {
  const content = generatePlantFinalReportTxt(opts);
  const filename = `joker80_report_${buildSlug(opts)}_${opts.timeRange.toLowerCase()}.txt`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}

export function downloadPlantFinalReportCsv(opts: PlantFinalReportOptions): string {
  const content = generatePlantFinalReportCsv(opts);
  const filename = `joker80_report_${buildSlug(opts)}_${opts.timeRange.toLowerCase()}.csv`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}
