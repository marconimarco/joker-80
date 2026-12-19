import { QuantumCalculationMeta, FactoryTenant } from '../types/quantum';
import { extractPlantMachineProfiles, PlantMachineProfile } from './plantNodeCalculations';
import { UniversalCsvTemplateCode } from './universalCsvTemplates';

export const QUANTUM_CALCULATIONS: QuantumCalculationMeta[] = [
  {
    id: 1,
    name: 'Quantum Boltzmann Machines (QBM)',
    category: '1. Inbound & Materie Prime',
    technicalModule: 'MIP',
    subFunction: 'Inbound Scheduler',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'Simulatori GPU / QPU Gate-Based',
    description: 'Stress-test Inbound. Crea uno stato di entanglement profondo tra le variabili del traffico camion nel piazzale e la saturazione degli scaffali nel magazzino.',
    inputDescription: 'camion_attesa, minuti_ritardo, saturazione_wms',
    defaultInputs: {
      camion_attesa: 12,
      minuti_ritardo: 45,
      saturazione_wms: 88.5
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: '2. Magazzino & Stoccaggio',
      modules: 'MIP ⟷ WMS',
      parametersOrData: 'Traffico camion/ritardo piazzale (MIP) ⟷ Saturazione volumetrica scaffali (WMS)'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Parametri accoppiati obbligatoriamente: camion_attesa e saturazione_wms devono essere valutati congiuntamente per rilevare lo stallo cross-reparto.',
      parametriAccoppiati: ['camion_attesa', 'saturazione_wms'],
      soglieAnomale: 'ATTENZIONE se congestione >= 65%; CRITICO se congestione >= 85% (o >= 72% con stato qubit critico; es. camion_attesa >= 10 e saturazione_wms >= 85%)'
    }
  },
  {
    id: 2,
    name: 'Quantum Monte Carlo Risk Analysis',
    category: '1. Inbound & Materie Prime',
    technicalModule: 'MIP',
    subFunction: 'Inbound Scheduler',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'QPU Gate-Based / Simulatori GPU',
    description: 'Rischio turno futuro. Intreccia i qubit legati all\'entità dei ritardi accumulati dai camion con lo stato delle linee di produzione per calcolare il rischio futuro.',
    inputDescription: 'ritardo_stimato_minuti, baie_libere',
    defaultInputs: {
      ritardo_stimato_minuti: 75,
      baie_libere: 1
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: '4. IoT & Controllo Macchine',
      modules: 'MIP ⟷ SDM / Linee Produzione',
      parametersOrData: 'Ritardi accumulati camion/baie libere (MIP) ⟷ Rischio fermo linee produttive a valle (SDM)'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Parametri accoppiati in CNOT: ritardo_stimato_minuti interagisce inversamente con baie_libere.',
      parametriAccoppiati: ['ritardo_stimato_minuti', 'baie_libere'],
      soglieAnomale: 'ATTENZIONE se probabilità fermo > 35%; CRITICO se VaR 95% >= €5000 oppure ritardo_stimato_minuti > 60 min con baie_libere <= 1'
    }
  },
  {
    id: 3,
    name: 'Quantum Integer Programming',
    category: '1. Inbound & Materie Prime',
    technicalModule: 'MIP',
    subFunction: 'Inbound Scheduler',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'Quantum Annealer / Simulatori GPU',
    description: 'Schedulazione baie 24h. Esplora lo spazio degli stati discreti per trovare la migliore griglia oraria di assegnazione delle risorse (baie e addetti) minimizzando i sovrapprezzi.',
    inputDescription: 'ore_lavoro_disponibili, baie_totali',
    defaultInputs: {
      ore_lavoro_disponibili: 8,
      baie_totali: 4
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'MIP isolato',
      parametersOrData: 'Solo dati interni modulo Inbound (ore turno, baie disponibili)'
    },
    parameterRules: {
      modalita: 'SOLO',
      regola: 'Parametro singolo o locale: ore_lavoro_disponibili e baie_totali non richiedono accoppiamento esterno.',
      soglieAnomale: 'ATTENZIONE se ore_lavoro_disponibili < 4 h oppure efficienza_oraria_pct < 82%'
    }
  },
  {
    id: 4,
    name: 'Quantum Walk-based Clustering',
    category: '1. Inbound & Materie Prime',
    technicalModule: 'MIP',
    subFunction: 'Material Inventory & Quality',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'QPU Fotonica / Ioni Intrappolati / Simulatori GPU',
    description: 'Qualità lotti e interfalde. Sfrutta l\'evoluzione quantistica nello spazio degli stati per campionare le somiglianze fisiche tra lotti, spessore interfalda e deformazione pallet, intercettando anomalie strutturali.',
    inputDescription: 'umidita_rilevata, spessore_micro, forza_deformazione_n, spessore_interfalda_mm',
    defaultInputs: {
      umidita_rilevata: 15.0,
      spessore_interfalda_mm: 2.8,
      spessore_micro: 2.8,
      forza_deformazione_n: 3400
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'MIP Qualità isolato',
      parametersOrData: 'Solo parametri fisici interni del lotto (umidità, micro-spessore, interfalda)'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Parametri accoppiati fisici: umidita_rilevata e spessore_micro del film/interfalda vanno analizzati congiuntamente con la deformazione.',
      parametriAccoppiati: ['umidita_rilevata', 'spessore_micro'],
      soglieAnomale: 'ATTENZIONE se umidita_rilevata > 14.5% o conformità < 90%; CRITICO (lotto sospeso) se conformità < 80%'
    }
  },
  {
    id: 5,
    name: 'Post-Quantum Cryptographic Hashing',
    category: '1. Inbound & Materie Prime',
    technicalModule: 'MIP',
    subFunction: 'Material Inventory & Quality',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'Moduli Hardware di Sicurezza (HSM) Post-Quantum / QPU',
    description: 'Tracciabilità lotti blindata. Genera un sigillo crittografico SHA3-256 univoco (standard NIST FIPS 202) con entropia quantistica verificando codice fornitore, seriale numerico SSCC GS1 (10-20 cifre) e qualità stampa.',
    inputDescription: 'id_lotto_materiale, codice_fornitore, sscc_code, qualita_stampa_iso',
    defaultInputs: {
      id_lotto_materiale: 'BOBINA_BEMA_2026_A',
      codice_fornitore: 'PLAST_REGGIO_01',
      sscc_code: '80332190000458130',
      qualita_stampa_iso: 'CLASSE_A'
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'MIP Sicurezza isolato',
      parametersOrData: 'ID lotto, codice fornitore, seriale SSCC e classe qualità stampa per sigillo NIST FIPS 202'
    },
    parameterRules: {
      modalita: 'SOLO',
      regola: 'Parametri discreti di tracciabilità: validazione crittografica locale univoca senza vincolo di accoppiamento dinamico.',
      soglieAnomale: 'ANOMALIA DATI se codice_fornitore vuoto, sscc_code non numerico (10-20 cifre) o qualità stampa CLASSE_C / CLASSE_F'
    }
  },
  {
    id: 6,
    name: 'Quantum Digital Twin Alignment & Bin Packing',
    category: '2. Magazzino & Stoccaggio',
    technicalModule: 'WMS',
    subFunction: 'Put-Away Logic',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'Quantum Annealer / D-Wave / Simulatori GPU',
    description: 'Slot 3D e Sagoma SmartStore. Crea uno stato di entanglement per allineare il Gemello Digitale del magazzino: lega le celle libere alla cinematica degli LGV, peso bilancia e sensori di sagoma millimetrici.',
    inputDescription: 'id_pallet, classe_rotazione, celle_libere_3d, peso_bilancia_kg, sagoma_fuori_asse',
    defaultInputs: {
      id_pallet: 'PALLET_BEMA_099',
      classe_rotazione: 'HIGH',
      celle_libere_3d: 124,
      peso_bilancia_kg: 875.4,
      sagoma_fuori_asse: false
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: '4. IoT & Controllo Macchine',
      modules: 'WMS ⟷ SDM (Flotta LGV) ⟷ SmartStore Inbound',
      parametersOrData: 'Celle 3D libere SmartStore (WMS) ⟷ Posizione cinematica carrelli LGV (SDM) e peso/sagoma bilancia'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Parametri accoppiati: classe_rotazione (frequenza prelievo) accoppiata a celle_libere_3d nelle campate basse e tolleranza sagoma.',
      parametriAccoppiati: ['classe_rotazione', 'celle_libere_3d'],
      soglieAnomale: 'ATTENZIONE se celle_libere_3d < 25 o peso_bilancia_kg > 1200 kg; CRITICO se celle_libere_3d < 10 o sagoma_fuori_asse = true (rischio blocco shuttle)'
    }
  },
  {
    id: 7,
    name: 'Quantum Hopfield Networks',
    category: '2. Magazzino & Stoccaggio',
    technicalModule: 'WMS',
    subFunction: 'Put-Away Logic',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'QPU Gate-Based / Simulatori GPU',
    description: 'Integrità scaffali e shuttle. Mappa profili di carico, assorbimenti shuttle e vettori di sollecitazione dei sensori fisici esplorando attrattori energetici per riconoscere pattern di deformazione.',
    inputDescription: 'pressione_pattini_bar, vettore_pressione_bar, micro_inclinazione, carico_pattini_integri',
    defaultInputs: {
      vettore_pressione_bar: [12.4, 14.1, 11.9, 15.0],
      micro_inclinazione: 0.4,
      carico_pattini_integri: true
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'WMS Struttura isolato',
      parametersOrData: 'Solo sensori fisici montante scaffalatura (pressione bar, inclinazione, integrità fondo pallet)'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Parametri accoppiati strutturali: il vettore pressione interagisce con la micro_inclinazione angolare.',
      parametriAccoppiati: ['vettore_pressione_bar', 'micro_inclinazione'],
      soglieAnomale: 'IRREGOLARE se max(vettore_pressione_bar) > 18.0 bar o micro_inclinazione > 0.40° o carico_pattini_integri = false (fattore sicurezza < 1.5x)'
    }
  },
  {
    id: 8,
    name: 'Quantum Walk Route Exploration (TSP)',
    category: '2. Magazzino & Stoccaggio',
    technicalModule: 'WMS',
    subFunction: 'Picking & Batching',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'QPU Gate-Based / Superconduttori / Simulatori GPU',
    description: 'Sequenza picking. Propagazione dello stato quantistico per valutare tutte le permutazioni dei nodi (incroci delle corsie) e minimizzare i metri percorsi.',
    inputDescription: 'nodi_prelievo_count, distanza_totale_metri, lista_id_pallet, coordinate_partenza',
    defaultInputs: {
      lista_id_pallet: ['PLT_A', 'PLT_B', 'PLT_C'],
      coordinate_partenza: 'X:00/Y:00'
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'WMS Picking isolato',
      parametersOrData: 'Solo coordinate corsie e lista pallet da prelevare internamente'
    },
    parameterRules: {
      modalita: 'SOLO',
      regola: 'Parametro combinatorio a lista chiusa: risolto come grafo TSP singolo senza dipendenza da moduli esterni.',
      soglieAnomale: 'ATTENZIONE se nodi_prelievo_count > 30 per singolo ciclo picker'
    }
  },
  {
    id: 9,
    name: 'Quantum Graph Neural Networks (QGNN)',
    category: '2. Magazzino & Stoccaggio',
    technicalModule: 'WMS',
    subFunction: 'Picking & Batching',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'Simulatori GPU / QPU Gate-Based',
    description: 'Batching ordini. L\'entanglement lega la composizione dei lotti di picking alle finestre di congestione del routing centrale per evitare colli di bottiglia.',
    inputDescription: 'lista_ordini_camion, coefficiente_traffico',
    defaultInputs: {
      lista_ordini_camion: ['ORD_01', 'ORD_02'],
      coefficiente_traffico: 0.45
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: '4. IoT & Controllo Macchine',
      modules: 'WMS ⟷ SDM (Routing Centrale)',
      parametersOrData: 'Ordini prelievo WMS ⟷ Coefficiente di congestione traffico corridoi SDM'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Parametri accoppiati: volume ordini pallet accoppiato al coefficiente_traffico del corridoio centrale.',
      parametriAccoppiati: ['lista_ordini_camion', 'coefficiente_traffico'],
      soglieAnomale: 'IRREGOLARE se coefficiente_traffico >= 0.75 (ingorgo corridoi navette LGV)'
    }
  },
  {
    id: 10,
    name: 'Algoritmi Quantistici VQE / HHL',
    category: '3. Outbound & Spedizioni',
    technicalModule: 'TPT',
    subFunction: '3D Volumetric Loader',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'Simulatori GPU / QPU Gate-Based',
    description: 'Incastro geometrico camion. Mappa lo spazio geometrico del container/camion e la disposizione dei pallet a minima energia per saturare lo spazio e bilanciare gli assi.',
    inputDescription: 'colli_da_caricare, peso_totale_kg, volume_cassone_m3, lista_pesi_pallet',
    defaultInputs: {
      colli_da_caricare: 33,
      volume_cassone_m3: 86.0,
      peso_totale_kg: 24500.0,
      volume_disponibile_mc: 86.0,
      lista_pesi_pallet: [800, 750, 900, 600]
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'TPT Carico isolato',
      parametersOrData: 'Solo volume e pesi pallet interni al singolo pianale camion'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Parametri accoppiati meccanici: volume_cassone_m3 e bilanciamento asse (peso_totale_kg).',
      parametriAccoppiati: ['volume_disponibile_mc', 'lista_pesi_pallet'],
      soglieAnomale: 'ATTENZIONE se carico > 28000 kg o saturazione < 65%; CRITICO se > 44000 kg (Codice Strada) o saturazione > 100%'
    }
  },
  {
    id: 11,
    name: 'Post-Quantum Cryptography Integration',
    category: '3. Outbound & Spedizioni',
    technicalModule: 'TMS',
    subFunction: 'Carrier Allocator',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'Moduli Hardware di Sicurezza (HSM) Post-Quantum',
    description: 'Firma cieca e-CMR e tutela privacy GDPR. Pseudonimizza il vettore logistico e genera firma cieca e token notarile SHA3-256 con entropia quantistica per sigillare il documento di trasporto in uscita.',
    inputDescription: 'id_spedizione, destinazione, vettore_logistico',
    defaultInputs: {
      id_spedizione: 'ECMR-NOV-2026-9921',
      destinazione: 'HUB-INTERPORTO-BOLOGNA',
      vettore_logistico: 'FERCAM-LOGISTICS-IT'
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'TMS Documentale isolato',
      parametersOrData: 'ID spedizione, destinazione e vettore logistico per pseudonimizzazione GDPR e firma cieca SHA3-256'
    },
    parameterRules: {
      modalita: 'SOLO',
      regola: 'Parametro documentale singolo: protocollo di firma cieca con seed quantistico stand-alone.',
      soglieAnomale: 'ATTENZIONE (ANOMALIA E-CMR) se destinazione o vettore_logistico mancanti'
    }
  },
  {
    id: 12,
    name: 'Quantum Game Theory Algorithms',
    category: '3. Outbound & Spedizioni',
    technicalModule: 'YMS',
    subFunction: 'Dock & Slot Scheduler',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'QPU Gate-Based / Simulatori GPU',
    description: 'Conflitti priorità baie. Lega con CNOT le strategie dei vettori esterni allo stato dei flussi interni SDM per determinare l\'Equilibrio di Nash Quantistico a zero attese.',
    inputDescription: 'camion_in_coda, baie_disponibili, pallet_pronti_linea, costo_orario_attesa_eur',
    defaultInputs: {
      camion_in_piazzale: 8,
      pallet_pronti_linea: 24
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: '4. IoT & Controllo Macchine',
      modules: 'YMS ⟷ SDM (Evacuazione Linea)',
      parametersOrData: 'Camion in piazzale esterno (YMS) ⟷ Pallet pronti a fine linea/LGV (SDM)'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Parametri accoppiati in teoria dei giochi quantistica: camion_in_coda deve essere sincronizzato con baie_disponibili e pallet_pronti_linea.',
      parametriAccoppiati: ['camion_in_piazzale', 'pallet_pronti_linea'],
      soglieAnomale: 'ATTENZIONE (SUB-OTTIMALE) se rapporto camion/baie > 3.5 o camion > 10; CRITICO se (camion > 12 e pallet_pronti_linea < 10) o rapporto >= 6.0'
    }
  },
  {
    id: 13,
    name: 'Quantum K-Means per Logistica Piazzale',
    category: '3. Outbound & Spedizioni',
    technicalModule: 'YMS',
    subFunction: 'Yard Traffic & Buffer Opt.',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'Quantum Annealer / Simulatori GPU',
    description: 'Traffico piazzale buffer. Calcola distanze quantistiche tra vettori in attesa e coda di evacuazione pallet per creare cluster prioritari e smistare pre-baia.',
    inputDescription: 'camion_in_attesa, codice_saturazione_buffer',
    defaultInputs: {
      camion_in_attesa: 14,
      codice_saturazione_buffer: 0.75
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: '4. IoT & Controllo Macchine',
      modules: 'YMS ⟷ SDM / Buffer Fine Linea',
      parametersOrData: 'Camion in sosta piazzale (YMS) ⟷ Coda di evacuazione e saturazione buffer fabbrica (SDM)'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Parametri accoppiati di clustering: camion_in_attesa vincolati a codice_saturazione_buffer per formare cluster di pre-baia.',
      parametriAccoppiati: ['camion_in_attesa', 'codice_saturazione_buffer'],
      soglieAnomale: 'ATTENZIONE se attesa > 20 min o saturazione_buffer >= 0.75; CRITICO (ROSSO) se attesa > 30 min o saturazione_buffer >= 0.85'
    }
  },
  {
    id: 14,
    name: 'Quantum Fourier Transform (QFT)',
    category: '4. IoT & Controllo Macchine',
    technicalModule: 'ECS',
    subFunction: 'Bema Wrapping Controller',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'Edge AI Quantistico / Simulatori GPU',
    description: 'Micro-vibrazioni e dinamica Bema Silkworm. Mappa segnali accelerometrici triassiali e rapporto prestiro reale nello spazio delle frequenze per individuare picchi armonici anomali.',
    inputDescription: 'vettore_accelerometro, giri_minuto, vibrazioni_assi_g, rapporto_prestiro_pct',
    defaultInputs: {
      vettore_accelerometro: [0.12, 0.85, 0.94, 0.02],
      giri_minuto: 48.5,
      rpm_tavola_bema: 48.5,
      vibrazione_cuscinetti_g: 0.36,
      pre_stiro_pct: 250.0,
      vibrazioni_assi_g: { x: 0.04, y: 0.05, z: 0.08 },
      rapporto_prestiro_pct: 250.0
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'ECS Macchina Bema isolato',
      parametersOrData: 'Solo frequenze accelerometro, vibrazioni triassiali e RPM del braccio rotante'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Parametri accoppiati rotazionali: la serie temporale vettore_accelerometro dipende dai giri_minuto (RPM) e vibrazioni triassiali.',
      parametriAccoppiati: ['vettore_accelerometro', 'giri_minuto'],
      soglieAnomale: 'CRITICO se vibrazione_cuscinetti_g > 0.50 g oppure giri_minuto > 55 RPM'
    }
  },
  {
    id: 15,
    name: 'Quantum Support Vector Machine (QSVM)',
    category: '4. IoT & Controllo Macchine',
    technicalModule: 'ECS',
    subFunction: 'Bema Wrapping Controller',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'Simulatori GPU / QPU Gate-Based',
    description: 'Tensionamento film Bema. Mappa tensione film (N), velocità di svolgimento (m/s), pre-stiro e spessore film (µm) per stimare lo sforzo unitario in MPa e prevenire il rischio rottura pellicola.',
    inputDescription: 'tensione_newton, velocita_svolgimento, spessore_film_micron, pre_stiro_pct',
    defaultInputs: {
      tensione_newton: 148.5,
      velocita_svolgimento: 12.4,
      spessore_film_micron: 23,
      pre_stiro_pct: 250.0,
      forza_serraggio_carico_n: 152.0,
      temp_barra_saldante_c: 138.5
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'ECS Fasciatore isolato',
      parametersOrData: 'Parametri sensore rulli (tensione Newton, velocità m/s, pre-stiro, spessore µm)'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Parametri accoppiati di processo: tensione_newton e velocita_svolgimento sono legati allo spessore_film_micron.',
      parametriAccoppiati: ['tensione_newton', 'velocita_svolgimento'],
      soglieAnomale: 'ATTENZIONE se tensione > 165 N; CRITICO (rottura film) se tensione > 180 N o sforzo_unitario > 18.0 MPa'
    }
  },
  {
    id: 16,
    name: 'Dynamic Graph QAOA & QRL',
    category: '4. IoT & Controllo Macchine',
    technicalModule: 'SDM',
    subFunction: 'Routing & Traffic Engine',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'Quantum Annealer / D-Wave / Alta Connettività',
    description: 'Rotte flotta >100 LGV e anticollisione laser. Lega tramite CNOT le coordinate 3D dei veicoli, raggio di curvatura e distanza ostacolo laser allo stato occupazionale dei nodi stradali.',
    inputDescription: 'navette_attive, nodi_critici, conflitto_rilevato, distanza_laser_ostacolo_mm',
    defaultInputs: {
      coordinate_agv_attivi: {
        AGV_01: 'X:14250/Y:8600/Z:210',
        AGV_02: 'X:18300/Y:4200/Z:210',
        AGV_03: 'X:02400/Y:22100/Z:210'
      },
      mappa_ingorghi_nodi: ['NODO_03_BLOCCATO'],
      distanza_laser_ostacolo_mm: 4200,
      raggio_curvatura_mm: 2400
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: 'Tutte le Aree di Stabilimento (Cross-Sistema)',
      modules: 'SDM (Flotta LGV) ⟷ Mappa Globale Impianto',
      parametersOrData: 'Coordinate spaziali flotta LGV ⟷ Topologia nodi/ingorghi e laser di sicurezza'
    },
    parameterRules: {
      modalita: 'MULTI_ENTANGLED',
      regola: 'Parametri multi-entangled: coordinate di tutti gli LGV accoppiate in grafo continuo con i nodi bloccati e campi laser protetti.',
      parametriAccoppiati: ['coordinate_agv_attivi', 'mappa_ingorghi_nodi'],
      soglieAnomale: 'ATTENZIONE se fluidità < 60%; CRITICO se fluidità < 45%, conflitto_rilevato = true oppure distanza_laser_ostacolo_mm < 1500 mm'
    }
  },
  {
    id: 17,
    name: 'Quantum Bipartite Matching',
    category: '4. IoT & Controllo Macchine',
    technicalModule: 'SDM',
    subFunction: 'Task Allocation Engine',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'Quantum Annealer / D-Wave / QPU Superconduttori',
    description: 'Accoppiamento task-veicolo & BMS. Intreccia con CNOT le code di urgenza WMS con stato termico, tensione bus, energia rigenerata in frenata e salute SoH delle batterie LGV.',
    inputDescription: 'elenco_missioni_urgenti, telemetria_batterie_agv',
    defaultInputs: {
      elenco_missioni_urgenti: ['MISSIONE_942', 'MISSIONE_943'],
      telemetria_batterie_agv: {
        AGV_04: { SoC: 78, Temp: 42.5, SoH: 94.8, Volt: 48.2, Wh_rigenerati: 320 },
        AGV_11: { SoC: 92, Temp: 31.0, SoH: 98.1, Volt: 49.0, Wh_rigenerati: 410 }
      }
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: '2. Magazzino & Stoccaggio',
      modules: 'SDM (Veicoli) ⟷ WMS (Missioni) ⟷ ECS (Batterie)',
      parametersOrData: 'Code urgenza missioni (WMS) ⟷ Telemetria termica, SoC, SoH e bus volt delle navette (ECS)'
    },
    parameterRules: {
      modalita: 'MULTI_ENTANGLED',
      regola: 'Parametri multi-accoppiati: urgenza missione WMS accoppiata allo stato termico (Temp °C), salute (SoH %) e carica (SoC %) batterie LGV.',
      parametriAccoppiati: ['elenco_missioni_urgenti', 'telemetria_batterie_agv'],
      soglieAnomale: 'ATTENZIONE se SoC < 50% o temperatura batteria > 45 °C; CRITICO se SoC < 20% o efficienza BMS < 55%'
    }
  },
  {
    id: 18,
    name: 'Variational Quantum Eigensolver (VQE) - Robot Joint Kinematics',
    category: '4. IoT & Controllo Macchine',
    technicalModule: 'SDM',
    subFunction: 'Palletizing Robot Dynamics & Vacuum Gripper',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'QPU Gate-Based / Simulatori GPU / CUDA-Q',
    description: 'Dinamica 6 assi isola robotizzata. Minimizza l\'hamiltoniana energetica di coppia dei giunti (J1-J6) e correla la pressione di presa vuoto (-0.84 bar) al peso dello strato, prevenendo caduta colli e surriscaldamento riduttori.',
    inputDescription: 'corrente_joint_a, coppia_motori_nm, pressione_vuoto_bar, tempo_ciclo_strato_ms, forza_pinze_n',
    defaultInputs: {
      corrente_joint_a: [12.4, 18.2, 14.1, 8.5, 6.2, 4.8],
      coppia_motori_nm: [245, 380, 290, 115, 82, 45],
      pressione_vuoto_bar: -0.84,
      tempo_ciclo_strato_ms: 10850,
      forza_pinze_n: 480
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: '1. Inbound & Materie Prime',
      modules: 'SDM (Robot Pallettizzazione) ⟷ MIP (Interfalde & Scatole)',
      parametersOrData: 'Coppie motori e vuoto pinze (SDM) ⟷ Spessore interfalda e carico strato (MIP)'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Coppia motori joint accoppiata a pressione vuoto pneumatico per garantire presa salda e minimo riscaldamento riduttori.',
      parametriAccoppiati: ['coppia_motori_nm', 'pressione_vuoto_bar'],
      soglieAnomale: 'CRITICO se max(coppia_motori_nm) > 400 Nm, pressione_vuoto_bar > -0.65 bar oppure forza_pinze_n < 300 N'
    }
  },
  {
    id: 19,
    name: 'Quantum Knapsack & Microgrid Peak Shaving',
    category: '4. IoT & Controllo Macchine',
    technicalModule: 'ECS',
    subFunction: 'Fast-Charge & Supercap Power Balancer',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'Quantum Annealer / D-Wave / Simulatori GPU',
    description: 'Bilanciamento carichi elettrici e ricariche veloci. Risolve il knapsack quantistico per allocare la potenza delle stazioni inductive fast-charge (45 kW cad.) e supercondensatori SmartStore, tagliando i picchi di prelievo e scongiurando il surriscaldamento delle piastre.',
    inputDescription: 'potenza_erogata_totale_kw, livello_supercondensatori_pct, temp_piastre_c, stazioni_attive',
    defaultInputs: {
      potenza_erogata_totale_kw: 87.8,
      livello_supercondensatori_pct: 94.0,
      temp_piastre_c: 38.0,
      stazioni_attive: 2
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: '2. Magazzino & Stoccaggio',
      modules: 'ECS (Ricarica Navette) ⟷ WMS (Shuttle SmartStore)',
      parametersOrData: 'Stazioni fast charge LGV ⟷ Livello supercondensatori shuttle SmartStore'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Potenza erogata kW accoppiata a temperatura piastre a terra per prevenire degrado termico.',
      parametriAccoppiati: ['potenza_erogata_totale_kw', 'temp_piastre_c'],
      soglieAnomale: 'ATTENZIONE se potenza > 110 kW o temp_piastre_c > 45 °C; CRITICO se > 120 kW o > 65 °C'
    }
  },
  {
    id: 20,
    name: 'Quantum Support Vector Classifier (QSVM Woodpecker)',
    category: '1. Inbound & Materie Prime',
    technicalModule: 'MIP',
    subFunction: 'Woodpecker Pallet Integrity Check',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'QPU Gate-Based / Simulatori GPU',
    description: 'Ispezione strutturale non-distruttiva pallet vuoti. Proietta le misurazioni meccaniche di flessione pattini (N), umidità legno (%) e maschera ottica difetti in uno spazio di Hilbert quantistico per classificare l\'idoneità all\'ingresso nello SmartStore.',
    inputDescription: 'forza_deformazione_pattini_n, umidita_legno_pct, throughput_pallet_ora, maschera_difetti',
    defaultInputs: {
      forza_deformazione_pattini_n: 3400,
      umidita_legno_pct: 13.2,
      throughput_pallet_ora: 280,
      maschera_difetti: { asseSpaccata: false, chiodoSporgente: false, blocchettoMancante: false, fuoriTolleranzaGeometrica: false }
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'MIP Woodpecker isolato',
      parametersOrData: 'Forza deformazione pattini, igrometria e maschera difetti pallet'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Forza deformazione pattini N accoppiata a umidità legno % per stimare la portanza elastica.',
      parametriAccoppiati: ['forza_deformazione_pattini_n', 'umidita_legno_pct'],
      soglieAnomale: 'ATTENZIONE se tasso scarto > 6%; CRITICO se forza_deformazione_pattini_n < 2600 N, umidita_legno_pct > 17.5% o difetto ottico rilevato'
    }
  },
  {
    id: 21,
    name: 'Quantum Error Mitigation (QEM) - Scanner Raptor GS1-128',
    category: '3. Outbound & Spedizioni',
    technicalModule: 'TMS',
    subFunction: 'Labeling & Barcode Verification',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'NVIDIA CUDA-Q / QPU Gate-Based',
    description: 'Verifica affidabilità lettura etichette GS1/SSCC su applicatore Raptor. Applica tecniche Zero-Noise Extrapolation (QEM) su grado di stampa ISO, contrasto ottico e temperatura testina termica.',
    inputDescription: 'grado_qualita_stampa_iso, contrasto_ottico_pct, temp_testina_termica_c, sscc_code',
    defaultInputs: {
      sscc_code: '80332190000458130',
      etichetta_gs1: '(01)08033219001234(10)LOT-2026-X8(15)261231',
      grado_qualita_stampa_iso: 'CLASSE_A',
      contrasto_ottico_pct: 84.5,
      temp_testina_termica_c: 54.2
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'TMS Raptor isolato',
      parametersOrData: 'Grado ISO, contrasto ottico, temperatura testina termica e seriale SSCC GS1-128'
    },
    parameterRules: {
      modalita: 'SOLO',
      regola: 'Validazione ottica ISO/IEC 15416 con mitigazione del rumore su etichette SSCC/GS1-128.',
      soglieAnomale: 'ATTENZIONE se CLASSE_C, affidabilità < 80% o temp testina > 65 °C; CRITICO se CLASSE_F o affidabilità < 65%'
    }
  },
  {
    id: 22,
    name: 'Quantum Optimal Control (QOC) - Smart Track Dynamics',
    category: '4. IoT & Controllo Macchine',
    technicalModule: 'SDM',
    subFunction: 'Magnetic Levitation & Linear Mover Control',
    entanglement: 'FACOLTATIVO',
    entanglementSymbol: '🔓',
    hardwareTarget: 'NVIDIA CUDA-Q / QPU Gate-Based',
    description: 'Controllo dinamico per sistemi a levitazione magnetica e motori lineari (Beckhoff XTS/XPlanar, B&R ACOPOStrak/6D, Rockwell iTRAK, Bosch FLOW6D). Valuta stabilità del gap di levitazione, errore di inseguimento dei mover e termica statore.',
    inputDescription: 'mover_attivi, velocita_mover_ms, accelerazione_mover_ms2, temp_statore_c, errore_inseguimento_um, gap_levitazione_mm',
    defaultInputs: {
      mover_attivi: 24,
      velocita_mover_ms: 4.0,
      accelerazione_mover_ms2: 28.5,
      temp_statore_c: 44.8,
      errore_inseguimento_um: 12.0,
      gap_levitazione_mm: 2.5
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'SDM Smart Track isolato',
      parametersOrData: 'Errore inseguimento (µm), temperatura statore (°C), gap levitazione (mm) e accelerazione mover'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Errore inseguimento µm accoppiato a temperatura statore °C e gap levitazione mm per evitare derating magnetico.',
      parametriAccoppiati: ['errore_inseguimento_um', 'temp_statore_c', 'gap_levitazione_mm'],
      soglieAnomale: 'ATTENZIONE se temp_statore_c > 60 °C o errore_inseguimento_um > 50 µm; CRITICO se temp_statore_c > 75 °C, errore_inseguimento_um > 100 µm o gap_levitazione_mm < 1.0 mm'
    }
  },
  {
    id: 23,
    name: 'Quantum Annealing (QAOA) - Processo & Qualità OEM',
    category: '4. IoT & Controllo Macchine',
    technicalModule: 'MIP',
    subFunction: 'CNC, Press, Oven & Extrusion Optimizer',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'Quantum Annealer / NVIDIA CUDA-Q',
    description: 'Ottimizzazione termo-meccanica per presse ceramiche/plastica, CNC, forni, estrusori e molini (SACMI, Bühler, Sinumerik). Correla pressione, temperatura di processo e precisione di contorno al tasso di scarto atteso.',
    inputDescription: 'mandrino_rpm, pressione_pressa_bar, temperatura_processo_c, scostamento_contorno_um, scarti_pct',
    defaultInputs: {
      mandrino_rpm: 12000,
      pressione_pressa_bar: 240.0,
      temperatura_processo_c: 58.2,
      scostamento_contorno_um: 2.1,
      scarti_pct: 0.15
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: 'Qualità & Controllo Scarti',
      modules: 'MIP (Produzione OEM) ⟷ Controllo Qualità',
      parametersOrData: 'Pressione/temperatura macchina OEM ⟷ Scostamento contorno (µm) e tasso scarti (%)'
    },
    parameterRules: {
      modalita: 'MULTI_ENTANGLED',
      regola: 'Pressione di formatura e temperatura processo intrecciate allo scostamento geometrico e alla percentuale di scarti.',
      parametriAccoppiati: ['pressione_pressa_bar', 'temperatura_processo_c', 'scarti_pct'],
      soglieAnomale: 'ATTENZIONE se scarti_pct > 2.0%, temperatura_processo_c > 85 °C o scostamento_contorno_um > 10 µm; CRITICO se scarti_pct > 5.0%, temperatura_processo_c > 110 °C o scostamento_contorno_um > 25 µm'
    }
  },
  {
    id: 24,
    name: 'Quantum Harmonic Diagnosis - Fluidi, Pompe & Cavitazione',
    category: '4. IoT & Controllo Macchine',
    technicalModule: 'ECS',
    subFunction: 'Process Fluids, Valves & Cavitation Monitor',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'NVIDIA CUDA-Q / QPU Gate-Based',
    description: 'Diagnostica predittiva per pompe, valvole asettiche, circuiti pneumatici e oleodinamici (GEA, Festo, SMC, Bürkert, Parker). Rileva rischio cavitazione, perdite d\'aria compressa e deriva termica dei fluidi di processo.',
    inputDescription: 'pressione_linea_bar, portata_fluido_l_h, apertura_valvola_pct, temperatura_fluido_c, perdita_aria_nl_min, vibrazione_pompa_g',
    defaultInputs: {
      pressione_linea_bar: 6.1,
      portata_fluido_l_h: 18500,
      apertura_valvola_pct: 68.0,
      temperatura_fluido_c: 18.5,
      perdita_aria_nl_min: 3.4,
      vibrazione_pompa_g: 0.28
    },
    isCrossCategory: false,
    crossCategoryDetails: {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: 'ECS Fluidi & Pneumatica isolato',
      parametersOrData: 'Pressione linea (bar), portata (l/h), perdita aria (Nl/min) e vibrazione pompa (g)'
    },
    parameterRules: {
      modalita: 'COPPIA',
      regola: 'Vibrazione pompa g accoppiata a pressione linea bar e temperatura fluido °C per rilevare cavitazione incipiente.',
      parametriAccoppiati: ['vibrazione_pompa_g', 'pressione_linea_bar', 'temperatura_fluido_c'],
      soglieAnomale: 'ATTENZIONE se vibrazione_pompa_g > 0.45 g, perdita_aria_nl_min > 15 Nl/min o temperatura_fluido_c > 65 °C; CRITICO se vibrazione_pompa_g > 0.70 g, pressione_linea_bar < 3.5 bar o temperatura_fluido_c > 85 °C'
    }
  },
  {
    id: 25,
    name: 'Quantum State Estimation - Strumentazione & Bilancio Massa',
    category: '1. Inbound & Materie Prime',
    technicalModule: 'MIP',
    subFunction: 'Field Instrumentation & Mass Balance Coherence',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'NVIDIA CUDA-Q / QPU IonQ',
    description: 'Stima dello stato chimico-fisico e bilancio di massa da misuratori Coriolis, radar livello 80 GHz, trasmettitori pressione e analizzatori pH/conducibilità (Endress+Hauser, VEGA, KROHNE, WIKA).',
    inputDescription: 'portata_massica_kg_h, livello_serbatoio_pct, pressione_processo_bar, temperatura_processo_c, ph_valore, conducibilita_ms_cm',
    defaultInputs: {
      portata_massica_kg_h: 8950,
      livello_serbatoio_pct: 74.2,
      pressione_processo_bar: 3.15,
      temperatura_processo_c: 21.4,
      ph_valore: 6.85,
      conducibilita_ms_cm: 1.42
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: 'Fluidi & Controllo Processo',
      modules: 'MIP (Strumentazione Campo) ⟷ ECS (Fluidi Processo)',
      parametersOrData: 'Portata massica e livello serbatoi ⟷ Pressione processo, pH e conducibilità chimico-fisica'
    },
    parameterRules: {
      modalita: 'MULTI_ENTANGLED',
      regola: 'Portata Coriolis e livello serbatoio correlati a pressione e analitica chimica pH per individuare derive o blocchi linea.',
      parametriAccoppiati: ['livello_serbatoio_pct', 'pressione_processo_bar', 'ph_valore'],
      soglieAnomale: 'ATTENZIONE se livello < 15% o > 90%, pH < 5.5 o > 8.5; CRITICO se livello < 5% o > 97%, pressione_processo_bar > 18 bar o pH < 4.5 / > 9.5'
    }
  },
  {
    id: 26,
    name: 'Quantum Time-Series Anomaly - Salute PLC, Bus & Rete OT',
    category: '4. IoT & Controllo Macchine',
    technicalModule: 'SDM',
    subFunction: 'PLC/DCS Scan Time, Fieldbus & Cabinet Thermal Health',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'NVIDIA CUDA-Q / QPU Gate-Based',
    description: 'Rilevamento anomalie sulle architetture di controllo e rete industriale (Siemens S7/WinCC, Rockwell ControlLogix, Beckhoff TwinCAT, B&R, Schneider, SM.I.LE80). Correla scan time, carico CPU, errori bus e temperatura quadro/IGBT.',
    inputDescription: 'scan_time_ms, cpu_load_pct, nodi_bus_attivi, errori_bus, temp_quadro_o_igbt_c',
    defaultInputs: {
      scan_time_ms: 1.8,
      cpu_load_pct: 42.0,
      nodi_bus_attivi: 64,
      errori_bus: 0,
      temp_quadro_o_igbt_c: 41.2
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: 'Linee Fisiche & Microgrid',
      modules: 'SDM (PLC/DCS/SCADA) ⟷ ECS (Quadri & Drive)',
      parametersOrData: 'Tempo scansione PLC, carico CPU e errori bus ⟷ Temperatura quadro elettrico e moduli IGBT'
    },
    parameterRules: {
      modalita: 'MULTI_ENTANGLED',
      regola: 'Latenza ciclica scan time e errori fieldbus accoppiati a carico CPU e temperatura armadio/IGBT.',
      parametriAccoppiati: ['scan_time_ms', 'cpu_load_pct', 'errori_bus', 'temp_quadro_o_igbt_c'],
      soglieAnomale: 'ATTENZIONE se scan_time_ms > 10 ms, cpu_load_pct > 75%, errori_bus >= 3 o temp_quadro_o_igbt_c > 55 °C; CRITICO se scan_time_ms > 20 ms, cpu_load_pct > 90%, errori_bus >= 10 o temp_quadro_o_igbt_c > 70 °C'
    }
  },
  {
    id: 27,
    name: 'Quantum Cross-Flow Optimizer - Bilanciamento End-to-End Impianto',
    category: '2. Magazzino & Stoccaggio',
    technicalModule: 'WMS',
    subFunction: 'Multi-Vendor Plant OEE & Buffer Flow Equilibrium',
    entanglement: 'OBBLIGATORIO',
    entanglementSymbol: '🔒',
    hardwareTarget: 'Quantum Annealer / NVIDIA CUDA-Q',
    description: 'Coordinamento end-to-end tra produzione primaria/Smart Track, fluidi di processo, controllo qualità, intralogistica e fine linea per massimizzare l\'OEE globale contenendo scarti e picchi di potenza.',
    inputDescription: 'oee_impianto_pct, cadenza_pezzi_ora, scarti_pct, potenza_erogata_totale_kw, saturazione_buffer',
    defaultInputs: {
      oee_impianto_pct: 91.2,
      cadenza_pezzi_ora: 1800,
      scarti_pct: 0.45,
      potenza_erogata_totale_kw: 88.5,
      saturazione_buffer: 0.58
    },
    isCrossCategory: true,
    crossCategoryDetails: {
      crossedWith: 'Tutti i Reparti Tecnologici (TPL_01..TPL_10)',
      modules: 'WMS (Flusso Globale) ⟷ OEM/Track ⟷ Fluidi/PLC',
      parametersOrData: 'OEE impianto e cadenza globale ⟷ Scarti qualità, potenza cabina e saturazione buffer intermedio'
    },
    parameterRules: {
      modalita: 'MULTI_ENTANGLED',
      regola: 'OEE complessivo legato a scarti qualitativi, saturazione buffer e assorbimento energetico multi-reparto.',
      parametriAccoppiati: ['oee_impianto_pct', 'scarti_pct', 'saturazione_buffer'],
      soglieAnomale: 'ATTENZIONE se oee_impianto_pct < 80% o scarti_pct > 2.5% o saturazione_buffer >= 0.78; CRITICO se oee_impianto_pct < 65% o scarti_pct > 5.0% o saturazione_buffer >= 0.90'
    }
  }
];

