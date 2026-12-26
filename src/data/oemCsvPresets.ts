/**
 * Registro ufficiale dei preset CSV nativi per costruttore/manuale OEM (G1–G4, 66 aziende).
 * Ogni profilo riflette il formato reale esportato dai software di controllo della casa costruttrice
 * (separatore, formato decimale, nomi colonna nativi, origine manuale/software e righe di esempio).
 * Viene condiviso tra:
 *  - Parser CSV browser (`src/utils/csvTelemetryParser.ts`)
 *  - Procedura guidata upload manuale (`src/components/PlantCsvUploadModal.tsx`)
 *  - Manifest e Demone Python (`src/utils/daemonScriptBuilder.ts` + `server.ts`)
 */
import type { UniversalCsvTemplateCode, UniversalStreamType } from './universalCsvTemplates.ts';

export type OemFileFormat = 'WIDE_TABLE' | 'VERTICAL_TAG_VALUE' | 'HYBRID';

export interface OemCsvPreset {
  id: string;
  label: string;
  vendorGroupLabel: string;
  companyIds: string[]; // es. ['G1-SIE'] per evitare collisioni tra G1-KRO (KROHNE) e G4-KRO (Krones)
  templateCode: UniversalCsvTemplateCode;
  exportProtocol: string;
  delimiter: ';' | ',';
  decimalSeparator: ',' | '.';
  fileFormat: OemFileFormat;
  nativeColumns: string[];
  alarmColumns: string[];
  /** Mappa nome_colonna_nativo_normalizzato -> chiave canonica JOKER 80 */
  nativeAliases: Record<string, string>;
  /** Firme univoche (almeno 2 match) per autorilevare automaticamente il profilo OEM */
  signatureColumns: string[];
  /** Firme univoche opzionali per file CSV di soli allarmi/eventi OEM */
  alarmSignatureColumns?: string[];
  operatorNote: string;
  sampleRows: Array<Record<string, string | number>>;
  sampleAlarmRows: Array<Record<string, string | number>>;
}

