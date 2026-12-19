/**
 * Registro canonico dei 10 Template CSV Universali per JOKER 80 / SM.I.LE80.
 * Consolida tutti i costruttori mondiali (G1-G4) e tutti gli asset storici Elettric80 / Bema
 * in esattamente 10 schemi normalizzati con proiezione automatica sui parametri dei 21 calcoli quantistici.
 */

export type UniversalCsvTemplateCode =
  | 'TPL_01_ROBOTICA'
  | 'TPL_02_VEICOLI_MOBILI'
  | 'TPL_03_INTRALOGISTICA'
  | 'TPL_04_FINE_LINEA'
  | 'TPL_05_SMART_TRACK'
  | 'TPL_06_MACCHINE_OEM'
  | 'TPL_07_CONTROLLO_QUALITA'
  | 'TPL_08_FLUIDI_PROCESSO'
  | 'TPL_09_STRUMENTAZIONE'
  | 'TPL_10_CONTROLLO_SW';

export type UniversalStreamType = 'PRODUZIONE_KPI' | 'ALLARMI_EVENTI';

export const UNIVERSAL_MANDATORY_HEADER = [
  'timestamp_iso',
  'machine_instance_id',
  'encyclopedia_id',
  'operational_state',
  'alarm_code',
] as const;

export interface UniversalCsvTemplateSpec {
  code: UniversalCsvTemplateCode;
  order: number;
  label: string;
  familyDescription: string;
  mandatoryHeader: readonly string[];
  productionColumns: string[];
  alarmColumns: string[];
  columnAliases: Record<string, string[]>;
  canonicalProjection: Record<string, string>;
  signatureKeywords: string[];
  categoryCodes: string[];
  sampleValues: Record<string, string | number>;
}

