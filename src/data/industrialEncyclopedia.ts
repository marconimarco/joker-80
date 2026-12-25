import {
  EncyclopediaGroupId,
  EncyclopediaNodeType,
  MachineAsset,
  PlantNodeType,
} from '../types/quantum';
import { E80_MACHINERY_CATALOG } from './e80MachineryCatalog';
import { UniversalCsvTemplateCode } from './universalCsvTemplates';

export interface EncyclopediaGroup {
  id: EncyclopediaGroupId;
  shortLabel: string;
  name: string;
  subtitle: string;
}

export interface EncyclopediaCompany {
  id: string; // e.g., 'G1-SIE', 'G2-FAN', 'G3-E80', 'G4-KRO'
  groupId: EncyclopediaGroupId;
  companyCode: string; // e.g., 'SIE', 'FAN', 'E80'
  name: string;
  country: string;
  specialty: string;
}

export interface EncyclopediaCategory {
  code: string; // e.g., 'PLC', 'ROB', 'LGV', 'FAS'
  name: string;
}

export interface EncyclopediaMachineModel {
  id: string; // [GRUPPO]-[CODICE_AZIENDA]-[CATEGORIA]-[PROGRESSIVO]
  groupId: EncyclopediaGroupId;
  companyId: string;
  companyCode: string;
  companyName: string;
  country: string;
  categoryCode: string;
  categoryName: string;
  progressive: string;
  modelName: string;
  domain: string;
  nodeType: EncyclopediaNodeType;
  templateCsv: UniversalCsvTemplateCode;
  legacyTipo: string;
  associatedNodeKey: PlantNodeType;
  defaultReparto: string;
  defaultPlcTag: string;
  descrizione: string;
  defaultTelemetria: Record<string, any>;
}

export const ENCYCLOPEDIA_GROUPS: EncyclopediaGroup[] = [
  {
    id: 'G1',
    shortLabel: 'G1',
    name: 'Controllo, Hardware Industriale & Strumentazione',
    subtitle: 'PLC, DCS, CNC, I/O, Drive/Servo, HMI/SCADA, Sensori, Visione, Sicurezza & Strumenti di Processo',
  },
  {
    id: 'G2',
    shortLabel: 'G2',
    name: 'Robotica Industriale (Bracci, Delta, SCARA, Cobot)',
    subtitle: 'Antropomorfi 4/6 assi, Ragni Delta, SCARA, Cobot collaborativi, Pallettizzatori & Piattaforme Mobili',
  },
  {
    id: 'G3',
    shortLabel: 'G3',
    name: 'Intralogistica & System Integrator (AGV/LGV, ASRS, Fine Linea)',
    subtitle: 'Elettric80 / Bema (E80 Group), Navette LGV/AGV, Magazzini Automatici, Fasciatori, Fine Linea & WMS/WCS',
  },
  {
    id: 'G4',
    shortLabel: 'G4',
    name: 'Costruttori Macchine Specializzate (OEM) & Impianti Completi',
    subtitle: 'Imbottigliamento, Confezionamento Asettico, Packaging Secondario, Pharma & Impianti Processo',
  },
];

export const ENCYCLOPEDIA_COMPANIES: EncyclopediaCompany[] = [
  // === GRUPPO G1 ===
  { id: 'G1-SIE', groupId: 'G1', companyCode: 'SIE', name: 'Siemens', country: 'Germania', specialty: 'PLC, DCS, CNC, Drive, HMI/SCADA, Strumentazione, MES' },
  { id: 'G1-SCH', groupId: 'G1', companyCode: 'SCH', name: 'Schneider Electric', country: 'Francia', specialty: 'Modicon PLC, Altivar, Lexium Multi-Carrier, EcoStruxure SCADA' },
  { id: 'G1-BOS', groupId: 'G1', companyCode: 'BOS', name: 'Bosch Rexroth', country: 'Germania', specialty: 'ctrlX AUTOMATION, Transfer, FLOW6D, Lineare, Oleodinamica, ROKIT AGV' },
  { id: 'G1-BEC', groupId: 'G1', companyCode: 'BEC', name: 'Beckhoff Automation', country: 'Germania', specialty: 'IPC/CX, EtherCAT I/O, TwinSAFE, XTS, XPlanar, TwinCAT' },
  { id: 'G1-BER', groupId: 'G1', companyCode: 'BER', name: 'B&R Industrial Automation', country: 'Austria', specialty: 'PLC X20/X90, Power Panel, ACOPOStrak, ACOPOS 6D, Automation Studio' },
  { id: 'G1-FES', groupId: 'G1', companyCode: 'FES', name: 'Festo', country: 'Germania', specialty: 'Pneumatica, Isole Valvole, Attuatori Elettrici, Robot Gantry, Motion' },
  { id: 'G1-PHO', groupId: 'G1', companyCode: 'PHO', name: 'Phoenix Contact', country: 'Germania', specialty: 'PLCnext, I/O Remoti, Switch Ethernet Industriali, Alimentatori, Protezioni' },
  { id: 'G1-WAG', groupId: 'G1', companyCode: 'WAG', name: 'WAGO', country: 'Germania', specialty: 'PLC PFC, WAGO-I/O-SYSTEM, Switch Industriali, Morsettiere & Relè' },
  { id: 'G1-PIL', groupId: 'G1', companyCode: 'PIL', name: 'Pilz', country: 'Germania', specialty: 'PLC di Sicurezza PNOZmulti, Relè, Scanner & Barriere Sicurezza' },
  { id: 'G1-SIC', groupId: 'G1', companyCode: 'SIC', name: 'SICK', country: 'Germania', specialty: 'microScan3 LiDAR, Barriere Fotoelettriche, Encoder, RFID/Visione & Sensori' },
  { id: 'G1-END', groupId: 'G1', companyCode: 'END', name: 'Endress+Hauser', country: 'Svizzera', specialty: 'Portata Coriolis/Elettromagnetica, Radar Micropilot, Analizzatori Liquidi' },
  { id: 'G1-VEG', groupId: 'G1', companyCode: 'VEG', name: 'VEGA', country: 'Germania', specialty: 'Radar Livello VEGAPULS, Pressione VEGABAR, Interruttori VEGASWING' },
  { id: 'G1-KRO', groupId: 'G1', companyCode: 'KRO', name: 'KROHNE', country: 'Germania', specialty: 'Misuratori di Portata Coriolis/Ultrasuoni, Radar Livello, Analizzatori' },
  { id: 'G1-BUR', groupId: 'G1', companyCode: 'BUR', name: 'Bürkert', country: 'Germania', specialty: 'Valvole di Regolazione e Asettiche, Posizionatori TopControl & Flusso' },
  { id: 'G1-SAM', groupId: 'G1', companyCode: 'SAM', name: 'Samson', country: 'Germania', specialty: 'Valvole di Regolazione Processo, Posizionatori TROVIS & Attuatori' },
  { id: 'G1-WIK', groupId: 'G1', companyCode: 'WIK', name: 'WIKA', country: 'Germania', specialty: 'Trasmettitori Pressione/Temperatura, Manometri & Strumentazione Livello' },
  { id: 'G1-ROC', groupId: 'G1', companyCode: 'ROC', name: 'Rockwell Automation / Allen-Bradley', country: 'USA', specialty: 'ControlLogix/CompactLogix, GuardLogix, PlantPAx, Kinetix, iTRAK, FactoryTalk' },
  { id: 'G1-EME', groupId: 'G1', companyCode: 'EME', name: 'Emerson Electric', country: 'USA', specialty: 'DeltaV DCS, PACSystems PLC, Valvole Fisher, Strumentazione Rosemount & Vibrazioni' },
  { id: 'G1-HON', groupId: 'G1', companyCode: 'HON', name: 'Honeywell', country: 'USA', specialty: 'Experion PKS DCS, Safety PLC, Trasmettitori, Bruciatori & Intelligrated' },
  { id: 'G1-COG', groupId: 'G1', companyCode: 'COG', name: 'Cognex', country: 'USA', specialty: 'Visione Artificiale 2D/3D In-Sight, Deep Learning VisionPro, Lettori DataMan' },
  { id: 'G1-TEL', groupId: 'G1', companyCode: 'TEL', name: 'Teledyne DALSA', country: 'Canada', specialty: 'Telecamere Lineari 2D/3D, Smart Camera BOA & Sistemi Ispezione Ottica' },
  { id: 'G1-PAR', groupId: 'G1', companyCode: 'PAR', name: 'Parker Hannifin', country: 'USA', specialty: 'Pompe/Cilindri Idraulici & Pneumatici, Valvole, Attuatori, Filtri & Chiller' },
  { id: 'G1-MIT', groupId: 'G1', companyCode: 'MIT', name: 'Mitsubishi Electric', country: 'Giappone', specialty: 'MELSEC iQ-R/iQ-F, CNC M800, MELSERVO, FREQROL, Robot MELFA, GOT2000, EDM' },
  { id: 'G1-OMR', groupId: 'G1', companyCode: 'OMR', name: 'Omron', country: 'Giappone', specialty: 'Sysmac NJ/NX, Visione FH, Lettori MicroHAWK, AMR LD/HD, Cobot TM, Quattro/eCobra' },
  { id: 'G1-KEY', groupId: 'G1', companyCode: 'KEY', name: 'Keyence', country: 'Giappone', specialty: 'Sensori Laser, Visione CV-X/IV, Lettori SR-X, Scanner SZ-V, Profilometri 3D & IM' },
  { id: 'G1-YOK', groupId: 'G1', companyCode: 'YOK', name: 'Yokogawa Electric', country: 'Giappone', specialty: 'DCS CENTUM VP, ProSafe-RS, PLC FA-M3, Trasmettitori DPharp/ROTAMASS' },
  { id: 'G1-SMC', groupId: 'G1', companyCode: 'SMC', name: 'SMC Corporation', country: 'Giappone', specialty: 'Cilindri Pneumatici, Attuatori Elettrici, Isole Valvole, FRL, Vuoto & Chiller' },
  { id: 'G1-DEL', groupId: 'G1', companyCode: 'DEL', name: 'Delta Electronics', country: 'Taiwan', specialty: 'PLC DVP/AS, Inverter VFD, Servo ASDA, HMI, Robot SCARA/6 Assi & Storage Energia' },

  // === GRUPPO G2 ===
  { id: 'G2-FAN', groupId: 'G2', companyCode: 'FAN', name: 'FANUC', country: 'Giappone', specialty: 'Antropomorfi 6 Assi, Delta M-1/2/3iA, SCARA SR, Cobot CRX, M-410, CNC/ROBODRILL' },
  { id: 'G2-ABB', groupId: 'G2', companyCode: 'ABB', name: 'ABB Robotics', country: 'Svizzera / Svezia', specialty: 'Serie IRB, FlexPicker/FlexPacker, SCARA, Cobot YuMi/GoFa, Flexley AMR, OmniCore' },
  { id: 'G2-KUK', groupId: 'G2', companyCode: 'KUK', name: 'KUKA', country: 'Germania', specialty: 'KR AGILUS/QUANTEC/TITAN, Cobot LBR iiwa/iisy, Cleanroom, KMP AMR, KR C5' },
  { id: 'G2-YAS', groupId: 'G2', companyCode: 'YAS', name: 'Yaskawa Electric', country: 'Giappone', specialty: 'Motoman GP/MP/AR, Delta MPP, SCARA SG, Cobot HC, Doppio Braccio SDA, Sigma-7' },
  { id: 'G2-KAW', groupId: 'G2', companyCode: 'KAW', name: 'Kawasaki Robotics', country: 'Giappone', specialty: 'Serie RS/BX/CP, Verniciatura K, Cleanroom N/U, Cobot CL & Robotica Medicale' },
  { id: 'G2-EPS', groupId: 'G2', companyCode: 'EPS', name: 'Epson Robotics', country: 'Giappone', specialty: 'SCARA LS/T/G/GX/RS, Antropomorfi Compatti C/N/VT, IntelliFlex Feeders' },
  { id: 'G2-YAM', groupId: 'G2', companyCode: 'YAM', name: 'Yamaha Robotics', country: 'Giappone', specialty: 'SCARA YK-XG, Cartesiani FLIP-X/XY-X, Motore Lineare LCMR200 & Antropomorfi YA' },
  { id: 'G2-NAC', groupId: 'G2', companyCode: 'NAC', name: 'Nachi Robotics', country: 'Giappone', specialty: 'Antropomorfi Alta Velocità MZ/SRA, Pallettizzatori LP, Cobot CZ10' },
  { id: 'G2-DEN', groupId: 'G2', companyCode: 'DEN', name: 'Denso Robotics', country: 'Giappone', specialty: 'Antropomorfi Compatti VS/VM, SCARA Alta Precisione HSR/LPH, Cobot COBOTTA' },
  { id: 'G2-UNI', groupId: 'G2', companyCode: 'UNI', name: 'Universal Robots', country: 'Danimarca', specialty: 'Cobot Collaborativi 6 Assi UR3e/UR5e/UR10e/UR16e/UR20/UR30 & PolyScope' },
  { id: 'G2-STA', groupId: 'G2', companyCode: 'STA', name: 'Stäubli', country: 'Svizzera', specialty: 'TX2 Antropomorfi & TS2 SCARA (Lavabili HE, Stericlean, Cleanroom, ATEX)' },
  { id: 'G2-COM', groupId: 'G2', companyCode: 'COM', name: 'Comau', country: 'Italia', specialty: 'Racer/NJ/N-220, Cobot Aura/Racer-5, AGV Agile1500, Esoscheletri MATE & Celle' },
  { id: 'G2-DOO', groupId: 'G2', companyCode: 'DOO', name: 'Doosan Robotics', country: 'Corea del Sud', specialty: 'Cobot con Sensori Coppia ad Alta Sensibilità (Serie M, H, A, E)' },
  { id: 'G2-TEC', groupId: 'G2', companyCode: 'TEC', name: 'Techman Robot', country: 'Taiwan', specialty: 'Cobot con Visione Artificiale Integrata (TM5S, TM12S, TM20, TM AI)' },
  { id: 'G2-SIA', groupId: 'G2', companyCode: 'SIA', name: 'Siasun', country: 'Cina', specialty: 'Antropomorfi Pesanti, Robot Semiconduttori Vacuum & Flotta AGV/AMR' },
  { id: 'G2-EST', groupId: 'G2', companyCode: 'EST', name: 'Estun Automation', country: 'Cina', specialty: 'Antropomorfi Industriali, Pallettizzatori Pesanti, Servo & Controllo Motion' },
  { id: 'G2-BOS', groupId: 'G2', companyCode: 'BOS', name: 'Boston Dynamics', country: 'USA', specialty: 'Robot Quadrupedi (Spot) per Ispezione & Umanoidi Bipedi (Atlas) per Movimentazione' },
  { id: 'G2-UTR', groupId: 'G2', companyCode: 'UTR', name: 'Unitree Robotics', country: 'Cina', specialty: 'Robot Quadrupedi (B2 / Go2) & Robot Umanoidi Bipedi (H1 / G1)' },
  { id: 'G2-AGL', groupId: 'G2', companyCode: 'AGL', name: 'Agility Robotics', country: 'USA', specialty: 'Robot Umanoidi Bipedi Industriali (Digit) per Logistica & Tote Handling' },

  // === GRUPPO G3 ===
  { id: 'G3-E80', groupId: 'G3', companyCode: 'E80', name: 'Elettric80 / Bema (E80 Group)', country: 'Italia', specialty: 'LGV Dragon/Eagle/Elephant/Giraffe/Falcon, Silkworm, Pallet Control, Smart Store, SM.I.LE80' },
  { id: 'G3-DAI', groupId: 'G3', companyCode: 'DAI', name: 'Daifuku', country: 'Giappone', specialty: 'ASRS Unit/Mini Load, Shuttle STV/SPDR, Veicoli AGV, Smistatori & WCS' },
  { id: 'G3-DEM', groupId: 'G3', companyCode: 'DEM', name: 'Dematic', country: 'USA / Germania', specialty: 'Dematic Multishuttle ASRS, AGV/AMR, Sorter Cross-Belt/Pouch & Dematic iQ' },
  { id: 'G3-JUN', groupId: 'G3', companyCode: 'JUN', name: 'Jungheinrich', country: 'Germania', specialty: 'AGV eks 215a / EZS, AMR arculee S/M, ASRS UPC Shuttle & Jungheinrich WMS' },
  { id: 'G3-SSI', groupId: 'G3', companyCode: 'SSI', name: 'SSI Schäfer', country: 'Germania', specialty: 'Weasel AGV, Navette SSI Orbiter/Shuttle, Trasloelevatori Exyz & WAMAS WMS' },
  { id: 'G3-SWI', groupId: 'G3', companyCode: 'SWI', name: 'Swisslog', country: 'Svizzera', specialty: 'AutoStore Integrator, CarryPick AMR, Vectura ASRS, Tornado MiniLoad & SynQ' },
  { id: 'G3-VAN', groupId: 'G3', companyCode: 'VAN', name: 'Vanderlande', country: 'Paesi Bassi', specialty: 'ADAPTO Shuttle ASRS, FLEET AMR, Sorter PosiSorter/Crossorter & VIBES' },
  { id: 'G3-AUT', groupId: 'G3', companyCode: 'AUT', name: 'AutoStore', country: 'Norvegia', specialty: 'Robot R5 / B1 Black Line, Griglia Cubica ASRS, Port & Router Software' },
  { id: 'G3-KNA', groupId: 'G3', companyCode: 'KNA', name: 'KNAPP', country: 'Austria', specialty: 'OSR Shuttle Evo, Open Shuttle AMR, Pick-it-Easy Robot & KiSoft WMS' },

  // === GRUPPO G4 ===
  { id: 'G4-ROB', groupId: 'G4', companyCode: 'ROB', name: 'Aetna Group / Robopac / OCME', country: 'Italia', specialty: 'Avvolgitori Helix/Genesis/Robot S7, Fardellatrici Prasmatic, Auriga LGV & Fine Linea' },
  { id: 'G4-KRO', groupId: 'G4', companyCode: 'KRO', name: 'Krones', country: 'Germania', specialty: 'Imbottigliamento Modulfill, Soffiatrici Contiform, ErgoBloc, Modulpal & SitePilot MES' },
  { id: 'G4-SID', groupId: 'G4', companyCode: 'SID', name: 'Sidel', country: 'Francia / Italia', specialty: 'Soffiatrici Matrix, Riempitrici Combi, Cermex Packer, PalKombi & EIT Software' },
  { id: 'G4-TET', groupId: 'G4', companyCode: 'TET', name: 'Tetra Pak', country: 'Svezia / Italia', specialty: 'Confezionamento Asettico A3/E3, Linee Packaging, Skid Pastorizzazione & PlantMaster' },
  { id: 'G4-SAC', groupId: 'G4', companyCode: 'SAC', name: 'SACMI', country: 'Italia', specialty: 'Presse Ceramiche PH, Stampaggio Tappi CCM/IPS, Visione CVS, Fine Linea & LGV' },
  { id: 'G4-IMA', groupId: 'G4', companyCode: 'IMA', name: 'IMA Group', country: 'Italia', specialty: 'Linee Pharma Blister/Astucciatrici, Confezionamento Food/Tea, Isolatori & Fine Linea' },
  { id: 'G4-COE', groupId: 'G4', companyCode: 'COE', name: 'Coesia Group (G.D / ACMA / FlexLink)', country: 'Italia', specialty: 'Convogliatori FlexLink, Confezionamento Alta Velocità, Astucciatrici & OptiMate HMI' },
  { id: 'G4-MAR', groupId: 'G4', companyCode: 'MAR', name: 'Marchesini Group', country: 'Italia', specialty: 'Astucciatrici Pharma, Etichettatrici Serializzazione, Fine Linea & SEA Vision' },
  { id: 'G4-GEA', groupId: 'G4', companyCode: 'GEA', name: 'GEA Group', country: 'Germania', specialty: 'Omogeneizzatori, Separatori, Essiccatori, Valvole Asettiche & Codex SCADA' },
  { id: 'G4-BUH', groupId: 'G4', companyCode: 'BUH', name: 'Bühler Group', country: 'Svizzera', specialty: 'Molitura & Estrusione, Selezionatrici Ottiche SORTEX, Silos & Mercury MES' },
];