export const OEM_CSV_PRESETS: OemCsvPreset[] = [
  {
    id: 'OEM_E80_SMILE80',
    label: 'Elettric80 / Bema — SM.I.LE80 & Silkworm / LGV',
    vendorGroupLabel: 'Elettric80 / Bema (E80 Group)',
    companyIds: ['G3-E80'],
    templateCode: 'TPL_04_FINE_LINEA',
    exportProtocol: 'SM.I.LE80 Gateway CSV / HMI Bema Silkworm',
    delimiter: ';',
    decimalSeparator: '.',
    fileFormat: 'WIDE_TABLE',
    nativeColumns: [
      'timestamp_iso',
      'machine_instance_id',
      'encyclopedia_id',
      'operational_state',
      'alarm_code',
      'rpm_tavola_bema',
      'vibrazione_cuscinetti_g',
      'tensione_newton',
      'pre_stiro_pct',
      'velocita_svolgimento',
      'spessore_film_micron',
      'throughput_pallet_ora',
      'sscc_code',
      'qualita_stampa_iso',
      'temp_testina_termica_c',
    ],
    alarmColumns: [
      'timestamp_iso',
      'machine_instance_id',
      'encyclopedia_id',
      'operational_state',
      'alarm_code',
      'alarm_description',
      'vibrazione_cuscinetti_g',
      'tensione_newton',
      'temp_testina_termica_c',
    ],
    nativeAliases: {
      rpm_tavola_bema: 'rpm_tavola_bema',
      vibrazione_cuscinetti_g: 'vibrazione_cuscinetti_g',
      tensione_newton: 'tensione_newton',
      pre_stiro_pct: 'pre_stiro_pct',
      velocita_svolgimento: 'velocita_svolgimento',
      spessore_film_micron: 'spessore_film_micron',
      throughput_pallet_ora: 'throughput_pallet_ora',
      sscc_code: 'sscc_code',
      qualita_stampa_iso: 'qualita_stampa_iso',
      temp_testina_termica_c: 'temp_testina_termica_c',
    },
    signatureColumns: ['rpm_tavola_bema', 'vibrazione_cuscinetti_g', 'tensione_newton', 'temp_testina_termica_c'],
    operatorNote: 'Esporta dal pannello SM.I.LE80 o dallo spool locale Bema/Raptor/SmartStore (separatore punto e virgola).',
    sampleRows: [
      {
        timestamp_iso: '2026-04-10T08:15:00Z',
        machine_instance_id: 'BEMA-01',
        encyclopedia_id: 'G3-E80-FAS-01',
        operational_state: 'IN_MARCIA',
        alarm_code: 'OK',
        rpm_tavola_bema: 48.5,
        vibrazione_cuscinetti_g: 0.24,
        tensione_newton: 156.0,
        pre_stiro_pct: 250,
        velocita_svolgimento: 11.4,
        spessore_film_micron: 23,
        throughput_pallet_ora: 88,
        sscc_code: '080332190000458129',
        qualita_stampa_iso: 'CLASSE_A',
        temp_testina_termica_c: 54.0,
      },
    ],
    sampleAlarmRows: [
      {
        timestamp_iso: '2026-04-10T08:16:12Z',
        machine_instance_id: 'BEMA-01',
        encyclopedia_id: 'G3-E80-FAS-01',
        operational_state: 'ALLARME',
        alarm_code: 'ALM_BEMA_TENS',
        alarm_description: 'Picco tensione film oltre soglia sicurezza',
        vibrazione_cuscinetti_g: 0.62,
        tensione_newton: 186.5,
        temp_testina_termica_c: 68.0,
      },
    ],
  },
  {
    id: 'OEM_UR_RTDE',
    label: 'Universal Robots — PolyScope / RTDE CSV',
    vendorGroupLabel: 'Universal Robots / Cobot',
    companyIds: ['G2-UNI', 'G2-DOO', 'G2-TEC'],
    templateCode: 'TPL_01_ROBOTICA',
    exportProtocol: 'RTDE record.py / PolyScope Log CSV',
    delimiter: ',',
    decimalSeparator: '.',
    fileFormat: 'WIDE_TABLE',
    nativeColumns: [
      'timestamp',
      'actual_q_0',
      'actual_current_0',
      'actual_TCP_force_0',
      'actual_TCP_force_3',
      'joint_temperatures_0',
      'robot_mode',
      'safety_status',
      'pressione_vuoto_bar',
    ],
    alarmColumns: [
      'timestamp',
      'robot_mode',
      'safety_status',
      'alarm_code',
      'actual_TCP_force_3',
      'joint_temperatures_0',
    ],
    nativeAliases: {
      actual_tcp_force_3: 'coppia_motori_nm',
      actual_tcp_force_4: 'coppia_motori_nm',
      actual_tcp_force_5: 'coppia_motori_nm',
      actual_tcp_force_0: 'forza_pinze_n',
      joint_temperatures_0: 'temp_giunti_c',
      joint_temperatures_1: 'temp_giunti_c',
      joint_temperatures_2: 'temp_giunti_c',
      actual_current_0: 'corrente_assi_a',
      pressione_vuoto_bar: 'pressione_vuoto_bar',
    },
    signatureColumns: ['actual_q_0', 'actual_current_0', 'actual_tcp_force_0', 'joint_temperatures_0'],
    alarmSignatureColumns: ['safety_status', 'robot_mode', 'actual_tcp_force_3', 'joint_temperatures_0'],
    operatorNote: 'Formato ufficiale del manuale UR RTDE (`output_recipe.txt`): usa la virgola e il punto decimale.',
    sampleRows: [
      {
        timestamp: '2026-04-10T08:15:00Z',
        actual_q_0: -1.54,
        actual_current_0: 2.3,
        actual_TCP_force_0: 14.2,
        actual_TCP_force_3: 38.4,
        joint_temperatures_0: 36.5,
        robot_mode: 'RUNNING',
        safety_status: 'NORMAL',
        pressione_vuoto_bar: -0.82,
      },
    ],
    sampleAlarmRows: [
      {
        timestamp: '2026-04-10T08:18:00Z',
        robot_mode: 'PROTECTIVE_STOP',
        safety_status: 'FAULT',
        alarm_code: 'C204A',
        actual_TCP_force_3: 68.0,
        joint_temperatures_0: 54.2,
      },
    ],
  },
  {
    id: 'OEM_FANUC_KAREL',
    label: 'FANUC — KAREL / R-30iB Production & Alarm CSV',
    vendorGroupLabel: 'FANUC / Yaskawa / Kawasaki / Nachi / Denso / Estun / Siasun',
    companyIds: ['G2-FAN', 'G2-YAS', 'G2-KAW', 'G2-NAC', 'G2-DEN', 'G2-EST', 'G2-SIA'],
    templateCode: 'TPL_01_ROBOTICA',
    exportProtocol: 'KAREL / Robot Controller CSV (UD1: / FTP)',
    delimiter: ',',
    decimalSeparator: '.',
    fileFormat: 'WIDE_TABLE',
    nativeColumns: [
      'Timestamp',
      'RobotID',
      'ProgramName',
      'OpState',
      'AlarmCode',
      'PartCount',
      'CycleTime_s',
      'MaxJointTorque_Nm',
      'AvgCurrent_A',
      'MaxJointTemp_C',
      'Vacuum_bar',
    ],
    alarmColumns: [
      'Timestamp',
      'RobotID',
      'OpState',
      'AlarmCode',
      'AlarmText',
      'MaxJointTorque_Nm',
      'Vacuum_bar',
    ],
    nativeAliases: {
      maxjointtorque_nm: 'coppia_motori_nm',
      jointtorque_nm: 'coppia_motori_nm',
      vacuum_bar: 'pressione_vuoto_bar',
      avgcurrent_a: 'corrente_assi_a',
      maxjointtemp_c: 'temp_giunti_c',
      partcount: 'throughput_pallet_ora',
    },
    signatureColumns: ['programname', 'maxjointtorque_nm', 'cycletime_s', 'partcount'],
    alarmSignatureColumns: ['robotid', 'opstate', 'alarmtext', 'maxjointtorque_nm'],
    operatorNote: 'File CSV generato da routine KAREL/controller (o collector PC) su memoria UD1: / rete FTP.',
    sampleRows: [
      {
        Timestamp: '2026-04-10T08:15:00Z',
        RobotID: 'FAN-M410-01',
        ProgramName: 'PALLET_EUR_01',
        OpState: 'RUN',
        AlarmCode: '0',
        PartCount: 240,
        CycleTime_s: 3.6,
        MaxJointTorque_Nm: 720.5,
        AvgCurrent_A: 12.8,
        MaxJointTemp_C: 44.1,
        Vacuum_bar: -0.84,
      },
    ],
    sampleAlarmRows: [
      {
        Timestamp: '2026-04-10T08:17:00Z',
        RobotID: 'FAN-M410-01',
        OpState: 'FAULT',
        AlarmCode: 'SRVO-050',
        AlarmText: 'Collision detect / Over-torque Axis J2',
        MaxJointTorque_Nm: 1140.0,
        Vacuum_bar: -0.58,
      },
    ],
  },
  {
    id: 'OEM_ABB_OMNICORE',
    label: 'ABB / KUKA / Stäubli / Epson / Yamaha / Comau — RAPID / KRL CSV',
    vendorGroupLabel: 'ABB / KUKA / Stäubli / Epson / Yamaha / Comau',
    companyIds: ['G2-ABB', 'G2-KUK', 'G2-STA', 'G2-EPS', 'G2-YAM', 'G2-COM'],
    templateCode: 'TPL_01_ROBOTICA',
    exportProtocol: 'RAPID / RobotStudio EventLog / KRL CWRITE / smartPAD CSV',
    delimiter: ';',
    decimalSeparator: '.',
    fileFormat: 'WIDE_TABLE',
    nativeColumns: [
      'DateTime',
      'ControllerName',
      'Status',
      'EventCode',
      'PartCount',
      'CycleTime_ms',
      'JointTorqueMax_Nm',
      'JointTempMax_C',
      'GripperVacuum_bar',
      'AxisCurrent_A',
    ],
    alarmColumns: [
      'DateTime',
      'ControllerName',
      'Status',
      'EventCode',
      'EventMessage',
      'JointTorqueMax_Nm',
      'GripperVacuum_bar',
    ],
    nativeAliases: {
      jointtorquemax_nm: 'coppia_motori_nm',
      grippervacuum_bar: 'pressione_vuoto_bar',
      jointtempmax_c: 'temp_giunti_c',
      axiscurrent_a: 'corrente_assi_a',
      partcount: 'throughput_pallet_ora',
    },
    signatureColumns: ['controllername', 'jointtorquemax_nm', 'grippervacuum_bar', 'eventcode'],
    operatorNote: 'Export da RobotStudio EventLog / RAPID (`HOME:ProdLog.csv`) o KUKA Logbook / KRL (`KRC:LogFile.csv`).',
    sampleRows: [
      {
        DateTime: '2026-04-10T08:15:00Z',
        ControllerName: 'ABB-IRB6700-01',
        Status: 'Running',
        EventCode: 'OK',
        PartCount: 195,
        CycleTime_ms: 4200,
        JointTorqueMax_Nm: 345.0,
        JointTempMax_C: 41.2,
        GripperVacuum_bar: -0.85,
        AxisCurrent_A: 11.4,
      },
    ],
    sampleAlarmRows: [
      {
        DateTime: '2026-04-10T08:20:00Z',
        ControllerName: 'ABB-IRB6700-01',
        Status: 'Error',
        EventCode: '50026',
        EventMessage: 'Close to torque limit / vacuum drop',
        JointTorqueMax_Nm: 418.0,
        GripperVacuum_bar: -0.57,
      },
    ],
  },
  {
    id: 'OEM_VDA5050_FLEET',
    label: 'VDA 5050 / FMS — AGV / AMR (Jungheinrich, SSI, Dematic, Daifuku, MiR)',
    vendorGroupLabel: 'Flotte AGV/AMR Europee & Globali (Standard VDA 5050)',
    companyIds: ['G3-JUN', 'G3-SSI', 'G3-DAI', 'G3-DEM', 'G3-SWI', 'G3-VAN', 'G3-AUT', 'G3-KNA'],
    templateCode: 'TPL_02_VEICOLI_MOBILI',
    exportProtocol: 'VDA 5050 State / FMS SFTP CSV Export',
    delimiter: ';',
    decimalSeparator: '.',
    fileFormat: 'WIDE_TABLE',
    nativeColumns: [
      'timestamp',
      'serialNumber',
      'manufacturer',
      'orderId',
      'lastNodeId',
      'driving',
      'batteryCharge',
      'batteryVoltage',
      'batteryTempC',
      'vx',
      'loadWeightKg',
      'errorType',
      'errorLevel',
    ],
    alarmColumns: [
      'timestamp',
      'serialNumber',
      'lastNodeId',
      'errorType',
      'errorLevel',
      'errorDescription',
      'batteryCharge',
      'batteryTempC',
    ],
    nativeAliases: {
      batterycharge: 'soc_medio_flotta_pct',
      batterylevel: 'soc_medio_flotta_pct',
      batterytempc: 'temperatura_batterie_c',
      battery_temp_c: 'temperatura_batterie_c',
      loadweightkg: 'peso_bilancia_kg',
      vx: 'velocita_ms',
    },
    signatureColumns: ['serialnumber', 'batterycharge', 'lastnodeid', 'driving'],
    alarmSignatureColumns: ['serialnumber', 'lastnodeid', 'errortype', 'errorlevel'],
    operatorNote: 'Standard ufficiale VDA 5050 appiattito in CSV dal Fleet Manager (Jungheinrich, SSI Schäfer, Dematic, Daifuku, ecc.).',
    sampleRows: [
      {
        timestamp: '2026-04-10T08:15:00Z',
        serialNumber: 'JUN-ERC215A-01',
        manufacturer: 'Jungheinrich',
        orderId: 'ORD-88412',
        lastNodeId: 'N-14',
        driving: 'true',
        batteryCharge: 82.5,
        batteryVoltage: 48.2,
        batteryTempC: 31.4,
        vx: 1.4,
        loadWeightKg: 980,
        errorType: 'NONE',
        errorLevel: 'OK',
      },
    ],
    sampleAlarmRows: [
      {
        timestamp: '2026-04-10T08:22:00Z',
        serialNumber: 'JUN-ERC215A-01',
        lastNodeId: 'N-04',
        errorType: 'PROTECTIVE_FIELD_STOP',
        errorLevel: 'FATAL',
        errorDescription: 'Safety scanner stop + low SoC',
        batteryCharge: 17.5,
        batteryTempC: 46.2,
      },
    ],
  },
  {
    id: 'OEM_LEGGED_HUMANOID',
    label: 'Legged & Humanoid SDK — Quadrupedi & Bipedi (Boston Dynamics, Unitree, Agility)',
    vendorGroupLabel: 'Robot Quadrupedi & Umanoidi Bipedi (Spot, Atlas, B2/Go2, H1/G1, Digit)',
    companyIds: ['G2-BOS', 'G2-UTR', 'G2-AGL'],
    templateCode: 'TPL_02_VEICOLI_MOBILI',
    exportProtocol: 'Fleet SDK / ROS2 Telemetry Bridge CSV Export',
    delimiter: ',',
    decimalSeparator: '.',
    fileFormat: 'WIDE_TABLE',
    nativeColumns: [
      'timestamp',
      'serialNumber',
      'robotType',
      'gaitMode',
      'batteryCharge',
      'batteryTempC',
      'vx',
      'jointTorqueMax_Nm',
      'jointTempMax_C',
      'imuPitchDeg',
      'payloadWeightKg',
      'missionState',
      'faultCode',
    ],
    alarmColumns: [
      'timestamp',
      'serialNumber',
      'robotType',
      'faultCode',
      'faultLevel',
      'faultMessage',
      'jointTorqueMax_Nm',
      'batteryCharge',
      'batteryTempC',
    ],
    nativeAliases: {
      batterycharge: 'soc_medio_flotta_pct',
      batterytempc: 'temperatura_batterie_c',
      vx: 'velocita_ms',
      jointtorquemax_nm: 'coppia_motori_nm',
      jointtempmax_c: 'temp_giunti_c',
      payloadweightkg: 'peso_bilancia_kg',
    },
    signatureColumns: ['gaitmode', 'imupitchdeg', 'jointtorquemax_nm', 'robottype'],
    alarmSignatureColumns: ['robottype', 'faultcode', 'faultlevel', 'faultmessage'],
    operatorNote: 'Telemetria esportata dal Fleet SDK / ponte ROS2 per robot quadrupedi (Spot, B2/Go2) e umanoidi bipedi (Atlas, H1/G1, Digit).',
    sampleRows: [
      {
        timestamp: '2026-04-10T08:15:00Z',
        serialNumber: 'BD-SPOT-01',
        robotType: 'QUADRUPED',
        gaitMode: 'TROT_INSPECTION',
        batteryCharge: 84.0,
        batteryTempC: 31.2,
        vx: 1.4,
        jointTorqueMax_Nm: 42.5,
        jointTempMax_C: 39.2,
        imuPitchDeg: 1.1,
        payloadWeightKg: 8.5,
        missionState: 'RUNNING',
        faultCode: 'NONE',
      },
      {
        timestamp: '2026-04-10T08:15:05Z',
        serialNumber: 'AGL-DIGIT-02',
        robotType: 'HUMANOID_BIPED',
        gaitMode: 'BIPED_WALK_LOAD',
        batteryCharge: 81.0,
        batteryTempC: 33.4,
        vx: 1.2,
        jointTorqueMax_Nm: 118.4,
        jointTempMax_C: 42.1,
        imuPitchDeg: 0.6,
        payloadWeightKg: 14.0,
        missionState: 'TOTE_TRANSFER',
        faultCode: 'NONE',
      },
    ],
    sampleAlarmRows: [
      {
        timestamp: '2026-04-10T08:23:10Z',
        serialNumber: 'BD-SPOT-01',
        robotType: 'QUADRUPED',
        faultCode: 'LEG_TORQUE_WARN',
        faultLevel: 'WARN',
        faultMessage: 'High knee actuator torque on stair climb',
        jointTorqueMax_Nm: 76.2,
        batteryCharge: 22.0,
        batteryTempC: 44.8,
      },
    ],
  },
  {
    id: 'OEM_SIEMENS_WINCC',
    label: 'Siemens — WinCC TagLogging / AlarmLogging CSV',
    vendorGroupLabel: 'Siemens (S7 / WinCC / Sinumerik)',
    companyIds: ['G1-SIE'],
    templateCode: 'TPL_10_CONTROLLO_SW',
    exportProtocol: 'WinCC Online Table Control / TagLogging & AlarmLogging CSV',
    delimiter: ';',
    decimalSeparator: ',',
    fileFormat: 'VERTICAL_TAG_VALUE',
    nativeColumns: ['VarName', 'TimeString', 'VarValue', 'Validity', 'Time_ms'],
    alarmColumns: ['MsgNr', 'State', 'DateTime', 'Class', 'Text1'],
    nativeAliases: {
      varname: 'parametro',
      varvalue: 'valore',
      timestring: 'timestamp_iso',
      msgnr: 'alarm_code',
      text1: 'alarm_description',
    },
    signatureColumns: ['varname', 'timestring', 'varvalue', 'validity'],
    alarmSignatureColumns: ['msgnr', 'state', 'class', 'text1'],
    operatorNote: 'Formato esatto dei manuali Siemens WinCC (`;`, virgola decimale). Riconosce anche export allarmi `MsgNr;State;DateTime;Class;Text1`.',
    sampleRows: [
      { VarName: 'potenza_erogata_totale_kw', TimeString: '10.04.2026 08:15:00', VarValue: '88,4', Validity: 1, Time_ms: 46122343750 },
      { VarName: 'rpm_tavola_bema', TimeString: '10.04.2026 08:15:00', VarValue: '48,5', Validity: 1, Time_ms: 46122343750 },
      { VarName: 'vibrazione_cuscinetti_g', TimeString: '10.04.2026 08:15:00', VarValue: '0,22', Validity: 1, Time_ms: 46122343750 },
    ],
    sampleAlarmRows: [
      { MsgNr: 1005, State: 1, DateTime: '10.04.2026 08:16:02', Class: 'Error', Text1: 'Sovraccarico potenza cabina 132 kW' },
    ],
  },
  {
    id: 'OEM_ROCKWELL_FTVIEW',
    label: 'Rockwell / Allen-Bradley — FactoryTalk View Data Log CSV',
    vendorGroupLabel: 'Rockwell / Honeywell / Emerson / Yokogawa',
    companyIds: ['G1-ROC', 'G1-HON', 'G1-EME', 'G1-YOK'],
    templateCode: 'TPL_10_CONTROLLO_SW',
    exportProtocol: 'FactoryTalk View Data Log Model / Historian CSV',
    delimiter: ',',
    decimalSeparator: '.',
    fileFormat: 'VERTICAL_TAG_VALUE',
    nativeColumns: ['DateAndTime', 'Millitm', 'TagIndex', 'Val', 'Status', 'Marker'],
    alarmColumns: ['DateAndTime', 'TagIndex', 'Status', 'Val', 'AlarmMessage'],
    nativeAliases: {
      dateandtime: 'timestamp_iso',
      tagindex: 'parametro',
      val: 'valore',
    },
    signatureColumns: ['dateandtime', 'millitm', 'tagindex', 'val'],
    alarmSignatureColumns: ['dateandtime', 'tagindex', 'alarmmessage', 'status'],
    operatorNote: 'Schema ufficiale a 6 colonne del Data Log Model di FactoryTalk View SE/ME (usa virgola e punto decimale).',
    sampleRows: [
      { DateAndTime: '2026-04-10 08:15:00', Millitm: 120, TagIndex: 'potenza_erogata_totale_kw', Val: 92.4, Status: 'Good', Marker: 0 },
      { DateAndTime: '2026-04-10 08:15:00', Millitm: 120, TagIndex: 'soc_medio_flotta_pct', Val: 78.0, Status: 'Good', Marker: 0 },
    ],
    sampleAlarmRows: [
      { DateAndTime: '2026-04-10 08:17:00', TagIndex: 'potenza_erogata_totale_kw', Status: 'Alarm', Val: 138.0, AlarmMessage: 'Peak demand exceeded' },
    ],
  },
  {
    id: 'OEM_BECKHOFF_TWINCAT',
    label: 'Beckhoff / B&R / Schneider / Bosch / Mitsubishi / Omron / Delta — Scope & PLC CSV',
    vendorGroupLabel: 'Beckhoff TwinCAT / B&R / Schneider / Bosch / Mitsubishi / Omron / Delta / Pilz / Phoenix / WAGO',
    companyIds: ['G1-BEC', 'G1-BER', 'G1-SCH', 'G1-BOS', 'G1-MIT', 'G1-OMR', 'G1-DEL', 'G1-PIL', 'G1-PHO', 'G1-WAG'],
    templateCode: 'TPL_05_SMART_TRACK',
    exportProtocol: 'TwinCAT Scope Export / mapp View / EcoStruxure CSV',
    delimiter: ';',
    decimalSeparator: '.',
    fileFormat: 'WIDE_TABLE',
    nativeColumns: [
      'Time_ms',
      'machine_instance_id',
      'operational_state',
      'alarm_code',
      'mover_attivi',
      'velocita_mover_ms',
      'potenza_bus_kw',
      'temp_statore_c',
      'errore_inseguimento_um',
      'scan_time_ms',
      'cpu_load_pct',
      'cadenza_pezzi_min',
    ],
    alarmColumns: [
      'Time_ms',
      'machine_instance_id',
      'operational_state',
      'alarm_code',
      'alarm_description',
      'temp_statore_c',
      'errore_inseguimento_um',
    ],
    nativeAliases: {
      potenza_bus_kw: 'potenza_erogata_totale_kw',
      cadenza_pezzi_min: 'throughput_pallet_ora',
      temp_statore_c: 'temp_statore_c',
      velocita_mover_ms: 'velocita_ms',
    },
    signatureColumns: ['mover_attivi', 'temp_statore_c', 'errore_inseguimento_um', 'potenza_bus_kw'],
    operatorNote: 'Convertito da file TwinCAT Scope (`.svdx`) con `TC3ScopeExportTool` oppure export diretto mapp View / EcoStruxure.',
    sampleRows: [
      {
        Time_ms: 1728374400000,
        machine_instance_id: 'BEC-XTS-01',
        operational_state: 'IN_MARCIA',
        alarm_code: 'OK',
        mover_attivi: 24,
        velocita_mover_ms: 4.0,
        potenza_bus_kw: 18.4,
        temp_statore_c: 44.8,
        errore_inseguimento_um: 12.0,
        scan_time_ms: 1.2,
        cpu_load_pct: 36.0,
        cadenza_pezzi_min: 210,
      },
    ],
    sampleAlarmRows: [
      {
        Time_ms: 1728374405000,
        machine_instance_id: 'BEC-XTS-01',
        operational_state: 'ALLARME',
        alarm_code: 'ADS_0x4221',
        alarm_description: 'Following error limit exceeded on mover 07',
        temp_statore_c: 68.5,
        errore_inseguimento_um: 145.0,
      },
    ],
  },
  {
    id: 'OEM_PACKML_OMAC',
    label: 'PackML / OMAC — Krones, Sidel, Tetra Pak, Robopac, IMA, Coesia, Marchesini',
    vendorGroupLabel: 'Packaging & Imbottigliamento (Standard PackML ISA-TR88)',
    companyIds: ['G4-KRO', 'G4-SID', 'G4-TET', 'G4-ROB', 'G4-IMA', 'G4-COE', 'G4-MAR'],
    templateCode: 'TPL_04_FINE_LINEA',
    exportProtocol: 'OMAC PackML / OPC-UA PackTags CSV',
    delimiter: ',',
    decimalSeparator: '.',
    fileFormat: 'WIDE_TABLE',
    nativeColumns: [
      'Timestamp',
      'MachineID',
      'PackMLState',
      'ProdProcessedSpeed',
      'GoodCount',
      'BadCount',
      'FilmTension_N',
      'PreStretch_Pct',
      'Vibration_g',
      'AlarmCode',
    ],
    alarmColumns: [
      'Timestamp',
      'MachineID',
      'PackMLState',
      'AlarmCode',
      'AlarmDescription',
      'BadCount',
      'Vibration_g',
    ],
    nativeAliases: {
      prodprocessedspeed: 'throughput_pallet_ora',
      goodcount: 'throughput_pallet_ora',
      filmtension_n: 'tensione_newton',
      prestretch_pct: 'pre_stiro_pct',
      vibration_g: 'vibrazione_cuscinetti_g',
      packmlstate: 'operational_state',
    },
    signatureColumns: ['packmlstate', 'prodprocessedspeed', 'goodcount', 'badcount'],
    operatorNote: 'Standard industriale PackML usato da Krones, Sidel, Tetra Pak, Robopac/OCME, IMA, Coesia e Marchesini.',
    sampleRows: [
      {
        Timestamp: '2026-04-10T08:15:00Z',
        MachineID: 'KRONES-FILL-01',
        PackMLState: 'Execute',
        ProdProcessedSpeed: 450,
        GoodCount: 12450,
        BadCount: 18,
        FilmTension_N: 152.0,
        PreStretch_Pct: 260,
        Vibration_g: 0.21,
        AlarmCode: '0',
      },
    ],
    sampleAlarmRows: [
      {
        Timestamp: '2026-04-10T08:18:00Z',
        MachineID: 'KRONES-FILL-01',
        PackMLState: 'Holding',
        AlarmCode: 'PACK_E102',
        AlarmDescription: 'Film break / high vibration alert',
        BadCount: 45,
        Vibration_g: 0.64,
      },
    ],
  },
  {
    id: 'OEM_SACMI_BUHLER_PRESS',
    label: 'SACMI / Bühler / GEA — Presse, Estrusione & Processo CSV',
    vendorGroupLabel: 'SACMI / Bühler / GEA Group',
    companyIds: ['G4-SAC', 'G4-BUH', 'G4-GEA'],
    templateCode: 'TPL_06_MACCHINE_OEM',
    exportProtocol: 'Export Qualità HMI / SCADA / Mercury MES CSV',
    delimiter: ';',
    decimalSeparator: '.',
    fileFormat: 'WIDE_TABLE',
    nativeColumns: [
      'timestamp_iso',
      'machine_instance_id',
      'operational_state',
      'alarm_code',
      'mandrino_rpm',
      'vibrazione_mandrino_g',
      'pressione_pressa_bar',
      'temperatura_processo_c',
      'assorbimento_assi_kw',
      'cadenza_pezzi_ora',
      'scarti_pct',
      'umidita_rilevata',
    ],
    alarmColumns: [
      'timestamp_iso',
      'machine_instance_id',
      'operational_state',
      'alarm_code',
      'alarm_description',
      'pressione_pressa_bar',
      'temperatura_processo_c',
    ],
    nativeAliases: {
      mandrino_rpm: 'rpm_tavola_bema',
      vibrazione_mandrino_g: 'vibrazione_cuscinetti_g',
      pressione_pressa_bar: 'pressione_pattini_bar',
      assorbimento_assi_kw: 'potenza_erogata_totale_kw',
      cadenza_pezzi_ora: 'throughput_pallet_ora',
      umidita_rilevata: 'umidita_rilevata',
    },
    signatureColumns: ['pressione_pressa_bar', 'mandrino_rpm', 'vibrazione_mandrino_g', 'scarti_pct'],
    alarmSignatureColumns: ['pressione_pressa_bar', 'temperatura_processo_c', 'alarm_description', 'machine_instance_id'],
    operatorNote: 'Export CSV di lotto/turno da presse SACMI, linee Bühler o impianti GEA (separatore `;`).',
    sampleRows: [
      {
        timestamp_iso: '2026-04-10T08:15:00Z',
        machine_instance_id: 'SACMI-PH-01',
        operational_state: 'IN_MARCIA',
        alarm_code: 'OK',
        mandrino_rpm: 12000,
        vibrazione_mandrino_g: 0.16,
        pressione_pressa_bar: 240.0,
        temperatura_processo_c: 58.2,
        assorbimento_assi_kw: 42.5,
        cadenza_pezzi_ora: 1800,
        scarti_pct: 0.15,
        umidita_rilevata: 12.6,
      },
    ],
    sampleAlarmRows: [
      {
        timestamp_iso: '2026-04-10T08:21:00Z',
        machine_instance_id: 'SACMI-PH-01',
        operational_state: 'ALLARME',
        alarm_code: 'SAC_P09',
        alarm_description: 'Deriva pressione idraulica / vibrazione elevata',
        pressione_pressa_bar: 285.0,
        temperatura_processo_c: 74.0,
      },
    ],
  },
  {
    id: 'OEM_VISION_FTP',
    label: 'Cognex / Keyence / SICK / Teledyne — Visione & Barcode FTP CSV',
    vendorGroupLabel: 'Cognex / Keyence / SICK / Teledyne DALSA',
    companyIds: ['G1-COG', 'G1-KEY', 'G1-SIC', 'G1-TEL'],
    templateCode: 'TPL_07_CONTROLLO_QUALITA',
    exportProtocol: 'FTP / SFTP Direct Inspection CSV (In-Sight / CV-X / DataMan)',
    delimiter: ',',
    decimalSeparator: '.',
    fileFormat: 'WIDE_TABLE',
    nativeColumns: [
      'Timestamp',
      'CameraID',
      'Result',
      'CodeString',
      'ISOPassGrade',
      'Contrast_Pct',
      'MatchScore_Pct',
      'CycleTime_ms',
      'DefectCount',
      'HeadTemp_C',
    ],
    alarmColumns: [
      'Timestamp',
      'CameraID',
      'Result',
      'AlarmCode',
      'CodeString',
      'ISOPassGrade',
      'DefectCount',
    ],
    nativeAliases: {
      codestring: 'sscc_code',
      isopassgrade: 'qualita_stampa_iso',
      contrast_pct: 'contrasto_ottico_pct',
      matchscore_pct: 'contrasto_ottico_pct',
      headtemp_c: 'temp_testina_termica_c',
    },
    signatureColumns: ['cameraid', 'isopassgrade', 'matchscore_pct', 'codestring'],
    operatorNote: 'Scritto direttamente via FTP/SFTP dalle smart camera Cognex In-Sight/DataMan, Keyence CV-X o scanner SICK.',
    sampleRows: [
      {
        Timestamp: '2026-04-10T08:15:00Z',
        CameraID: 'COG-INSIGHT-01',
        Result: 'PASS',
        CodeString: '080332190000458129',
        ISOPassGrade: 'CLASSE_A',
        Contrast_Pct: 92.4,
        MatchScore_Pct: 98.7,
        CycleTime_ms: 19,
        DefectCount: 0,
        HeadTemp_C: 51.0,
      },
    ],
    sampleAlarmRows: [
      {
        Timestamp: '2026-04-10T08:19:00Z',
        CameraID: 'COG-INSIGHT-01',
        Result: 'FAIL',
        AlarmCode: 'VIS_GRADE_F',
        CodeString: '080332190000458129',
        ISOPassGrade: 'CLASSE_F',
        DefectCount: 4,
      },
    ],
  },
  {
    id: 'OEM_PROCESS_INSTRUMENTATION',
    label: 'Endress+Hauser / VEGA / KROHNE / WIKA / Festo / SMC / Bürkert / Samson / Parker',
    vendorGroupLabel: 'Strumentazione di Campo & Fluidi (via PLC / IO-Link / Memograph CSV)',
    companyIds: ['G1-END', 'G1-VEG', 'G1-KRO', 'G1-BUR', 'G1-SAM', 'G1-WIK', 'G1-FES', 'G1-SMC', 'G1-PAR'],
    templateCode: 'TPL_09_STRUMENTAZIONE',
    exportProtocol: 'SCADA / IO-Link Historian / Datalogger Memograph CSV',
    delimiter: ';',
    decimalSeparator: '.',
    fileFormat: 'WIDE_TABLE',
    nativeColumns: [
      'timestamp_iso',
      'tag_strumento',
      'operational_state',
      'alarm_code',
      'pressione_processo_bar',
      'temperatura_processo_c',
      'portata_massica_kg_h',
      'livello_serbatoio_pct',
      'umidita_rilevata',
      'peso_cella_kg',
    ],
    alarmColumns: [
      'timestamp_iso',
      'tag_strumento',
      'operational_state',
      'alarm_code',
      'alarm_description',
      'pressione_processo_bar',
      'temperatura_processo_c',
    ],
    nativeAliases: {
      pressione_processo_bar: 'pressione_pattini_bar',
      peso_cella_kg: 'peso_bilancia_kg',
      umidita_rilevata: 'umidita_rilevata',
      tag_strumento: 'machine_instance_id',
    },
    signatureColumns: ['tag_strumento', 'portata_massica_kg_h', 'livello_serbatoio_pct', 'peso_cella_kg'],
    alarmSignatureColumns: ['tag_strumento', 'pressione_processo_bar', 'temperatura_processo_c', 'alarm_description'],
    operatorNote: 'Sensori e valvole non creano CSV da soli: esporta il file dal datalogger (es. E+H Memograph) o dallo SCADA/PLC.',
    sampleRows: [
      {
        timestamp_iso: '2026-04-10T08:15:00Z',
        tag_strumento: 'E+H-CORIOLIS-01',
        operational_state: 'IN_MARCIA',
        alarm_code: 'OK',
        pressione_processo_bar: 3.15,
        temperatura_processo_c: 21.4,
        portata_massica_kg_h: 8950,
        livello_serbatoio_pct: 74.2,
        umidita_rilevata: 13.8,
        peso_cella_kg: 842.0,
      },
    ],
    sampleAlarmRows: [
      {
        timestamp_iso: '2026-04-10T08:21:00Z',
        tag_strumento: 'E+H-CORIOLIS-01',
        operational_state: 'ALLARME',
        alarm_code: 'NAMUR_S',
        alarm_description: 'High pressure / humidity threshold warning',
        pressione_processo_bar: 22.0,
        temperatura_processo_c: 48.0,
      },
    ],
  },
];