export const UNIVERSAL_CSV_TEMPLATES: Record<UniversalCsvTemplateCode, UniversalCsvTemplateSpec> = {
  TPL_01_ROBOTICA: {
    code: 'TPL_01_ROBOTICA',
    order: 1,
    label: '01 · Robotica Fissa (Antropomorfi, Delta, SCARA, Cobot)',
    familyDescription:
      'Bracci articolati 4/6 assi, ragni Delta ad alta cadenza, SCARA e Cobot collaborativi con monitoraggio coppia, vuoto pinza e termica giunti.',
    mandatoryHeader: UNIVERSAL_MANDATORY_HEADER,
    productionColumns: [
      'cicli_minuto',
      'coppia_motori_nm',
      'pressione_vuoto_bar',
      'temp_giunti_c',
      'corrente_assi_a',
      'vibrazione_polso_g',
      'payload_kg',
      'ripetibilita_mm',
      'oee_locale_pct',
      'pezzi_prodotti',
    ],
    alarmColumns: [
      'alarm_severity',
      'alarm_description',
      'asse_coinvolto',
      'coppia_picco_nm',
      'pressione_vuoto_bar',
      'temp_giunti_c',
    ],
    columnAliases: {
      cicli_minuto: ['pick_minuto', 'cadenza_cicli_min', 'cicli_ora', 'cicli_robotico_minuto'],
      coppia_motori_nm: ['coppia_max_nm', 'coppia_picco_nm', 'torque_nm', 'coppia_nm'],
      pressione_vuoto_bar: ['vuoto_pinza_bar', 'pressione_vuoto', 'vacuum_bar', 'livello_vuoto_kpa'],
      temp_giunti_c: ['temp_motori_c', 'temp_giunto_max_c', 'temperatura_giunti_c', 'temp_riduttori_c'],
      corrente_assi_a: ['corrente_media_a', 'assorbimento_a', 'current_a'],
      vibrazione_polso_g: ['vibrazione_g', 'accelerazione_g'],
      pezzi_prodotti: ['colli_ora', 'cadenza_colli_ora', 'cicli_completati_turno'],
    },
    canonicalProjection: {
      pressione_vuoto_bar: 'pressione_vuoto_bar',
      coppia_motori_nm: 'coppia_motori_nm',
      cicli_minuto: 'throughput_pallet_ora',
      vibrazione_polso_g: 'vibrazione_cuscinetti_g',
    },
    signatureKeywords: ['coppia', 'giunt', 'scara', 'delta', 'cobot', 'polso', 'vacuum', 'vuoto', 'payload'],
    categoryCodes: ['ROB', 'DEL', 'SCR', 'COB'],
    sampleValues: {
      timestamp_iso: '2026-04-10T08:15:00Z',
      machine_instance_id: 'M-PLT-FAN-ROB-01',
      encyclopedia_id: 'G2-FAN-ROB-01',
      operational_state: 'IN_MARCIA',
      alarm_code: 'OK',
      cicli_minuto: 24.5,
      coppia_motori_nm: 318.0,
      pressione_vuoto_bar: -0.84,
      temp_giunti_c: 42.3,
      corrente_assi_a: 11.4,
      vibrazione_polso_g: 0.19,
      payload_kg: 18.5,
      ripetibilita_mm: 0.04,
      oee_locale_pct: 95.1,
      pezzi_prodotti: 1420,
    },
  },

  TPL_02_VEICOLI_MOBILI: {
    code: 'TPL_02_VEICOLI_MOBILI',
    order: 2,
    label: '02 · Veicoli Mobili Autonomi (LGV, AGV, AMR, Flash-Charge)',
    familyDescription:
      'Navette laser-guidate E80 Dragon/Eagle/Elephant/Giraffe/Falcon, AGV/AMR e stazioni opportunity charging.',
    mandatoryHeader: UNIVERSAL_MANDATORY_HEADER,
    productionColumns: [
      'navette_attive',
      'soc_medio_flotta_pct',
      'temperatura_batterie_c',
      'velocita_ms',
      'carico_kg',
      'nodi_critici',
      'potenza_erogata_totale_kw',
      'corrente_carica_a',
      'navigazione_slam_pct',
      'missioni_ora',
    ],
    alarmColumns: [
      'alarm_severity',
      'alarm_description',
      'corsia_o_nodo',
      'soc_medio_flotta_pct',
      'temperatura_batterie_c',
      'ostacolo_rilevato_mm',
    ],
    columnAliases: {
      soc_medio_flotta_pct: ['batteria_soc_pct', 'batteria_soc', 'stato_carica_medio_soc', 'soc', 'battery_pct'],
      temperatura_batterie_c: ['temperatura_bms_c', 'temperatura_litio_c', 'temp_batteria_c'],
      velocita_ms: ['velocita_crociera_ms', 'velocita_traslazione_ms', 'speed_ms'],
      carico_kg: ['carico_presente_kg', 'peso_totale_trasportato_kg', 'carico_trasportato_kg'],
      navette_attive: ['veicoli_in_servizio', 'veicoli_attivi'],
      potenza_erogata_totale_kw: ['potenza_erogata_kw', 'kw_ricarica'],
      missioni_ora: ['missioni_ora_completate'],
    },
    canonicalProjection: {
      navette_attive: 'navette_attive',
      nodi_critici: 'nodi_critici',
      soc_medio_flotta_pct: 'soc_medio_flotta_pct',
      temperatura_batterie_c: 'temperatura_batterie_c',
      potenza_erogata_totale_kw: 'potenza_erogata_totale_kw',
    },
    signatureKeywords: ['lgv', 'agv', 'amr', 'soc', 'bms', 'navett', 'forch', 'flash_charge', 'slam'],
    categoryCodes: ['LGV', 'AMR'],
    sampleValues: {
      timestamp_iso: '2026-04-10T08:15:00Z',
      machine_instance_id: 'M-PLT-E80-LGV-01',
      encyclopedia_id: 'G3-E80-LGV-10',
      operational_state: 'IN_MARCIA',
      alarm_code: 'OK',
      navette_attive: 14,
      soc_medio_flotta_pct: 84.5,
      temperatura_batterie_c: 29.8,
      velocita_ms: 1.9,
      carico_kg: 1250,
      nodi_critici: 2,
      potenza_erogata_totale_kw: 48.5,
      corrente_carica_a: 112.0,
      navigazione_slam_pct: 99.6,
      missioni_ora: 156,
    },
  },

  TPL_03_INTRALOGISTICA: {
    code: 'TPL_03_INTRALOGISTICA',
    order: 3,
    label: '03 · Intralogistica (AS/RS, Shuttle, Sorter, Nastri, Baie YMS/ATLS)',
    familyDescription:
      'Magazzini SmartStore e AutoStore, trasloelevatori, satelliti SmartShuttle, convogliatori, rulliere e baie carico camion ATLS.',
    mandatoryHeader: UNIVERSAL_MANDATORY_HEADER,
    productionColumns: [
      'saturazione_wms',
      'celle_libere_3d',
      'baie_libere',
      'baie_totali',
      'camion_attesa',
      'minuti_ritardo',
      'saturazione_buffer',
      'pressione_pattini_bar',
      'micro_inclinazione',
      'peso_bilancia_kg',
      'velocita_traslazione_ms',
      'missioni_ora',
    ],
    alarmColumns: [
      'alarm_severity',
      'alarm_description',
      'corsia_o_baia',
      'saturazione_wms',
      'minuti_ritardo',
      'micro_inclinazione',
      'carico_pattini_integri',
    ],
    columnAliases: {
      saturazione_wms: ['saturazione_capacita_pct', 'saturazione_pct', 'fill_rate_pct'],
      celle_libere_3d: ['canali_disponibili', 'free_cells'],
      minuti_ritardo: ['ritardo_stimato_minuti', 'tempo_sosta_minuti', 'delay_min'],
      camion_attesa: ['truck_wait', 'camion_coda'],
      peso_bilancia_kg: ['peso_lordo_kg', 'carico_supportato_kg'],
      velocita_traslazione_ms: ['velocita_nastro_ms', 'velocita_corsa_ms', 'velocita_ms'],
    },
    canonicalProjection: {
      saturazione_wms: 'saturazione_wms',
      celle_libere_3d: 'celle_libere_3d',
      baie_libere: 'baie_libere',
      baie_totali: 'baie_totali',
      camion_attesa: 'camion_attesa',
      minuti_ritardo: 'minuti_ritardo',
      saturazione_buffer: 'saturazione_buffer',
      pressione_pattini_bar: 'pressione_pattini_bar',
      micro_inclinazione: 'micro_inclinazione',
      peso_bilancia_kg: 'peso_bilancia_kg',
    },
    signatureKeywords: ['asrs', 'smartstore', 'shuttle', 'baia', 'atls', 'camion', 'wms', 'pattin', 'rullier', 'sorter'],
    categoryCodes: ['ASR', 'CNV', 'BAI'],
    sampleValues: {
      timestamp_iso: '2026-04-10T08:15:00Z',
      machine_instance_id: 'M-PLT-E80-ASR-01',
      encyclopedia_id: 'G3-E80-ASR-01',
      operational_state: 'IN_MARCIA',
      alarm_code: 'OK',
      saturazione_wms: 86.4,
      celle_libere_3d: 2510,
      baie_libere: 5,
      baie_totali: 14,
      camion_attesa: 3,
      minuti_ritardo: 12,
      saturazione_buffer: 0.62,
      pressione_pattini_bar: 26.5,
      micro_inclinazione: 0.08,
      peso_bilancia_kg: 920.0,
      velocita_traslazione_ms: 3.8,
      missioni_ora: 176,
    },
  },

  TPL_04_FINE_LINEA: {
    code: 'TPL_04_FINE_LINEA',
    order: 4,
    label: '04 · Fine Linea & Packaging (Fasciatori Bema, Pallettizzatori, Riempitrici, Raptor)',
    familyDescription:
      'Fasciatori Silkworm/Robopac, pallettizzatori strati/robot, etichettatrici Raptor SSCC, imbottigliatrici e confezionatrici OEM.',
    mandatoryHeader: UNIVERSAL_MANDATORY_HEADER,
    productionColumns: [
      'rpm_rotazione',
      'vibrazione_g',
      'tensione_film_n',
      'pre_stiro_pct',
      'velocita_film_ms',
      'spessore_film_micron',
      'throughput_pallet_h',
      'temperatura_inverter_c',
      'pressione_vuoto_bar',
      'sscc_code',
      'qualita_stampa_iso',
      'temp_testina_c',
      'contrasto_ottico_pct',
      'umidita_rilevata',
    ],
    alarmColumns: [
      'alarm_severity',
      'alarm_description',
      'vibrazione_g',
      'tensione_film_n',
      'temperatura_inverter_c',
      'temp_testina_c',
      'sscc_code',
    ],
    columnAliases: {
      rpm_rotazione: ['rpm_tavola_bema', 'giri_minuto_rpm', 'rpm_anello', 'velocita_rotazione_rpm'],
      vibrazione_g: ['vibrazione_cuscinetti_g', 'accelerazione_g', 'vibrazione_cuscinetti_bema_g'],
      tensione_film_n: ['tensione_newton', 'tensione_film_n', 'tensione_trazione_newton'],
      pre_stiro_pct: ['tensione_film_pre_stiro_pct', 'prestiro_pct', 'pre_stretch_pct'],
      velocita_film_ms: ['velocita_svolgimento'],
      throughput_pallet_h: ['pallet_ora', 'throughput_pallet_ora', 'cadenza_pallet_ora', 'bottiglie_ora'],
      temp_testina_c: ['temp_testina_termica_c', 'temperatura_testina_c'],
      pressione_vuoto_bar: ['vuoto_ventose_bar'],
    },
    canonicalProjection: {
      rpm_rotazione: 'rpm_tavola_bema',
      vibrazione_g: 'vibrazione_cuscinetti_g',
      tensione_film_n: 'tensione_newton',
      pre_stiro_pct: 'pre_stiro_pct',
      velocita_film_ms: 'velocita_svolgimento',
      spessore_film_micron: 'spessore_film_micron',
      throughput_pallet_h: 'throughput_pallet_ora',
      pressione_vuoto_bar: 'pressione_vuoto_bar',
      sscc_code: 'sscc_code',
      qualita_stampa_iso: 'qualita_stampa_iso',
      temp_testina_c: 'temp_testina_termica_c',
      contrasto_ottico_pct: 'contrasto_ottico_pct',
      umidita_rilevata: 'umidita_rilevata',
    },
    signatureKeywords: ['bema', 'silkworm', 'tensione', 'pre_stiro', 'prestiro', 'film', 'raptor', 'sscc', 'pallettizz', 'bottigl'],
    categoryCodes: ['FAS', 'PAL', 'ETI', 'IMB', 'CNF', 'FRM'],
    sampleValues: {
      timestamp_iso: '2026-04-10T08:15:00Z',
      machine_instance_id: 'M-PLT-E80-FAS-01',
      encyclopedia_id: 'G3-E80-FAS-01',
      operational_state: 'IN_MARCIA',
      alarm_code: 'OK',
      rpm_rotazione: 34.5,
      vibrazione_g: 0.36,
      tensione_film_n: 175.0,
      pre_stiro_pct: 295,
      velocita_film_ms: 2.1,
      spessore_film_micron: 23,
      throughput_pallet_h: 88,
      temperatura_inverter_c: 51.4,
      pressione_vuoto_bar: -0.85,
      sscc_code: '080332190000458129',
      qualita_stampa_iso: 'A',
      temp_testina_c: 57.5,
      contrasto_ottico_pct: 94.2,
      umidita_rilevata: 46.0,
    },
  },

  TPL_05_SMART_TRACK: {
    code: 'TPL_05_SMART_TRACK',
    order: 5,
    label: '05 · Smart Track & Levitazione Magnetica (XTS, XPlanar, ACOPOStrak/6D, FLOW6D, iTRAK)',
    familyDescription:
      'Sistemi meccatronici a carrelli magnetici indipendenti e levitazione planare 2D/6D ad altissima dinamica.',
    mandatoryHeader: UNIVERSAL_MANDATORY_HEADER,
    productionColumns: [
      'mover_attivi',
      'velocita_mover_ms',
      'accelerazione_mover_ms2',
      'corrente_bus_dc_a',
      'potenza_bus_kw',
      'temp_statore_c',
      'errore_inseguimento_um',
      'gap_levitazione_mm',
      'cadenza_pezzi_min',
    ],
    alarmColumns: [
      'alarm_severity',
      'alarm_description',
      'segmento_track_id',
      'mover_id',
      'temp_statore_c',
      'errore_inseguimento_um',
    ],
    columnAliases: {
      mover_attivi: ['navette_attive', 'carrier_attivi'],
      velocita_mover_ms: ['velocita_slider_ms', 'velocita_ms'],
      corrente_bus_dc_a: ['corrente_bus_a', 'corrente_ampere'],
      potenza_bus_kw: ['potenza_kw', 'potenza_erogata_totale_kw'],
      temp_statore_c: ['temp_modulo_c', 'temp_drive_c', 'temp_inverter_c'],
      cadenza_pezzi_min: ['pezzi_minuto'],
    },
    canonicalProjection: {
      potenza_bus_kw: 'potenza_erogata_totale_kw',
      cadenza_pezzi_min: 'throughput_pallet_ora',
    },
    signatureKeywords: ['mover', 'xplanar', 'xts', 'acopostrak', 'flow6d', 'itrak', 'levitazion', 'statore', 'mc12'],
    categoryCodes: ['TRK'],
    sampleValues: {
      timestamp_iso: '2026-04-10T08:15:00Z',
      machine_instance_id: 'M-PLT-BEC-DRV-01',
      encyclopedia_id: 'G1-BEC-DRV-01',
      operational_state: 'IN_MARCIA',
      alarm_code: 'OK',
      mover_attivi: 24,
      velocita_mover_ms: 4.0,
      accelerazione_mover_ms2: 28.5,
      corrente_bus_dc_a: 22.1,
      potenza_bus_kw: 18.4,
      temp_statore_c: 44.8,
      errore_inseguimento_um: 12.0,
      gap_levitazione_mm: 2.5,
      cadenza_pezzi_min: 210,
    },
  },

  TPL_06_MACCHINE_OEM: {
    code: 'TPL_06_MACCHINE_OEM',
    order: 6,
    label: '06 · Macchine OEM & Impianti Specializzati (CNC, Presse, Forni, Molini, Estrusione)',
    familyDescription:
      'Centri di lavoro CNC, presse ceramiche/stampaggio SACMI, forni, molini e linee di estrusione Bühler con controllo mandrino, forza e resa.',
    mandatoryHeader: UNIVERSAL_MANDATORY_HEADER,
    productionColumns: [
      'mandrino_rpm',
      'vibrazione_mandrino_g',
      'pressione_pressa_bar',
      'temperatura_processo_c',
      'assorbimento_assi_kw',
      'scostamento_contorno_um',
      'cadenza_pezzi_ora',
      'scarti_pct',
      'tonnellate_ora',
    ],
    alarmColumns: [
      'alarm_severity',
      'alarm_description',
      'programma_nc_o_ricetta',
      'vibrazione_mandrino_g',
      'pressione_pressa_bar',
      'temperatura_processo_c',
    ],
    columnAliases: {
      mandrino_rpm: ['spindle_rpm', 'giri_mandrino'],
      pressione_pressa_bar: ['pressione_idraulica_bar'],
      assorbimento_assi_kw: ['potenza_kw'],
      cadenza_pezzi_ora: ['pezzi_ora'],
      scarti_pct: ['scarti_visione_pct'],
      vibrazione_mandrino_g: ['vibrazione_g'],
    },
    canonicalProjection: {
      mandrino_rpm: 'rpm_tavola_bema',
      vibrazione_mandrino_g: 'vibrazione_cuscinetti_g',
      assorbimento_assi_kw: 'potenza_erogata_totale_kw',
      pressione_pressa_bar: 'pressione_pattini_bar',
      cadenza_pezzi_ora: 'throughput_pallet_ora',
    },
    signatureKeywords: ['cnc', 'sinumerik', 'mandrin', 'pressa', 'sacmi', 'buhler', 'molin', 'estrus', 'forno'],
    categoryCodes: ['CNC', 'INS', 'MLN'],
    sampleValues: {
      timestamp_iso: '2026-04-10T08:15:00Z',
      machine_instance_id: 'M-PLT-SIE-CNC-01',
      encyclopedia_id: 'G1-SIE-CNC-01',
      operational_state: 'IN_MARCIA',
      alarm_code: 'OK',
      mandrino_rpm: 12400,
      vibrazione_mandrino_g: 0.14,
      pressione_pressa_bar: 240.0,
      temperatura_processo_c: 58.2,
      assorbimento_assi_kw: 18.4,
      scostamento_contorno_um: 2.1,
      cadenza_pezzi_ora: 1800,
      scarti_pct: 0.12,
      tonnellate_ora: 14.2,
    },
  },

  TPL_07_CONTROLLO_QUALITA: {
    code: 'TPL_07_CONTROLLO_QUALITA',
    order: 7,
    label: '07 · Controllo Qualità, Visione & Ispezione (Woodpecker, Cognex, Keyence, SICK, X-Ray)',
    familyDescription:
      'Stazioni Woodpecker integrità legno/pallet, telecamere 2D/3D Deep Learning, scanner safety LiDAR, selezionatrici ottiche e pesa pallet.',
    mandatoryHeader: UNIVERSAL_MANDATORY_HEADER,
    productionColumns: [
      'throughput_pallet_ora',
      'umidita_legno_pct',
      'forza_deformazione_pattini_n',
      'percentuale_conformita_pct',
      'difetti_rilevati_count',
      'match_ottico_pct',
      'tempo_elaborazione_ms',
      'peso_bilancia_kg',
      'sagoma_fuori_asse',
      'letture_codici_ora',
    ],
    alarmColumns: [
      'alarm_severity',
      'alarm_description',
      'causa_scarto',
      'umidita_legno_pct',
      'forza_deformazione_pattini_n',
      'sagoma_fuori_asse',
    ],
    columnAliases: {
      throughput_pallet_ora: ['pallet_ispezionati_ora', 'pezzi_prodotti'],
      umidita_legno_pct: ['wood_humidity_pct', 'umidita_legno'],
      forza_deformazione_pattini_n: ['forza_pattini_n', 'flessione_media_mm'],
      match_ottico_pct: ['affidabilita_matching_pct', 'analisi_ok_pct'],
      tempo_elaborazione_ms: ['tempo_analisi_immagine_ms'],
      letture_codici_ora: ['codici_ora', 'letture_ora', 'letture_barcode_ora', 'codici_barcode_letti_ora'],
      peso_bilancia_kg: ['peso_lordo_kg', 'peso_cella_kg'],
    },
    canonicalProjection: {
      throughput_pallet_ora: 'throughput_pallet_ora',
      umidita_legno_pct: 'umidita_legno_pct',
      forza_deformazione_pattini_n: 'forza_deformazione_pattini_n',
      peso_bilancia_kg: 'peso_bilancia_kg',
      sagoma_fuori_asse: 'sagoma_fuori_asse',
      match_ottico_pct: 'contrasto_ottico_pct',
    },
    signatureKeywords: ['woodpecker', 'vision', 'cognex', 'keyence', 'barcode', 'ottic', 'umidita_legno', 'sagoma', 'ispez'],
    categoryCodes: ['ISP', 'VIS'],
    sampleValues: {
      timestamp_iso: '2026-04-10T08:15:00Z',
      machine_instance_id: 'M-PLT-E80-ISP-01',
      encyclopedia_id: 'G3-E80-ISP-01',
      operational_state: 'IN_MARCIA',
      alarm_code: 'OK',
      throughput_pallet_ora: 225,
      umidita_legno_pct: 14.8,
      forza_deformazione_pattini_n: 1480.0,
      percentuale_conformita_pct: 98.7,
      difetti_rilevati_count: 2,
      match_ottico_pct: 99.94,
      tempo_elaborazione_ms: 19,
      peso_bilancia_kg: 842.5,
      sagoma_fuori_asse: 'NO',
      letture_codici_ora: 4200,
    },
  },

  TPL_08_FLUIDI_PROCESSO: {
    code: 'TPL_08_FLUIDI_PROCESSO',
    order: 8,
    label: '08 · Fluidi di Processo, Valvole, Pneumatica & Oleodinamica (Festo, SMC, GEA, Bürkert, Parker)',
    familyDescription:
      'Isole valvole, pneumatica, oleodinamica ad alta pressione, omogeneizzatori, separatori, valvole asettiche e chiller di processo.',
    mandatoryHeader: UNIVERSAL_MANDATORY_HEADER,
    productionColumns: [
      'pressione_linea_bar',
      'portata_fluido_l_h',
      'apertura_valvola_pct',
      'temperatura_fluido_c',
      'perdita_aria_nl_min',
      'vibrazione_pompa_g',
      'pressione_omog_bar',
      'assorbimento_kw',
    ],
    alarmColumns: [
      'alarm_severity',
      'alarm_description',
      'circuito_id',
      'pressione_linea_bar',
      'temperatura_fluido_c',
      'vibrazione_pompa_g',
    ],
    columnAliases: {
      pressione_linea_bar: ['pressione_aria_bar', 'pressione_idraulica_bar', 'pressione_vapore_bar'],
      portata_fluido_l_h: ['portata_litri_ora', 'portata_aria_nl_min', 'portata_m3h'],
      temperatura_fluido_c: ['temp_olio_c', 'temp_acqua_chiller_c', 'temp_chiller_c'],
      apertura_valvola_pct: ['corsa_valvola_pct'],
      vibrazione_pompa_g: ['vibrazione_centrifuga_g'],
    },
    canonicalProjection: {
      pressione_linea_bar: 'pressione_pattini_bar',
      vibrazione_pompa_g: 'vibrazione_cuscinetti_g',
      assorbimento_kw: 'potenza_erogata_totale_kw',
    },
    signatureKeywords: ['valvol', 'pneum', 'idraul', 'oleodin', 'chiller', 'pompa', 'omog', 'festo', 'smc', 'burkert', 'parker'],
    categoryCodes: ['VAL', 'PNU', 'HYD'],
    sampleValues: {
      timestamp_iso: '2026-04-10T08:15:00Z',
      machine_instance_id: 'M-PLT-GEA-VAL-01',
      encyclopedia_id: 'G4-GEA-VAL-01',
      operational_state: 'IN_MARCIA',
      alarm_code: 'OK',
      pressione_linea_bar: 6.1,
      portata_fluido_l_h: 18500,
      apertura_valvola_pct: 68.0,
      temperatura_fluido_c: 18.5,
      perdita_aria_nl_min: 3.4,
      vibrazione_pompa_g: 0.28,
      pressione_omog_bar: 210.0,
      assorbimento_kw: 34.0,
    },
  },

  TPL_09_STRUMENTAZIONE: {
    code: 'TPL_09_STRUMENTAZIONE',
    order: 9,
    label: '09 · Strumentazione di Campo & Analizzatori (Endress+Hauser, VEGA, KROHNE, WIKA, SITRANS)',
    familyDescription:
      'Misuratori di portata massica Coriolis, radar livello 80 GHz, trasmettitori pressione/temperatura e analizzatori chimico-fisici.',
    mandatoryHeader: UNIVERSAL_MANDATORY_HEADER,
    productionColumns: [
      'portata_massica_kg_h',
      'livello_serbatoio_pct',
      'pressione_processo_bar',
      'temperatura_processo_c',
      'ph_valore',
      'conducibilita_ms_cm',
      'peso_cella_kg',
      'umidita_rilevata',
    ],
    alarmColumns: [
      'alarm_severity',
      'alarm_description',
      'tag_strumento',
      'livello_serbatoio_pct',
      'pressione_processo_bar',
      'temperatura_processo_c',
    ],
    columnAliases: {
      portata_massica_kg_h: ['portata_kg_ora', 'portata_coriolis_kg_h'],
      livello_serbatoio_pct: ['livello_silo_pct'],
      pressione_processo_bar: ['pressione_bar'],
      temperatura_processo_c: ['temp_processo_c', 'temperatura_c'],
      peso_cella_kg: ['peso_bilancia_kg'],
    },
    canonicalProjection: {
      peso_cella_kg: 'peso_bilancia_kg',
      umidita_rilevata: 'umidita_rilevata',
      pressione_processo_bar: 'pressione_pattini_bar',
    },
    signatureKeywords: ['coriolis', 'radar', 'livello', 'portata', 'ph', 'conducib', 'vegapuls', 'endress', 'krohne', 'wika'],
    categoryCodes: ['STR'],
    sampleValues: {
      timestamp_iso: '2026-04-10T08:15:00Z',
      machine_instance_id: 'M-PLT-END-STR-01',
      encyclopedia_id: 'G1-END-STR-01',
      operational_state: 'IN_MARCIA',
      alarm_code: 'OK',
      portata_massica_kg_h: 8950,
      livello_serbatoio_pct: 74.2,
      pressione_processo_bar: 3.15,
      temperatura_processo_c: 21.4,
      ph_valore: 6.85,
      conducibilita_ms_cm: 1.42,
      peso_cella_kg: 842.0,
      umidita_rilevata: 15.2,
    },
  },

  TPL_10_CONTROLLO_SW: {
    code: 'TPL_10_CONTROLLO_SW',
    order: 10,
    label: '10 · Controllo, I/O, Azionamenti & Software (PLC, DCS, Safety, Drive, HMI/SCADA/MES/SM.I.LE80)',
    familyDescription:
      'PLC/DCS/IPC, moduli I/O distribuiti, inverter/drive rotativi, safety PLC e piattaforme SCADA/MES/WMS incluse SM.I.LE80.',
    mandatoryHeader: UNIVERSAL_MANDATORY_HEADER,
    productionColumns: [
      'scan_time_ms',
      'cpu_load_pct',
      'nodi_bus_attivi',
      'errori_bus',
      'frequenza_hz',
      'corrente_inverter_a',
      'temp_quadro_o_igbt_c',
      'potenza_erogata_totale_kw',
      'oee_impianto_pct',
      'ore_lavoro_disponibili',
    ],
    alarmColumns: [
      'alarm_severity',
      'alarm_description',
      'sorgente_plc_o_nodo',
      'errori_bus',
      'temp_quadro_o_igbt_c',
      'stato_safety',
    ],
    columnAliases: {
      scan_time_ms: ['cycle_time_ms', 'cycle_time_us', 'latenza_orchestrazione_ms'],
      nodi_bus_attivi: ['nodi_ethercat', 'nodi_powerlink', 'canali_attivi', 'loop_attivi', 'moduli_attivi'],
      temp_quadro_o_igbt_c: ['temp_igbt_c', 'temp_quadro_c', 'temp_modulo_c', 'temp_drive_c'],
      potenza_erogata_totale_kw: ['potenza_misurata_kw', 'assorbimento_tot_kw', 'potenza_inverter_kw'],
      oee_impianto_pct: ['oee_pct', 'oee_linea_pct'],
    },
    canonicalProjection: {
      potenza_erogata_totale_kw: 'potenza_erogata_totale_kw',
      ore_lavoro_disponibili: 'ore_lavoro_disponibili',
    },
    signatureKeywords: ['plc', 'dcs', 'scada', 'mes', 'smile80', 'scan_time', 'cpu_load', 'ethercat', 'profinet', 'inverter', 'igbt', 'safety'],
    categoryCodes: ['PLC', 'DCS', 'IPC', 'IOX', 'SAF', 'HMI', 'SFT', 'MES', 'DRV'],
    sampleValues: {
      timestamp_iso: '2026-04-10T08:15:00Z',
      machine_instance_id: 'M-PLT-E80-MES-01',
      encyclopedia_id: 'G3-E80-MES-01',
      operational_state: 'IN_MARCIA',
      alarm_code: 'OK',
      scan_time_ms: 1.8,
      cpu_load_pct: 42.0,
      nodi_bus_attivi: 64,
      errori_bus: 0,
      frequenza_hz: 49.8,
      corrente_inverter_a: 16.4,
      temp_quadro_o_igbt_c: 41.2,
      potenza_erogata_totale_kw: 88.5,
      oee_impianto_pct: 93.4,
      ore_lavoro_disponibili: 8,
    },
  },
};

