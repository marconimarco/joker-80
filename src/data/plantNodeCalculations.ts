import { CalculationApplicability, FactoryTenant, PlantNodeType } from '../types/quantum';
import { findEncyclopediaModelById } from './industrialEncyclopedia';
import {
  resolveUniversalTemplateCode,
  UniversalCsvTemplateCode,
} from './universalCsvTemplates';
import { mapMachineTipoToNodeKey } from './e80MachineryCatalog';

export interface PlantMachineProfile {
  id: string;
  nome: string;
  tipo: string;
  reparto: string;
  manufacturer: string;
  encyclopediaId?: string;
  categoryCode?: string;
  templateCode: UniversalCsvTemplateCode;
  associatedNodeKey: PlantNodeType;
  coppiaNominaleNm?: number;
  rpmNominale?: number;
  chimicaBatteria?: 'LiFePO4' | 'NMC' | 'PIOMBO' | 'SUPERCAP';
  telemetria?: Record<string, any>;
}

export interface PlantNodeRequirement {
  calcId: number;
  nodeName: string;
  nodeCategory: 'Inbound & Materie Prime' | 'Magazzino & Stoccaggio' | 'Outbound & Spedizioni' | 'IoT & Macchine';
  hardwareDescription: string;
  checkAvailability: (tenant?: FactoryTenant) => boolean;
}