export const EXTRA_GENERIC_AND_OEM_ALIASES: Record<string, string> = {
  // Generici inglesi & PLC comuni
  machine_id: 'machine_instance_id',
  device_id: 'machine_instance_id',
  asset_id: 'machine_instance_id',
  equipment_id: 'machine_instance_id',
  tag_macchina: 'machine_instance_id',
  plc_id: 'machine_instance_id',
  unit_name: 'machine_instance_id',
  status: 'operational_state',
  state: 'operational_state',
  machine_state: 'operational_state',
  packml_state: 'operational_state',
  stato: 'operational_state',
  stato_macchina: 'operational_state',
  alarm: 'alarm_code',
  error_code: 'alarm_code',
  fault_code: 'alarm_code',
  first_out_fault: 'alarm_code',
  codice_allarme: 'alarm_code',
  inverter_temp: 'temperatura_inverter_c',
  inverter_temp_c: 'temperatura_inverter_c',
  drive_temp: 'temperatura_inverter_c',
  temp_inverter: 'temperatura_inverter_c',
  temp_drive: 'temperatura_inverter_c',
  motor_current: 'corrente_inverter_a',
  motor_current_a: 'corrente_inverter_a',
  current_a: 'corrente_inverter_a',
  corrente_assorbita_a: 'corrente_inverter_a',
  load_current: 'corrente_inverter_a',
  air_pressure: 'pressione_aria_bar',
  air_pressure_bar: 'pressione_aria_bar',
  pneumatic_pressure: 'pressione_aria_bar',
  pressione_aria: 'pressione_aria_bar',
  cabinet_temp: 'temp_quadro_o_igbt_c',
  panel_temp: 'temp_quadro_o_igbt_c',
  igbt_temp: 'temp_quadro_o_igbt_c',
  temp_quadro: 'temp_quadro_o_igbt_c',
  spindle_rpm: 'mandrino_rpm',
  motor_rpm: 'mandrino_rpm',
  table_speed_rpm: 'rpm_tavola_bema',

  // Siemens (S7/WinCC/SINUMERIK/SINAMICS/SITRANS)
  db_temp: 'temperatura_processo_c',
  motor_temp_act: 'temp_giunti_c',
  actual_current: 'corrente_inverter_a',
  torque_act: 'coppia_motori_nm',
  spindle_speed: 'mandrino_rpm',
  flow_rate_act: 'portata_fluido_l_h',
  profinet_errors: 'errori_bus',
  plc_cycle_ms: 'scan_time_ms',

  // Rockwell / Allen-Bradley (ControlLogix/PowerFlex/iTRAK)
  output_current: 'corrente_inverter_a',
  heatsink_temp: 'temp_quadro_o_igbt_c',
  bus_voltage: 'corrente_bus_dc_a',
  mover_pos_err: 'errore_inseguimento_um',
  mover_vel_act: 'velocita_mover_ms',

  // Beckhoff / B&R (TwinCAT/XTS/ACOPOStrak)
  mover_count: 'mover_attivi',
  track_gap_mm: 'gap_levitazione_mm',
  stator_temp: 'temp_statore_c',
  lag_error_um: 'errore_inseguimento_um',
  ethercat_wc_err: 'errori_bus',

  // Fanuc / ABB / KUKA / UR / Comau (Robotica & Cobot)
  j1_torque: 'coppia_motori_nm',
  max_joint_torque: 'coppia_picco_nm',
  tcp_speed: 'velocita_ms',
  wrist_vib_g: 'vibrazione_cuscinetti_g',
  vacuum_level_bar: 'pressione_vuoto_bar',
  grip_force_n: 'forza_pinze_n',
  joint_max_temp: 'temp_giunti_c',
  payload_mass: 'payload_kg',

  // Elettric80 / Robopac / Krones / Sidel / Tetra Pak / IMA (Fine Linea & Packaging)
  turntable_rpm: 'rpm_tavola_bema',
  prestretch_ratio: 'rapporto_prestiro_pct',
  film_tension_n: 'tensione_newton',
  film_gauge_um: 'spessore_film_micron',
  sealing_bar_temp: 'temp_barra_saldante_c',
  clamp_force_n: 'forza_serraggio_carico_n',
  bottle_bpm: 'cadenza_pezzi_ora',
  filler_press_bar: 'pressione_linea_bar',
  sterilizer_temp_c: 'temperatura_processo_c',
  blister_rejects: 'difetti_rilevati_count',
  pallet_per_hour: 'throughput_pallet_ora',

  // SACMI / Bühler / GEA (Processo, Presse, Molini, Fluidi)
  press_force_bar: 'pressione_pressa_bar',
  kiln_temp_c: 'temperatura_processo_c',
  contour_dev_um: 'scostamento_contorno_um',
  roll_gap_mm: 'gap_levitazione_mm',
  throughput_t_h: 'tonnellate_ora',
  homogenizer_press_bar: 'pressione_omog_bar',
  valve_open_pct: 'apertura_valvola_pct',
  pump_vib_rms: 'vibrazione_pompa_g',
  air_leak_nlmin: 'perdita_aria_nl_min',

  // Endress+Hauser / VEGA / KROHNE (Strumentazione)
  mass_flow_kgh: 'portata_massica_kg_h',
  tank_level_pct: 'livello_serbatoio_pct',
  process_press_bar: 'pressione_processo_bar',
  ph_meas: 'ph_valore',
  conductivity_mscm: 'conducibilita_ms_cm',
  density_kgm3: 'portata_massica_kg_h',

  // Cognex / Keyence / SICK (Visione & Barcode)
  ocr_grade_iso: 'grado_qualita_stampa_iso',
  print_contrast_pct: 'contrasto_ottico_pct',
  head_temp_c: 'temp_testina_termica_c',
  barcode_reads_h: 'cadenza_pezzi_ora',
  vision_match_pct: 'percentuale_conformita_pct',
  defect_count: 'difetti_rilevati_count',

  // LGV / AGV / AMR & Quadrupedi (E80, Omron, MiR, Boston Dynamics Spot/Atlas)
  battery_soh: 'statoSaluteSoH',
  cell_temp_max: 'temperatura_batterie_c',
  lidar_min_dist_mm: 'ostacolo_rilevato_mm',
  slam_confidence_pct: 'navigazione_slam_pct',
  fork_load_kg: 'carico_kg',
  charge_current_a: 'corrente_carica_a',
};

