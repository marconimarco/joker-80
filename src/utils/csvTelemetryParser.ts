/**
 * Parser CSV centralizzato e analizzatore semantico delle colonne per JOKER 80 / SM.I.LE80:
 * - Tipologia 1: Log Eventi e Stati (MES/SCADA multi-nodo)
 * - Tipologia 2: Log Telematico Alta Velocità (PLC/Inverter/Accelerometri)
 * - Formato Verticale: Tabella Parametro / Valore (OPC-UA / Export diretto)
 */
import { parseFlexibleInput } from './inputParser';
import {
  UNIVERSAL_CSV_TEMPLATES,
  UNIVERSAL_CSV_TEMPLATE_LIST,
  UniversalCsvTemplateCode,
  UniversalStreamType,
  resolveUniversalTemplateCode,
} from '../data/universalCsvTemplates';
import {
  ALL_OEM_NATIVE_ALIAS_MAP,
  detectOemPresetFromHeaders,
  resolveOemCsvPresetForMachine,
} from '../data/oemCsvPresets';

export interface PlantMachineRef {
  id: string;
  nome: string;
  categoria: string;
  encyclopediaId?: string;
  templateCsv?: string;
  manufacturer?: string;
  tipo?: string;
}

export interface CsvTargetParameterOption {
  key: string;
  label: string;
  unit: string;
  calcs: string;
  group?: string;
}

const GRP_BASE = 'Base · Parametri Principali (#1–#27)';
const GRP_TPL_01 = 'TPL_01 · Robotica Industriale — Fanuc, ABB, KUKA, Yaskawa, UR, Comau, Schneider, Boston Dynamics';
const GRP_TPL_02 = 'TPL_02 · Veicoli Mobili LGV/AGV/AMR — Elettric80, Omron, ABB, KUKA, Jungheinrich, Daifuku';
const GRP_TPL_03 = 'TPL_03 · Intralogistica AS/RS, Trasloelevatori & Baie — Elettric80, Dematic, Swisslog, AutoStore';
const GRP_TPL_04 = 'TPL_04 · Fine Linea, Fasciatori Bema & Etichettatrici — Elettric80, Robopac, Krones, Sidel, Tetra Pak, IMA';
const GRP_TPL_05 = 'TPL_05 · Smart Track & Motori Lineari — Beckhoff XTS/XPlanar, B&R ACOPOStrak, Rockwell iTRAK';
const GRP_TPL_06 = 'TPL_06 · Macchine OEM di Processo — Siemens SINUMERIK, SACMI, Bühler, Coesia, Marchesini';
const GRP_TPL_07 = 'TPL_07 · Controllo Qualità & Visione — Cognex, Keyence, Teledyne DALSA, SICK';
const GRP_TPL_08 = 'TPL_08 · Fluidi, Pompe & Pneumatica — GEA, Festo, Bürkert, Parker, SMC, Samson';
const GRP_TPL_09 = 'TPL_09 · Strumentazione di Campo & Analizzatori — Endress+Hauser, VEGA, KROHNE, Yokogawa, WIKA';
const GRP_TPL_10 = 'TPL_10 · Controllo SW, PLC/DCS, Drive & Microgrid — Siemens, Rockwell, Schneider, Beckhoff, Pilz';