function readMachineOverridesSafe(tenant?: FactoryTenant): Record<string, any> | undefined {
  if (!tenant) return undefined;
  const direct =
    tenant.machineOverrides ||
    tenant.plantTopology?.machineOverrides ||
    (tenant as any).machine_overrides_json;
  if (direct && typeof direct === 'object' && Object.keys(direct).length > 0) {
    return direct;
  }
  try {
    if (typeof localStorage !== 'undefined' && tenant.id) {
      const raw = localStorage.getItem(`joker_machine_telemetry_${tenant.id}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          return parsed;
        }
      }
    }
  } catch {
    // Ignore storage read errors in non-browser runtimes
  }
  return undefined;
}

function extractCategoryFromId(encyclopediaId?: string): string | undefined {
  if (!encyclopediaId) return undefined;
  const parts = String(encyclopediaId).trim().toUpperCase().split('-');
  return parts.length >= 3 ? parts[2] : undefined;
}

/**
 * Extracts normalized technological profiles for all machinery, mobile vehicles,
 * and machine overrides configured on a plant tenant.
 */
export function extractPlantMachineProfiles(tenant?: FactoryTenant): PlantMachineProfile[] {
  if (!tenant) return [];
  const profiles: PlantMachineProfile[] = [];
  const seenIds = new Set<string>();
  const topo = tenant.plantTopology;

  const pushProfile = (raw: {
    id?: string;
    nome?: string;
    tipo?: string;
    reparto?: string;
    manufacturer?: string;
    encyclopediaId?: string;
    categoryCode?: string;
    templateCsv?: string;
    associatedNodeKey?: PlantNodeType;
    nodeType?: string;
    coppiaNominaleNm?: number;
    rpmNominale?: number;
    chimicaBatteria?: 'LiFePO4' | 'NMC' | 'PIOMBO' | 'SUPERCAP';
    telemetria?: Record<string, any>;
  }) => {
    const id = String(raw.id || raw.nome || `NODE-${profiles.length + 1}`);
    const encModel =
      findEncyclopediaModelById(raw.encyclopediaId || '') ||
      findEncyclopediaModelById(raw.tipo || '');

    const encyclopediaId = raw.encyclopediaId || encModel?.id;
    const nome = String(raw.nome || encModel?.modelName || raw.tipo || id);
    const tipo = String(raw.tipo || encModel?.legacyTipo || 'ALTRO');
    const reparto = String(raw.reparto || encModel?.defaultReparto || 'Produzione');
    const manufacturer = String(raw.manufacturer || encModel?.companyName || 'Elettric80 / Standard');
    const categoryCode = raw.categoryCode || encModel?.categoryCode || extractCategoryFromId(encyclopediaId);

    const associatedNodeKey: PlantNodeType =
      raw.associatedNodeKey ||
      encModel?.associatedNodeKey ||
      mapMachineTipoToNodeKey(encyclopediaId || tipo, nome);

    let templateCode: UniversalCsvTemplateCode = resolveUniversalTemplateCode(
      raw.templateCsv || encyclopediaId || tipo,
      `${reparto} ${nome} ${categoryCode || ''}`,
      raw.nodeType || encModel?.nodeType
    );

    // Preserve accurate template mapping for legacy E80 machine records lacking explicit templateCsv
    if (!raw.templateCsv && !encModel) {
      if (associatedNodeKey === 'BEMA_FASCIATORE' || associatedNodeKey === 'RAPTOR') {
        templateCode = 'TPL_04_FINE_LINEA';
      } else if (associatedNodeKey === 'ISOLA_ROBOT') {
        templateCode = 'TPL_01_ROBOTICA';
      } else if (associatedNodeKey === 'FLOTTA_LGV') {
        templateCode = 'TPL_02_VEICOLI_MOBILI';
      } else if (associatedNodeKey === 'SMARTSTORE' || associatedNodeKey === 'BAIE_INBOUND_OUTBOUND') {
        templateCode = 'TPL_03_INTRALOGISTICA';
      } else if (associatedNodeKey === 'WOODPECKER') {
        templateCode = 'TPL_07_CONTROLLO_QUALITA';
      }
    }

    const dedupeKey = `${id}::${encyclopediaId || tipo}`;
    if (seenIds.has(dedupeKey)) return;
    seenIds.add(dedupeKey);

    profiles.push({
      id,
      nome,
      tipo,
      reparto,
      manufacturer,
      encyclopediaId,
      categoryCode,
      templateCode,
      associatedNodeKey,
      coppiaNominaleNm: raw.coppiaNominaleNm,
      rpmNominale: raw.rpmNominale,
      chimicaBatteria: raw.chimicaBatteria,
      telemetria: raw.telemetria,
    });
  };

  if (topo?.macchinari) {
    for (const m of topo.macchinari) {
      pushProfile({
        id: m.id,
        nome: m.nome,
        tipo: m.tipo,
        reparto: m.reparto,
        manufacturer: m.manufacturer,
        encyclopediaId: m.encyclopediaId,
        categoryCode: m.categoryCode,
        templateCsv: m.templateCsv,
        associatedNodeKey: m.associatedNodeKey,
        nodeType: m.nodeType,
        coppiaNominaleNm: m.coppiaNominaleNm,
        rpmNominale: m.rpmNominale,
        chimicaBatteria: m.chimicaBatteria,
        telemetria: m.telemetria,
      });
    }
  }

  if (topo?.flottaAgv) {
    for (const v of topo.flottaAgv) {
      pushProfile({
        id: v.id,
        nome: v.modello || v.id,
        tipo: 'FLOTTA_LGV',
        reparto: 'Movimentazione Flotta Mobile',
        manufacturer: v.manufacturer || 'Elettric80 LGV',
        encyclopediaId: v.encyclopediaId,
        templateCsv: v.templateCsv || 'TPL_02_VEICOLI_MOBILI',
        associatedNodeKey: 'FLOTTA_LGV',
        nodeType: 'Veicolo Mobile',
        chimicaBatteria: v.chimicaBatteria,
        telemetria: {
          batteriaSoC: v.batteriaSoC,
          temperatura: v.temperatura,
          stato: v.stato,
        },
      });
    }
  }

  // Deep data & direct node shortcuts
  const deep = topo?.deepDataNodes;
  if (deep?.fasciatoriSilkworm?.length || topo?.fasciatoriSilkworm?.length) {
    pushProfile({
      id: 'DEEP-BEMA',
      nome: 'Fasciatore Bema Silkworm',
      tipo: 'BEMA_FASCIATORE',
      templateCsv: 'TPL_04_FINE_LINEA',
      associatedNodeKey: 'BEMA_FASCIATORE',
    });
  }
  if (deep?.isolePallettizzazione?.length || topo?.isolePallettizzazione?.length) {
    pushProfile({
      id: 'DEEP-ROBOT-PAL',
      nome: 'Isola Pallettizzazione Robotica',
      tipo: 'PALLETTIZZATORE',
      templateCsv: 'TPL_01_ROBOTICA',
      associatedNodeKey: 'ISOLA_ROBOT',
    });
  }
  if (deep?.etichettatriciRaptor?.length || topo?.etichettatriciRaptor?.length) {
    pushProfile({
      id: 'DEEP-RAPTOR',
      nome: 'Etichettatrice Robotizzata Raptor',
      tipo: 'RAPTOR',
      templateCsv: 'TPL_04_FINE_LINEA',
      associatedNodeKey: 'RAPTOR',
    });
  }
  if (deep?.magazzinoSmartStore || topo?.magazzinoSmartStore || topo?.magazziniSmartStore?.length) {
    pushProfile({
      id: 'DEEP-SMARTSTORE',
      nome: 'Magazzino Intensivo SmartStore 3D',
      tipo: 'TRASLOELEVATORE_SMARTSTORE',
      templateCsv: 'TPL_03_INTRALOGISTICA',
      associatedNodeKey: 'SMARTSTORE',
    });
  }
  if (deep?.controlloWoodpecker || topo?.controlloWoodpecker || topo?.ispezioneWoodpecker?.length || topo?.stazioniIspezioneWoodpecker?.length) {
    pushProfile({
      id: 'DEEP-WOODPECKER',
      nome: 'Controllo Integrità Pallet Woodpecker',
      tipo: 'WOODPECKER',
      templateCsv: 'TPL_07_CONTROLLO_QUALITA',
      associatedNodeKey: 'WOODPECKER',
    });
  }

  // Machine overrides (daemon / CSV / Cloud SQL machine_overrides_json)
  const overrides = readMachineOverridesSafe(tenant);
  if (overrides) {
    for (const [overrideKey, val] of Object.entries(overrides)) {
      if (!val || typeof val !== 'object') continue;
      const obj = val as Record<string, any>;
      pushProfile({
        id: String(obj.machine_instance_id || obj.machineId || overrideKey),
        nome: String(obj.nome || obj.machineName || obj.encyclopedia_id || overrideKey),
        tipo: String(obj.tipo || obj.encyclopedia_id || overrideKey),
        reparto: obj.reparto,
        manufacturer: obj.manufacturer,
        encyclopediaId: obj.encyclopediaId || obj.encyclopedia_id,
        categoryCode: obj.categoryCode,
        templateCsv: obj.templateCsv || obj.template_code || obj.templateCode,
        associatedNodeKey: obj.associatedNodeKey,
        coppiaNominaleNm: obj.coppiaNominaleNm,
        rpmNominale: obj.rpmNominale,
        chimicaBatteria: obj.chimicaBatteria,
        telemetria: obj,
      });
    }
  }

  return profiles;
}

function hasAnyTopologyOrOverrides(tenant?: FactoryTenant): boolean {
  if (!tenant) return false;
  if (tenant.plantTopology) return true;
  const ov = readMachineOverridesSafe(tenant);
  return Boolean(ov && Object.keys(ov).length > 0);
}

function hasTemplate(profiles: PlantMachineProfile[], tpl: UniversalCsvTemplateCode): boolean {
  return profiles.some(p => p.templateCode === tpl);
}

function hasNodeKey(profiles: PlantMachineProfile[], key: PlantNodeType): boolean {
  return profiles.some(p => p.associatedNodeKey === key);
}

function hasWrapperOrFilmMachine(profiles: PlantMachineProfile[]): boolean {
  return profiles.some(p => {
    const bag = `${p.tipo} ${p.nome} ${p.categoryCode || ''} ${p.encyclopediaId || ''}`.toLowerCase();
    return (
      p.associatedNodeKey === 'BEMA_FASCIATORE' ||
      p.categoryCode === 'FAS' ||
      p.categoryCode === 'IMB' ||
      p.categoryCode === 'CNF' ||
      bag.includes('bema') ||
      bag.includes('silkworm') ||
      bag.includes('fasciat') ||
      bag.includes('hood') ||
      bag.includes('film') ||
      bag.includes('tensione_newton')
    );
  });
}

function hasLabelingMachine(profiles: PlantMachineProfile[]): boolean {
  return profiles.some(p => {
    const bag = `${p.tipo} ${p.nome} ${p.categoryCode || ''} ${p.encyclopediaId || ''}`.toLowerCase();
    return (
      p.associatedNodeKey === 'RAPTOR' ||
      p.categoryCode === 'ETI' ||
      p.categoryCode === 'FRM' ||
      bag.includes('raptor') ||
      bag.includes('etichett') ||
      bag.includes('marchesini') ||
      bag.includes('sscc')
    );
  });
}

export const PLANT_NODE_REQUIREMENTS: Record<number, PlantNodeRequirement> = {
  1: {
    calcId: 1,
    nodeName: 'Baie Inbound & Piazzale Scarico',
    nodeCategory: 'Inbound & Materie Prime',
    hardwareDescription: 'Sensori baie di scarico WMS/YMS, telemetria camion e linee a monte',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        topo?.baie?.some(b => b.tipo === 'INBOUND') ||
          topo?.reparti?.some(r => r.moduloTecnico === 'MIP' || r.moduloTecnico === 'YMS') ||
          hasNodeKey(profiles, 'BAIE_INBOUND_OUTBOUND') ||
          profiles.some(p => p.tipo === 'BAIA_CARICO' || p.tipo === 'RULLIERA_INBOUND' || p.categoryCode === 'BAI')
      );
    }
  },
  2: {
    calcId: 2,
    nodeName: 'Baie Inbound & Linea Ricevimento',
    nodeCategory: 'Inbound & Materie Prime',
    hardwareDescription: 'Monitoraggio disponibilità baie, ritardi fornitori e rischio fermo linee',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        topo?.baie?.some(b => b.tipo === 'INBOUND') ||
          topo?.reparti?.some(r => r.moduloTecnico === 'MIP') ||
          hasNodeKey(profiles, 'BAIE_INBOUND_OUTBOUND') ||
          profiles.some(p => p.tipo === 'BAIA_CARICO' || p.tipo === 'RULLIERA_INBOUND' || p.categoryCode === 'BAI')
      );
    }
  },
  3: {
    calcId: 3,
    nodeName: 'Baie Totali & Turni Reparto Inbound',
    nodeCategory: 'Inbound & Materie Prime',
    hardwareDescription: 'Pianificazione risorse umane e saturazione baie 24h',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        (topo?.baie?.length || 0) > 0 ||
          topo?.reparti?.some(r => r.moduloTecnico === 'MIP' || r.moduloTecnico === 'YMS') ||
          hasNodeKey(profiles, 'BAIE_INBOUND_OUTBOUND') ||
          profiles.some(p => p.tipo === 'BAIA_CARICO' || p.categoryCode === 'BAI')
      );
    }
  },
  4: {
    calcId: 4,
    nodeName: 'Controllo Qualità Lotti & Processo',
    nodeCategory: 'Inbound & Materie Prime',
    hardwareDescription: 'Sensori igrometrici, spessimetro film, controllo processo OEM/fluidi',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        topo?.reparti?.some(
          r =>
            r.moduloTecnico === 'MIP' ||
            r.nome.toLowerCase().includes('materie') ||
            r.nome.toLowerCase().includes('qualit')
        ) ||
          hasNodeKey(profiles, 'QUALITA_TRACCIABILITA') ||
          hasTemplate(profiles, 'TPL_07_CONTROLLO_QUALITA') ||
          hasTemplate(profiles, 'TPL_08_FLUIDI_PROCESSO') ||
          hasTemplate(profiles, 'TPL_09_STRUMENTAZIONE') ||
          hasTemplate(profiles, 'TPL_04_FINE_LINEA') ||
          hasTemplate(profiles, 'TPL_06_MACCHINE_OEM') ||
          profiles.some(p => p.tipo === 'RULLIERA_INBOUND')
      );
    }
  },
  5: {
    calcId: 5,
    nodeName: 'Modulo Tracciabilità Materiali & SW (MES/WMS)',
    nodeCategory: 'Inbound & Materie Prime',
    hardwareDescription: 'Gateway crittografico SHA3 lotti materie prime, SCADA/MES/WMS & Visione',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        topo?.reparti?.some(r => r.moduloTecnico === 'MIP' || r.moduloTecnico === 'WMS') ||
          hasTemplate(profiles, 'TPL_10_CONTROLLO_SW') ||
          hasTemplate(profiles, 'TPL_07_CONTROLLO_QUALITA') ||
          hasLabelingMachine(profiles) ||
          hasNodeKey(profiles, 'QUALITA_TRACCIABILITA')
      );
    }
  },
  6: {
    calcId: 6,
    nodeName: 'Magazzino Intensivo AS/RS & Smart Track',
    nodeCategory: 'Magazzino & Stoccaggio',
    hardwareDescription: 'Trasloelevatori AS/RS, shuttle multilivello, SmartStore & Smart Track',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasTemplate(profiles, 'TPL_03_INTRALOGISTICA') ||
          hasTemplate(profiles, 'TPL_05_SMART_TRACK') ||
          hasNodeKey(profiles, 'SMARTSTORE') ||
          topo?.reparti?.some(r => r.moduloTecnico === 'WMS')
      );
    }
  },
  7: {
    calcId: 7,
    nodeName: 'Scaffalature & Shuttle Intralogistici',
    nodeCategory: 'Magazzino & Stoccaggio',
    hardwareDescription: 'Sensori inclinometrici scaffali, estensimetri pattini e shuttle AS/RS',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasTemplate(profiles, 'TPL_03_INTRALOGISTICA') ||
          hasTemplate(profiles, 'TPL_05_SMART_TRACK') ||
          hasNodeKey(profiles, 'SMARTSTORE')
      );
    }
  },
  8: {
    calcId: 8,
    nodeName: 'Corsie Picking, AS/RS & Navette Mobili',
    nodeCategory: 'Magazzino & Stoccaggio',
    hardwareDescription: 'Nodi percorso picking, AGV/LGV/AMR, shuttle e posizionamento WMS',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasTemplate(profiles, 'TPL_03_INTRALOGISTICA') ||
          hasTemplate(profiles, 'TPL_05_SMART_TRACK') ||
          hasTemplate(profiles, 'TPL_02_VEICOLI_MOBILI') ||
          hasNodeKey(profiles, 'SMARTSTORE') ||
          (topo?.flottaAgv && topo.flottaAgv.length > 0) ||
          topo?.reparti?.some(r => r.moduloTecnico === 'WMS')
      );
    }
  },
  9: {
    calcId: 9,
    nodeName: 'Batching Ordini & Routing Magazzino/Flotta',
    nodeCategory: 'Magazzino & Stoccaggio',
    hardwareDescription: 'Algoritmo QGNN raggruppamento missioni simultanee flotta, AS/RS e SW',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        topo?.reparti?.some(r => r.moduloTecnico === 'WMS') ||
          hasTemplate(profiles, 'TPL_03_INTRALOGISTICA') ||
          hasTemplate(profiles, 'TPL_10_CONTROLLO_SW') ||
          hasNodeKey(profiles, 'SMARTSTORE')
      );
    }
  },
  10: {
    calcId: 10,
    nodeName: 'Baie Outbound & Spedizioni Camion',
    nodeCategory: 'Outbound & Spedizioni',
    hardwareDescription: 'Pesa a ponte, baie di carico bilici e tolleranza carico assi 44t',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        topo?.baie?.some(b => b.tipo === 'OUTBOUND') ||
          topo?.reparti?.some(r => r.moduloTecnico === 'YMS' || r.moduloTecnico === 'TMS' || r.moduloTecnico === 'TPT') ||
          hasNodeKey(profiles, 'BAIE_INBOUND_OUTBOUND') ||
          profiles.some(p => p.categoryCode === 'BAI')
      );
    }
  },
  11: {
    calcId: 11,
    nodeName: 'Gateway e-CMR & Dogana Digitale',
    nodeCategory: 'Outbound & Spedizioni',
    hardwareDescription: 'Smart contract Post-Quantum, firma digitale trasportatori',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        topo?.baie?.some(b => b.tipo === 'OUTBOUND') ||
          topo?.reparti?.some(r => r.moduloTecnico === 'TMS' || r.moduloTecnico === 'YMS') ||
          hasNodeKey(profiles, 'BAIE_INBOUND_OUTBOUND') ||
          profiles.some(p => p.categoryCode === 'BAI')
      );
    }
  },
  12: {
    calcId: 12,
    nodeName: 'Baie di Carico Outbound (Asta Conflitti)',
    nodeCategory: 'Outbound & Spedizioni',
    hardwareDescription: 'Sensori occupazione baie, evacuazione fine linea e priorità autisti',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      const outboundCount = topo?.baie?.filter(b => b.tipo === 'OUTBOUND').length || 0;
      return Boolean(
        outboundCount >= 2 ||
          topo?.reparti?.some(r => r.moduloTecnico === 'YMS') ||
          hasNodeKey(profiles, 'BAIE_INBOUND_OUTBOUND') ||
          profiles.some(p => p.categoryCode === 'BAI')
      );
    }
  },
  13: {
    calcId: 13,
    nodeName: 'Piazzale & Aree Buffer Rimorchi',
    nodeCategory: 'Outbound & Spedizioni',
    hardwareDescription: 'Clustering spazi polmone e code evacuazione linee produttive',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        topo?.reparti?.some(r => r.moduloTecnico === 'YMS') ||
          (topo?.baie && topo.baie.length >= 2) ||
          hasNodeKey(profiles, 'BAIE_INBOUND_OUTBOUND') ||
          profiles.some(p => p.categoryCode === 'BAI')
      );
    }
  },
  14: {
    calcId: 14,
    nodeName: 'Analisi Spettrale Rotazione & Mandrini (QFT)',
    nodeCategory: 'IoT & Macchine',
    hardwareDescription: 'Accelerometri su fasciatori Bema, linee fine linea e mandrini/presse OEM',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasNodeKey(profiles, 'BEMA_FASCIATORE') ||
          hasTemplate(profiles, 'TPL_04_FINE_LINEA') ||
          hasTemplate(profiles, 'TPL_06_MACCHINE_OEM') ||
          hasTemplate(profiles, 'TPL_08_FLUIDI_PROCESSO') ||
          profiles.some(p => p.rpmNominale !== undefined || p.telemetria?.rpm !== undefined || p.telemetria?.velocitaRotazioneRpm !== undefined)
      );
    }
  },
  15: {
    calcId: 15,
    nodeName: 'Fasciatore / Avvolgitore Film (Trazione Elastica)',
    nodeCategory: 'IoT & Macchine',
    hardwareDescription: 'Celle di carico tensione film e rulli di prestiro elettronico',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const profiles = extractPlantMachineProfiles(t);
      return hasWrapperOrFilmMachine(profiles);
    }
  },
  16: {
    calcId: 16,
    nodeName: 'Flotta Veicoli Autonomi (LGV / AGV / AMR) & Track',
    nodeCategory: 'IoT & Macchine',
    hardwareDescription: 'Scanner laser, routing anticollisione multi-flotta e incroci condivisi',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        (topo?.flottaAgv && topo.flottaAgv.length > 0) ||
          Boolean(topo?.deepDataNodes?.infrastrutturaTraffico || topo?.infrastrutturaTraffico) ||
          hasTemplate(profiles, 'TPL_02_VEICOLI_MOBILI') ||
          hasTemplate(profiles, 'TPL_05_SMART_TRACK') ||
          hasNodeKey(profiles, 'FLOTTA_LGV')
      );
    }
  },
  17: {
    calcId: 17,
    nodeName: 'Batterie Multi-Chimica & Task Allocation Flotta',
    nodeCategory: 'IoT & Macchine',
    hardwareDescription: 'BMS flotta (LiFePO4, NMC, Supercap), SoC normalizzato e temperatura celle',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        (topo?.flottaAgv && topo.flottaAgv.length > 0) ||
          hasTemplate(profiles, 'TPL_02_VEICOLI_MOBILI') ||
          hasTemplate(profiles, 'TPL_05_SMART_TRACK') ||
          hasNodeKey(profiles, 'FLOTTA_LGV')
      );
    }
  },
  18: {
    calcId: 18,
    nodeName: 'Robotica Industriale (Antropomorfi, Cobot, SCARA, Delta)',
    nodeCategory: 'IoT & Macchine',
    hardwareDescription: 'Cinematica assi, coppia normalizzata per classe robot e presa vuoto/pinze',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasTemplate(profiles, 'TPL_01_ROBOTICA') ||
          hasNodeKey(profiles, 'ISOLA_ROBOT') ||
          profiles.some(
            p =>
              p.tipo === 'PALLETTIZZATORE' ||
              p.tipo === 'ISOLA_ROBOT' ||
              ['ROB', 'DEL', 'SCR', 'COB', 'PAL'].includes(p.categoryCode || '')
          )
      );
    }
  },
  19: {
    calcId: 19,
    nodeName: 'Microgrid Impianto, Fast-Charge & Peak Shaving',
    nodeCategory: 'IoT & Macchine',
    hardwareDescription: 'Bilanciamento potenza contrattuale di cabina, stazioni fast-charge & supercap',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      const hasStations = Boolean(
        topo?.deepDataNodes?.infrastrutturaTraffico?.stazioniRicarica?.length ||
          topo?.infrastrutturaTraffico?.stazioniRicarica?.length ||
          topo?.microgridFastCharge
      );
      return Boolean(
        hasStations ||
          (topo?.flottaAgv && topo.flottaAgv.length > 0) ||
          hasTemplate(profiles, 'TPL_02_VEICOLI_MOBILI') ||
          hasTemplate(profiles, 'TPL_03_INTRALOGISTICA') ||
          hasTemplate(profiles, 'TPL_05_SMART_TRACK') ||
          hasTemplate(profiles, 'TPL_06_MACCHINE_OEM') ||
          t?.potenzaContrattualeKw !== undefined ||
          topo?.potenzaContrattualeKw !== undefined
      );
    }
  },
  20: {
    calcId: 20,
    nodeName: 'Ispezione Qualità, Visione & Sensoristica',
    nodeCategory: 'Inbound & Materie Prime',
    hardwareDescription: 'Controllo pallet Woodpecker, sistemi visione artificiale & selezionatrici',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      if (t?.id === 'barilla' || t?.id.includes('barilla')) return true;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasTemplate(profiles, 'TPL_07_CONTROLLO_QUALITA') ||
          hasTemplate(profiles, 'TPL_09_STRUMENTAZIONE') ||
          hasNodeKey(profiles, 'WOODPECKER') ||
          profiles.some(
            p =>
              p.nome.toLowerCase().includes('woodpecker') ||
              p.id.toLowerCase().includes('wood')
          )
      );
    }
  },
  21: {
    calcId: 21,
    nodeName: 'Etichettatura, Serializzazione & Verifica Ottica GS1',
    nodeCategory: 'Outbound & Spedizioni',
    hardwareDescription: 'Validatore ottico GS1 SSCC, Raptor, etichettatrici & sistemi visione',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      if (t?.id === 'barilla' || t?.id.includes('barilla')) return true;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasLabelingMachine(profiles) ||
          hasTemplate(profiles, 'TPL_07_CONTROLLO_QUALITA')
      );
    }
  },
  22: {
    calcId: 22,
    nodeName: 'Smart Track & Motori Lineari (TPL_05)',
    nodeCategory: 'IoT & Macchine',
    hardwareDescription: 'Levitazione magnetica e mover lineari (XTS, XPlanar, ACOPOStrak/6D, iTRAK, FLOW6D)',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasTemplate(profiles, 'TPL_05_SMART_TRACK') ||
          profiles.some(p => String(p.associatedNodeKey) === 'SMART_TRACK')
      );
    }
  },
  23: {
    calcId: 23,
    nodeName: 'Macchine OEM di Processo (TPL_06)',
    nodeCategory: 'IoT & Macchine',
    hardwareDescription: 'Presse, centri CNC, forni, estrusori, riempitrici & confezionatrici multi-OEM',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasTemplate(profiles, 'TPL_06_MACCHINE_OEM') ||
          profiles.some(p => String(p.associatedNodeKey) === 'MACCHINE_OEM')
      );
    }
  },
  24: {
    calcId: 24,
    nodeName: 'Fluidi, Pompe & Pneumatica (TPL_08)',
    nodeCategory: 'IoT & Macchine',
    hardwareDescription: 'Gruppi pompanti, valvole di processo e circuiti aria compressa (GEA, Festo, SMC, Bürkert)',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasTemplate(profiles, 'TPL_08_FLUIDI_PROCESSO') ||
          profiles.some(p => String(p.associatedNodeKey) === 'FLUIDI_PROCESSO')
      );
    }
  },
  25: {
    calcId: 25,
    nodeName: 'Strumentazione di Campo & Analizzatori (TPL_09)',
    nodeCategory: 'Inbound & Materie Prime',
    hardwareDescription: 'Portata massica Coriolis, livello radar, pressione & sonde pH/conducibilità',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasTemplate(profiles, 'TPL_09_STRUMENTAZIONE') ||
          profiles.some(p => String(p.associatedNodeKey) === 'STRUMENTAZIONE')
      );
    }
  },
  26: {
    calcId: 26,
    nodeName: 'Controllo SW, PLC/DCS & Fieldbus (TPL_10)',
    nodeCategory: 'IoT & Macchine',
    hardwareDescription: 'Salute ciclica PLC/IPC, reti PROFINET/EtherCAT e termica quadri/IGBT',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const topo = t?.plantTopology;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        hasTemplate(profiles, 'TPL_10_CONTROLLO_SW') ||
          profiles.some(p => String(p.associatedNodeKey) === 'CONTROLLO_SW') ||
          (topo?.macchinari && topo.macchinari.length > 0)
      );
    }
  },
  27: {
    calcId: 27,
    nodeName: 'Orchestrazione End-to-End Multi-Reparto',
    nodeCategory: 'Magazzino & Stoccaggio',
    hardwareDescription: 'Bilanciamento globale OEE tra produzione OEM, fluidi, qualità, AS/RS e spedizioni',
    checkAvailability: (t) => {
      if (!hasAnyTopologyOrOverrides(t)) return true;
      const profiles = extractPlantMachineProfiles(t);
      return Boolean(
        profiles.length >= 2 ||
          hasTemplate(profiles, 'TPL_05_SMART_TRACK') ||
          hasTemplate(profiles, 'TPL_06_MACCHINE_OEM') ||
          hasTemplate(profiles, 'TPL_08_FLUIDI_PROCESSO') ||
          hasTemplate(profiles, 'TPL_09_STRUMENTAZIONE') ||
          hasTemplate(profiles, 'TPL_10_CONTROLLO_SW')
      );
    }
  }
};

/**
 * Returns whether a calculation is supported by the plant's hardware nodes.
 */
export function isCalculationSupportedByPlant(calcId: number, tenant?: FactoryTenant): boolean {
  const req = PLANT_NODE_REQUIREMENTS[calcId];
  if (!req) return true;
  return req.checkAvailability(tenant);
}

/**
 * Returns explicit applicability status ('ATTIVO' | 'NON_APPLICABILE') and diagnostic reason
 * for any calculation on the given plant.
 */
export function getCalculationApplicability(
  calcId: number,
  tenant?: FactoryTenant
): {
  applicability: CalculationApplicability;
  reason: string;
  matchedTemplates: UniversalCsvTemplateCode[];
} {
  const active = isCalculationSupportedByPlant(calcId, tenant);
  const profiles = extractPlantMachineProfiles(tenant);
  const templates = Array.from(new Set(profiles.map(p => p.templateCode)));
  if (active) {
    return {
      applicability: 'ATTIVO',
      reason:
        profiles.length > 0
          ? `Famiglie attive rilevate (${templates.join(', ')})`
          : 'Catalogo standard attivo su topologia base',
      matchedTemplates: templates,
    };
  }
  const req = PLANT_NODE_REQUIREMENTS[calcId];
  return {
    applicability: 'NON_APPLICABILE',
    reason: `Famiglia tecnologica assente nello stabilimento per "${req?.nodeName || `Calcolo #${calcId}`}"`,
    matchedTemplates: templates,
  };
}

/**
 * Returns all calculations supported by the active plant.
 */
export function getSupportedCalculationsForPlant(tenant?: FactoryTenant): number[] {
  const supported: number[] = [];
  for (let id = 1; id <= 27; id++) {
    if (isCalculationSupportedByPlant(id, tenant)) {
      supported.push(id);
    }
  }
  return supported;
}

export interface MachineryNodeDefinition {
  key: string;
  label: string;
  desc: string;
  calcIds: number[];
  hardwareTags: string[];
}

export const PLANT_MACHINERY_NODES: MachineryNodeDefinition[] = [
  {
    key: 'BEMA_FASCIATORE',
    label: 'Fasciatori Bema Silkworm (Braccio Rotante & Tensione Film)',
    desc: 'Avvolgimento pallet, monitoraggio vibrazioni cuscinetti e trazione elastica film',
    calcIds: [14, 15],
    hardwareTags: ['Fasciatore Bema', 'Silkworm', 'Prestiro']
  },
  {
    key: 'FLOTTA_LGV',
    label: 'Flotta Navette a Guida Laser Elettric80 LGV/AGV',
    desc: 'Navigazione laser, routing anticollisione e batterie BMS al litio',
    calcIds: [16, 17, 19],
    hardwareTags: ['LGV', 'AGV', 'Laser Guiding', 'Fast-Charge']
  },
  {
    key: 'SMARTSTORE',
    label: 'Magazzino Intensivo SmartStore 3D & ASRS',
    desc: 'Trasloelevatori multilivello, shuttle di stoccaggio e corsie di picking',
    calcIds: [6, 7, 8, 9],
    hardwareTags: ['SmartStore', 'Trasloelevatore', 'Shuttle 3D', 'Picking']
  },
  {
    key: 'BAIE_INBOUND_OUTBOUND',
    label: 'Baie di Carico / Scarico & Gestione Piazzale (YMS/TMS)',
    desc: 'Saturazione baie, ritardi fornitori, pesa a ponte e allocazione rimorchi',
    calcIds: [1, 2, 3, 10, 12, 13],
    hardwareTags: ['Baia 1', 'Baia Inbound', 'Baia Outbound', 'Piazzale']
  },
  {
    key: 'ISOLA_ROBOT',
    label: 'Isola Robotica di Pallettizzazione Antropomorfa',
    desc: 'Robot 6 assi, vacuostati di presa sottovuoto e cinematica colli',
    calcIds: [18],
    hardwareTags: ['Robot Pallet', 'Antropomorfo', 'Ventose']
  },
  {
    key: 'WOODPECKER',
    label: 'Stazione Ispezione Pallet E80 Woodpecker',
    desc: 'Controllo conformità pianale, deformazione pattini e umidità legno',
    calcIds: [20],
    hardwareTags: ['Woodpecker', 'Ispezione Pallet']
  },
  {
    key: 'RAPTOR',
    label: 'Etichettatrice Robotizzata E80 Raptor GS1/SSCC',
    desc: 'Applicatore etichette, verifica ottica codice a barre e testina termica',
    calcIds: [21],
    hardwareTags: ['Raptor', 'Etichettatrice', 'GS1-128']
  },
  {
    key: 'QUALITA_TRACCIABILITA',
    label: 'Controllo Qualità & Tracciabilità Materiali (MIP / e-CMR)',
    desc: 'Laboratorio campionamento, blockchain lotti e tracciabilità materie prime',
    calcIds: [4, 5, 11],
    hardwareTags: ['Qualità Lotti', 'WMS Tracciabilità', 'e-CMR']
  },
  {
    key: 'SMART_TRACK',
    label: 'Smart Track & Motori Lineari (TPL_05)',
    desc: 'Mover a levitazione magnetica, controllo inseguimento e termica statore',
    calcIds: [22],
    hardwareTags: ['XTS', 'XPlanar', 'ACOPOStrak', 'iTRAK', 'FLOW6D']
  },
  {
    key: 'MACCHINE_OEM',
    label: 'Macchine OEM di Processo (TPL_06)',
    desc: 'Presse, centri CNC, forni, estrusori e linee confezionamento multi-costruttore',
    calcIds: [23],
    hardwareTags: ['SACMI', 'Bühler', 'TRUMPF', 'Krones', 'CNC']
  },
  {
    key: 'FLUIDI_PROCESSO',
    label: 'Fluidi, Pompe & Pneumatica (TPL_08)',
    desc: 'Gruppi pompanti, cavitazione, valvole e monitoraggio perdite aria compressa',
    calcIds: [24],
    hardwareTags: ['GEA', 'Festo', 'SMC', 'Bürkert', 'Parker']
  },
  {
    key: 'STRUMENTAZIONE',
    label: 'Strumentazione di Campo & Analizzatori (TPL_09)',
    desc: 'Coriolis, livello radar, pressione e analizzatori pH/conducibilità',
    calcIds: [25],
    hardwareTags: ['Endress+Hauser', 'VEGA', 'KROHNE', 'WIKA']
  },
  {
    key: 'CONTROLLO_SW',
    label: 'Controllo SW, PLC/DCS & Fieldbus (TPL_10)',
    desc: 'Scan time PLC, carico CPU, diagnostica bus OT e temperatura quadri',
    calcIds: [26],
    hardwareTags: ['PLC', 'DCS', 'SCADA', 'PROFINET', 'EtherCAT']
  },
  {
    key: 'ORCHESTRAZIONE_END_TO_END',
    label: 'Orchestrazione End-to-End Impianto',
    desc: 'Bilanciamento globale OEE tra reparti OEM, fluidi, AS/RS, energia e spedizioni',
    calcIds: [27],
    hardwareTags: ['OEE', 'Cross-Flow', 'Multi-Reparto']
  }
];

/**
 * Returns the permitted calculation IDs for a specific user and tenant.
 * - Amministratore: can access all calculations supported by the plant
 * - Operatore di Linea: restricted to their explicitly permitted machinery nodes or calculations
 */
export function getUserPermittedCalculations(
  user: { ruolo: string; allowedCalcIds?: number[]; allowedMachineIds?: string[]; lineaAssegnata?: string } | null,
  tenant?: FactoryTenant
): number[] {
  const plantSupported = getSupportedCalculationsForPlant(tenant);

  if (!user || user.ruolo === 'Amministratore' || user.ruolo === 'Responsabile di Stabilimento') {
    return plantSupported;
  }

  // If specific calculation IDs are set
  if (user.allowedCalcIds && user.allowedCalcIds.length > 0) {
    const set = new Set(user.allowedCalcIds);
    return plantSupported.filter(id => set.has(id));
  }

  // If specific machinery/node keys are assigned
  if (user.allowedMachineIds && user.allowedMachineIds.length > 0) {
    const allowedSet = new Set<number>();
    for (const machineKey of user.allowedMachineIds) {
      const nodeDef = PLANT_MACHINERY_NODES.find(n => n.key === machineKey);
      if (nodeDef) {
        nodeDef.calcIds.forEach(cid => allowedSet.add(cid));
      }
    }
    if (allowedSet.size > 0) {
      return plantSupported.filter(id => allowedSet.has(id));
    }
  }

  // Infer from lineaAssegnata if specified
  if (user.lineaAssegnata) {
    const linea = user.lineaAssegnata.toLowerCase();
    const inferred = new Set<number>();

    if (linea.includes('bema') || linea.includes('fasciator')) {
      inferred.add(14);
      inferred.add(15);
    }
    if (linea.includes('lgv') || linea.includes('agv') || linea.includes('navett')) {
      inferred.add(16);
      inferred.add(17);
      inferred.add(19);
    }
    if (linea.includes('smartstore') || linea.includes('magazzino')) {
      inferred.add(6);
      inferred.add(7);
      inferred.add(8);
      inferred.add(9);
    }
    if (linea.includes('inbound') || linea.includes('ricevimento') || linea.includes('baie')) {
      inferred.add(1);
      inferred.add(2);
      inferred.add(3);
      inferred.add(20);
    }
    if (linea.includes('robot') || linea.includes('pallett')) {
      inferred.add(18);
    }
    if (inferred.size > 0) {
      return plantSupported.filter(id => inferred.has(id));
    }
  }

  // Fallback: default to plant supported
  return plantSupported;
}