export const ALL_OEM_NATIVE_ALIAS_MAP: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const preset of OEM_CSV_PRESETS) {
    for (const [rawKey, canonical] of Object.entries(preset.nativeAliases)) {
      const k = rawKey.toLowerCase().trim().replace(/[\s-]+/g, '_');
      if (k && !map[k]) {
        map[k] = canonical;
      }
    }
  }
  for (const [rawKey, canonical] of Object.entries(EXTRA_GENERIC_AND_OEM_ALIASES)) {
    const k = rawKey.toLowerCase().trim().replace(/[\s-]+/g, '_');
    if (k && !map[k]) {
      map[k] = canonical;
    }
  }
  return map;
})();

function extractCompanyIdFromEncId(encId?: string | null): string | undefined {
  if (!encId) return undefined;
  const parts = String(encId).trim().toUpperCase().split('-');
  if (parts.length >= 2 && /^G[1-4]$/.test(parts[0])) {
    return `${parts[0]}-${parts[1]}`;
  }
  return undefined;
}

export function getOemPresetById(id?: string | null): OemCsvPreset | undefined {
  if (!id) return undefined;
  return OEM_CSV_PRESETS.find(p => p.id === id);
}

/**
 * Risolve il preset CSV ufficiale del costruttore partendo dal macchinario censito
 * (encyclopediaId -> nome costruttore -> template universale).
 */