export const UNIVERSAL_CSV_TEMPLATE_LIST: UniversalCsvTemplateSpec[] = Object.values(
  UNIVERSAL_CSV_TEMPLATES
).sort((a, b) => a.order - b.order);

const LEGACY_TEMPLATE_MAP: Record<string, UniversalCsvTemplateCode> = {
  TPL_ROBOT_KINEMATICS_V2: 'TPL_01_ROBOTICA',
  TPL_LGV_TELEMETRY_V2: 'TPL_02_VEICOLI_MOBILI',
  TPL_ASRS_WAREHOUSE_V2: 'TPL_03_INTRALOGISTICA',
  TPL_CONVEYOR_FLOW_V2: 'TPL_03_INTRALOGISTICA',
  TPL_DOCK_YMS_ATLS_V2: 'TPL_03_INTRALOGISTICA',
  TPL_BEMA_WRAPPER_V2: 'TPL_04_FINE_LINEA',
  TPL_ROBOT_PALLETIZER_V2: 'TPL_04_FINE_LINEA',
  TPL_RAPTOR_LABELING_V2: 'TPL_04_FINE_LINEA',
  TPL_OEM_PACKAGING_LINE_V2: 'TPL_04_FINE_LINEA',
  TPL_CNC_MOTION_V2: 'TPL_06_MACCHINE_OEM',
  TPL_INSPECTION_WOODPECKER_V2: 'TPL_07_CONTROLLO_QUALITA',
  TPL_INSPECTION_VISION_V2: 'TPL_07_CONTROLLO_QUALITA',
  TPL_PROCESS_SENSORS_V2: 'TPL_09_STRUMENTAZIONE',
  TPL_PLC_CYCLIC_V2: 'TPL_10_CONTROLLO_SW',
  TPL_PROCESS_DCS_V2: 'TPL_10_CONTROLLO_SW',
  TPL_IO_TELEMETRY_V2: 'TPL_10_CONTROLLO_SW',
  TPL_DRIVE_SERVO_V2: 'TPL_10_CONTROLLO_SW',
  TPL_MES_SCADA_KPI_V2: 'TPL_10_CONTROLLO_SW',
  TPL_MES_SMILE80_V2: 'TPL_10_CONTROLLO_SW',
  TPL_CUSTOM_NODE_V2: 'TPL_10_CONTROLLO_SW',
};