export const CANONICAL_CSV_TARGETS: CsvTargetParameterOption[] = [
  // 50 voci base originali (preservate invariate)
  { key: 'camion_attesa', label: 'Camion in attesa piazzale', unit: 'unità', calcs: 'Calcoli #1, #13', group: GRP_BASE },
  { key: 'minuti_ritardo', label: 'Ritardo arrivo camion / baie', unit: 'min', calcs: 'Calcoli #1, #2', group: GRP_BASE },
  { key: 'ritardo_stimato_minuti', label: 'Ritardo stimato banchina', unit: 'min', calcs: 'Calcolo #2', group: GRP_BASE },
  { key: 'baie_libere', label: 'Baie di carico libere', unit: 'baie', calcs: 'Calcolo #2', group: GRP_BASE },
  { key: 'baie_totali', label: 'Baie totali da coprire', unit: 'baie', calcs: 'Calcolo #3', group: GRP_BASE },
  { key: 'ore_lavoro_disponibili', label: 'Ore lavoro turno disponibili', unit: 'ore', calcs: 'Calcolo #3', group: GRP_BASE },
  { key: 'saturazione_wms', label: 'Saturazione magazzino WMS', unit: '%', calcs: 'Calcoli #1, #6', group: GRP_BASE },
  { key: 'umidita_rilevata', label: 'Umidità materiali / cartone', unit: '%', calcs: 'Calcolo #4', group: GRP_BASE },
  { key: 'spessore_interfalda_mm', label: 'Spessore interfalda', unit: 'mm', calcs: 'Calcolo #4', group: GRP_BASE },
  { key: 'sscc_code', label: 'Codice SSCC pallet (GS1)', unit: 'testo', calcs: 'Calcoli #5, #21', group: GRP_BASE },
  { key: 'qualita_stampa_iso', label: 'Grado qualità stampa ISO', unit: 'CLASSE', calcs: 'Calcoli #5, #21', group: GRP_BASE },
  { key: 'celle_libere_3d', label: 'Celle 3D libere SmartStore', unit: 'celle', calcs: 'Calcolo #6', group: GRP_BASE },
  { key: 'peso_bilancia_kg', label: 'Peso bilancia pallet', unit: 'kg', calcs: 'Calcoli #6, #10', group: GRP_BASE },
  { key: 'sagoma_fuori_asse', label: 'Sagoma pallet fuori asse', unit: 'sì/no', calcs: 'Calcolo #6', group: GRP_BASE },
  { key: 'pressione_pattini_bar', label: 'Pressione pattini scaffalatura', unit: 'bar', calcs: 'Calcolo #7', group: GRP_BASE },
  { key: 'micro_inclinazione', label: 'Micro-inclinazione montanti', unit: '°', calcs: 'Calcolo #7', group: GRP_BASE },
  { key: 'carico_pattini_integri', label: 'Integrità pattini di carico', unit: 'sì/no', calcs: 'Calcolo #7', group: GRP_BASE },
  { key: 'saturazione_buffer', label: 'Saturazione buffer piazzale (0-1)', unit: 'indice', calcs: 'Calcolo #13', group: GRP_BASE },
  { key: 'rpm_tavola_bema', label: 'Velocità tavola Bema', unit: 'RPM', calcs: 'Calcolo #14', group: GRP_BASE },
  { key: 'vibrazione_cuscinetti_g', label: 'Vibrazione / Accelerazione cuscinetti Bema', unit: 'g', calcs: 'Calcolo #14', group: GRP_BASE },
  { key: 'tensione_newton', label: 'Tensione film fasciatore Bema', unit: 'N', calcs: 'Calcolo #15', group: GRP_BASE },
  { key: 'pre_stiro_pct', label: 'Pre-stiro applicato', unit: '%', calcs: 'Calcoli #14, #15', group: GRP_BASE },
  { key: 'velocita_svolgimento', label: 'Velocità svolgimento film', unit: 'm/s', calcs: 'Calcolo #15', group: GRP_BASE },
  { key: 'navette_attive', label: 'Navette LGV/AGV in missione', unit: 'unità', calcs: 'Calcolo #16', group: GRP_BASE },
  { key: 'nodi_critici', label: 'Nodi critici congestione LGV', unit: 'nodi', calcs: 'Calcolo #16', group: GRP_BASE },
  { key: 'soc_medio_flotta_pct', label: 'Carica media batterie flotta (SoC)', unit: '%', calcs: 'Calcolo #17', group: GRP_BASE },
  { key: 'temperatura_batterie_c', label: 'Temperatura batterie LGV/AGV', unit: '°C', calcs: 'Calcolo #17', group: GRP_BASE },
  { key: 'pressione_vuoto_bar', label: 'Pressione vuoto ventose robot', unit: 'bar', calcs: 'Calcolo #18', group: GRP_BASE },
  { key: 'coppia_motori_nm', label: 'Coppia motori giunti robot', unit: 'Nm', calcs: 'Calcolo #18', group: GRP_BASE },
  { key: 'potenza_erogata_totale_kw', label: 'Potenza erogata ricarica microgrid', unit: 'kW', calcs: 'Calcolo #19', group: GRP_BASE },
  { key: 'throughput_pallet_ora', label: 'Throughput pallet ispezionati', unit: 'plt/h', calcs: 'Calcolo #20', group: GRP_BASE },
  { key: 'umidita_legno_pct', label: 'Umidità legno pallet (Woodpecker)', unit: '%', calcs: 'Calcolo #20', group: GRP_BASE },
  { key: 'forza_deformazione_pattini_n', label: 'Forza deformazione pattini legno', unit: 'N', calcs: 'Calcolo #20', group: GRP_BASE },
  { key: 'contrasto_ottico_pct', label: 'Contrasto ottico etichetta', unit: '%', calcs: 'Calcolo #21', group: GRP_BASE },
  { key: 'temp_testina_termica_c', label: 'Temperatura testina termica Raptor', unit: '°C', calcs: 'Calcolo #21', group: GRP_BASE },
  { key: 'errore_inseguimento_um', label: 'Errore inseguimento mover Smart Track', unit: 'µm', calcs: 'Calcolo #22', group: GRP_BASE },
  { key: 'temp_statore_c', label: 'Temperatura statore Smart Track', unit: '°C', calcs: 'Calcolo #22', group: GRP_BASE },
  { key: 'gap_levitazione_mm', label: 'Gap levitazione magnetica mover', unit: 'mm', calcs: 'Calcolo #22', group: GRP_BASE },
  { key: 'scostamento_contorno_um', label: 'Scostamento contorno / lavorazione OEM', unit: 'µm', calcs: 'Calcolo #23', group: GRP_BASE },
  { key: 'scarti_pct', label: 'Percentuale scarti processo / impianto', unit: '%', calcs: 'Calcoli #23, #27', group: GRP_BASE },
  { key: 'pressione_linea_bar', label: 'Pressione linea fluidi / aria', unit: 'bar', calcs: 'Calcolo #24', group: GRP_BASE },
  { key: 'perdita_aria_nl_min', label: 'Perdita aria compressa', unit: 'Nl/min', calcs: 'Calcolo #24', group: GRP_BASE },
  { key: 'vibrazione_pompa_g', label: 'Vibrazione gruppo pompa', unit: 'g', calcs: 'Calcolo #24', group: GRP_BASE },
  { key: 'portata_massica_kg_h', label: 'Portata massica Coriolis', unit: 'kg/h', calcs: 'Calcolo #25', group: GRP_BASE },
  { key: 'livello_serbatoio_pct', label: 'Livello serbatoio radar', unit: '%', calcs: 'Calcolo #25', group: GRP_BASE },
  { key: 'ph_valore', label: 'Valore pH linea / processo', unit: 'pH', calcs: 'Calcolo #25', group: GRP_BASE },
  { key: 'scan_time_ms', label: 'Tempo ciclo scansione PLC', unit: 'ms', calcs: 'Calcolo #26', group: GRP_BASE },
  { key: 'cpu_load_pct', label: 'Carico CPU controllore PLC/IPC', unit: '%', calcs: 'Calcolo #26', group: GRP_BASE },
  { key: 'errori_bus', label: 'Errori frame fieldbus OT', unit: 'errori', calcs: 'Calcolo #26', group: GRP_BASE },
  { key: 'oee_impianto_pct', label: 'OEE globale stabilimento', unit: '%', calcs: 'Calcolo #27', group: GRP_BASE },

  // TPL_01 · Robotica Industriale
  { key: 'temp_giunti_c', label: 'Temperatura Giunti / Motori Robot', unit: '°C', calcs: '#18', group: GRP_TPL_01 },
  { key: 'corrente_assi_a', label: 'Corrente Assi / Joint Robot', unit: 'A', calcs: '#18', group: GRP_TPL_01 },
  { key: 'forza_pinze_n', label: 'Forza Serraggio Pinza / Gripper', unit: 'N', calcs: '#18', group: GRP_TPL_01 },
  { key: 'tempo_ciclo_strato_ms', label: 'Tempo Ciclo Strato / Pick', unit: 'ms', calcs: '#18', group: GRP_TPL_01 },
  { key: 'payload_kg', label: 'Carico Utile / Payload', unit: 'kg', calcs: 'TPL_01', group: GRP_TPL_01 },
  { key: 'ripetibilita_mm', label: 'Ripetibilità Posa Robot', unit: 'mm', calcs: 'TPL_01', group: GRP_TPL_01 },
  { key: 'oee_locale_pct', label: 'OEE Locale Isola Robot', unit: '%', calcs: 'TPL_01', group: GRP_TPL_01 },
  { key: 'pezzi_prodotti', label: 'Contatore Pezzi / Cicli Prodotti', unit: 'pz', calcs: 'TPL_01', group: GRP_TPL_01 },
  { key: 'coppia_picco_nm', label: 'Coppia di Picco Asse', unit: 'Nm', calcs: 'TPL_01', group: GRP_TPL_01 },

  // TPL_02 · Veicoli Mobili LGV/AGV/AMR
  { key: 'velocita_ms', label: 'Velocità Veicolo AGV/LGV', unit: 'm/s', calcs: '#16', group: GRP_TPL_02 },
  { key: 'carico_kg', label: 'Peso Carico a Bordo LGV', unit: 'kg', calcs: 'TPL_02', group: GRP_TPL_02 },
  { key: 'corrente_carica_a', label: 'Corrente Carica / Scarica Batteria', unit: 'A', calcs: '#17', group: GRP_TPL_02 },
  { key: 'navigazione_slam_pct', label: 'Affidabilità Navigazione Laser/SLAM', unit: '%', calcs: '#16', group: GRP_TPL_02 },
  { key: 'ostacolo_rilevato_mm', label: 'Distanza Ostacolo LiDAR', unit: 'mm', calcs: '#16', group: GRP_TPL_02 },
  { key: 'missioni_ora', label: 'Produttività Missioni Orarie', unit: 'miss/h', calcs: 'TPL_02', group: GRP_TPL_02 },
  { key: 'statoSaluteSoH', label: 'Stato di Salute Batteria SoH', unit: '%', calcs: 'DeepData', group: GRP_TPL_02 },
  { key: 'livelloSupercondensatoriShuttlePct', label: 'Livello Supercondensatori Shuttle', unit: '%', calcs: '#19', group: GRP_TPL_02 },

  // TPL_03 · Intralogistica AS/RS, Trasloelevatori & Baie
  { key: 'velocita_traslazione_ms', label: 'Velocità Traslazione Trasloelevatore', unit: 'm/s', calcs: '#6', group: GRP_TPL_03 },
  { key: 'id_pallet', label: 'Codice Identificativo Pallet', unit: 'testo', calcs: '#6', group: GRP_TPL_03 },
  { key: 'classe_rotazione', label: 'Classe Rotazione ABC Pallet', unit: 'testo', calcs: '#6', group: GRP_TPL_03 },
  { key: 'vettore_pressione_bar', label: 'Vettore Pressione Scaffali', unit: 'bar', calcs: '#7', group: GRP_TPL_03 },
  { key: 'camion_in_piazzale', label: 'Camion Presenti in Piazzale', unit: 'unità', calcs: '#12', group: GRP_TPL_03 },
  { key: 'pallet_pronti_linea', label: 'Pallet Pronti Fine Linea', unit: 'unità', calcs: '#12', group: GRP_TPL_03 },
  { key: 'volume_cassone_m3', label: 'Volume Cassone Camion', unit: 'm³', calcs: '#10', group: GRP_TPL_03 },
  { key: 'peso_totale_kg', label: 'Peso Totale Carico Spedizione', unit: 'kg', calcs: '#10', group: GRP_TPL_03 },

  // TPL_04 · Fine Linea, Fasciatori Bema & Etichettatrici
  { key: 'temperatura_inverter_c', label: 'Temperatura Inverter / Azionamento', unit: '°C', calcs: 'TPL_04 / Soglia 65°C', group: GRP_TPL_04 },
  { key: 'spessore_film_micron', label: 'Spessore Film Estensibile', unit: 'µm', calcs: '#15', group: GRP_TPL_04 },
  { key: 'forza_serraggio_carico_n', label: 'Forza Serraggio Carico Bema', unit: 'N', calcs: '#15', group: GRP_TPL_04 },
  { key: 'temp_barra_saldante_c', label: 'Temperatura Barra Saldante Film', unit: '°C', calcs: '#15', group: GRP_TPL_04 },
  { key: 'rapporto_prestiro_pct', label: 'Rapporto Pre-Stiro Effettivo', unit: '%', calcs: '#14', group: GRP_TPL_04 },
  { key: 'vibrazioni_assi_g', label: 'Vibrazioni Triassiali Assi', unit: 'g', calcs: '#14', group: GRP_TPL_04 },
  { key: 'percentualeFilmResiduoBobinaPct', label: 'Residuo Bobina Film', unit: '%', calcs: 'DeepData', group: GRP_TPL_04 },
  { key: 'grado_qualita_stampa_iso', label: 'Grado Qualità Stampa Barcode ISO', unit: 'CLASSE', calcs: '#21', group: GRP_TPL_04 },

  // TPL_05 · Smart Track & Motori Lineari
  { key: 'mover_attivi', label: 'Numero Mover Attivi su Track', unit: 'unità', calcs: '#22', group: GRP_TPL_05 },
  { key: 'velocita_mover_ms', label: 'Velocità Lineare Mover', unit: 'm/s', calcs: '#22', group: GRP_TPL_05 },
  { key: 'accelerazione_mover_ms2', label: 'Accelerazione Mover', unit: 'm/s²', calcs: '#22', group: GRP_TPL_05 },
  { key: 'corrente_bus_dc_a', label: 'Corrente Bus DC Track', unit: 'A', calcs: 'TPL_05', group: GRP_TPL_05 },
  { key: 'cadenza_pezzi_ora', label: 'Cadenza Linea / Pezzi Ora', unit: 'pz/h', calcs: '#27', group: GRP_TPL_05 },

  // TPL_06 · Macchine OEM di Processo
  { key: 'mandrino_rpm', label: 'Velocità Rotazione Mandrino', unit: 'RPM', calcs: '#23', group: GRP_TPL_06 },
  { key: 'pressione_pressa_bar', label: 'Pressione Pressa / Stampaggio', unit: 'bar', calcs: '#23', group: GRP_TPL_06 },
  { key: 'temperatura_processo_c', label: 'Temperatura Processo / Forno / Estrusore', unit: '°C', calcs: '#23 / #25', group: GRP_TPL_06 },
  { key: 'tonnellate_ora', label: 'Portata Produttiva Molino/Estrusore', unit: 't/h', calcs: 'TPL_06', group: GRP_TPL_06 },
  { key: 'id_lotto_materiale', label: 'ID Lotto Materiale / Ricetta', unit: 'testo', calcs: '#5', group: GRP_TPL_06 },
  { key: 'codice_fornitore', label: 'Codice Fornitore Materia Prima', unit: 'testo', calcs: '#5', group: GRP_TPL_06 },

  // TPL_07 · Controllo Qualità & Visione
  { key: 'percentuale_conformita_pct', label: 'Percentuale Conformità Qualità', unit: '%', calcs: '#4', group: GRP_TPL_07 },
  { key: 'difetti_rilevati_count', label: 'Contatore Difetti / Scarti Ottici', unit: 'pz', calcs: 'TPL_07', group: GRP_TPL_07 },
  { key: 'tempo_elaborazione_ms', label: 'Tempo Elaborazione Visione', unit: 'ms', calcs: 'TPL_07', group: GRP_TPL_07 },
  { key: 'spessore_micro', label: 'Spessore Micrometrico Materiale', unit: 'µm', calcs: '#4', group: GRP_TPL_07 },
  { key: 'forza_deformazione_n', label: 'Forza Deformazione Materiale', unit: 'N', calcs: '#4', group: GRP_TPL_07 },

  // TPL_08 · Fluidi, Pompe & Pneumatica
  { key: 'portata_fluido_l_h', label: 'Portata Fluido Circuito', unit: 'l/h', calcs: '#24', group: GRP_TPL_08 },
  { key: 'apertura_valvola_pct', label: 'Percentuale Apertura Valvola', unit: '%', calcs: '#24', group: GRP_TPL_08 },
  { key: 'temperatura_fluido_c', label: 'Temperatura Fluido di Processo', unit: '°C', calcs: '#24', group: GRP_TPL_08 },
  { key: 'pressione_omog_bar', label: 'Pressione Omogeneizzatore', unit: 'bar', calcs: 'TPL_08', group: GRP_TPL_08 },
  { key: 'pressione_aria_bar', label: 'Pressione Aria Compressa Impianto', unit: 'bar', calcs: 'Soglia 8.5 bar', group: GRP_TPL_08 },

  // TPL_09 · Strumentazione di Campo & Analizzatori
  { key: 'pressione_processo_bar', label: 'Pressione Processo Strumentazione', unit: 'bar', calcs: '#25', group: GRP_TPL_09 },
  { key: 'conducibilita_ms_cm', label: 'Conducibilità Elettrica Fluido', unit: 'mS/cm', calcs: '#25', group: GRP_TPL_09 },
  { key: 'peso_cella_kg', label: 'Peso Cella di Carico / Bilancia', unit: 'kg', calcs: 'TPL_09', group: GRP_TPL_09 },

  // TPL_10 · Controllo SW, PLC/DCS, Drive & Microgrid
  { key: 'corrente_inverter_a', label: 'Corrente Inverter / Motore', unit: 'A', calcs: 'TPL_10 / Soglia 48A', group: GRP_TPL_10 },
  { key: 'temp_quadro_o_igbt_c', label: 'Temperatura Quadro Elettrico / IGBT', unit: '°C', calcs: '#26', group: GRP_TPL_10 },
  { key: 'nodi_bus_attivi', label: 'Nodi Fieldbus PROFINET/EtherCAT Attivi', unit: 'nodi', calcs: '#26', group: GRP_TPL_10 },
  { key: 'frequenza_hz', label: 'Frequenza Rete / Azionamento', unit: 'Hz', calcs: 'TPL_10', group: GRP_TPL_10 },
  { key: 'livello_supercondensatori_pct', label: 'Carica Supercondensatori Microgrid', unit: '%', calcs: '#19', group: GRP_TPL_10 },
  { key: 'temp_piastre_c', label: 'Temperatura Piastre Ricarica Induttiva', unit: '°C', calcs: '#19', group: GRP_TPL_10 },
  { key: 'stazioni_attive', label: 'Stazioni Fast-Charge Attive', unit: 'unità', calcs: '#19', group: GRP_TPL_10 }
];