export function resolveOemCsvPresetForMachine(machine?: {
  encyclopediaId?: string | null;
  manufacturer?: string | null;
  nome?: string | null;
  tipo?: string | null;
  templateCsv?: string | null;
}): OemCsvPreset {
  if (machine) {
    const compId = extractCompanyIdFromEncId(machine.encyclopediaId);
    if (compId) {
      const exact = OEM_CSV_PRESETS.find(p => p.companyIds.includes(compId));
      if (exact) return exact;
    }

    const hay = `${machine.manufacturer || ''} ${machine.nome || ''} ${machine.tipo || ''}`.toLowerCase();
    if (hay.includes('siemens') || hay.includes('wincc') || hay.includes('sinumerik')) {
      return getOemPresetById('OEM_SIEMENS_WINCC')!;
    }
    if (hay.includes('universal robot') || hay.includes('ur10') || hay.includes('ur5') || hay.includes('ur20') || hay.includes('doosan') || hay.includes('techman')) {
      return getOemPresetById('OEM_UR_RTDE')!;
    }
    if (hay.includes('fanuc') || hay.includes('yaskawa') || hay.includes('motoman') || hay.includes('kawasaki') || hay.includes('nachi') || hay.includes('denso') || hay.includes('estun') || hay.includes('siasun')) {
      return getOemPresetById('OEM_FANUC_KAREL')!;
    }
    if (hay.includes('abb') || hay.includes('kuka') || hay.includes('staubli') || hay.includes('stäubli') || hay.includes('epson') || hay.includes('yamaha') || hay.includes('comau')) {
      return getOemPresetById('OEM_ABB_OMNICORE')!;
    }
    if (hay.includes('rockwell') || hay.includes('allen-bradley') || hay.includes('factorytalk') || hay.includes('honeywell') || hay.includes('emerson') || hay.includes('yokogawa')) {
      return getOemPresetById('OEM_ROCKWELL_FTVIEW')!;
    }
    if (hay.includes('beckhoff') || hay.includes('twincat') || hay.includes('xts') || hay.includes('xplanar') || hay.includes('b&r') || hay.includes('acopos') || hay.includes('schneider') || hay.includes('rexroth') || hay.includes('mitsubishi') || hay.includes('omron') || hay.includes('delta')) {
      return getOemPresetById('OEM_BECKHOFF_TWINCAT')!;
    }
    if (hay.includes('krones') || hay.includes('sidel') || hay.includes('tetra') || hay.includes('robopac') || hay.includes('ocme') || hay.includes('ima') || hay.includes('coesia') || hay.includes('marchesini')) {
      return getOemPresetById('OEM_PACKML_OMAC')!;
    }
    if (hay.includes('sacmi') || hay.includes('buhler') || hay.includes('bühler') || hay.includes('gea')) {
      return getOemPresetById('OEM_SACMI_BUHLER_PRESS')!;
    }
    if (hay.includes('cognex') || hay.includes('keyence') || hay.includes('sick') || hay.includes('teledyne')) {
      return getOemPresetById('OEM_VISION_FTP')!;
    }
    if (hay.includes('endress') || hay.includes('vega') || hay.includes('krohne') || hay.includes('bürkert') || hay.includes('burkert') || hay.includes('samson') || hay.includes('wika') || hay.includes('festo') || hay.includes('smc') || hay.includes('parker')) {
      return getOemPresetById('OEM_PROCESS_INSTRUMENTATION')!;
    }
    if (hay.includes('jungheinrich') || hay.includes('ssi') || hay.includes('dematic') || hay.includes('daifuku') || hay.includes('swisslog') || hay.includes('vanderlande') || hay.includes('autostore') || hay.includes('knapp')) {
      return getOemPresetById('OEM_VDA5050_FLEET')!;
    }
    if (hay.includes('bema') || hay.includes('silkworm') || hay.includes('elettric80') || hay.includes('e80') || hay.includes('raptor') || hay.includes('woodpecker') || hay.includes('smartstore')) {
      return getOemPresetById('OEM_E80_SMILE80')!;
    }

    if (machine.templateCsv) {
      const byTpl = OEM_CSV_PRESETS.find(p => p.templateCode === machine.templateCsv);
      if (byTpl) return byTpl;
    }
  }

  return getOemPresetById('OEM_E80_SMILE80')!;
}