const SMART_TRACK_ENCYCLOPEDIA_IDS = new Set<string>([
  'G1-BOS-DRV-01',
  'G1-BEC-DRV-01',
  'G1-BER-DRV-01',
  'G1-SCH-DRV-01',
  'G1-ROC-DRV-01',
]);

export function isUniversalCsvTemplateCode(val?: string): val is UniversalCsvTemplateCode {
  return Boolean(val && val in UNIVERSAL_CSV_TEMPLATES);
}

/**
 * Risolve qualsiasi identificativo (nuovo codice TPL_01..TPL_10, vecchio nome TPL_*_V2.csv,
 * encyclopedia_id gerarchico G*-***-***-**, categoryCode o nodeType) verso uno dei 10 Template CSV Universali.
 */
export function resolveUniversalTemplateCode(
  templateOrEncyclopediaId?: string,
  categoryOrDomain?: string,
  nodeType?: string
): UniversalCsvTemplateCode {
  const raw = String(templateOrEncyclopediaId || '').trim();
  const upper = raw.toUpperCase().replace(/\.CSV$/i, '');

  if (isUniversalCsvTemplateCode(upper)) {
    return upper;
  }
  if (upper in LEGACY_TEMPLATE_MAP) {
    // Disambiguazione per sensori/fluidi/smart track su legacy template
    if (upper === 'TPL_DRIVE_SERVO_V2') {
      const cat = String(categoryOrDomain || '').toUpperCase();
      if (cat.includes('FLOW6D') || cat.includes('XTS') || cat.includes('ACOPOS') || cat.includes('ITRAK') || cat.includes('MC12') || cat.includes('6D')) {
        return 'TPL_05_SMART_TRACK';
      }
    }
    if (upper === 'TPL_PROCESS_SENSORS_V2') {
      const cat = String(categoryOrDomain || '').toUpperCase();
      if (cat.includes('VAL') || cat.includes('PNU') || cat.includes('HYD') || cat.includes('GEA') || cat.includes('FLUID')) {
        return 'TPL_08_FLUIDI_PROCESSO';
      }
      if (cat.includes('MLN') || cat.includes('BUH')) {
        return 'TPL_06_MACCHINE_OEM';
      }
    }
    return LEGACY_TEMPLATE_MAP[upper];
  }

  // Riconoscimento da encyclopedia_id gerarchico: Gx-COMP-CAT-NUM
  if (/^G[1-4]-[A-Z0-9]+-[A-Z0-9]+-\d+$/i.test(upper)) {
    if (SMART_TRACK_ENCYCLOPEDIA_IDS.has(upper)) {
      return 'TPL_05_SMART_TRACK';
    }
    const parts = upper.split('-');
    const cat = parts[2] || '';
    if (upper === 'G2-ABB-COB-01' || upper === 'G2-KUK-COB-01' || cat === 'LGV' || cat === 'AMR') {
      return 'TPL_02_VEICOLI_MOBILI';
    }
    if (cat === 'CNC' || cat === 'INS' || cat === 'MLN') return 'TPL_06_MACCHINE_OEM';
    if (cat === 'VAL' || cat === 'PNU' || cat === 'HYD') return 'TPL_08_FLUIDI_PROCESSO';
    if (cat === 'STR') return 'TPL_09_STRUMENTAZIONE';
    if (cat === 'VIS' || cat === 'ISP' || upper === 'G1-SIC-SAF-01') return 'TPL_07_CONTROLLO_QUALITA';
    if (cat === 'ROB' || cat === 'DEL' || cat === 'SCR' || cat === 'COB') return 'TPL_01_ROBOTICA';
    if (cat === 'ASR' || cat === 'CNV' || cat === 'BAI') return 'TPL_03_INTRALOGISTICA';
    if (cat === 'FAS' || cat === 'PAL' || cat === 'ETI' || cat === 'IMB' || cat === 'CNF' || cat === 'FRM') return 'TPL_04_FINE_LINEA';
    if (cat === 'TRK') return 'TPL_05_SMART_TRACK';
    return 'TPL_10_CONTROLLO_SW';
  }

  const combined = `${upper} ${String(categoryOrDomain || '').toUpperCase()} ${String(nodeType || '').toUpperCase()}`;
  if (combined.includes('FLOW6D') || combined.includes('XPLANAR') || combined.includes('XTS') || combined.includes('ACOPOSTRAK') || combined.includes('ITRAK') || combined.includes('SMART_TRACK')) {
    return 'TPL_05_SMART_TRACK';
  }
  if (combined.includes('VEICOLO MOBILE') || combined.includes('LGV') || combined.includes('AGV') || combined.includes('AMR')) {
    return 'TPL_02_VEICOLI_MOBILI';
  }
  if (combined.includes('CNC') || combined.includes('PRESSE') || combined.includes('SACMI') || combined.includes('BUHLER') || combined.includes('MLN')) {
    return 'TPL_06_MACCHINE_OEM';
  }
  if (combined.includes('WOODPECKER') || combined.includes('VISION') || combined.includes('ISPEZ') || combined.includes('ISP') || combined.includes('VIS')) {
    return 'TPL_07_CONTROLLO_QUALITA';
  }
  if (combined.includes('VALVOL') || combined.includes('PNU') || combined.includes('HYD') || combined.includes('FLUID') || combined.includes('GEA')) {
    return 'TPL_08_FLUIDI_PROCESSO';
  }
  if (combined.includes('STRUMENT') || combined.includes('RADAR') || combined.includes('CORIOLIS') || combined.includes('STR')) {
    return 'TPL_09_STRUMENTAZIONE';
  }
  if (combined.includes('ROBOT') || combined.includes('COBOT') || combined.includes('SCARA') || combined.includes('DELTA')) {
    return 'TPL_01_ROBOTICA';
  }
  if (combined.includes('ASRS') || combined.includes('SMARTSTORE') || combined.includes('BAIA') || combined.includes('CNV') || combined.includes('BAI')) {
    return 'TPL_03_INTRALOGISTICA';
  }
  if (combined.includes('BEMA') || combined.includes('FASCIAT') || combined.includes('RAPTOR') || combined.includes('PALLET') || combined.includes('IMB') || combined.includes('CNF') || combined.includes('FRM')) {
    return 'TPL_04_FINE_LINEA';
  }
  return 'TPL_10_CONTROLLO_SW';
}

export function buildSampleCsvForUniversalTemplate(
  code: UniversalCsvTemplateCode,
  streamType: UniversalStreamType = 'PRODUZIONE_KPI',
  delimiter: ';' | ',' = ';'
): string {
  const spec = UNIVERSAL_CSV_TEMPLATES[code];
  const cols = [
    ...spec.mandatoryHeader,
    ...(streamType === 'ALLARMI_EVENTI' ? spec.alarmColumns : spec.productionColumns),
  ];

  const rowVals = cols.map(col => {
    if (col === 'operational_state') {
      return streamType === 'ALLARMI_EVENTI' ? 'ALLARME' : 'IN_MARCIA';
    }
    if (col === 'alarm_code') {
      return streamType === 'ALLARMI_EVENTI' ? 'E_THRESH_WARN' : 'OK';
    }
    if (col === 'alarm_severity') return 'WARNING';
    if (col === 'alarm_description') return 'Scostamento soglia rilevato dal gateway 5s';
    if (col in spec.sampleValues) return String(spec.sampleValues[col]);
    return '0';
  });

  return `${cols.join(delimiter)}\n${rowVals.join(delimiter)}\n`;
}