interface SpecSeed {
  catCode: string;
  catName: string;
  prog: string;
  modelName: string;
  domain: string;
  nodeType: EncyclopediaNodeType;
  templateCsv: UniversalCsvTemplateCode;
  associatedNodeKey: PlantNodeType;
  defaultReparto: string;
  plcPrefix: string;
  desc: string;
  telemetry: Record<string, any>;
}

function buildModelsForCompany(
  companyId: string,
  specs: SpecSeed[]
): EncyclopediaMachineModel[] {
  const company = ENCYCLOPEDIA_COMPANIES.find(c => c.id === companyId);
  if (!company) return [];

  return specs.map(s => {
    const id = `${company.groupId}-${company.companyCode}-${s.catCode}-${s.prog}`;
    const tipoSafe = id.replace(/-/g, '_');
    return {
      id,
      groupId: company.groupId,
      companyId: company.id,
      companyCode: company.companyCode,
      companyName: company.name,
      country: company.country,
      categoryCode: s.catCode,
      categoryName: s.catName,
      progressive: s.prog,
      modelName: s.modelName,
      domain: s.domain,
      nodeType: s.nodeType,
      templateCsv: s.templateCsv,
      legacyTipo: tipoSafe,
      associatedNodeKey: s.associatedNodeKey,
      defaultReparto: s.defaultReparto,
      defaultPlcTag: `${s.plcPrefix}.${s.catCode}_${s.prog}`,
      descrizione: s.desc,
      defaultTelemetria: s.telemetry,
    };
  });
}

// Categorized E80 / Bema models built directly from E80_MACHINERY_CATALOG (zero duplicates!)
const CATEGORY_LABEL_BY_CODE: Record<string, string> = {
  LGV: '[LGV] Veicoli a Guida Laser LGV / AMR',
  PAL: '[PAL] Pallettizzatori & Isole Robotiche',
  FAS: '[FAS] Fasciatori ad Anello / Braccio & Packaging',
  ISP: '[ISP] Controllo Integrità & Ispezione Pallet',
  ETI: '[ETI] Etichettatura Robotica & Tracciabilità',
  ASR: '[ASR] Magazzini Automatici & Smart Store',
  CNV: '[CNV] Convogliatori, Rulliere & Sistemi Ausiliari',
  BAI: '[BAI] Baie di Carico & Smart Truck Loading',
  MES: '[MES] Software Controllo & Supervisione Impianto',
};

const DOMAIN_BY_E80_CAT: Record<string, string> = {
  LGV: 'Intralogistica & Veicoli Autonomi LGV',
  PAL: 'Robotica di Pallettizzazione Fine Linea',
  FAS: 'Packaging Secondario & Avvolgimento Film',
  ISP: 'Ispezione Qualità & Controllo Integrità Pallet',
  ETI: 'Etichettatura Automatica GS1-128 & Tracciabilità',
  ASR: 'Stoccaggio Intensivo ASRS & Shuttle 3D',
  CNV: 'Convogliamento, Smistamento & Asservimento Linee',
  BAI: 'Logistica di Piazzale & Carico Automatico ATLS',
  MES: 'Software Supervisione Fabbrica & Orchestrazione Flotta',
};

const e80Company = ENCYCLOPEDIA_COMPANIES.find(c => c.id === 'G3-E80')!;

const E80_ENCYCLOPEDIA_MODELS: EncyclopediaMachineModel[] = E80_MACHINERY_CATALOG.filter(
  m => m.tipo !== 'ALTRO'
).map(m => {
  const parts = m.hierarchicalId.split('-'); // G3-E80-FAS-01
  const catCode = parts[2] || m.categoryCode || 'CNV';
  const prog = parts[3] || '01';
  return {
    id: m.hierarchicalId,
    groupId: 'G3',
    companyId: e80Company.id,
    companyCode: e80Company.companyCode,
    companyName: e80Company.name,
    country: e80Company.country,
    categoryCode: catCode,
    categoryName: CATEGORY_LABEL_BY_CODE[catCode] || m.category,
    progressive: prog,
    modelName: m.label,
    domain: DOMAIN_BY_E80_CAT[catCode] || 'Intralogistica Integrata E80',
    nodeType: m.nodeType,
    templateCsv: m.templateCsv,
    legacyTipo: m.tipo,
    associatedNodeKey: m.associatedNodeKey,
    defaultReparto: m.defaultReparto,
    defaultPlcTag: m.defaultPlcTag,
    descrizione: m.descrizione,
    defaultTelemetria: m.defaultTelemetria,
  };
});