/**
 * Rileva il preset OEM da un'intestazione CSV grezza (quando l'utente lascia "Rilevamento automatico").
 */
export function detectOemPresetFromHeaders(headers: string[]): OemCsvPreset | undefined {
  const norm = new Set(headers.map(h => h.toLowerCase().trim().replace(/[\s-]+/g, '_')));
  let bestPreset: OemCsvPreset | undefined;
  let bestScore = 0;
  for (const preset of OEM_CSV_PRESETS) {
    let kpiScore = 0;
    for (const sig of preset.signatureColumns) {
      if (norm.has(sig.toLowerCase())) kpiScore++;
    }
    let alarmScore = 0;
    if (preset.alarmSignatureColumns) {
      for (const sig of preset.alarmSignatureColumns) {
        if (norm.has(sig.toLowerCase())) alarmScore++;
      }
    }
    const score = Math.max(kpiScore, alarmScore);
    if (score >= 2 && score > bestScore) {
      bestScore = score;
      bestPreset = preset;
    }
  }
  return bestPreset;
}

/**
 * Genera un file CSV reale predisposto esattamente per la macchina selezionata
 * (separatore, intestazioni native del costruttore e righe precompilate).
 */
export function buildOemPresetCsvContent(
  preset: OemCsvPreset,
  machine?: { id?: string; nome?: string; encyclopediaId?: string | null },
  streamType: UniversalStreamType = 'PRODUZIONE_KPI'
): string {
  const sep = preset.delimiter;
  const cols = streamType === 'ALLARMI_EVENTI' ? preset.alarmColumns : preset.nativeColumns;
  const baseRows = streamType === 'ALLARMI_EVENTI' ? preset.sampleAlarmRows : preset.sampleRows;
  const rows = baseRows.length > 0 ? baseRows : [{}];

  const escapeVal = (v: unknown): string => {
    const s = String(v ?? '');
    if (s.includes(sep) || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const headerLine = cols.join(sep);
  const dataLines = rows.map(r =>
    cols
      .map(col => {
        if (col === 'machine_instance_id' && machine?.id) return escapeVal(machine.id);
        if (col === 'encyclopedia_id' && machine?.encyclopediaId) return escapeVal(machine.encyclopediaId);
        if (col === 'RobotID' && machine?.id) return escapeVal(machine.id);
        if (col === 'ControllerName' && machine?.id) return escapeVal(machine.id);
        if (col === 'MachineID' && machine?.id) return escapeVal(machine.id);
        if (col === 'CameraID' && machine?.id) return escapeVal(machine.id);
        if (col === 'serialNumber' && machine?.id) return escapeVal(machine.id);
        if (col === 'tag_strumento' && machine?.id) return escapeVal(machine.id);
        return escapeVal(r[col] ?? '');
      })
      .join(sep)
  );

  return `${headerLine}\n${dataLines.join('\n')}\n`;
}
