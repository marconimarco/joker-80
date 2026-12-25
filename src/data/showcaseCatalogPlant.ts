import type { MachineAsset, PlantTopology } from '../types/quantum';
import {
  buildMachineAssetFromEncyclopedia,
  INDUSTRIAL_ENCYCLOPEDIA,
} from './industrialEncyclopedia';

/**
 * Costruisce una lista completa con 1 macchinario reale per OGNI tipologia/categoria
 * censita nell'anagrafica industriale (35 categorie G1-G4, 10 template CSV universali,
 * inclusi bipedi/quadrupedi, Smart Track, OEM, Fluidi, Strumentazione, PLC/DCS e OEE).
 * Zero dipendenze circolari: importa solo l'enciclopedia statica e i tipi.
 */
export function buildFullCatalogShowcaseMachines(plantPrefix: string = 'FOGGIA'): MachineAsset[] {
  const seenCategories = new Set<string>();
  const machines: MachineAsset[] = [];

  for (const model of INDUSTRIAL_ENCYCLOPEDIA) {
    if (seenCategories.has(model.categoryCode)) continue;
    seenCategories.add(model.categoryCode);
    const asset = buildMachineAssetFromEncyclopedia(model, plantPrefix, 1, {
      stato: 'IN_MARCIA',
    });
    machines.push({
      ...asset,
      id: `M-${plantPrefix}-${model.categoryCode}-01`,
      reparto: `${asset.reparto} [Catalogo Test]`,
    });
  }

  // Aggiunge esplicitamente i 6 nodi tecnologici più recenti (#22-#27) per garantire
  // attivazione immediata di tutti i 27 calcoli quantistici e test CSV/Demone completi.
  const extraNewNodeMachines: MachineAsset[] = [
    {
      id: `M-${plantPrefix}-TRACK-01`,
      nome: 'Smart Track / Motore Lineare XTS-iTRAK 01',
      tipo: 'SMART_TRACK',
      reparto: 'Movimentazione Lineare & Levitazione (TPL_05)',
      plcTag: `DB410.${plantPrefix}_SMART_TRACK_01`,
      stato: 'IN_MARCIA',
      templateCsv: 'TPL_05_SMART_TRACK',
      nodeType: 'Macchina Fissa',
      manufacturer: 'Beckhoff / Rockwell / B&R',
      telemetria: {
        mover_attivi: 16,
        velocita_mover_ms: 2.8,
        accelerazione_mover_ms2: 18.5,
        temp_statore_c: 48.2,
        errore_inseguimento_um: 14.5,
        gap_levitazione_mm: 2.0,
      },
    },
    {
      id: `M-${plantPrefix}-OEM-01`,
      nome: 'Macchina OEM di Processo Multi-Costruttore 01',
      tipo: 'MACCHINE_OEM',
      reparto: 'Reparto Processo Multi-Costruttore (TPL_06)',
      plcTag: `DB420.${plantPrefix}_OEM_PROCESS_01`,
      stato: 'IN_MARCIA',
      templateCsv: 'TPL_06_MACCHINE_OEM',
      nodeType: 'Macchina Fissa',
      manufacturer: 'SACMI / Bühler / Krones',
      telemetria: {
        mandrino_rpm: 1800,
        pressione_pressa_bar: 185.0,
        temperatura_processo_c: 64.5,
        scostamento_contorno_um: 12.0,
        scarti_pct: 1.4,
      },
    },
    {
      id: `M-${plantPrefix}-FLUID-01`,
      nome: 'Gruppo Fluidi, Pompe & Pneumatica 01',
      tipo: 'FLUIDI_PROCESSO',
      reparto: 'Centrali Tecnologiche & Fluidi (TPL_08)',
      plcTag: `DB430.${plantPrefix}_FLUID_PUMP_01`,
      stato: 'IN_MARCIA',
      templateCsv: 'TPL_08_FLUIDI_PROCESSO',
      nodeType: 'Macchina Fissa',
      manufacturer: 'GEA / Festo / SMC',
      telemetria: {
        pressione_linea_bar: 6.2,
        portata_fluido_l_h: 4200,
        apertura_valvola_pct: 68.0,
        temperatura_fluido_c: 24.5,
        perdita_aria_nl_min: 18.0,
        vibrazione_pompa_g: 0.28,
      },
    },
    {
      id: `M-${plantPrefix}-INSTR-01`,
      nome: 'Strumentazione di Campo Coriolis & pH 01',
      tipo: 'STRUMENTAZIONE',
      reparto: 'Misura Processo & Analisi Chimico-Fisica (TPL_09)',
      plcTag: `DB440.${plantPrefix}_FIELD_INSTR_01`,
      stato: 'IN_MARCIA',
      templateCsv: 'TPL_09_STRUMENTAZIONE',
      nodeType: 'Controllore',
      manufacturer: 'Endress+Hauser / VEGA / KROHNE',
      telemetria: {
        portata_massica_kg_h: 8950,
        livello_serbatoio_pct: 74.2,
        pressione_processo_bar: 3.15,
        temperatura_processo_c: 21.4,
        ph_valore: 6.85,
        conducibilita_ms_cm: 1.42,
      },
    },
    {
      id: `M-${plantPrefix}-PLC-01`,
      nome: 'Controllore PLC/DCS & Diagnostica Fieldbus 01',
      tipo: 'CONTROLLO_SW',
      reparto: 'Automazione OT & Quadri Elettrici (TPL_10)',
      plcTag: `DB450.${plantPrefix}_PLC_DIAG_01`,
      stato: 'IN_MARCIA',
      templateCsv: 'TPL_10_CONTROLLO_SW',
      nodeType: 'Controllore',
      manufacturer: 'Siemens / Rockwell / Beckhoff',
      telemetria: {
        scan_time_ms: 1.8,
        cpu_load_pct: 42.0,
        nodi_bus_attivi: 64,
        errori_bus: 0,
        temp_quadro_o_igbt_c: 41.2,
      },
    },
    {
      id: `M-${plantPrefix}-OEE-01`,
      nome: 'Coordinatore Orchestrazione End-to-End 01',
      tipo: 'ORCHESTRAZIONE_END_TO_END',
      reparto: 'Supervisione Globale Impianto (OEE)',
      plcTag: `DB460.${plantPrefix}_E2E_ORCH_01`,
      stato: 'IN_MARCIA',
      templateCsv: 'TPL_10_CONTROLLO_SW',
      nodeType: 'Software',
      manufacturer: 'E80 Group / SM.I.LE80',
      telemetria: {
        oee_impianto_pct: 84.5,
        cadenza_pezzi_ora: 1420,
        scarti_pct: 1.8,
        potenza_erogata_totale_kw: 185.0,
      },
    },
  ];

  for (const extra of extraNewNodeMachines) {
    if (!machines.some(m => m.id === extra.id)) {
      machines.push(extra);
    }
  }

  return machines;
}

export function applyFullCatalogShowcaseToTopology(baseTopology: PlantTopology, prefix: string = 'FOGGIA'): PlantTopology {
  const showcaseMachines = buildFullCatalogShowcaseMachines(prefix);
  return {
    ...baseTopology,
    macchinari: showcaseMachines,
    qubitCapacity: 128,
    lastSyncTimestamp: new Date().toISOString(),
  };
}