export const CLIENT_TENANTS: FactoryTenant[] = [
  {
    id: 'local',
    nome: 'Ambiente di Simulazione Locale (Viano)',
    sito: 'Hub Sperimentale Viano (RE)',
    endpoint: 'http://localhost:8080/api',
    logoColor: '#06b6d4'
  },
  {
    id: 'barilla',
    nome: 'Barilla (Sito di Parma)',
    sito: 'Pedrignano, Parma (PR)',
    endpoint: 'http://192.168.10',
    logoColor: '#3b82f6'
  },
  {
    id: 'nestle',
    nome: 'Nestlé (Sito di Milano)',
    sito: 'Assago, Milano (MI)',
    endpoint: 'http://10.0.1',
    logoColor: '#ef4444'
  },
  {
    id: 'santanna',
    nome: 'Acqua Sant\'Anna (Sito di Cuneo)',
    sito: 'Vinadio, Cuneo (CN)',
    endpoint: 'http://172.16.5',
    logoColor: '#10b981'
  }
];

const CROSS_DEPT_TEMPLATE_GROUPS: Record<number, UniversalCsvTemplateCode[][]> = {
  1: [
    ['TPL_06_MACCHINE_OEM', 'TPL_04_FINE_LINEA'],
    ['TPL_03_INTRALOGISTICA', 'TPL_05_SMART_TRACK'],
  ],
  2: [
    ['TPL_03_INTRALOGISTICA'],
    ['TPL_06_MACCHINE_OEM', 'TPL_04_FINE_LINEA', 'TPL_01_ROBOTICA'],
  ],
  6: [
    ['TPL_03_INTRALOGISTICA', 'TPL_05_SMART_TRACK'],
    ['TPL_02_VEICOLI_MOBILI'],
  ],
  9: [
    ['TPL_03_INTRALOGISTICA', 'TPL_05_SMART_TRACK'],
    ['TPL_02_VEICOLI_MOBILI'],
  ],
  12: [
    ['TPL_06_MACCHINE_OEM', 'TPL_04_FINE_LINEA', 'TPL_01_ROBOTICA'],
    ['TPL_02_VEICOLI_MOBILI'],
    ['TPL_03_INTRALOGISTICA'],
  ],
  13: [
    ['TPL_06_MACCHINE_OEM', 'TPL_04_FINE_LINEA'],
    ['TPL_02_VEICOLI_MOBILI'],
    ['TPL_03_INTRALOGISTICA', 'TPL_05_SMART_TRACK'],
  ],
  16: [
    ['TPL_02_VEICOLI_MOBILI', 'TPL_05_SMART_TRACK'],
    ['TPL_03_INTRALOGISTICA', 'TPL_04_FINE_LINEA', 'TPL_06_MACCHINE_OEM'],
  ],
  17: [
    ['TPL_02_VEICOLI_MOBILI'],
    ['TPL_03_INTRALOGISTICA', 'TPL_05_SMART_TRACK'],
    ['TPL_10_CONTROLLO_SW', 'TPL_09_STRUMENTAZIONE'],
  ],
  18: [
    ['TPL_01_ROBOTICA'],
    ['TPL_04_FINE_LINEA', 'TPL_06_MACCHINE_OEM', 'TPL_07_CONTROLLO_QUALITA'],
  ],
  19: [
    ['TPL_02_VEICOLI_MOBILI'],
    ['TPL_03_INTRALOGISTICA', 'TPL_05_SMART_TRACK'],
    ['TPL_06_MACCHINE_OEM', 'TPL_10_CONTROLLO_SW'],
  ],
  23: [
    ['TPL_06_MACCHINE_OEM'],
    ['TPL_07_CONTROLLO_QUALITA', 'TPL_09_STRUMENTAZIONE', 'TPL_04_FINE_LINEA'],
  ],
  25: [
    ['TPL_09_STRUMENTAZIONE'],
    ['TPL_08_FLUIDI_PROCESSO', 'TPL_06_MACCHINE_OEM'],
  ],
  26: [
    ['TPL_10_CONTROLLO_SW'],
    ['TPL_05_SMART_TRACK', 'TPL_06_MACCHINE_OEM', 'TPL_04_FINE_LINEA'],
  ],
  27: [
    ['TPL_06_MACCHINE_OEM', 'TPL_05_SMART_TRACK', 'TPL_08_FLUIDI_PROCESSO'],
    ['TPL_03_INTRALOGISTICA', 'TPL_02_VEICOLI_MOBILI'],
    ['TPL_04_FINE_LINEA', 'TPL_07_CONTROLLO_QUALITA', 'TPL_10_CONTROLLO_SW'],
  ],
};