export type ColumnMatchConfidence = 'exact' | 'inferred' | 'manual' | 'metadata' | 'unmapped';

export interface CsvColumnAnalysis {
  sourceColumn: string;
  sampleValue: string;
  mappedTarget: string; // '' se ignorata/non mappata, '__METADATA__' se campo descrittivo evento/timestamp
  confidence: ColumnMatchConfidence;
  note: string;
}

export interface MachineExtractedTelemetry {
  machineInstanceId: string;
  encyclopediaId?: string;
  templateCode: UniversalCsvTemplateCode;
  operationalState?: string;
  alarmCode?: string;
  metrics: Record<string, any>;
}

export interface ParsedPlantCsvResult {
  columns: string[];
  rows: Array<Record<string, string>>;
  extractedInputs: Record<string, any>;
  detectedNodes: { existing: string[]; unknown: string[] };
  isHighSpeed: boolean;
  detectedFormat: 'multi_node' | 'single_machine' | 'vertical_kv';
  columnAnalysis: CsvColumnAnalysis[];
  detectedUniversalTemplate: UniversalCsvTemplateCode;
  streamType: UniversalStreamType;
  extractedByMachine: Record<string, MachineExtractedTelemetry>;
  detectedOemPresetId?: string;
  detectedOemPresetLabel?: string;
}

const KNOWN_CANONICAL_SET = new Set<string>([
  ...CANONICAL_CSV_TARGETS.map(t => t.key),
  'giri_minuto_rpm',
  'accelerazione_g',
  'tensione_film_n',
  'vibrazione_g',
  'vibrazione_cuscinetti_bema_g',
  'spessore_micro',
  'grado_qualita_stampa_iso',
  'stato_carica_medio_soc',
  'batteria_soc',
  'temperatura_media_c',
  'pezzi_prodotti'
]);

const METADATA_COLUMN_HINTS = new Set<string>([
  'timestamp',
  'timestamp_iso',
  'timestamp_ms',
  'data',
  'ora',
  'datetime',
  'macchina_o_nodo',
  'macchina',
  'machine_instance_id',
  'encyclopedia_id',
  'template_code',
  'nodo',
  'asset',
  'device',
  'linea',
  'stato_operativo',
  'operational_state',
  'alarm_code',
  'alarm_severity',
  'alarm_description',
  'evento_o_allarme',
  'evento',
  'allarme',
  'ricetta_attiva',
  'ricetta',
  'operatore',
  'note',
  'vibrazioni_rms_mms',
  'pressione_bar',
  // OEM native headers (WinCC, FactoryTalk, VDA 5050, PackML, FANUC, ABB/KUKA, UR, Cognex)
  'msgnr',
  'timestring',
  'dateandtime',
  'validity',
  'time_ms',
  'millitm',
  'marker',
  'serialnumber',
  'deviceid',
  'cameraid',
  'robotid',
  'controllername',
  'machineid',
  'tag_strumento',
  'manufacturer',
  'orderid',
  'lastnodeid',
  'driving',
  'errortype',
  'errorlevel',
  'errordescription',
  'eventcode',
  'eventmessage',
  'alarmcode',
  'alarmtext',
  'alarmdescription',
  'alarmmessage',
  'programname',
  'safety_status',
  'robot_mode',
  'packmlstate',
  'opstate',
  'result',
  'status',
  'class',
  'state',
  'machine_state',
  'packml_state',
  'stato',
  'stato_macchina',
  'alarm',
  'error_code',
  'fault_code',
  'first_out_fault',
  'codice_allarme',
  'machine_id',
  'device_id',
  'asset_id',
  'equipment_id',
  'tag_macchina',
  'plc_id',
  'unit_name',
  'text1',
  'actual_q_0',
  'actual_q_1',
  'actual_q_2',
  'actual_q_3',
  'actual_q_4',
  'actual_q_5'
]);