// ============================================================================
// COMPETITOR MODELS ACROSS G1, G2, G3, G4
// ============================================================================
const COMPETITOR_MODELS: EncyclopediaMachineModel[] = [
  // --------------------------------------------------------------------------
  // GRUPPO G1 - CONTROLLO, HARDWARE INDUSTRIALE & STRUMENTAZIONE
  // --------------------------------------------------------------------------
  ...buildModelsForCompany('G1-SIE', [
    { catCode: 'PLC', catName: '[PLC] Controllori Logici Programmabili', prog: '01', modelName: 'SIMATIC S7-1200 / LOGO! (Automazione Compatta & Micro-PLC)', domain: 'Controllo Discreto & Macchina', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Automazione Linea & Quadro Elettrico', plcPrefix: 'S7_1200', desc: 'PLC compatti per macchine autonome, ausiliari di confezionamento e controllo logico distribuito.', telemetry: { scanTimeMs: 4.2, cpuLoadPct: 38, memLiberaPct: 64 } },
    { catCode: 'PLC', catName: '[PLC] Controllori Logici Programmabili', prog: '02', modelName: 'SIMATIC S7-1500 (PLC Standard & Fail-Safe Alta Velocità)', domain: 'Controllo Linea & Sicurezza PROFINET', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Master Linea & Safety Control', plcPrefix: 'S7_1500', desc: 'Controller modulare ad alte prestazioni con sicurezza integrata PROFIsafe e diagnostica OPC UA.', telemetry: { scanTimeMs: 1.8, cpuLoadPct: 44, cycleJitterUs: 120 } },
    { catCode: 'DCS', catName: '[DCS] Sistemi di Controllo Distribuito', prog: '01', modelName: 'SIMATIC PCS 7 / SIMATIC PCS neo (DCS di Processo Continuo)', domain: 'Controllo Processo Continuo', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Impianto di Processo & Batch', plcPrefix: 'PCS7', desc: 'Sistema di controllo distribuito ridondato per impianti chimici, alimentari, bevande e farmaceutici.', telemetry: { loopAttivi: 128, disponibilitaRidondanzaPct: 99.99 } },
    { catCode: 'CNC', catName: '[CNC] Controlli Numerici Macchine Utensili', prog: '01', modelName: 'SINUMERIK ONE / 840D sl (Controllo Numerico Multi-Asse)', domain: 'Lavorazioni Meccaniche CNC', nodeType: 'Controllore', templateCsv: 'TPL_06_MACCHINE_OEM', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Reparto Lavorazioni & Asportazione', plcPrefix: 'SINUMERIK', desc: 'CNC digitale nativo con Digital Twin cinematico per centri di lavoro e fresatura multi-asse.', telemetry: { mandrinoRpm: 12400, assorbimentoAssiKw: 18.4, scostamentoContornoUm: 2.1 } },
    { catCode: 'IOX', catName: '[IOX] Moduli I/O Distribuiti', prog: '01', modelName: 'SIMATIC ET 200SP / ET 200MP (I/O Distribuiti PROFINET)', domain: 'Acquisizione Segnali di Campo', nodeType: 'Macchina Fissa', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Armadi di Campo & Bordo Macchina', plcPrefix: 'ET200', desc: 'Stazioni I/O scalabili ad alta velocità su bus PROFINET per sensori digitali, analogici e termocoppie.', telemetry: { canaliAttivi: 96, erroriBus: 0, tempModuloC: 36.2 } },
    { catCode: 'DRV', catName: '[DRV] Inverter, Drive & Servomotori', prog: '01', modelName: 'SINAMICS S120 / G120 + Servomotori SIMOTICS', domain: 'Motion Control & Azionamenti', nodeType: 'Macchina Fissa', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'BEMA_FASCIATORE', defaultReparto: 'Motorizzazione Linee & Nastri', plcPrefix: 'SINAMICS', desc: 'Azionamenti vettoriali e servo multiasse per controllo preciso coppia, velocità e recupero energetico.', telemetry: { frequenzaHz: 48.5, correnteAmpere: 16.4, tempIgbtC: 52.1, coppiaNm: 68.0 } },
    { catCode: 'HMI', catName: '[HMI] Pannelli Operatore, SCADA & IPC', prog: '01', modelName: 'SIMATIC HMI Unified Comfort + WinCC SCADA + SIMATIC IPC', domain: 'Supervisione Operatore & Edge Computing', nodeType: 'Software', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Pulpiti Operatore & Sala Controllo', plcPrefix: 'WINCC', desc: 'Pannelli operatore industriali, sistemi SCADA centralizzati WinCC e PC industriali SIMATIC IPC.', telemetry: { allarmiAttivi: 0, clientConnessi: 8, usoCpuIpcPct: 31 } },
    { catCode: 'STR', catName: '[STR] Strumentazione Processo & Pesatura', prog: '01', modelName: 'SITRANS + SIWAREX (Portata, Livello & Pesatura Dinamica)', domain: 'Strumentazione di Processo & Dosaggio', nodeType: 'Macchina Fissa', templateCsv: 'TPL_09_STRUMENTAZIONE', associatedNodeKey: 'BAIE_INBOUND_OUTBOUND', defaultReparto: 'Dosaggio Materie & Pese Dinamiche', plcPrefix: 'SITRANS', desc: 'Sensori SITRANS per portata/pressione/livello e moduli di pesatura certificata SIWAREX su celle di carico.', telemetry: { portataKgOra: 4250, pesoCellaKg: 842.0, tempProcessoC: 21.4 } },
    { catCode: 'VIS', catName: '[VIS] Visione, RFID, Reti & Sicurezza', prog: '01', modelName: 'SIMATIC Ident RFID + SCALANCE Switch + SIRIUS Safety', domain: 'Identificazione, Reti OT & Sicurezza', nodeType: 'Macchina Fissa', templateCsv: 'TPL_07_CONTROLLO_QUALITA', associatedNodeKey: 'WOODPECKER', defaultReparto: 'Backbone Rete OT & Sicurezza Macchina', plcPrefix: 'SCALANCE', desc: 'Lettori RFID/visione SIMATIC Ident, switch industriali SCALANCE per reti deterministiche e moduli safety SIRIUS.', telemetry: { pacchettiRfidOra: 1850, latenzaReteMs: 1.4, statoEStop: 'OK' } },
    { catCode: 'MES', catName: '[MES] Software Ingegneria & MES', prog: '01', modelName: 'TIA Portal + Opcenter MES (Engineering & Manufacturing Execution)', domain: 'Orchestrazione Produzione MES', nodeType: 'Software', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Control Room & Ingegneria Impianto', plcPrefix: 'OPCENTER', desc: 'Ambiente unificato TIA Portal e piattaforma Opcenter MES per tracciabilità ordini, OEE e qualità.', telemetry: { ordiniAttivi: 14, oeeImpiantoPct: 91.8, conformitaLottiPct: 99.7 } },
  ]),
  ...buildModelsForCompany('G1-SCH', [
    { catCode: 'PLC', catName: '[PLC] Controllori & Relè Programmabili', prog: '01', modelName: 'Modicon M340 / M580 ePAC + Zelio Logic', domain: 'Controllo Processo & Macchina', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Automazione & Quadri Distribuiti', plcPrefix: 'MODICON', desc: 'Controllori Ethernet nativi Modicon per linee manifatturiere e relè programmabili intelligenti Zelio.', telemetry: { scanTimeMs: 3.1, cpuLoadPct: 41, ethernetRstpOk: true } },
    { catCode: 'DCS', catName: '[DCS] Sistemi di Controllo Distribuito', prog: '01', modelName: 'EcoStruxure Foxboro DCS (Processo Continuo)', domain: 'Controllo Impianti di Processo', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Sala Controllo Processo', plcPrefix: 'FOXBORO', desc: 'Architettura DCS aperta per controllo continuo multi-loop con elevata continuità operativa.', telemetry: { loopProcesso: 94, uptimePct: 99.98 } },
    { catCode: 'DRV', catName: '[DRV] Inverter, Servo & Multi-Carrier', prog: '01', modelName: 'Altivar Process + Lexium 32/52/62 + Lexium MC12 Multi-Carrier', domain: 'Motion Control & Trasporto Magnetico', nodeType: 'Macchina Fissa', templateCsv: 'TPL_05_SMART_TRACK', associatedNodeKey: 'BEMA_FASCIATORE', defaultReparto: 'Linee Confezionamento & Nastri', plcPrefix: 'ALTIVAR', desc: 'Inverter Altivar, servoassiemi Lexium e sistema di trasporto multi-carrello magnetico indipendente MC12.', telemetry: { correnteAmpere: 14.8, tempDriveC: 49.0, carrierAttivi: 16 } },
    { catCode: 'ROB', catName: '[ROB] Robotica Delta Integrata', prog: '01', modelName: 'Lexium P Delta Robot (Pick & Place Alta Velocità)', domain: 'Robotica Packaging Veloce', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Incartonamento & Pick-and-Place', plcPrefix: 'LEXIUM_P', desc: 'Robot cinematica parallela Delta ad altissima cadenza integrati su architettura PacDrive EcoStruxure.', telemetry: { cicliMinuto: 115, pressioneVuotoBar: -0.82 } },
    { catCode: 'HMI', catName: '[HMI] HMI, SCADA, Manovra & Sensori', prog: '01', modelName: 'Harmony HMI + AVEVA/Citect SCADA + TeSys & Telemecanique Sensori', domain: 'Supervisione, Manovra & Rilevamento', nodeType: 'Software', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Supervisione SCADA & Potenza Bassa Tensione', plcPrefix: 'AVEVA_SCADA', desc: 'Pannelli Harmony, supervisione AVEVA/Citect SCADA, avviatori intelligenti TeSys e sensoristica Telemecanique.', telemetry: { tagScadaAttivi: 2400, assorbimentoTotKw: 112.4 } },
  ]),
  ...buildModelsForCompany('G1-BOS', [
    { catCode: 'PLC', catName: '[PLC] Piattaforme di Controllo Open', prog: '01', modelName: 'ctrlX AUTOMATION (ctrlX CORE & ctrlX OS Real-Time)', domain: 'Controllo Open Linux Industrial', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Automazione Fabbrica & Edge App', plcPrefix: 'CTRLX', desc: 'Piattaforma di automazione basata su architettura app Linux real-time con EtherCAT e OPC UA nativi.', telemetry: { scanTimeMs: 1.0, appAttive: 6, ramLiberaPct: 58 } },
    { catCode: 'DRV', catName: '[DRV] Drive, Levitazione 6D & Avvitatura', prog: '01', modelName: 'ctrlX DRIVE / IndraDrive + ctrlX FLOW6D + Avvitatori Nexo', domain: 'Motion Control, Planar 6D & Assemblaggio', nodeType: 'Macchina Fissa', templateCsv: 'TPL_05_SMART_TRACK', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Assemblaggio & Linee ad Alta Flessibilità', plcPrefix: 'FLOW6D', desc: 'Azionamenti ad alta densità, trasporto a levitazione magnetica 6D, tecnica lineare, oleodinamica e avvitatori wireless Nexo.', telemetry: { moverAttivi: 12, coppiaAvvitaturaNm: 32.5, tempDriveC: 46.2 } },
    { catCode: 'CNV', catName: '[CNV] Nastri, Transfer & Navigazione AGV', prog: '01', modelName: 'VarioFlow Plus + Transfer TS 1/2/5 + Kit Navigazione Laser ROKIT', domain: 'Trasporto Industriale & Guida AGV', nodeType: 'Macchina Fissa', templateCsv: 'TPL_03_INTRALOGISTICA', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Linee Transfer & Movimentazione Interna', plcPrefix: 'ROKIT', desc: 'Nastri a catena VarioFlow, sistemi transfer modulari TS e suite laser SLAM ROKIT per navigazione veicoli AGV/AMR.', telemetry: { velocitaNastroMs: 0.45, qualitaLocalizzazionePct: 99.6 } },
  ]),
  ...buildModelsForCompany('G1-BEC', [
    { catCode: 'IPC', catName: '[IPC] PC Industriali & I/O EtherCAT', prog: '01', modelName: 'Beckhoff IPC / Serie CX Embedded + Terminali EtherCAT + TwinSAFE', domain: 'PC-Based Control & Safety EtherCAT', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Controllo Real-Time & Rete EtherCAT', plcPrefix: 'BECKHOFF_CX', desc: 'Controllori PC-based serie C60xx/CX, morsetti bus ultraveloci EtherCAT e logica di sicurezza TwinSAFE.', telemetry: { cycleTimeUs: 250, nodiEthercat: 64, safetyOk: true } },
    { catCode: 'DRV', catName: '[DRV] Drive, Motore Lineare & Levitazione 2D', prog: '01', modelName: 'AX5000/AX8000 + Motori AM8000 + Sistema Lineare XTS + XPlanar 2D', domain: 'Motion Ultra-Dinamico & Levitazione', nodeType: 'Macchina Fissa', templateCsv: 'TPL_05_SMART_TRACK', associatedNodeKey: 'BEMA_FASCIATORE', defaultReparto: 'Confezionamento Alta Cadenza & Smistamento', plcPrefix: 'XTS_XPLANAR', desc: 'Servoazionamenti AX8000, tracciato lineare eXtended Transport System (XTS) e mover planari a levitazione 2D XPlanar.', telemetry: { velocitaMoverMs: 4.0, correnteBusA: 22.1, tempModuloC: 44.8 } },
    { catCode: 'SFT', catName: '[SFT] Software Real-Time & Visione', prog: '01', modelName: 'TwinCAT 3 Automation & TwinCAT Vision', domain: 'PLC/NC/Visione Unificati Real-Time', nodeType: 'Software', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'WOODPECKER', defaultReparto: 'Ingegneria Real-Time & Ispezione', plcPrefix: 'TWINCAT3', desc: 'Runtime deterministico su Windows/TC-BSD che integra PLC, CNC, robotica e algoritmi di visione in un singolo ambiente.', telemetry: { jitterUs: 18, analisiImmaginiMs: 14 } },
  ]),
  ...buildModelsForCompany('G1-BER', [
    { catCode: 'PLC', catName: '[PLC] PLC, Automation PC & HMI', prog: '01', modelName: 'Serie X20 / X90 + Automation PC + Power Panel + SafeLOGIC', domain: 'Controllo Macchina & HMI Integrato', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Quadro Macchina & Interfaccia Operatore', plcPrefix: 'BR_X20', desc: 'Sistema I/O e PLC modulari X20, controllori mobili X90, Automation PC e sicurezza integrata SafeLOGIC.', telemetry: { scanTimeMs: 1.5, nodiPowerlink: 42, safeStatus: 'RUN' } },
    { catCode: 'DRV', catName: '[DRV] Drive, ACOPOStrak & Levitazione 6D', prog: '01', modelName: 'ACOPOSmulti / P3 + ACOPOStrak Lineare + ACOPOS 6D', domain: 'Meccatronica Adattiva & Levitazione 6D', nodeType: 'Macchina Fissa', templateCsv: 'TPL_05_SMART_TRACK', associatedNodeKey: 'BEMA_FASCIATORE', defaultReparto: 'Linee Packaging Adattive', plcPrefix: 'ACOPOS6D', desc: 'Servoazionamenti multi-asse, navette intelligenti su guida magnetica ACOPOStrak e shuttle magnetici 6 gradi di libertà ACOPOS 6D.', telemetry: { navetteAttive: 24, tempInverterC: 47.5, cadenzaPezziMin: 180 } },
    { catCode: 'VIS', catName: '[VIS] Smart Camera & Automation Studio', prog: '01', modelName: 'B&R Smart Camera + Automation Studio IDE', domain: 'Visione Integrata & Ingegneria', nodeType: 'Software', templateCsv: 'TPL_07_CONTROLLO_QUALITA', associatedNodeKey: 'WOODPECKER', defaultReparto: 'Controllo Qualità & Sviluppo Macchina', plcPrefix: 'BR_VISION', desc: 'Telecamere intelligenti sincronizzate al microsecondo su POWERLINK e suite di programmazione Automation Studio.', telemetry: { frameRateFps: 60, scartiOtticiOra: 3 } },
  ]),
  ...buildModelsForCompany('G1-FES', [
    { catCode: 'PNU', catName: '[PNU] Pneumatica, Vuoto & Isole Valvole', prog: '01', modelName: 'Isole Valvole CPX/VTSA + Cilindri + Pinze Gripper + Gruppi FRL & Vuoto', domain: 'Automazione Pneumatica & Vuoto', nodeType: 'Macchina Fissa', templateCsv: 'TPL_08_FLUIDI_PROCESSO', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Manipolazione & Attuazione Pneumatica', plcPrefix: 'FESTO_CPX', desc: 'Sistemi pneumatici completi con terminali di valvole diagnostici, generatori di vuoto, gripper e unità trattamento aria FRL.', telemetry: { pressioneAriaBar: 6.1, portataAriaNlMin: 320, cicliValvoleMilioni: 4.2 } },
    { catCode: 'ROB', catName: '[ROB] Attuatori Elettrici & Robot Gantry', prog: '01', modelName: 'Attuatori Elettrici + Robot Cartesiani Gantry + Controllori Motion CECC/CPX-E', domain: 'Movimentazione Cartesiana & Processo', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Asservimento Linee & Valvole Processo', plcPrefix: 'FESTO_GANTRY', desc: 'Assi elettrici multiasse a portale cartesiano Gantry, controllori motion e valvole di processo automatizzate.', telemetry: { velocitaAssiMs: 2.4, errorePosizionamentoMm: 0.05 } },
  ]),
  ...buildModelsForCompany('G1-PHO', [
    { catCode: 'PLC', catName: '[PLC] PLCnext, I/O & Reti Industriali', prog: '01', modelName: 'PLCnext Control + I/O Remoti + Switch Ethernet FL + Alimentatori QUINT', domain: 'Controllo Open & Infrastruttura Quadro', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Quadri Distribuzione, Reti OT & Sicurezza', plcPrefix: 'PLCNEXT', desc: 'Ecosistema PLCnext open-source, morsettiere, relè, alimentatori intelligenti, protezioni sovratensioni e switch managed Ethernet.', telemetry: { caricoAlimentatorePct: 48, tempQuadroC: 34.5, portaSwitchAttive: 14 } },
  ]),
  ...buildModelsForCompany('G1-WAG', [
    { catCode: 'PLC', catName: '[PLC] Controllori PFC, I/O & Switch', prog: '01', modelName: 'WAGO PFC100/200/300 + WAGO-I/O-SYSTEM + Switch Industriali & Alimentatori', domain: 'Controllo Modulare & Connettività Campo', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Automazione Distribuita & Energy Metering', plcPrefix: 'WAGO_PFC', desc: 'Controllori Linux CODESYS/Docker, morsettiere a molla CAGE CLAMP, moduli di misura energia 3-fasi, relè e protezioni.', telemetry: { nodiModbusTcp: 28, potenzaMisurataKw: 64.2 } },
  ]),
  ...buildModelsForCompany('G1-PIL', [
    { catCode: 'SAF', catName: '[SAF] PLC & Sistemi Sicurezza Macchina', prog: '01', modelName: 'PNOZmulti 2 PLC Sicurezza + PSENscan & Barriere Fotoelettriche', domain: 'Sicurezza Funzionale Macchina (SIL3/PLe)', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Zone Sicurezza Celle Robot & Linee', plcPrefix: 'PILZ_PNOZ', desc: 'Microcontrollori configurabili di sicurezza PNOZmulti, scanner laser di zona, barriere fotoelettriche ed interblocchi sicuri.', telemetry: { zoneProtetteAttive: 8, eventiMutingOggi: 142, statoSafe: 'PLe_SIL3_OK' } },
  ]),
  ...buildModelsForCompany('G1-SIC', [
    { catCode: 'SAF', catName: '[SAF] Scanner Laser, Encoder & Sensoristica', prog: '01', modelName: 'microScan3 Scanner Laser + Barriere deTec + Encoder + Lettori RFID/Barcode', domain: 'Sicurezza LiDAR, Identificazione & Sensori', nodeType: 'Macchina Fissa', templateCsv: 'TPL_07_CONTROLLO_QUALITA', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Sicurezza AGV/Celle & Tracciabilità Linee', plcPrefix: 'SICK_MS3', desc: 'Scanner laser safety per AGV/LGV e celle robotiche, encoder assoluti, barriere ottiche e lettori codici Lector/RFID.', telemetry: { campiAttivi: 'LIBERO', distanzaMinimaOstacoloMm: 2850, lettureBarcodeOra: 3600 } },
  ]),
  ...buildModelsForCompany('G1-END', [
    { catCode: 'STR', catName: '[STR] Strumentazione Analitica & Processo', prog: '01', modelName: 'Promass Coriolis + Promag + Radar Micropilot + Cerabar / Liquiline', domain: 'Misura Portata, Livello, Pressione & Analisi', nodeType: 'Macchina Fissa', templateCsv: 'TPL_09_STRUMENTAZIONE', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Impianto Processo, CIP & Dosaggio', plcPrefix: 'EH_PROC', desc: 'Misuratori di portata massica Coriolis e elettromagnetici, radar livello Micropilot, trasmettitori pressione/temp e analizzatori liquidi.', telemetry: { portataMassicaKgH: 8950, livelloSerbatoioPct: 74.2, phValore: 6.85 } },
  ]),
  ...buildModelsForCompany('G1-VEG', [
    { catCode: 'STR', catName: '[STR] Sensori Livello Radar & Pressione', prog: '01', modelName: 'VEGAPULS Radar 80 GHz + VEGABAR Pressione + VEGASWING', domain: 'Misura Livello Silos & Serbatoi', nodeType: 'Macchina Fissa', templateCsv: 'TPL_09_STRUMENTAZIONE', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Silos Materie Prime & Stoccaggio Liquidi', plcPrefix: 'VEGA_PULS', desc: 'Sensori radar senza contatto ad alta precisione per solidi sfusi e liquidi, celle di pressione ceramiche e interruttori vibranti.', telemetry: { livelloSiloPct: 81.4, pressioneBar: 2.35 } },
  ]),
  ...buildModelsForCompany('G1-KRO', [
    { catCode: 'STR', catName: '[STR] Misuratori Portata & Radar Processo', prog: '01', modelName: 'OPTIFLUX / OPTIMASS / OPTIWAVE (Coriolis, Ultrasuoni, Radar & Analizzatori)', domain: 'Metrologia Portata & Fiscale', nodeType: 'Macchina Fissa', templateCsv: 'TPL_09_STRUMENTAZIONE', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Linee Dosaggio & Impianti Processo', plcPrefix: 'KROHNE', desc: 'Misuratori di portata elettromagnetici, Coriolis, a ultrasuoni, radar livello e strumentazione analitica industriale.', telemetry: { portataM3h: 24.8, conducibilitaMsCm: 1.42 } },
  ]),
  ...buildModelsForCompany('G1-BUR', [
    { catCode: 'VAL', catName: '[VAL] Valvole Processo Asettiche & Controllo', prog: '01', modelName: 'Valvole Regolazione/Asettiche + Posizionatori TopControl + Sensori Flusso', domain: 'Controllo Fluidi Igienici & Asettici', nodeType: 'Macchina Fissa', templateCsv: 'TPL_08_FLUIDI_PROCESSO', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Skid Dosaggio, CIP & Linee Beverage/Pharma', plcPrefix: 'BURKERT', desc: 'Sistemi valvolari igienici e asettici con controllori di processo decentralizzati e misuratori di portata/pressione.', telemetry: { aperturaValvolaPct: 68.0, pressioneLineaBar: 3.4 } },
  ]),
  ...buildModelsForCompany('G1-SAM', [
    { catCode: 'VAL', catName: '[VAL] Valvole Regolazione & Posizionatori', prog: '01', modelName: 'Valvole Regolazione Serie 240/3241 + Posizionatori Intelligenti TROVIS', domain: 'Regolazione Vapore & Fluidi Industriali', nodeType: 'Macchina Fissa', templateCsv: 'TPL_08_FLUIDI_PROCESSO', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Centrale Termica, Vapore & Scambiatori', plcPrefix: 'SAMSON', desc: 'Valvole modulanti ad alta tenuta, posizionatori intelligenti HART/PROFINET con diagnostica predittiva di attrito stelo.', telemetry: { corsaValvolaPct: 54.5, pressioneVaporeBar: 7.2 } },
  ]),
  ...buildModelsForCompany('G1-WIK', [
    { catCode: 'STR', catName: '[STR] Strumentazione Pressione & Temperatura', prog: '01', modelName: 'Trasmettitori Pressione/Temperatura + Manometri & Termometri Processo WIKA', domain: 'Misurazione Pressione, Temperatura & Forza', nodeType: 'Macchina Fissa', templateCsv: 'TPL_09_STRUMENTAZIONE', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Utilità Impianto & Macchine Processo', plcPrefix: 'WIKA', desc: 'Trasmettitori elettronici di pressione/temperatura calibrati, termoresistenze sanitarie e sistemi di misura livello.', telemetry: { temperaturaC: 84.6, pressioneBar: 4.15 } },
  ]),
  ...buildModelsForCompany('G1-ROC', [
    { catCode: 'PLC', catName: '[PLC] Controllori Logix & Sicurezza', prog: '01', modelName: 'Allen-Bradley ControlLogix / CompactLogix / Micro800 + GuardLogix Safety', domain: 'Controllo Integrato EtherNet/IP', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Controllo Master Stabilimento & Safety', plcPrefix: 'CLX_AB', desc: 'Controllori programmabili Logix ad alte prestazioni e piattaforme di sicurezza integrata GuardLogix.', telemetry: { scanTimeMs: 2.1, cipConnections: 48, guardStatus: 'SAFE_RUN' } },
    { catCode: 'DCS', catName: '[DCS] PlantPAx DCS & Reti Stratix', prog: '01', modelName: 'PlantPAx Process DCS + Switch Managed Stratix + SafeZone LiDAR', domain: 'DCS Processo & Switch Rete OT', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Impianto Processo & Infrastruttura Rete', plcPrefix: 'PLANTPAX', desc: 'Sistema DCS PlantPAx integrato su EtherNet/IP, switch gestiti Stratix e scanner laser sicurezza SafeZone.', telemetry: { loopAttivi: 112, networkHealthPct: 99.9 } },
    { catCode: 'DRV', catName: '[DRV] Servo, Inverter & Smart Track', prog: '01', modelName: 'Kinetix Servo + PowerFlex Inverter + Smart Track iTRAK / MagneMotion', domain: 'Motion Control & Movimentazione Magnetica', nodeType: 'Macchina Fissa', templateCsv: 'TPL_05_SMART_TRACK', associatedNodeKey: 'BEMA_FASCIATORE', defaultReparto: 'Packaging Veloce & Fine Linea', plcPrefix: 'KINETIX_ITRAK', desc: 'Servoazionamenti Kinetix, inverter PowerFlex e carrelli lineari indipendenti ad alta accelerazione iTRAK / MagneMotion.', telemetry: { potenzaKw: 26.4, cadenzaPezziMin: 210, tempInverterC: 48.3 } },
    { catCode: 'HMI', catName: '[HMI] PanelView, Studio 5000 & FactoryTalk', prog: '01', modelName: 'PanelView HMI + Studio 5000 + FactoryTalk View / Optix SCADA', domain: 'Ingegneria & Supervisione Impianto', nodeType: 'Software', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Sala Controllo & Linee Produzione', plcPrefix: 'FTVIEW', desc: 'Terminali grafici PanelView, ambiente di progettazione Studio 5000 e suite SCADA/MES FactoryTalk.', telemetry: { allarmiScada: 1, oeeLineaPct: 90.4 } },
  ]),
  ...buildModelsForCompany('G1-EME', [
    { catCode: 'DCS', catName: '[DCS] DeltaV, PACSystems & Strumentazione', prog: '01', modelName: 'DeltaV / Ovation DCS + PACSystems PLC + Rosemount + Valvole Fisher & AMS Vibrazioni', domain: 'Controllo Processo, Valvole & Vibrazioni', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Impianto Processo & Manutenzione Predittiva', plcPrefix: 'DELTAV', desc: 'Sistemi DCS DeltaV/Ovation, PLC PACSystems, valvole Fisher/Keystone, attuatori Bettis, strumenti Rosemount e monitoraggio vibrazioni AMS.', telemetry: { loopProcesso: 140, vibrazioneRmsMmS: 1.4, tempProcessoC: 72.1 } },
  ]),
  ...buildModelsForCompany('G1-HON', [
    { catCode: 'DCS', catName: '[DCS] Experion PKS, Safety & Intelligrated', prog: '01', modelName: 'Experion PKS DCS + Safety PLC + SmartLine + Honeywell Intelligrated & Barcode', domain: 'Controllo Processo, Terminali & Intralogistica', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'BAIE_INBOUND_OUTBOUND', defaultReparto: 'Processo, Bruciatori & Smistamento Spedizioni', plcPrefix: 'EXPERION', desc: 'DCS Experion PKS, sicurezza impianto, bruciatori industriali, terminali/lettori barcode rugged e automazione intralogistica Intelligrated.', telemetry: { rendimentoTermicoPct: 94.1, colliSmistatiOra: 3400 } },
  ]),
  ...buildModelsForCompany('G1-COG', [
    { catCode: 'VIS', catName: '[VIS] Visione 2D/3D, Deep Learning & Barcode', prog: '01', modelName: 'Cognex In-Sight 2D/3D + 3D-L4000 + VisionPro Deep Learning + DataMan Barcode', domain: 'Ispezione Ottica AI & Lettura Codici', nodeType: 'Macchina Fissa', templateCsv: 'TPL_07_CONTROLLO_QUALITA', associatedNodeKey: 'WOODPECKER', defaultReparto: 'Controllo Qualità Etichette, Lotti & Pallet', plcPrefix: 'COGNEX', desc: 'Sistemi di visione industriale 2D/3D con AI Deep Learning e lettori industriali DataMan per verifica difetti e tracciabilità GS1.', telemetry: { matchOtticoPct: 99.94, tempoElaborazioneMs: 19, codiciOra: 5400 } },
  ]),
  ...buildModelsForCompany('G1-TEL', [
    { catCode: 'VIS', catName: '[VIS] Telecamere Lineari & Smart Camera 2D/3D', prog: '01', modelName: 'Teledyne DALSA Linea/Piranha + Smart Camera BOA & Visione 2D/3D', domain: 'Acquisizione Immagini Alta Risoluzione', nodeType: 'Macchina Fissa', templateCsv: 'TPL_07_CONTROLLO_QUALITA', associatedNodeKey: 'WOODPECKER', defaultReparto: 'Ispezione Superfici & Controllo Stampa', plcPrefix: 'DALSA', desc: 'Telecamere lineari ad altissima velocità e smart camera industriali per ispezione continua di packaging, film, vetro e nastri.', telemetry: { lineRateKhz: 80, difettiRilevatiOggi: 4 } },
  ]),
  ...buildModelsForCompany('G1-PAR', [
    { catCode: 'HYD', catName: '[HYD] Oleodinamica, Pneumatica, Filtri & Chiller', prog: '01', modelName: 'Centrali/Cilindri Idraulici & Pneumatici + Attuatori + Filtri & Chiller Industriali', domain: 'Potenza Fluida & Termoregolazione', nodeType: 'Macchina Fissa', templateCsv: 'TPL_08_FLUIDI_PROCESSO', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Centrali Oleodinamiche & Refrigerazione Processo', plcPrefix: 'PARKER', desc: 'Pompe e cilindri idraulici/pneumatici, valvole, attuatori elettromeccanici, filtrazione olio/aria e chiller industriali.', telemetry: { pressioneIdraulicaBar: 165.0, tempOlioC: 42.3, tempAcquaChillerC: 12.0 } },
  ]),
  ...buildModelsForCompany('G1-MIT', [
    { catCode: 'PLC', catName: '[PLC] MELSEC PLC, CNC, Servo, Robot & HMI', prog: '01', modelName: 'MELSEC iQ-R/iQ-F + CNC M800/M80 + MELSERVO + FREQROL + GOT2000 + GX Works/GENESIS64', domain: 'Automazione Fabbrica & Taglio Laser/EDM', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Linee Assemblaggio & Lavorazioni Laser/EDM', plcPrefix: 'MELSEC', desc: 'Suite e-F@ctory completa: PLC iQ-R/F, CNC M800, servo MELSERVO, inverter FREQROL, robot MELFA, HMI GOT2000 e software GENESIS64.', telemetry: { scanTimeMs: 1.4, assorbimentoServoKw: 14.2, oeePct: 93.1 } },
  ]),
  ...buildModelsForCompany('G1-OMR', [
    { catCode: 'PLC', catName: '[PLC] Piattaforma Sysmac, Visione & Sicurezza', prog: '01', modelName: 'Omron Sysmac NJ/NX + HMI NA/NB + Visione FH/FZ + MicroHAWK + Servo 1S', domain: 'Controllo Integrato Sysmac & Visione', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Linee Packaging & Controllo Qualità', plcPrefix: 'SYSMAC', desc: 'Controllori macchina integrati NJ/NX su EtherCAT, pannelli NA/NB, visione FH/FZ, lettori barcode MicroHAWK e servo 1S.', telemetry: { cycleTimeMs: 1.0, matchVisionePct: 99.9, servoTempC: 43.0 } },
    { catCode: 'AMR', catName: '[AMR] AMR, Cobot, Delta & SCARA Omron', prog: '01', modelName: 'Omron AMR LD/HD + Cobot TM + Robot Delta Quattro + SCARA eCobra', domain: 'Logistica AMR & Robotica Omron', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_02_VEICOLI_MOBILI', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Logistica Interna & Celle Picking', plcPrefix: 'OMRON_AMR', desc: 'Veicoli autonomi mobili LD/HD fino a 1500 kg, cobot con visione TM, robot ad alta velocità Quattro e SCARA eCobra.', telemetry: { batteriaSoCPct: 89, velocitaMs: 1.5, pickMinuto: 120 } },
  ]),
  ...buildModelsForCompany('G1-KEY', [
    { catCode: 'VIS', catName: '[VIS] Visione 2D/3D, Barcode, Laser & Sicurezza', prog: '01', modelName: 'Keyence CV-X/XG-X/IV + Lettori SR-X + Marcatori Laser + Scanner SZ-V / GL-R', domain: 'Ispezione Ottica, Misura 3D & Sicurezza', nodeType: 'Macchina Fissa', templateCsv: 'TPL_07_CONTROLLO_QUALITA', associatedNodeKey: 'WOODPECKER', defaultReparto: 'Controllo Qualità Ottico, Metrologia & Sicurezza', plcPrefix: 'KEYENCE', desc: 'Sensori laser/fibra, visione 2D/3D, lettori SR-X, marcatori laser, scanner sicurezza SZ-V, profilometri 3D, misura ottica IM, microscopi e ionizzatori.', telemetry: { analisiOkPct: 99.97, lettureOra: 4800, quotaProfiloMm: 0.012 } },
  ]),
  ...buildModelsForCompany('G1-YOK', [
    { catCode: 'DCS', catName: '[DCS] CENTUM VP, ProSafe-RS & Strumentazione', prog: '01', modelName: 'Yokogawa CENTUM VP DCS + ProSafe-RS + PLC FA-M3 + DPharp / ROTAMASS', domain: 'Controllo Impianti Continui & Sicurezza SIL3', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Sala Controllo Processo & Analitica', plcPrefix: 'CENTUM', desc: 'DCS ad altissima affidabilità CENTUM VP, sistemi strumentati di sicurezza ProSafe-RS, PLC FA-M3 e trasmettitori DPharp/ROTAMASS.', telemetry: { loopProcesso: 164, portataCoriolisKgH: 6420, safetyStatus: 'SIL3_OK' } },
  ]),
  ...buildModelsForCompany('G1-SMC', [
    { catCode: 'PNU', catName: '[PNU] Pneumatica, Attuatori Elettrici, Vuoto & Chiller', prog: '01', modelName: 'SMC Isole Valvole/FRL + Attuatori Elettrici + Pinze + Chiller & Sensori Flusso', domain: 'Pneumatica, Vuoto & Termoregolazione', nodeType: 'Macchina Fissa', templateCsv: 'TPL_08_FLUIDI_PROCESSO', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Bordo Macchina, Celle & Termoregolazione', plcPrefix: 'SMC_AIR', desc: 'Componentistica pneumatica ad alta efficienza energetica, gruppi FRL, attuatori elettrici, pinze robotiche, chiller e sensori portata.', telemetry: { pressioneAriaBar: 5.8, perditaAriaNlMin: 4.2, tempChillerC: 18.5 } },
  ]),
  ...buildModelsForCompany('G1-DEL', [
    { catCode: 'PLC', catName: '[PLC] PLC, Inverter VFD, Servo, Robot & Storage', prog: '01', modelName: 'Delta DVP/AS PLC + Inverter VFD + Servo ASDA + HMI + SCARA/6 Assi & Storage Energia', domain: 'Automazione Industriale & Gestione Energia', nodeType: 'Controllore', templateCsv: 'TPL_10_CONTROLLO_SW', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Linee Produttive & Microgrid Stabilimento', plcPrefix: 'DELTA_AS', desc: 'PLC serie DVP/AS, drive VFD/ASDA, pannelli HMI, robot SCARA e antropomorfi, alimentatori, visione e accumulo energetico.', telemetry: { potenzaInverterKw: 19.5, socAccumuloPct: 91 } },
  ]),

  // --------------------------------------------------------------------------
  // GRUPPO G2 - ROBOTICA INDUSTRIALE
  // --------------------------------------------------------------------------
  ...buildModelsForCompany('G2-FAN', [
    { catCode: 'ROB', catName: '[ROB] Robot Antropomorfi 6 Assi', prog: '01', modelName: 'FANUC LR Mate / M-10 / M-20 / M-710 / R-2000 / M-900 / M-2000 (6 Assi)', domain: 'Robotica Antropomorfa Multi-Payload', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Celle Manipolazione, Asservimento & Heavy Load', plcPrefix: 'FANUC_R30', desc: 'Gamma completa di bracci antropomorfi FANUC da micro-assemblaggio (LR Mate) fino a movimentazione pesante 2.3 tonnellate (M-2000).', telemetry: { coppiaMaxNm: 420, tempMotoriC: 43.2, cicliMinuto: 22.4 } },
    { catCode: 'DEL', catName: '[DEL] Robot Delta / Ragni & SCARA', prog: '01', modelName: 'FANUC M-1iA / M-2iA / M-3iA (Delta) + Serie SR (SCARA Alta Velocità)', domain: 'Pick & Place ad Alta Velocità', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Confezionamento Primario & Smistamento', plcPrefix: 'FANUC_DELTA', desc: 'Robot a cinematica parallela Delta (ragni) e SCARA compatti per prelievo con visione iRVision su nastri in movimento.', telemetry: { pickMinuto: 135, vuotoPinzaBar: -0.84 } },
    { catCode: 'COB', catName: '[COB] Robot Collaborativi (Cobot)', prog: '01', modelName: 'FANUC CR / CRX (CRX-5iA, CRX-10iA, CRX-20iA, CRX-25iA)', domain: 'Robotica Collaborativa Sicura', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Postazioni Uomo-Macchina & Fine Linea Flessibile', plcPrefix: 'FANUC_CRX', desc: 'Cobot leggeri programmabili Tablet TP con rilevamento collisione integrato su tutti gli assi.', telemetry: { forzaContattoMaxN: 35, payloadAttualeKg: 14.5 } },
    { catCode: 'PAL', catName: '[PAL] Pallettizzatori, Verniciatura & Macchine CNC', prog: '01', modelName: 'FANUC M-410 Pallettizzatore + Paint + ROBODRILL / ROBOSHOT / ROBOCUT', domain: 'Pallettizzazione Heavy & Macchine Utensili', nodeType: 'Macchina Fissa', templateCsv: 'TPL_04_FINE_LINEA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Pallettizzazione Fine Linea & Officina FANUC', plcPrefix: 'FANUC_M410', desc: 'Serie dedicata alla pallettizzazione M-410 ad alta cadenza, robot verniciatura Paint e centri ROBODRILL/ROBOSHOT/ROBOCUT.', telemetry: { palletOra: 48, colliMinuto: 26, tempControllerC: 39.5 } },
  ]),
  ...buildModelsForCompany('G2-ABB', [
    { catCode: 'ROB', catName: '[ROB] Robot Antropomorfi Serie IRB & Verniciatura', prog: '01', modelName: 'ABB Serie IRB (IRB 1200/2600/4600/6700/8700) + Verniciatura IRB 5500', domain: 'Robotica Antropomorfa Industriale', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Pallettizzazione, Saldatura & Verniciatura', plcPrefix: 'ABB_OMNICORE', desc: 'Bracci robotici industriali IRB comandati da controllori OmniCore con programmazione digitale RobotStudio.', telemetry: { correnteMediaA: 11.8, oeeCellaPct: 94.6, tempRiduttoriC: 41.0 } },
    { catCode: 'DEL', catName: '[DEL] Robot Delta & SCARA ABB', prog: '01', modelName: 'ABB IRB 360 FlexPicker / IRB 390 FlexPacker + SCARA IRB 910/920/930', domain: 'Packaging Veloce & PickMaster', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Linee Confezionamento & Astucciamento', plcPrefix: 'ABB_FLEXPICK', desc: 'Delta leader mondiale nel packaging alimentare e pharma con PickMaster Twin e SCARA compatti ad alta precisione.', telemetry: { pickMinuto: 148, scostamentoMm: 0.1 } },
    { catCode: 'COB', catName: '[COB] Cobot & Piattaforme Mobili AMR ABB', prog: '01', modelName: 'ABB YuMi / GoFa / SWIFTI Cobot + AMR Flexley + Controller OmniCore / RobotStudio', domain: 'Collaborazione & Logistica Mobile AMR', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_02_VEICOLI_MOBILI', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Assemblaggio Collaborativo & Trasporto AMR', plcPrefix: 'ABB_FLEXLEY', desc: 'Cobot collaborativi a singolo/doppio braccio e flotte autonome mobili Flexley AMR integrate con OmniCore.', telemetry: { batteriaSoCPct: 88, velocitaMs: 1.6, cicliAttivi: 18 } },
  ]),
  ...buildModelsForCompany('G2-KUK', [
    { catCode: 'ROB', catName: '[ROB] Antropomorfi KUKA & Celle Speciali', prog: '01', modelName: 'KUKA KR AGILUS / CYBERTECH / IONTEC / QUANTEC / FORTEC / TITAN + KR C5', domain: 'Robotica Pesante, Saldatura & Pallettizzazione', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Pallettizzazione Heavy & Celle Saldatura/Foundry', plcPrefix: 'KUKA_KRC5', desc: 'Gamma completa da 6 kg a 1300 kg incluse versioni Hygienic Oil, Cleanroom e Foundry gestite da controller KR C5.', telemetry: { coppiaPiccoNm: 510, tempControllerC: 37.8, cicliOra: 1120 } },
    { catCode: 'COB', catName: '[COB] Cobot Sensibili & Piattaforme Mobili KMP', prog: '01', modelName: 'KUKA LBR iiwa / LBR iisy Cobot + Piattaforme Mobili KMP & omniMove', domain: 'Robotica Sensibile & Trasporto Heavy AMR', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_02_VEICOLI_MOBILI', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Postazioni Flessibili & Trasporto Carichi Pesanti', plcPrefix: 'KUKA_KMP', desc: 'Robot leggeri con sensori di coppia in ogni giunto e piattaforme mobili omnidirezionali KMP/omniMove.', telemetry: { batteriaSoCPct: 91, caricoTrasportatoKg: 1500 } },
  ]),
  ...buildModelsForCompany('G2-YAS', [
    { catCode: 'ROB', catName: '[ROB] Antropomorfi Motoman, Delta, SCARA & Cobot', prog: '01', modelName: 'Yaskawa Motoman GP/AR/SP/MP/MPL/EP + Delta MPP + SCARA SG + Cobot HC + SDA', domain: 'Robotica Multiuso & Pallettizzazione Motoman', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Pallettizzazione, Saldatura & Confezionamento', plcPrefix: 'MOTOMAN', desc: 'Robot Motoman inclusi pallettizzatori serie MP/MPL, doppio braccio SDA, cobot HC, Delta MPP, servo Sigma-7/X e inverter GA/A1000.', telemetry: { cadenzaPalletOra: 54, tempServoC: 42.1, oeeLocalePct: 95.2 } },
  ]),
  ...buildModelsForCompany('G2-KAW', [
    { catCode: 'ROB', catName: '[ROB] Antropomorfi Kawasaki, Cleanroom & Cobot', prog: '01', modelName: 'Kawasaki RS / BX / BT / BA / CP / RD / M + Paint K + Cleanroom N/U + Cobot CL & hinotori', domain: 'Robotica Pallettizzazione, Verniciatura & Cleanroom', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Pallettizzazione Alta Cadenza CP & Verniciatura', plcPrefix: 'KAWASAKI', desc: 'Pallettizzatori ultraveloci serie CP/RD, antropomorfi BX/RS, robot camere bianche wafer N/U, cobot CL e piattaforma medicale hinotori.', telemetry: { cicliOra: 2050, tempAzionamentoC: 40.4 } },
  ]),
  ...buildModelsForCompany('G2-EPS', [
    { catCode: 'SCR', catName: '[SCR] Robot SCARA, Antropomorfi & Alimentatori', prog: '01', modelName: 'Epson SCARA LS/T/G/GX/RS + Antropomorfi Compatti C/N/VT + IntelliFlex', domain: 'Assemblaggio Alta Precisione & Confezionamento', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Linee Assemblaggio Veloce & Picking', plcPrefix: 'EPSON_RC', desc: 'Leader mondiale SCARA con tecnologia QMEMS antivibrazione, bracci a 6 assi compatti e alimentatori flessibili IntelliFlex.', telemetry: { tempoCicloSec: 0.36, ripetibilitaMm: 0.01 } },
  ]),
  ...buildModelsForCompany('G2-YAM', [
    { catCode: 'SCR', catName: '[SCR] SCARA, Cartesiani & Moduli Lineari', prog: '01', modelName: 'Yamaha SCARA YK-XG + Antropomorfi YA + Cartesiani FLIP-X/XY-X + LCMR200', domain: 'Robotica Compatta & Trasporto Lineare', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Micro-Assemblaggio & Linee Transfer', plcPrefix: 'YAMAHA_RCX', desc: 'Sistemi robotici integrati su controller RCX340: SCARA YK-XG, assi cartesiani rigidi e moduli a motore lineare LCMR200.', telemetry: { velocitaSliderMs: 2.5, cadenzaCicliMin: 82 } },
  ]),
  ...buildModelsForCompany('G2-NAC', [
    { catCode: 'ROB', catName: '[ROB] Antropomorfi Veloci & Pallettizzatori', prog: '01', modelName: 'Nachi MZ / SRA Alta Velocità + Pallettizzatori LP + Cobot CZ10', domain: 'Robotica Veloce & Pallettizzazione Pesante', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Pallettizzazione & Asservimento Presse', plcPrefix: 'NACHI_FD', desc: 'Robot ultraveloci serie MZ con cablaggio interno cavo, pallettizzatori a grande sbraccio LP e cobot CZ10.', telemetry: { cicliMinuto: 28, pressioneVuotoBar: -0.85 } },
  ]),
  ...buildModelsForCompany('G2-DEN', [
    { catCode: 'SCR', catName: '[SCR] Robot Alta Precisione, Cleanroom & Cobot', prog: '01', modelName: 'Denso Antropomorfi VS/VM + SCARA HSR/LPH + Cobot COBOTTA + Cleanroom', domain: 'Robotica Farmaceutica, Elettronica & Cleanroom', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Camera Bianca, Pharma & Micro-Meccanica', plcPrefix: 'DENSO_RC8', desc: 'Robot sigillati IP67/ISO3 per ambienti sterili e farmaceutici con altissima ripetibilità e cobot compatti COBOTTA.', telemetry: { classeCleanroom: 'ISO_4', ripetibilitaMm: 0.015 } },
  ]),
  ...buildModelsForCompany('G2-UNI', [
    { catCode: 'COB', catName: '[COB] Cobot 6 Assi & Software PolyScope', prog: '01', modelName: 'Universal Robots UR3e / UR5e / UR10e / UR16e / UR20 / UR30 + PolyScope', domain: 'Cobot Collaborativi & Pallettizzazione Compatta', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Fine Linea Flessibile & Asservimento Macchine', plcPrefix: 'UR_POLY', desc: 'Piattaforma cobot UR serie e-Series e pesante UR20/UR30 per pallettizzazione rapida, avvitatura e carico/scarico macchine.', telemetry: { payloadKg: 20.0, tempGiuntoMaxC: 41.2, cicliCompletatiTurno: 1450 } },
  ]),
  ...buildModelsForCompany('G2-STA', [
    { catCode: 'ROB', catName: '[ROB] Robot Lavabili, Sterili, Cleanroom & ATEX', prog: '01', modelName: 'Stäubli TX2 (6 Assi) & TS2 (SCARA) — Standard / HE / Stericlean / ATEX + Cambio Utensile', domain: 'Robotica Igienica Food, Pharma & ATEX', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Linee Food Lavabili, Camera Bianca & Chimico ATEX', plcPrefix: 'STAUBLI_CS9', desc: 'Robot chiusi ad altissima igiene lavabili ad alta pressione (HE), sterili a perossido H2O2 (Stericlean) e certificati ATEX.', telemetry: { protezioneIp: 'IP67_IP69K', cicliMinuto: 96 } },
  ]),
  ...buildModelsForCompany('G2-COM', [
    { catCode: 'ROB', catName: '[ROB] Robotica Industriale, Cobot, AGV & Esoscheletri', prog: '01', modelName: 'Comau Racer / NJ / N-220 + Cobot Aura/Racer-5 + AGV Agile1500 + Esoscheletri MATE', domain: 'Robotica Italiana, Automotive & Batterie EV', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Linee Assemblaggio, Fine Linea & Logistica Agile1500', plcPrefix: 'COMAU_C5G', desc: 'Sistemi robotici Comau ad alta velocità, cobot pesanti Aura (170 kg), AGV Agile1500 ed esoscheletri ergonomici MATE-XT/XB.', telemetry: { payloadKg: 220, batteriaAgvPct: 92, oeeCellaPct: 94.1 } },
  ]),
  ...buildModelsForCompany('G2-DOO', [
    { catCode: 'COB', catName: '[COB] Cobot ad Alta Sensibilità di Coppia', prog: '01', modelName: 'Doosan Robotics Serie M / H / A / E (H2017 / H2515 Pallettizzazione)', domain: 'Robotica Collaborativa Heavy-Payload', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Isole Cobot Pallettizzazione & Asservimento', plcPrefix: 'DOOSAN_DRL', desc: 'Cobot dotati di 6 sensori di coppia nei giunti fino a 25 kg di portata utile per pallettizzazione senza barriere.', telemetry: { payloadMaxKg: 25, forzaSicuraN: 45 } },
  ]),
  ...buildModelsForCompany('G2-TEC', [
    { catCode: 'COB', catName: '[COB] Cobot con Visione Artificiale Integrata', prog: '01', modelName: 'Techman Robot TM5S / TM12S / TM20 / TM AI Cobot (Smart Vision)', domain: 'Cobot AI & Ispezione Ottica a Bordo', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Pick & Place Intelligente & Controllo Qualità', plcPrefix: 'TMFLOW', desc: 'Cobot dotati di telecamera 5MP e software TMflow integrato di serie per riconoscimento landmark, barcode e AI AOI.', telemetry: { matchLandmarkPct: 99.8, payloadKg: 20 } },
  ]),
  ...buildModelsForCompany('G2-SIA', [
    { catCode: 'ROB', catName: '[ROB] Robot Pesanti, Semiconduttori & AGV', prog: '01', modelName: 'Siasun SR Heavy Antropomorfi + Robot Vacuum Semiconduttori & AGV/AMR', domain: 'Robotica Industriale & Movimentazione AMR', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Linee Pesanti, Camere Bianche & Logistica', plcPrefix: 'SIASUN', desc: 'Antropomorfi industriali ad alto carico, robot specializzati per wafer/cleanroom e flotte di veicoli a guida automatica.', telemetry: { batteriaAgvPct: 86, cicliOra: 980 } },
  ]),
  ...buildModelsForCompany('G2-EST', [
    { catCode: 'ROB', catName: '[ROB] Robotica Pesante & Servoazionamenti', prog: '01', modelName: 'Estun ER Series Antropomorfi & Pallettizzatori Pesanti + Servo Motion', domain: 'Robotica Pallettizzazione & Controllo Motion', nodeType: 'Macchina Fissa', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Pallettizzazione Scatole, Sacchi & Logistica', plcPrefix: 'ESTUN', desc: 'Bracci robotici industriali fino a 700 kg con azionamenti servo proprietari ad alta risposta dinamica.', telemetry: { palletOra: 44, tempMotoriC: 44.1 } },
  ]),
  ...buildModelsForCompany('G2-BOS', [
    { catCode: 'QDR', catName: '[QDR] Robot Quadrupede Autonomo per Ispezione', prog: '01', modelName: 'Boston Dynamics Spot (Enterprise / Spot Cam+IR / Arm)', domain: 'Ispezione Predittiva, Termografia & Acustica Mobile', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_02_VEICOLI_MOBILI', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Ronde Ispezione Impianto, Quadri & Linee', plcPrefix: 'BD_SPOT', desc: 'Robot quadrupede agile con navigazione autonoma SLAM, carico sensori termici/acustici per ronde predittive su scale e passerelle.', telemetry: { batteriaSoCPct: 84, velocitaMs: 1.4, temperaturaAttuatoriC: 39.2 } },
    { catCode: 'HUM', catName: '[HUM] Robot Umanoide Bipede Elettrico', prog: '01', modelName: 'Boston Dynamics Atlas (Electric)', domain: 'Manipolazione Bipede Flessibile & Movimentazione', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Asservimento Linee & Cella Flessibile Multi-Stazione', plcPrefix: 'BD_ATLAS', desc: 'Piattaforma umanoide bipede elettrica ad alta coppia e gradi di libertà estesi per manipolazione carichi pesanti e task non strutturati.', telemetry: { batteriaSoCPct: 79, coppiaGiuntiMaxNm: 145.0, tempGiuntiC: 43.5 } },
  ]),
  ...buildModelsForCompany('G2-UTR', [
    { catCode: 'QDR', catName: '[QDR] Robot Quadrupede Industriale & Patrol', prog: '01', modelName: 'Unitree B2 / B2-W / Go2', domain: 'Ispezione Industriale, Pattugliamento & Terreni Difficili', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_02_VEICOLI_MOBILI', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Ispezione Aree Esterne, Magazzini & Utilities', plcPrefix: 'UNITREE_QDR', desc: 'Quadrupedi industriali impermeabili IP67 ad elevata autonomia e portata per ronde termografiche, LiDAR 3D e monitoraggio perdite.', telemetry: { batteriaSoCPct: 88, velocitaMs: 1.8, tempMotoriC: 37.8 } },
    { catCode: 'HUM', catName: '[HUM] Robot Umanoide Bipede General-Purpose', prog: '01', modelName: 'Unitree H1 / H1-2 / G1', domain: 'Manipolazione Bipede, Picking & Cooperazione', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_01_ROBOTICA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Celle Flessibili & Asservimento Picking', plcPrefix: 'UNITREE_HUM', desc: 'Robot umanoidi bipedi con attuatori elettrici ad alta densità di coppia, percezione LiDAR/Depth e controllo whole-body.', telemetry: { batteriaSoCPct: 82, coppiaGiuntiMaxNm: 112.0, tempGiuntiC: 41.0 } },
  ]),
  ...buildModelsForCompany('G2-AGL', [
    { catCode: 'HUM', catName: '[HUM] Robot Umanoide Bipede per Logistica', prog: '01', modelName: 'Agility Robotics Digit (Arc Fleet)', domain: 'Logistica Tote Handling & Scarico Baie', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_02_VEICOLI_MOBILI', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Baie Inbound/Outbound & Movimentazione Cassette', plcPrefix: 'AGL_DIGIT', desc: 'Robot umanoide bipede progettato specificamente per la logistica di stabilimento, presa cassette/tote e asservimento convogliatori.', telemetry: { batteriaSoCPct: 81, missioniOra: 92, velocitaMs: 1.2 } },
  ]),

  // --------------------------------------------------------------------------
  // GRUPPO G3 - INTRALOGISTICA & SYSTEM INTEGRATOR COMPETITOR (E80 GIÀ CARICATO SOPRA)
  // --------------------------------------------------------------------------
  ...buildModelsForCompany('G3-DAI', [
    { catCode: 'ASR', catName: '[ASR] Magazzini Automatici Unit/Mini Load & Shuttle', prog: '01', modelName: 'Daifuku ASRS (Unit Load / Mini Load) + Shuttle STV / SPDR', domain: 'Stoccaggio Intensivo ASRS & Rail Shuttle', nodeType: 'Macchina Fissa', templateCsv: 'TPL_03_INTRALOGISTICA', associatedNodeKey: 'SMARTSTORE', defaultReparto: 'Magazzino High-Bay ASRS & Buffer Shuttle', plcPrefix: 'DAIFUKU_ASRS', desc: 'Trasloelevatori ad altissima capacità Unit Load e Mini Load combinati con sistemi navetta veloce su binario Sorting Transfer Vehicle.', telemetry: { saturazionePct: 88.2, missioniOra: 195, velocitaMs: 4.5 } },
    { catCode: 'LGV', catName: '[LGV] Veicoli Automatici AGV & Convogliatori', prog: '01', modelName: 'Daifuku AGV / AMR + Convogliatori Pallet & Sorter', domain: 'Movimentazione AGV & Smistamento', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_02_VEICOLI_MOBILI', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Trasporto Interno Fabbrica & Smistamento', plcPrefix: 'DAIFUKU_AGV', desc: 'Veicoli autonomi AGV magnetici/laser e sistemi di trasporto pallet e pacchi con software di controllo WCS proprietario.', telemetry: { batteriaSoCPct: 87, velocitaMs: 1.8, veicoliAttivi: 10 } },
  ]),
  ...buildModelsForCompany('G3-DEM', [
    { catCode: 'ASR', catName: '[ASR] Multishuttle ASRS & Dematic iQ', prog: '01', modelName: 'Dematic Multishuttle 2 ASRS + Trasloelevatori + Dematic iQ WCS', domain: 'Stoccaggio Shuttle Ad Alta Cadenza & Software WCS', nodeType: 'Macchina Fissa', templateCsv: 'TPL_03_INTRALOGISTICA', associatedNodeKey: 'SMARTSTORE', defaultReparto: 'Magazzino Automatico & Picking Goods-to-Person', plcPrefix: 'DEMATIC_MS', desc: 'Sistema Multishuttle ad altissima densità di missioni/ora per cassette, cartoni e pallet orchestrato da piattaforma Dematic iQ.', telemetry: { navetteAttive: 36, righeOrdineOra: 1450, oeeMagazzinoPct: 97.4 } },
    { catCode: 'LGV', catName: '[LGV] Flotta AGV/AMR & Sorter Cross-Belt', prog: '01', modelName: 'Dematic AGV/AMR (Counterbalanced / Reach) + Sorter Cross-Belt / Pouch', domain: 'Flotta AGV & Smistamento Ad Alta Capacità', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_02_VEICOLI_MOBILI', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Asservimento Linee & Spedizioni Parcel/Retail', plcPrefix: 'DEMATIC_AGV', desc: 'Carrelli AGV automatici laser-guidati fino a 14 metri di quota e sorter ad altissima velocità per distribuzione omnicanale.', telemetry: { batteriaSoCPct: 84, velocitaMs: 1.9, colliSmistatiOra: 8200 } },
  ]),
  ...buildModelsForCompany('G3-JUN', [
    { catCode: 'LGV', catName: '[LGV] AGV Laser-Guided & AMR arculee', prog: '01', modelName: 'Jungheinrich eks 215a / EZS AGV + AMR arculee S/M (Goods-to-Person)', domain: 'Veicoli Autonomi AGV/AMR & Gestione Flotta', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_02_VEICOLI_MOBILI', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Corsie Magazzino & Asservimento Produzione', plcPrefix: 'JH_AGV', desc: 'Carrelli automatizzati eks 215a e piattaforme autonome arculee S/M con tecnologia litio e interfaccia VDA 5050.', telemetry: { batteriaSoCPct: 90, velocitaMs: 2.0, temperaturaLitioC: 27.5 } },
    { catCode: 'ASR', catName: '[ASR] Magazzini Automatici UPC Shuttle & WMS', prog: '01', modelName: 'Jungheinrich Trasloelevatori + Navette Canale UPC + Jungheinrich WMS', domain: 'Stoccaggio Intensivo Multi-Deep & WMS', nodeType: 'Macchina Fissa', templateCsv: 'TPL_03_INTRALOGISTICA', associatedNodeKey: 'SMARTSTORE', defaultReparto: 'Magazzino Intensivo Alta Densità', plcPrefix: 'JH_WMS', desc: 'Impianti chiavi in mano con trasloelevatori, satelliti multi-profondità UPC e gestione completa tramite WMS proprietario.', telemetry: { saturazionePct: 85.0, missioniOra: 118 } },
  ]),
  ...buildModelsForCompany('G3-SSI', [
    { catCode: 'ASR', catName: '[ASR] Navette Orbiter/Shuttle, Exyz & WAMAS', prog: '01', modelName: 'SSI Schäfer Exyz Trasloelevatori + SSI Orbiter/Shuttle + WAMAS WMS', domain: 'Stoccaggio High-Bay & Software Logistico', nodeType: 'Macchina Fissa', templateCsv: 'TPL_03_INTRALOGISTICA', associatedNodeKey: 'SMARTSTORE', defaultReparto: 'Magazzino Automatico & Buffer Spedizioni', plcPrefix: 'SSI_WAMAS', desc: 'Sistemi ad alta efficienza energetica Exyz fino a 45m, navette canale Orbiter/Cuby e suite software logistica WAMAS.', telemetry: { palletStoccati: 22400, consumoRecuperatoKwh: 18.4, missioniOra: 132 } },
    { catCode: 'LGV', catName: '[LGV] Veicoli Autonomi Weasel & AGV', prog: '01', modelName: 'SSI Schäfer Weasel AGV / Flotta AGV Pallet', domain: 'Trasporto Flessibile Senza Rulliere', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_02_VEICOLI_MOBILI', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'Collegamento Confezionamento - Spedizioni', plcPrefix: 'SSI_WEASEL', desc: 'Flotte agili su pista ottica o guida laser per trasporto flessibile di cassette, vassoi e pallet.', telemetry: { batteriaSoCPct: 86, velocitaMs: 1.4 } },
  ]),
  ...buildModelsForCompany('G3-SWI', [
    { catCode: 'ASR', catName: '[ASR] Vectura, Tornado, AutoStore & SynQ', prog: '01', modelName: 'Swisslog Vectura ASRS + Tornado MiniLoad + AutoStore System + SynQ WMS/WCS', domain: 'Intralogistica Robotizzata & Data-Driven SynQ', nodeType: 'Macchina Fissa', templateCsv: 'TPL_03_INTRALOGISTICA', associatedNodeKey: 'SMARTSTORE', defaultReparto: 'Magazzini Refrigerati, Pharma & Food ASRS', plcPrefix: 'SWISSLOG_SYNQ', desc: 'Trasloelevatori Vectura (anche -30°C), MiniLoad Tornado, integrazione AutoStore e orchestratore intelligente SynQ.', telemetry: { tempCellaC: -22.5, saturazionePct: 91.0, missioniOra: 165 } },
    { catCode: 'LGV', catName: '[LGV] Piattaforme Mobili CarryPick AMR', prog: '01', modelName: 'Swisslog CarryPick AMR + KUKA Mobile Intralogistics', domain: 'Picking Goods-to-Person Mobile', nodeType: 'Veicolo Mobile', templateCsv: 'TPL_02_VEICOLI_MOBILI', associatedNodeKey: 'FLOTTA_LGV', defaultReparto: 'E-Commerce, Ricambi & Kitting', plcPrefix: 'CARRYPICK', desc: 'Flotta AMR CarryPick per sollevamento scaffali mobili e rifornimento stazioni di picking ergonomiche.', telemetry: { batteriaSoCPct: 92, scaffaliSpostatiOra: 74 } },
  ]),
  ...buildModelsForCompany('G3-VAN', [
    { catCode: 'ASR', catName: '[ASR] ADAPTO Shuttle, Sorter & VIBES', prog: '01', modelName: 'Vanderlande ADAPTO 3D Shuttle + FLEET AMR + PosiSorter/Crossorter + VIBES', domain: 'Smistamento Veloce & Shuttle Multidirezionali', nodeType: 'Macchina Fissa', templateCsv: 'TPL_03_INTRALOGISTICA', associatedNodeKey: 'SMARTSTORE', defaultReparto: 'Magazzini Distribuzione, Parcel & Food Retail', plcPrefix: 'VANDERLANDE', desc: 'Sistema ASRS a navette 3D ADAPTO, smistatori ad altissima capacità PosiSorter/Crossorter e software orchestratore VIBES.', telemetry: { navetteAdapto: 48, colliOra: 9600, uptimePct: 99.7 } },
  ]),
  ...buildModelsForCompany('G3-AUT', [
    { catCode: 'ASR', catName: '[ASR] Griglia Cubica Robotizzata AutoStore', prog: '01', modelName: 'AutoStore Cube Storage + Robot R5 / B1 Black Line + Port & Router Software', domain: 'Stoccaggio Cubico Ultra-Denso', nodeType: 'Macchina Fissa', templateCsv: 'TPL_03_INTRALOGISTICA', associatedNodeKey: 'SMARTSTORE', defaultReparto: 'Magazzino Alta Densità Cassette', plcPrefix: 'AUTOSTORE', desc: 'Griglia alluminio ad altissima densità volumetrica servita da flotte di robot R5/B1 orchestrati da AutoStore Router.', telemetry: { robotAttivi: 64, cassetteGestite: 48000, uptimePct: 99.8 } },
  ]),
  ...buildModelsForCompany('G3-KNA', [
    { catCode: 'ASR', catName: '[ASR] OSR Shuttle Evo, Open Shuttle & KiSoft', prog: '01', modelName: 'KNAPP OSR Shuttle Evo + Open Shuttle AMR + Pick-it-Easy Robot + KiSoft', domain: 'Zero-Defect Warehouse & Robot Picking', nodeType: 'Macchina Fissa', templateCsv: 'TPL_03_INTRALOGISTICA', associatedNodeKey: 'SMARTSTORE', defaultReparto: 'Distribuzione Pharma, Retail & E-Commerce', plcPrefix: 'KNAPP_KISOFT', desc: 'Sistemi shuttle multilivello OSR Evo, AMR autonomi Open Shuttle, stazioni picking robotico AI Pick-it-Easy e software KiSoft.', telemetry: { shuttleAttivi: 42, accuratezzaPickPct: 99.95 } },
  ]),

  // --------------------------------------------------------------------------
  // GRUPPO G4 - COSTRUTTORI MACCHINE SPECIALIZZATE (OEM) & IMPIANTI COMPLETI
  // --------------------------------------------------------------------------
  ...buildModelsForCompany('G4-ROB', [
    { catCode: 'FAS', catName: '[FAS] Avvolgitori Automatici ad Anello & Braccio', prog: '01', modelName: 'Robopac Helix / Genesis / Prasmatic + Robot S7 + OCME Auriga LGV', domain: 'Avvolgimento Film Estensibile & Fine Linea OEM', nodeType: 'Macchina Fissa', templateCsv: 'TPL_04_FINE_LINEA', associatedNodeKey: 'BEMA_FASCIATORE', defaultReparto: 'Fine Linea Confezionamento & Fardellatura', plcPrefix: 'ROBOPAC', desc: 'Sistemi ad anello rotante Genesis/Helix con tecnologia Cube pre-stretch, fardellatrici Prasmatic e navette OCME Auriga LGV.', telemetry: { rpmAnello: 44.0, prestiroPct: 280, palletOra: 110, vibrazioneG: 0.35 } },
  ]),
  ...buildModelsForCompany('G4-KRO', [
    { catCode: 'IMB', catName: '[IMB] Imbottigliamento, Soffiatrici & Linee Beverage', prog: '01', modelName: 'Krones Contiform + Modulfill + ErgoBloc + Modulpal + Checkmat + SitePilot MES', domain: 'Impianti Completi Beverage & Liquid Food', nodeType: 'Macchina Fissa', templateCsv: 'TPL_04_FINE_LINEA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Sala Imbottigliamento, Etichettatura & Fine Linea', plcPrefix: 'KRONES', desc: 'Linee integrate complete dalla soffiatura PET al riempimento asettico/isobarico, etichettatura, pallettizzazione Modulpal e MES SitePilot.', telemetry: { bottiglieOra: 68000, efficienzaLineaPct: 94.2, pressioneSoffiaturaBar: 32.0 } },
  ]),
  ...buildModelsForCompany('G4-SID', [
    { catCode: 'IMB', catName: '[IMB] Linee PET Matrix, Cermex & PalKombi', prog: '01', modelName: 'Sidel Matrix Blow/Filler Combi + Cermex Packer + PalKombi + EIT Software', domain: 'Packaging Completo PET, Lattine & Vetro', nodeType: 'Macchina Fissa', templateCsv: 'TPL_04_FINE_LINEA', associatedNodeKey: 'ISOLA_ROBOT', defaultReparto: 'Linee Imbottigliamento & Confezionamento Secondario', plcPrefix: 'SIDEL', desc: 'Sistemi combinati soffiaggio-riempimento Sidel Matrix, incartonatrici Cermex, pallettizzatori PalKombi e analisi OEE EIT.', telemetry: { contenitoriOra: 54000, cadenzaPalletOra: 88, oeePct: 92.8 } },
  ]),
  ...buildModelsForCompany('G4-TET', [
    { catCode: 'CNF', catName: '[CNF] Linee Confezionamento Asettico & Processo', prog: '01', modelName: 'Tetra Pak A3/Flex / E3 Filling Machines + Pastorizzatori + PlantMaster', domain: 'Food & Dairy Processing + Confezionamento Asettico', nodeType: 'Macchina Fissa', templateCsv: 'TPL_04_FINE_LINEA', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Confezionamento Asettico UHT & Fine Linea', plcPrefix: 'TETRAPAK', desc: 'Confezionatrici asettiche ad alta velocità, applicatori cannucce/tappi, skid pastorizzazione e controllo integrato Tetra Pak PlantMaster.', telemetry: { pacchiOra: 24000, tempSterilizzazioneC: 138.2, integritaSaldaturePct: 99.98 } },
  ]),
  ...buildModelsForCompany('G4-SAC', [
    { catCode: 'INS', catName: '[INS] Macchine Tappi/Preforme, Presse & Visione', prog: '01', modelName: 'SACMI PH Presse + CCM/IPS Tappi & Preforme + Visione CVS + Fine Linea', domain: 'Impianti Ceramica, Closures & Packaging Rigido', nodeType: 'Macchina Fissa', templateCsv: 'TPL_06_MACCHINE_OEM', associatedNodeKey: 'WOODPECKER', defaultReparto: 'Stampaggio Alta Cadenza & Controllo Visione', plcPrefix: 'SACMI', desc: 'Presse idrauliche PH, presse a compressione continua per tappi CCM, iniettori preforme IPS, visione artificiale CVS e smistamento fine linea.', telemetry: { pezziOra: 96000, pressioneIdraulicaBar: 240.0, scartiVisionePct: 0.12 } },
  ]),
  ...buildModelsForCompany('G4-IMA', [
    { catCode: 'FRM', catName: '[FRM] Macchine Pharma, Tea, Food & Fine Linea', prog: '01', modelName: 'IMA Safe/Active Blisteratrici & Astucciatrici + Linee Food/Tea + Fine Linea', domain: 'Packaging Farmaceutico, Nutraceutico & Food', nodeType: 'Macchina Fissa', templateCsv: 'TPL_04_FINE_LINEA', associatedNodeKey: 'RAPTOR', defaultReparto: 'Camera Bianca Pharma & Confezionamento Secondario', plcPrefix: 'IMA_GROUP', desc: 'Linee complete ad alta precisione per blister, flaconi, capsule, bustine e astucciamento con serializzazione e controllo peso.', telemetry: { astucciMinuto: 380, serializzazioniOkPct: 99.99 } },
  ]),
  ...buildModelsForCompany('G4-COE', [
    { catCode: 'CNF', catName: '[CNF] Linee Confezionamento & Convogliatori FlexLink', prog: '01', modelName: 'Coesia G.D / ACMA / Volpak + Convogliatori FlexLink X85 + OptiMate HMI', domain: 'Packaging Alta Velocità & Automazione Flusso', nodeType: 'Macchina Fissa', templateCsv: 'TPL_04_FINE_LINEA', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Linee Confezionamento & Trasporto Leggero', plcPrefix: 'COESIA', desc: 'Macchine automatiche ad altissima cadenza G.D/ACMA/Volpak integrate da sistemi di trasporto modulare FlexLink e interfacce OptiMate.', telemetry: { cadenzaPezziMin: 640, oeeLineaPct: 93.4 } },
  ]),
  ...buildModelsForCompany('G4-MAR', [
    { catCode: 'FRM', catName: '[FRM] Linee Confezionamento & Serializzazione Pharma', prog: '01', modelName: 'Marchesini Astucciatrici MA + Isolatori + Etichettatrici & SEA Vision', domain: 'Macchine Farmaceutiche & Cosmetiche', nodeType: 'Macchina Fissa', templateCsv: 'TPL_04_FINE_LINEA', associatedNodeKey: 'RAPTOR', defaultReparto: 'Packaging Primario/Secondario Pharma & Track&Trace', plcPrefix: 'MARCHESINI', desc: 'Linee robotizzate chiavi in mano per fiale, siringhe, blister e astucci con ispezione e serializzazione SEA Vision.', telemetry: { flaconiMinuto: 290, conformitaSerializzazionePct: 100.0 } },
  ]),
  ...buildModelsForCompany('G4-GEA', [
    { catCode: 'VAL', catName: '[VAL] Impianti Processo Food, Dairy & Pharma', prog: '01', modelName: 'GEA Omogeneizzatori + Separatori + Essiccatori Spray + Valvole Asettiche & Codex', domain: 'Ingegneria Processo Liquidi & Polveri', nodeType: 'Macchina Fissa', templateCsv: 'TPL_08_FLUIDI_PROCESSO', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Sala Processo, Separazione & Essiccazione', plcPrefix: 'GEA_PROC', desc: 'Apparecchiature critiche di processo: separatori centrifughi, omogeneizzatori alta pressione, torri di essiccazione e valvole igieniche.', telemetry: { pressioneOmogBar: 210.0, portataLitriOra: 18500, vibrazioneCentrifugaG: 0.42 } },
  ]),
  ...buildModelsForCompany('G4-BUH', [
    { catCode: 'MLN', catName: '[MLN] Impianti Molitura, Estrusione & Selezionatrici', prog: '01', modelName: 'Bühler Molini & Estrusori + Selezionatrici Ottiche SORTEX + Mercury MES', domain: 'Lavorazione Cereali, Cacao, Pasta & Ottica', nodeType: 'Macchina Fissa', templateCsv: 'TPL_06_MACCHINE_OEM', associatedNodeKey: 'QUALITA_TRACCIABILITA', defaultReparto: 'Molitura Grano, Selezione Ottica & Silos', plcPrefix: 'BUHLER_SORTEX', desc: 'Impianti completi di macinazione, miscelazione ed estrusione integrati da selezionatrici ottiche SORTEX e controllo Mercury MES.', telemetry: { tonnellateOra: 14.2, purezzaOtticaPct: 99.92 } },
  ]),
];

export const INDUSTRIAL_ENCYCLOPEDIA: EncyclopediaMachineModel[] = [
  ...E80_ENCYCLOPEDIA_MODELS,
  ...COMPETITOR_MODELS,
];

export function getEncyclopediaGroups(): EncyclopediaGroup[] {
  return ENCYCLOPEDIA_GROUPS;
}

export function getCompaniesByGroup(groupId: EncyclopediaGroupId): EncyclopediaCompany[] {
  return ENCYCLOPEDIA_COMPANIES.filter(c => c.groupId === groupId);
}

export function getCategoriesByCompany(companyId: string): EncyclopediaCategory[] {
  const models = INDUSTRIAL_ENCYCLOPEDIA.filter(m => m.companyId === companyId);
  const map = new Map<string, EncyclopediaCategory>();
  models.forEach(m => {
    if (!map.has(m.categoryCode)) {
      map.set(m.categoryCode, { code: m.categoryCode, name: m.categoryName });
    }
  });
  return Array.from(map.values());
}

export function getModelsByCompanyAndCategory(
  companyId: string,
  categoryCode: string
): EncyclopediaMachineModel[] {
  return INDUSTRIAL_ENCYCLOPEDIA.filter(
    m => m.companyId === companyId && m.categoryCode === categoryCode
  );
}

export function findEncyclopediaModelById(idOrTipo: string): EncyclopediaMachineModel | undefined {
  const key = String(idOrTipo || '').trim();
  if (!key) return undefined;
  return INDUSTRIAL_ENCYCLOPEDIA.find(
    m =>
      m.id.toLowerCase() === key.toLowerCase() ||
      m.legacyTipo.toLowerCase() === key.toLowerCase()
  );
}

export function searchEncyclopediaModels(query: string, maxResults = 36): EncyclopediaMachineModel[] {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/).filter(Boolean);
  return INDUSTRIAL_ENCYCLOPEDIA.filter(m => {
    const haystack = `${m.id} ${m.modelName} ${m.companyName} ${m.country} ${m.categoryName} ${m.categoryCode} ${m.domain} ${m.nodeType}`.toLowerCase();
    return terms.every(t => haystack.includes(t));
  }).slice(0, maxResults);
}

export function buildMachineAssetFromEncyclopedia(
  model: EncyclopediaMachineModel,
  prefix: string,
  index = 1,
  overrides?: {
    nome?: string;
    reparto?: string;
    plcTag?: string;
    stato?: MachineAsset['stato'];
  }
): MachineAsset {
  const cleanPrefix = prefix.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'PLT';
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  const idxStr = String(index).padStart(2, '0');
  const shortModelName = model.modelName.split('(')[0].split('+')[0].trim();

  return {
    id: `M-${cleanPrefix}-${model.companyCode}-${model.categoryCode}-${idxStr}-${suffix}`,
    nome: overrides?.nome?.trim() || shortModelName,
    tipo: model.legacyTipo,
    reparto: overrides?.reparto?.trim() || model.defaultReparto,
    plcTag: overrides?.plcTag?.trim() || model.defaultPlcTag,
    stato: overrides?.stato || 'IN_MARCIA',
    telemetria: {
      ...model.defaultTelemetria,
      stato_comunicazione: 'ONLINE',
    },
    encyclopediaId: model.id,
    manufacturer: model.companyName,
    country: model.country,
    groupId: model.groupId,
    categoryCode: model.categoryCode,
    domain: model.domain,
    nodeType: model.nodeType,
    templateCsv: model.templateCsv,
  };
}