function shortenManufacturer(raw?: string): string {
  const s = String(raw || '').trim();
  if (!s || s.toLowerCase().includes('standard')) return '';
  if (s.toLowerCase().includes('elettric80') || s.toLowerCase().includes('e80')) return 'E80';
  return s.split(/[/(]/)[0].trim().split(/\s+/)[0];
}

function formatCrossNodeLabel(p: PlantMachineProfile): string {
  const shortTpl = p.templateCode.slice(0, 6);
  const vendor = shortenManufacturer(p.manufacturer);
  const cleanName = p.nome.trim();
  const hasVendor =
    !vendor ||
    cleanName.toLowerCase().includes(vendor.toLowerCase()) ||
    (vendor === 'E80' && cleanName.toLowerCase().includes('elettric80'));
  const base = hasVendor ? cleanName : `${cleanName} ${vendor}`;
  return `${base} [${shortTpl}]`;
}

/**
 * Resolves dynamic cross-department labels from the active plant's real encyclopedia nodes.
 * Falls back cleanly to static legacy module codes (e.g., MIP ⟷ WMS, ECS ⟷ WMS) when absent.
 */
export function resolveDynamicCrossCategoryDetails(
  calc: QuantumCalculationMeta,
  tenant?: FactoryTenant
): NonNullable<QuantumCalculationMeta['crossCategoryDetails']> {
  const fallback: NonNullable<QuantumCalculationMeta['crossCategoryDetails']> =
    calc.crossCategoryDetails || {
      crossedWith: 'Nessuna (Elaborazione Locale)',
      modules: `${calc.technicalModule} isolato`,
      parametersOrData: calc.description,
    };

  if (!calc.isCrossCategory || !tenant) {
    return fallback;
  }

  const profiles = extractPlantMachineProfiles(tenant);
  if (profiles.length === 0) {
    return fallback;
  }

  const groups = CROSS_DEPT_TEMPLATE_GROUPS[calc.id];
  if (!groups) {
    return fallback;
  }

  const labels: string[] = [];
  const usedIds = new Set<string>();
  for (const tplGroup of groups) {
    const match = profiles.find(
      p => tplGroup.includes(p.templateCode) && !usedIds.has(p.id)
    );
    if (match) {
      usedIds.add(match.id);
      labels.push(formatCrossNodeLabel(match));
    }
  }

  const uniqueLabels = Array.from(new Set(labels));
  if (uniqueLabels.length < 2) {
    return fallback;
  }

  return {
    crossedWith: uniqueLabels.slice(1).join(' ⇄ '),
    modules: uniqueLabels.join(' ⇄ '),
    parametersOrData: `Correlazione dinamica impianto: ${uniqueLabels.join(' ⇄ ')} (base: ${fallback.parametersOrData})`,
  };
}