/**
 * Divide una riga CSV rispettando eventuali virgolette (RFC-4180 semplificato).
 */
export function splitCsvLine(line: string, separator: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === separator && !inQuotes) {
      result.push(current.trim().replace(/^["']|["']$/g, ''));
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim().replace(/^["']|["']$/g, ''));
  return result;
}

function classifyMachineRole(nodeName: string): 'BEMA' | 'LGV' | 'BAIA' | 'WMS' | 'WOODPECKER' | 'ROBOT' | 'RAPTOR' | 'ALTRO' {
  const lower = nodeName.toLowerCase();
  if (lower.includes('bema') || lower.includes('silkworm') || lower.includes('fasciat')) return 'BEMA';
  if (lower.includes('agv') || lower.includes('lgv') || lower.includes('navett')) return 'LGV';
  if (lower.includes('baia') || lower.includes('banchina') || lower.includes('dock') || lower.includes('inbound') || lower.includes('outbound')) return 'BAIA';
  if (lower.includes('smartstore') || lower.includes('wms') || lower.includes('magazzin')) return 'WMS';
  if (lower.includes('woodpecker') || lower.includes('legno')) return 'WOODPECKER';
  if (lower.includes('raptor') || lower.includes('etichett')) return 'RAPTOR';
  if (lower.includes('robot') || lower.includes('pallettiz')) return 'ROBOT';
  return 'ALTRO';
}

function findMatchingPlantMachine(
  nodeName: string,
  plantMachines: PlantMachineRef[],
  encyclopediaIdHint?: string,
  machineInstanceIdHint?: string
): PlantMachineRef | undefined {
  const lowerNode = String(nodeName || '').toLowerCase().trim();
  const lowerEnc = String(encyclopediaIdHint || '').toLowerCase().trim();
  const lowerInst = String(machineInstanceIdHint || '').toLowerCase().trim();

  if (lowerEnc) {
    const byEnc = plantMachines.find(
      m => m.encyclopediaId && m.encyclopediaId.toLowerCase() === lowerEnc
    );
    if (byEnc) return byEnc;
  }

  if (lowerInst) {
    const byInst = plantMachines.find(m => m.id.toLowerCase() === lowerInst);
    if (byInst) return byInst;
  }

  if (!lowerNode && !lowerEnc) return undefined;

  if (lowerNode) {
    const exactIdOrEnc = plantMachines.find(
      m =>
        m.id.toLowerCase() === lowerNode ||
        (m.encyclopediaId && m.encyclopediaId.toLowerCase() === lowerNode) ||
        m.nome.toLowerCase() === lowerNode
    );
    if (exactIdOrEnc) return exactIdOrEnc;

    const directMatch = plantMachines.find(
      m =>
        m.nome.toLowerCase().includes(lowerNode) ||
        m.id.toLowerCase().includes(lowerNode) ||
        lowerNode.includes(m.nome.toLowerCase()) ||
        lowerNode.includes(m.id.toLowerCase()) ||
        (m.encyclopediaId && lowerNode.includes(m.encyclopediaId.toLowerCase()))
    );
    if (directMatch) return directMatch;

    const role = classifyMachineRole(lowerNode);
    if (role !== 'ALTRO') {
      const byRole = plantMachines.find(m => {
        const mName = `${m.nome} ${m.id} ${m.categoria} ${m.encyclopediaId || ''}`.toLowerCase();
        if (role === 'BEMA') return mName.includes('bema') || mName.includes('silkworm') || mName.includes('fasciat');
        if (role === 'LGV') return mName.includes('agv') || mName.includes('lgv') || mName.includes('navett');
        if (role === 'BAIA') return mName.includes('baia') || mName.includes('inbound') || mName.includes('outbound');
        if (role === 'WMS') return mName.includes('smartstore') || mName.includes('wms') || mName.includes('-asr-');
        if (role === 'WOODPECKER') return mName.includes('woodpecker') || mName.includes('-isp-');
        if (role === 'RAPTOR') return mName.includes('raptor') || mName.includes('-eti-');
        if (role === 'ROBOT') return mName.includes('robot') || mName.includes('pallettiz') || mName.includes('-pal-');
        return false;
      });
      if (byRole) return byRole;
    }
  }

  return undefined;
}

function matchesExistingPlantMachine(
  nodeName: string,
  plantMachines: PlantMachineRef[],
  encyclopediaIdHint?: string,
  machineInstanceIdHint?: string
): boolean {
  return Boolean(findMatchingPlantMachine(nodeName, plantMachines, encyclopediaIdHint, machineInstanceIdHint));
}

/**
 * Riconosce semanticamente una colonna proveniente da PLC/MES/SCADA esterni (IT/EN/Sigle)
 * abbinandola al parametro canonico JOKER 80 più adatto.
 */
export function inferColumnMapping(
  colName: string,
  sampleValues: string[],
  nodeRoleHint: ReturnType<typeof classifyMachineRole> = 'ALTRO'
): { target: string; confidence: ColumnMatchConfidence; note: string } {
  const lc = colName.toLowerCase().trim().replace(/[\s-]+/g, '_');
  const numericSamples = sampleValues.map(s => Number(String(s).replace(',', '.'))).filter(n => Number.isFinite(n));
  const avgSample = numericSamples.length > 0 ? numericSamples.reduce((a, b) => a + b, 0) / numericSamples.length : NaN;

  // 1. Nomi canonici esatti / alias diretti supportati dal motore
  if (lc === 'giri_minuto_rpm' || lc === 'rpm_tavola_bema') {
    return { target: 'rpm_tavola_bema', confidence: 'exact', note: 'Velocità tavola Bema (Calcolo #14)' };
  }
  if (lc === 'accelerazione_g' || lc === 'vibrazione_cuscinetti_g' || lc === 'vibrazione_g' || lc === 'vibrazione_cuscinetti_bema_g') {
    return { target: 'vibrazione_cuscinetti_g', confidence: 'exact', note: 'Vibrazioni cuscinetti in g (Calcolo #14)' };
  }
  if (lc === 'tensione_film_n' || lc === 'tensione_newton') {
    return { target: 'tensione_newton', confidence: 'exact', note: 'Tensione film Bema in N (Calcolo #15)' };
  }
  if (KNOWN_CANONICAL_SET.has(lc) && lc !== 'temperatura_media_c' && lc !== 'pezzi_prodotti') {
    const def = CANONICAL_CSV_TARGETS.find(t => t.key === lc);
    return { target: lc, confidence: 'exact', note: def ? `${def.label} (${def.calcs})` : 'Parametro canonico JOKER 80' };
  }

  // 2. Metadati standard di contesto evento / serie temporale (incluso header obbligatorio universale)
  if (
    METADATA_COLUMN_HINTS.has(lc) ||
    lc.includes('macchina') ||
    lc.includes('nodo') ||
    lc.includes('asset') ||
    lc.includes('timestamp') ||
    lc === 'encyclopedia_id' ||
    lc === 'machine_instance_id' ||
    lc === 'operational_state' ||
    lc === 'alarm_code' ||
    lc === 'template_code'
  ) {
    if (lc === 'vibrazioni_rms_mms') {
      return { target: '__METADATA__', confidence: 'metadata', note: 'Velocità RMS (mm/s) informativa: per #14 si usa accelerazione in g' };
    }
    if (lc === 'pressione_bar' && Number.isFinite(avgSample) && avgSample < 0) {
      return { target: 'pressione_vuoto_bar', confidence: 'inferred', note: 'Pressione negativa riconosciuta come vuoto robot (#18)' };
    }
    if (lc === 'pressione_bar') {
      return { target: '__METADATA__', confidence: 'metadata', note: 'Pressione pneumatica di linea informativa (bar)' };
    }
    return { target: '__METADATA__', confidence: 'metadata', note: 'Colonna di contesto / header universale' };
  }
  if (lc === 'temperatura_media_c' || lc === 'pezzi_prodotti') {
    return { target: '__METADATA__', confidence: 'metadata', note: 'Instradata automaticamente in base al macchinario della riga' };
  }

  // 2a. Alias nativi ufficiali dei costruttori OEM (G1-G4 & E80)
  const oemAliasTarget = ALL_OEM_NATIVE_ALIAS_MAP[lc];
  if (
    oemAliasTarget &&
    oemAliasTarget !== 'parametro' &&
    oemAliasTarget !== 'valore' &&
    oemAliasTarget !== 'timestamp_iso' &&
    oemAliasTarget !== 'machine_instance_id' &&
    oemAliasTarget !== 'operational_state' &&
    oemAliasTarget !== 'alarm_code' &&
    oemAliasTarget !== 'alarm_description'
  ) {
    const def = CANONICAL_CSV_TARGETS.find(t => t.key === oemAliasTarget);
    return {
      target: oemAliasTarget,
      confidence: 'inferred',
      note: `Preset OEM → ${def ? `${def.label} (${def.calcs})` : oemAliasTarget}`,
    };
  }

  // 2b. Proiezione diretta dai 10 Template CSV Universali verso CANONICAL_CSV_TARGETS
  for (const tpl of UNIVERSAL_CSV_TEMPLATE_LIST) {
    const directCanonical = tpl.canonicalProjection[lc];
    if (directCanonical && CANONICAL_CSV_TARGETS.some(t => t.key === directCanonical)) {
      const def = CANONICAL_CSV_TARGETS.find(t => t.key === directCanonical);
      return {
        target: directCanonical,
        confidence: 'inferred',
        note: `Template ${tpl.code}: ${def ? `${def.label} (${def.calcs})` : directCanonical}`,
      };
    }
    for (const [stdCol, aliasList] of Object.entries(tpl.columnAliases)) {
      if (aliasList.includes(lc)) {
        const proj = tpl.canonicalProjection[stdCol];
        if (proj && CANONICAL_CSV_TARGETS.some(t => t.key === proj)) {
          const def = CANONICAL_CSV_TARGETS.find(t => t.key === proj);
          return {
            target: proj,
            confidence: 'inferred',
            note: `Alias ${tpl.code} → ${def ? `${def.label} (${def.calcs})` : proj}`,
          };
        }
      }
    }
  }

  // 3. Inferenza intelligente per CSV esterni di altri PLC / fornitori (inglese o sigle)
  if (lc.includes('rpm') || lc.includes('speed_rot') || lc.includes('rotazion') || lc.includes('giri')) {
    return { target: 'rpm_tavola_bema', confidence: 'inferred', note: 'Riconosciuto automaticamente come giri tavola (#14)' };
  }
  if ((lc.includes('vib') || lc.includes('acc')) && !lc.includes('mms') && !lc.includes('mm_s')) {
    return { target: 'vibrazione_cuscinetti_g', confidence: 'inferred', note: 'Riconosciuto automaticamente come vibrazione in g (#14)' };
  }
  if (lc.includes('tens') && (lc.includes('film') || lc.includes('wrap') || lc.includes('n'))) {
    return { target: 'tensione_newton', confidence: 'inferred', note: 'Riconosciuto automaticamente come tensione film (#15)' };
  }
  if (lc.includes('prestir') || lc.includes('pre_stretch') || lc.includes('prestretch')) {
    return { target: 'pre_stiro_pct', confidence: 'inferred', note: 'Riconosciuto automaticamente come pre-stiro % (#14, #15)' };
  }
  if ((lc.includes('film') || lc.includes('wrap')) && (lc.includes('thick') || lc.includes('spess') || lc.includes('mic'))) {
    return { target: 'spessore_film_micron', confidence: 'inferred', note: 'Riconosciuto automaticamente come spessore film in µm (#15)' };
  }
  if (lc === 'livello_batteria_soc_pct' || lc === 'batteria_soc_pct') {
    return { target: 'soc_medio_flotta_pct', confidence: 'inferred', note: 'Carica batteria LGV/AGV (%) (#17) — distinta da temperatura_batteria_c' };
  }
  if (lc === 'temperatura_batteria_c' || lc === 'temp_batteria_c' || lc === 'cell_temp_max') {
    return { target: 'temperatura_batterie_c', confidence: 'inferred', note: 'Temperatura batterie LGV/AGV (°C) (#17) — distinta da livello_batteria_soc_pct' };
  }
  if (lc.includes('temp') && (lc.includes('batt') || lc.includes('cell') || nodeRoleHint === 'LGV')) {
    return { target: 'temperatura_batterie_c', confidence: 'inferred', note: 'Riconosciuto come temperatura batterie LGV (#17)' };
  }
  if (lc.includes('temp') && (lc.includes('head') || lc.includes('testin') || nodeRoleHint === 'RAPTOR')) {
    return { target: 'temp_testina_termica_c', confidence: 'inferred', note: 'Riconosciuto come temperatura testina Raptor (#21)' };
  }
  if (lc.includes('soc') || lc.includes('battery_pct') || lc.includes('charge') || (lc.includes('batteria') && !lc.includes('temp'))) {
    return { target: 'soc_medio_flotta_pct', confidence: 'inferred', note: 'Riconosciuto automaticamente come carica batteria AGV (#17)' };
  }
  if (lc.includes('sscc') || lc.includes('barcode') || lc.includes('etichetta_gs1')) {
    return { target: 'sscc_code', confidence: 'inferred', note: 'Riconosciuto come codice SSCC pallet (#5, #21)' };
  }
  if (lc.includes('iso') || lc.includes('print_grade') || lc.includes('qualita_stampa')) {
    return { target: 'qualita_stampa_iso', confidence: 'inferred', note: 'Riconosciuto come grado qualità stampa ISO (#5, #21)' };
  }
  if (lc.includes('delay') || lc.includes('ritard')) {
    return { target: 'ritardo_stimato_minuti', confidence: 'inferred', note: 'Riconosciuto come ritardo banchina in minuti (#1, #2)' };
  }
  if ((lc.includes('truck') || lc.includes('camion')) && (lc.includes('wait') || lc.includes('queue') || lc.includes('attes') || lc.includes('cod'))) {
    return { target: 'camion_attesa', confidence: 'inferred', note: 'Riconosciuto come camion in coda/attesa (#1, #13)' };
  }
  if (lc.includes('wms') && (lc.includes('sat') || lc.includes('fill') || lc.includes('occ'))) {
    return { target: 'saturazione_wms', confidence: 'inferred', note: 'Riconosciuto come saturazione magazzino WMS (#1, #6)' };
  }
  if (lc.includes('cell') && (lc.includes('free') || lc.includes('lib') || lc.includes('avail'))) {
    return { target: 'celle_libere_3d', confidence: 'inferred', note: 'Riconosciuto come celle 3D libere (#6)' };
  }
  if ((lc.includes('wood') || lc.includes('legn')) && (lc.includes('hum') || lc.includes('moist') || lc.includes('umid'))) {
    return { target: 'umidita_legno_pct', confidence: 'inferred', note: 'Riconosciuto come umidità legno pallet (#20)' };
  }
  if (lc.includes('hum') || lc.includes('moist') || lc.includes('umid')) {
    return { target: 'umidita_rilevata', confidence: 'inferred', note: 'Riconosciuto come umidità materiali (%) (#4)' };
  }
  if (lc.includes('vac') || lc.includes('vuot')) {
    return { target: 'pressione_vuoto_bar', confidence: 'inferred', note: 'Riconosciuto come pressione vuoto ventose robot (#18)' };
  }
  if (lc.includes('torq') || lc.includes('copp')) {
    return { target: 'coppia_motori_nm', confidence: 'inferred', note: 'Riconosciuto come coppia motori robot (#18)' };
  }
  if (lc.includes('power') || lc.includes('potenz') || lc.includes('kw')) {
    return { target: 'potenza_erogata_totale_kw', confidence: 'inferred', note: 'Riconosciuto come potenza erogata kW (#19)' };
  }
  if (lc.includes('throughput') || lc.includes('plt_h') || lc.includes('pallet_h')) {
    return { target: 'throughput_pallet_ora', confidence: 'inferred', note: 'Riconosciuto come throughput pallet/ora (#20)' };
  }

  return {
    target: '',
    confidence: 'unmapped',
    note: 'Colonna non standard: abbinala manualmente nel wizard se ti serve nei calcoli'
  };
}

function extractMetricsFromEventNote(
  nodeRole: ReturnType<typeof classifyMachineRole>,
  rowObj: Record<string, string>,
  extractedInputs: Record<string, any>
): void {
  const textFields = Object.entries(rowObj)
    .filter(([k]) => {
      const lc = k.toLowerCase();
      return lc.includes('note') || lc.includes('event') || lc.includes('allarm') || lc.includes('alarm_desc') || lc.includes('descriz');
    })
    .map(([, v]) => String(v || ''))
    .filter(Boolean);

  if (textFields.length === 0) return;
  const combined = textFields.join(' ');
  const lower = combined.toLowerCase();

  // Ritardo camion alle baie (es. "Camion con 52m ritardo")
  if (nodeRole === 'BAIA' || lower.includes('ritard') || lower.includes('camion')) {
    const mDelay = combined.match(/(\d+(?:[.,]\d+)?)\s*(?:m\b|min|minuti)/i);
    if (mDelay) {
      const val = Number(mDelay[1].replace(',', '.'));
      if (Number.isFinite(val)) {
        extractedInputs.ritardo_stimato_minuti = val;
        extractedInputs.minuti_ritardo = val;
      }
    }
  }

  // Saturazione WMS SmartStore (es. "Saturazione oltre 91%")
  if (nodeRole === 'WMS' || lower.includes('saturaz')) {
    const mSat = combined.match(/(\d+(?:[.,]\d+)?)\s*%/);
    if (mSat) {
      const val = Number(mSat[1].replace(',', '.'));
      if (Number.isFinite(val)) {
        extractedInputs.saturazione_wms = val;
      }
    }
  }

  // Carica batteria SoC flotta LGV/AGV (es. "SoC batteria 74%")
  if (nodeRole === 'LGV' || lower.includes('soc') || lower.includes('batteri')) {
    const mSoc = combined.match(/(\d+(?:[.,]\d+)?)\s*%/);
    if (mSoc) {
      const val = Number(mSoc[1].replace(',', '.'));
      if (Number.isFinite(val)) {
        extractedInputs.soc_medio_flotta_pct = val;
      }
    }
  }

  // Umidita legno pallet Woodpecker (es. "Umidita legno 14.8%")
  if (nodeRole === 'WOODPECKER' || lower.includes('umidit') || lower.includes('legno')) {
    const mHum = combined.match(/(\d+(?:[.,]\d+)?)\s*%/);
    if (mHum) {
      const val = Number(mHum[1].replace(',', '.'));
      if (Number.isFinite(val)) {
        if (nodeRole === 'WOODPECKER' || lower.includes('legno')) {
          extractedInputs.umidita_legno_pct = val;
        } else {
          extractedInputs.umidita_rilevata = val;
        }
      }
    }
  }

  // Vibrazioni in g (es. "vibrazione 0.62 g")
  if (nodeRole === 'BEMA' || lower.includes('vibraz')) {
    const mVib = combined.match(/(\d+(?:[.,]\d+)?)\s*g\b/i);
    if (mVib) {
      const val = Number(mVib[1].replace(',', '.'));
      if (Number.isFinite(val)) {
        extractedInputs.vibrazione_cuscinetti_g = val;
      }
    }
  }
}

function detectUniversalTemplateAndStream(
  rawHeaderCols: string[],
  rows: Array<Record<string, string>>,
  plantMachines: PlantMachineRef[],
  selectedMachineRef?: PlantMachineRef,
  fileName?: string
): {
  detectedUniversalTemplate: UniversalCsvTemplateCode;
  streamType: UniversalStreamType;
} {
  const headerNorm = rawHeaderCols.map(c => c.toLowerCase().trim().replace(/[\s-]+/g, '_'));
  const fileLower = String(fileName || '').toLowerCase();

  // 1. Esplicito su colonna template_code o encyclopedia_id o selectedMachineRef
  const tplColIdx = headerNorm.findIndex(c => c === 'template_code' || c === 'csv_template');
  const encColIdx = headerNorm.findIndex(c => c === 'encyclopedia_id');
  const alarmCodeIdx = headerNorm.findIndex(c => c === 'alarm_code');
  const opStateIdx = headerNorm.findIndex(c => c === 'operational_state' || c === 'stato_operativo');
  const eventColIdx = headerNorm.findIndex(c => c.includes('evento') || c.includes('allarme') || c === 'alarm_description');

  let explicitTemplate: UniversalCsvTemplateCode | null = null;
  if (tplColIdx !== -1) {
    const firstTplVal = rows.map(r => r[rawHeaderCols[tplColIdx]]).find(Boolean);
    if (firstTplVal) {
      explicitTemplate = resolveUniversalTemplateCode(firstTplVal);
    }
  }
  if (!explicitTemplate && encColIdx !== -1) {
    const firstEncVal = rows.map(r => r[rawHeaderCols[encColIdx]]).find(Boolean);
    if (firstEncVal) {
      explicitTemplate = resolveUniversalTemplateCode(firstEncVal);
    }
  }
  if (!explicitTemplate && selectedMachineRef) {
    if (selectedMachineRef.templateCsv || selectedMachineRef.encyclopediaId) {
      explicitTemplate = resolveUniversalTemplateCode(
        selectedMachineRef.templateCsv || selectedMachineRef.encyclopediaId,
        selectedMachineRef.categoria
      );
    }
  }

  // 2. Classificazione streamType (PRODUZIONE_KPI vs ALLARMI_EVENTI)
  let hasAlarmRow = false;
  for (const r of rows) {
    if (alarmCodeIdx !== -1) {
      const code = String(r[rawHeaderCols[alarmCodeIdx]] || '').trim().toUpperCase();
      if (code && !['OK', 'NONE', '0', 'NO', '-', 'NORMAL', 'NORMALE'].includes(code)) {
        hasAlarmRow = true;
        break;
      }
    }
    if (opStateIdx !== -1) {
      const st = String(r[rawHeaderCols[opStateIdx]] || '').trim().toUpperCase();
      if (st.includes('ALLARME') || st.includes('ALARM') || st.includes('BLOCCO') || st.includes('EMERGENZA') || st.includes('FAULT') || st.includes('ERR')) {
        hasAlarmRow = true;
        break;
      }
    }
  }

  const hasAlarmCols =
    headerNorm.includes('alarm_severity') ||
    headerNorm.includes('alarm_description') ||
    headerNorm.includes('fault_subsystem') ||
    (eventColIdx !== -1 && (hasAlarmRow || fileLower.includes('allarm') || fileLower.includes('alarm')));

  const streamType: UniversalStreamType =
    hasAlarmRow || hasAlarmCols || ((fileLower.includes('allarm') || fileLower.includes('alarm')) && headerNorm.length <= 8)
      ? 'ALLARMI_EVENTI'
      : 'PRODUZIONE_KPI';

  if (explicitTemplate) {
    return { detectedUniversalTemplate: explicitTemplate, streamType };
  }

  // 3. Scoring semantico sui 10 Template CSV Universali
  const haystack = `${headerNorm.join(' ')} ${fileLower}`;
  let bestCode: UniversalCsvTemplateCode = 'TPL_10_CONTROLLO_SW';
  let bestScore = 0;

  for (const tpl of UNIVERSAL_CSV_TEMPLATE_LIST) {
    let score = 0;
    for (const col of tpl.productionColumns) {
      if (headerNorm.includes(col)) score += 5;
    }
    for (const col of tpl.alarmColumns) {
      if (headerNorm.includes(col)) score += 3;
    }
    for (const [stdCol, aliasList] of Object.entries(tpl.columnAliases)) {
      if (headerNorm.includes(stdCol)) score += 4;
      for (const alias of aliasList) {
        if (headerNorm.includes(alias)) score += 3;
      }
    }
    for (const kw of tpl.signatureKeywords) {
      if (haystack.includes(kw)) score += 2;
    }
    // Check matched plant machines in rows
    if (tpl.code === 'TPL_04_FINE_LINEA' && (haystack.includes('bema') || haystack.includes('raptor') || haystack.includes('pallet'))) {
      score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      bestCode = tpl.code;
    }
  }

  if (bestScore === 0 && plantMachines.length > 0 && selectedMachineRef) {
    bestCode = resolveUniversalTemplateCode(
      selectedMachineRef.templateCsv || selectedMachineRef.encyclopediaId,
      `${selectedMachineRef.nome} ${selectedMachineRef.categoria}`
    );
  }

  return { detectedUniversalTemplate: bestCode, streamType };
}

export function parsePlantCsvContent(
  csvText: string,
  plantMachines: PlantMachineRef[] = [],
  selectedMachineId: string = 'AUTO_DETECT',
  columnOverrides: Record<string, string> = {},
  fileName?: string
): ParsedPlantCsvResult {
  const cleanedCsv = csvText.replace(/^\uFEFF/, '');
  const lines = cleanedCsv.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('Il file CSV deve contenere almeno una riga di intestazione e almeno una riga di dati.');
  }

  const firstLine = lines[0];
  const separator = firstLine.includes(';') ? ';' : ',';
  const rawHeaderCols = splitCsvLine(firstLine, separator).map(c => c.replace(/^\uFEFF/, ''));
  const headerLower = rawHeaderCols.map(c => c.toLowerCase().trim());

  const nodeColIdx = headerLower.findIndex(
    c =>
      c.includes('macchina') ||
      c.includes('nodo') ||
      c.includes('asset') ||
      c.includes('device') ||
      c.includes('linea') ||
      c === 'machine_instance_id' ||
      c === 'serialnumber' ||
      c === 'deviceid' ||
      c === 'cameraid' ||
      c === 'robotid' ||
      c === 'controllername' ||
      c === 'machine_id' ||
      c === 'device_id' ||
      c === 'asset_id' ||
      c === 'equipment_id' ||
      c === 'tag_macchina' ||
      c === 'plc_id' ||
      c === 'unit_name' ||
      c === 'machineid' ||
      c === 'tag_strumento'
  );
  const instColIdx = headerLower.findIndex(
    c =>
      c === 'machine_instance_id' ||
      c === 'machine_id' ||
      c === 'device_id' ||
      c === 'asset_id' ||
      c === 'equipment_id' ||
      c === 'tag_macchina' ||
      c === 'plc_id' ||
      c === 'unit_name'
  );
  const encColIdx = headerLower.findIndex(c => c === 'encyclopedia_id');
  const tplColIdx = headerLower.findIndex(c => c === 'template_code' || c === 'csv_template');
  const stateColIdx = headerLower.findIndex(
    c =>
      c === 'operational_state' ||
      c === 'stato_operativo' ||
      c === 'packmlstate' ||
      c === 'packml_state' ||
      c === 'machine_state' ||
      c === 'stato_macchina' ||
      c === 'stato' ||
      c === 'status' ||
      c === 'state' ||
      c === 'opstate' ||
      c === 'robot_mode'
  );
  const alarmColIdx = headerLower.findIndex(
    c =>
      c === 'alarm_code' ||
      c === 'evento_o_allarme' ||
      c === 'alarmcode' ||
      c === 'alarm' ||
      c === 'error_code' ||
      c === 'fault_code' ||
      c === 'first_out_fault' ||
      c === 'codice_allarme' ||
      c === 'msgnr' ||
      c === 'errortype' ||
      c === 'eventcode' ||
      c === 'faultcode'
  );

  const paramColIdx = headerLower.findIndex(
    c =>
      c !== 'tag_strumento' &&
      (c.includes('parametro') ||
        c.includes('chiave') ||
        c === 'key' ||
        c === 'tag' ||
        c === 'tagname' ||
        c === 'tag_name' ||
        c === 'tagindex' ||
        c === 'varname' ||
        c.includes('variabile'))
  );
  const valColIdx = headerLower.findIndex(
    c =>
      c !== 'ph_valore' &&
      !c.endsWith('_valore') &&
      (c === 'valore' ||
        c === 'val' ||
        c === 'value' ||
        c === 'varvalue' ||
        c === 'lettura' ||
        c === 'misura')
  );

  const isVerticalKv = paramColIdx !== -1 && valColIdx !== -1 && paramColIdx !== valColIdx;
  const isWideMatrix = !isVerticalKv && rawHeaderCols.length >= 2;
  const rows: Array<Record<string, string>> = [];
  const extractedInputs: Record<string, any> = {};
  const foundNodesMap = new Map<string, { encyclopediaId?: string; machineInstanceId?: string }>();
  const extractedByMachine: Record<string, MachineExtractedTelemetry> = {};

  const selectedMachineRef = selectedMachineId !== 'AUTO_DETECT'
    ? plantMachines.find(m => m.id === selectedMachineId || m.encyclopediaId === selectedMachineId)
    : undefined;
  const selectedRoleHint = selectedMachineRef ? classifyMachineRole(`${selectedMachineRef.nome} ${selectedMachineRef.categoria}`) : 'ALTRO';

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const vals = splitCsvLine(line, separator);
    const rowObj: Record<string, string> = {};
    rawHeaderCols.forEach((col, cIdx) => {
      rowObj[col] = vals[cIdx] ?? '';
    });
    rows.push(rowObj);
  }

  const { detectedUniversalTemplate, streamType: baseStreamType } = detectUniversalTemplateAndStream(
    rawHeaderCols,
    rows,
    plantMachines,
    selectedMachineRef,
    fileName
  );

  const detectedHeaderOemPreset =
    detectOemPresetFromHeaders(rawHeaderCols) ||
    (headerLower.includes('msgnr') && headerLower.includes('text1')
      ? resolveOemCsvPresetForMachine({ manufacturer: 'Siemens' })
      : undefined);
  const oemPreset =
    detectedHeaderOemPreset ||
    (selectedMachineRef ? resolveOemCsvPresetForMachine(selectedMachineRef) : undefined);

  const hasNativeAlarmHeader =
    headerLower.includes('msgnr') ||
    headerLower.includes('alarmdescription') ||
    headerLower.includes('alarmtext') ||
    headerLower.includes('alarmmessage') ||
    headerLower.includes('errortype') ||
    headerLower.includes('eventcode');
  const hasNativeAlarmRow =
    alarmColIdx !== -1 &&
    rows.some(r => {
      const code = String(r[rawHeaderCols[alarmColIdx]] || '').trim().toUpperCase();
      return Boolean(code) && !['OK', 'NONE', '0', 'NO', '-', 'NORMAL', 'NORMALE'].includes(code);
    });
  const streamType: UniversalStreamType =
    baseStreamType === 'ALLARMI_EVENTI' || hasNativeAlarmRow || (hasNativeAlarmHeader && headerLower.includes('msgnr'))
      ? 'ALLARMI_EVENTI'
      : baseStreamType;

  const normalizeDecimalIfNeeded = (rawVal: string): string => {
    const trimmed = String(rawVal).trim();
    if (oemPreset?.decimalSeparator === ',' && /^-?\d+,\d+$/.test(trimmed)) {
      return trimmed.replace(',', '.');
    }
    return trimmed;
  };

  // Analisi intelligente delle colonne (per Wizard e mapping automatico/manuale)
  const columnAnalysis: CsvColumnAnalysis[] = rawHeaderCols.map(colName => {
    const samples = rows.slice(0, 6).map(r => r[colName]).filter(Boolean);
    const sampleValue = samples[0] ?? '';
    const override = columnOverrides[colName];
    if (override !== undefined) {
      if (override === '') {
        return { sourceColumn: colName, sampleValue, mappedTarget: '', confidence: 'unmapped', note: 'Esclusa manualmente nel wizard' };
      }
      const targetDef = CANONICAL_CSV_TARGETS.find(t => t.key === override);
      return {
        sourceColumn: colName,
        sampleValue,
        mappedTarget: override,
        confidence: 'manual',
        note: targetDef ? `Abbinata manualmente: ${targetDef.label} (${targetDef.calcs})` : 'Abbinata manualmente'
      };
    }
    const inferred = inferColumnMapping(colName, samples, selectedRoleHint);
    return {
      sourceColumn: colName,
      sampleValue,
      mappedTarget: inferred.target,
      confidence: inferred.confidence,
      note: inferred.note
    };
  });

  const colToTargetMap = new Map<string, string>();
  columnAnalysis.forEach(ca => {
    if (ca.mappedTarget && ca.mappedTarget !== '__METADATA__') {
      colToTargetMap.set(ca.sourceColumn, ca.mappedTarget);
    }
  });

  const ensureMachineBucket = (
    machineKey: string,
    templateCode: UniversalCsvTemplateCode,
    encyclopediaId?: string,
    opState?: string,
    alarmCode?: string
  ): MachineExtractedTelemetry => {
    if (!extractedByMachine[machineKey]) {
      extractedByMachine[machineKey] = {
        machineInstanceId: machineKey,
        encyclopediaId,
        templateCode,
        operationalState: opState || undefined,
        alarmCode: alarmCode || undefined,
        metrics: {},
      };
    } else {
      if (encyclopediaId && !extractedByMachine[machineKey].encyclopediaId) {
        extractedByMachine[machineKey].encyclopediaId = encyclopediaId;
      }
      if (opState) extractedByMachine[machineKey].operationalState = opState;
      if (alarmCode) extractedByMachine[machineKey].alarmCode = alarmCode;
    }
    return extractedByMachine[machineKey];
  };

  for (const rowObj of rows) {
    const rawRowInst = instColIdx !== -1 ? (rowObj[rawHeaderCols[instColIdx]] || '').trim() : '';
    const rawRowEnc = encColIdx !== -1 ? (rowObj[rawHeaderCols[encColIdx]] || '').trim() : '';
    const rawRowTpl = tplColIdx !== -1 ? (rowObj[rawHeaderCols[tplColIdx]] || '').trim() : '';
    const rawRowNode = nodeColIdx !== -1 ? (rowObj[rawHeaderCols[nodeColIdx]] || '').trim() : '';
    const rawRowState = stateColIdx !== -1 ? (rowObj[rawHeaderCols[stateColIdx]] || '').trim() : '';
    const rawRowAlarm = alarmColIdx !== -1 ? (rowObj[rawHeaderCols[alarmColIdx]] || '').trim() : '';

    const matchedMachine = findMatchingPlantMachine(
      rawRowNode || rawRowInst || rawRowEnc,
      plantMachines,
      rawRowEnc,
      rawRowInst
    );

    const rowNodeDisplay = rawRowNode || rawRowInst || rawRowEnc;
    if (rowNodeDisplay) {
      foundNodesMap.set(rowNodeDisplay, {
        encyclopediaId: rawRowEnc || matchedMachine?.encyclopediaId,
        machineInstanceId: rawRowInst || matchedMachine?.id,
      });
    }

    const bucketKey =
      rawRowInst ||
      matchedMachine?.id ||
      rawRowEnc ||
      rawRowNode ||
      selectedMachineRef?.id ||
      'PLANT_GLOBAL';

    const resolvedEnc =
      rawRowEnc ||
      matchedMachine?.encyclopediaId ||
      selectedMachineRef?.encyclopediaId ||
      (/^G[1-4]-[A-Z0-9]+-[A-Z0-9]+-\d+$/i.test(rawRowNode) ? rawRowNode.toUpperCase() : undefined);

    const rowTemplateCode: UniversalCsvTemplateCode = rawRowTpl
      ? resolveUniversalTemplateCode(rawRowTpl, matchedMachine?.categoria)
      : resolvedEnc || matchedMachine?.templateCsv
        ? resolveUniversalTemplateCode(resolvedEnc || matchedMachine?.templateCsv, matchedMachine?.categoria)
        : detectedUniversalTemplate;

    const machineBucket = ensureMachineBucket(
      bucketKey,
      rowTemplateCode,
      resolvedEnc,
      rawRowState,
      rawRowAlarm
    );
    const tplProjection = UNIVERSAL_CSV_TEMPLATES[rowTemplateCode]?.canonicalProjection || {};

    if (isWideMatrix) {
      const effectiveNodeName = rawRowNode || matchedMachine?.nome || selectedMachineRef?.nome || selectedMachineRef?.id || '';
      const nodeRole = classifyMachineRole(effectiveNodeName);

      rawHeaderCols.forEach(colName => {
        const rawVal = rowObj[colName];
        if (rawVal === undefined || rawVal === '') return;

        // Se c'è una colonna esplicita con mapping manuale escluso (`override === ''`), rispettala
        if (columnOverrides[colName] === '') return;

        const lcCol = colName.toLowerCase().trim().replace(/[\s-]+/g, '_');
        const isUniversalHeader =
          lcCol === 'timestamp_iso' ||
          lcCol === 'timestamp' ||
          lcCol === 'timestring' ||
          lcCol === 'dateandtime' ||
          lcCol === 'datetime' ||
          lcCol === 'time_ms' ||
          lcCol === 'millitm' ||
          lcCol === 'validity' ||
          lcCol === 'marker' ||
          lcCol === 'machine_instance_id' ||
          lcCol === 'encyclopedia_id' ||
          lcCol === 'operational_state' ||
          lcCol === 'alarm_code' ||
          lcCol === 'template_code' ||
          lcCol === 'serialnumber' ||
          lcCol === 'cameraid' ||
          lcCol === 'robotid' ||
          lcCol === 'controllername' ||
          lcCol === 'machineid' ||
          lcCol === 'machine_id' ||
          lcCol === 'device_id' ||
          lcCol === 'asset_id' ||
          lcCol === 'equipment_id' ||
          lcCol === 'tag_macchina' ||
          lcCol === 'plc_id' ||
          lcCol === 'unit_name' ||
          lcCol === 'status' ||
          lcCol === 'state' ||
          lcCol === 'machine_state' ||
          lcCol === 'packml_state' ||
          lcCol === 'stato' ||
          lcCol === 'stato_macchina' ||
          lcCol === 'alarm' ||
          lcCol === 'error_code' ||
          lcCol === 'fault_code' ||
          lcCol === 'first_out_fault' ||
          lcCol === 'codice_allarme' ||
          lcCol === 'tag_strumento' ||
          lcCol === 'msgnr';

        // Instradamento specifico per colonna generica temperatura_media_c e pezzi_prodotti in Log Eventi
        if (lcCol === 'temperatura_media_c' && columnOverrides[colName] === undefined) {
          const parsedTemp = parseFlexibleInput(normalizeDecimalIfNeeded(rawVal), colName);
          if (parsedTemp !== undefined) {
            machineBucket.metrics[colName] = parsedTemp;
            if (nodeRole === 'LGV') {
              extractedInputs.temperatura_batterie_c = parsedTemp;
            } else if (nodeRole === 'RAPTOR') {
              extractedInputs.temp_testina_termica_c = parsedTemp;
            } else if (extractedInputs.temperatura_media_c === undefined) {
              extractedInputs.temperatura_media_c = parsedTemp;
            }
          }
          return;
        }

        if (lcCol === 'pezzi_prodotti' && columnOverrides[colName] === undefined) {
          const parsedQty = parseFlexibleInput(normalizeDecimalIfNeeded(rawVal), colName);
          if (parsedQty !== undefined) {
            machineBucket.metrics[colName] = parsedQty;
            if (nodeRole === 'WOODPECKER' && Number(parsedQty) > 0) {
              extractedInputs.throughput_pallet_ora = parsedQty;
            }
          }
          if (nodeRole === 'WOODPECKER') return;
        }

        const presetAlias = oemPreset?.nativeAliases?.[lcCol];
        const validPresetAlias =
          presetAlias &&
          presetAlias !== 'parametro' &&
          presetAlias !== 'valore' &&
          presetAlias !== 'timestamp_iso' &&
          presetAlias !== 'machine_instance_id' &&
          presetAlias !== 'operational_state' &&
          presetAlias !== 'alarm_code' &&
          presetAlias !== 'alarm_description'
            ? presetAlias
            : undefined;
        const manualOverride = columnOverrides[colName];
        const mappedTarget = (manualOverride ? colToTargetMap.get(colName) : undefined) || validPresetAlias || colToTargetMap.get(colName) || tplProjection[lcCol];
        const keyToWrite = mappedTarget || colName;
        const parsed = parseFlexibleInput(normalizeDecimalIfNeeded(rawVal), keyToWrite);
        if (parsed !== undefined) {
          if (!isUniversalHeader || manualOverride) {
            machineBucket.metrics[colName] = parsed;
            if (mappedTarget && mappedTarget !== colName) {
              machineBucket.metrics[mappedTarget] = parsed;
            }
          }
          if (!isUniversalHeader || manualOverride) {
            extractedInputs[colName] = parsed;
          }
          if (mappedTarget && mappedTarget !== colName) {
            extractedInputs[mappedTarget] = parsed;
          }
        }
      });

      const localNotesBucket: Record<string, any> = {};
      extractMetricsFromEventNote(nodeRole, rowObj, localNotesBucket);
      Object.entries(localNotesBucket).forEach(([k, v]) => {
        extractedInputs[k] = v;
        machineBucket.metrics[k] = v;
      });
    } else {
      const paramKey = paramColIdx !== -1 ? (rowObj[rawHeaderCols[paramColIdx]] || '') : (rawHeaderCols[0] ? (rowObj[rawHeaderCols[0]] || '') : '');
      const valRaw = valColIdx !== -1 ? rowObj[rawHeaderCols[valColIdx]] : (rawHeaderCols[1] ? rowObj[rawHeaderCols[1]] : undefined);

      if (paramKey && valRaw !== undefined && valRaw !== '') {
        const inferred = inferColumnMapping(paramKey, [valRaw], selectedRoleHint);
        const canonicalKey = inferred.target && inferred.target !== '__METADATA__' ? inferred.target : paramKey;
        const parsed = parseFlexibleInput(normalizeDecimalIfNeeded(valRaw), canonicalKey);
        if (parsed !== undefined) {
          extractedInputs[paramKey] = parsed;
          machineBucket.metrics[paramKey] = parsed;
          if (canonicalKey !== paramKey) {
            extractedInputs[canonicalKey] = parsed;
            machineBucket.metrics[canonicalKey] = parsed;
          }
        }
      }
    }
  }

  if (selectedMachineRef) {
    extractedInputs.macchina_riferimento = selectedMachineRef.id;
  }

  const existing: string[] = [];
  const unknown: string[] = [];
  foundNodesMap.forEach((hints, nodeName) => {
    if (matchesExistingPlantMachine(nodeName, plantMachines, hints.encyclopediaId, hints.machineInstanceId)) {
      existing.push(nodeName);
    } else {
      unknown.push(nodeName);
    }
  });

  const isHighSpeed = rawHeaderCols.some(c => {
    const lc = c.toLowerCase();
    return lc.includes('hz') || lc.includes('vibraz') || lc.includes('accelerazion') || lc.includes('rpm') || lc.includes('timestamp_ms');
  });

  const detectedFormat: 'multi_node' | 'single_machine' | 'vertical_kv' = !isWideMatrix
    ? 'vertical_kv'
    : isHighSpeed
      ? 'single_machine'
      : 'multi_node';

  return {
    columns: rawHeaderCols,
    rows,
    extractedInputs,
    detectedNodes: { existing, unknown },
    isHighSpeed,
    detectedFormat,
    columnAnalysis,
    detectedUniversalTemplate,
    streamType,
    extractedByMachine,
    detectedOemPresetId: oemPreset?.id,
    detectedOemPresetLabel: oemPreset?.label,
  };
}
