export interface SpoolTestMachineRef {
  id: string;
  label: string;
  encyclopediaId?: string | null;
}

export interface SpoolTestScenario {
  id: string;
  filename: string;
  badge: string;
  tone: 'emerald' | 'rose' | 'amber' | 'cyan' | 'indigo' | 'slate';
  title: string;
  targetFolder: string;
  description: string;
  expectedResult: string;
  content: string;
}

function isoNow(): string {
  return new Date().toISOString();
}

function formatWinccTime(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function buildSpoolTestKit(machines: SpoolTestMachineRef[]): SpoolTestScenario[] {
  const m1 = machines[0]?.id || 'MACCHINA-01';
  const m2 = machines[1]?.id || m1;
  const m3 = machines[2]?.id || m2;
  const e1 = machines[0]?.encyclopediaId || '';
  const ts = isoNow();
  const winccTs = formatWinccTime();

  return [
    {
      id: 'ok-real-id',
      filename: '01_corretto_macchina_reale.csv',
      badge: 'CORRETTO',
      tone: 'emerald',
      title: `Dati normali su macchina reale (${m1})`,
      targetFolder: 'C:\\JOKER80\\spool\\',
      description: `Contiene machine_instance_id="${m1}" con valori sani (vibrazione 0.28g, temperatura 44.2°C, corrente 26.5A, stato IN_MARCIA, allarme OK).`,
      expectedResult: 'Il demone aggancia subito l\'ID reale e invia il riepilogo senza alcun allarme.',
      content: [
        'timestamp_iso,machine_instance_id,encyclopedia_id,operational_state,alarm_code,vibrazione_cuscinetti_g,temperatura_inverter_c,corrente_assorbita_a,potenza_attiva_kw,pressione_aria_bar',
        `${ts},${m1},${e1},IN_MARCIA,OK,0.28,44.2,26.5,72.0,6.2`,
      ].join('\r\n') + '\r\n',
    },
    {
      id: 'critical-plc',
      filename: '02_allarme_critico_plc.csv',
      badge: 'ALLARME CRITICO',
      tone: 'rose',
      title: `Guasto PLC + sovratemperatura + vibrazioni (${m1})`,
      targetFolder: 'C:\\JOKER80\\spool\\',
      description: `Stato FAULT con codice E_DRIVE_OVERTEMP_404, temperatura 94.5°C, vibrazione 1.48g e corrente 68.4A.`,
      expectedResult: 'Invia ALERT_5S immediato al 1° ciclo (bypass anti-rumore PLC) + allerta sensori al 2° ciclo (~10s).',
      content: [
        'timestamp_iso,machine_instance_id,encyclopedia_id,operational_state,alarm_code,vibrazione_cuscinetti_g,temperatura_inverter_c,corrente_assorbita_a,potenza_attiva_kw,pressione_aria_bar',
        `${ts},${m1},${e1},FAULT,E_DRIVE_OVERTEMP_404,1.48,94.5,68.4,148.0,4.1`,
      ].join('\r\n') + '\r\n',
    },
    {
      id: 'anonymous-no-id',
      filename: '03_anonimo_senza_id.csv',
      badge: 'ANONIMO',
      tone: 'amber',
      title: 'CSV senza colonna ID né nome macchina',
      targetFolder: 'C:\\JOKER80\\spool\\',
      description: 'Solo timestamp e valori di processo, nessuna colonna machine_instance_id o nome macchina.',
      expectedResult: 'Compare in "File da assegnare" qui sopra: scegli la macchina e clicca "Assegna & Ricorda".',
      content: [
        'timestamp_iso,vibrazione_cuscinetti_g,temperatura_inverter_c,corrente_assorbita_a,pressione_aria_bar,operational_state,alarm_code',
        `${ts},0.34,48.9,31.2,6.0,IN_MARCIA,OK`,
      ].join('\r\n') + '\r\n',
    },
    {
      id: 'rule-filename',
      filename: '04_nome_regola_linea2.csv',
      badge: 'REGOLA',
      tone: 'cyan',
      title: `Test regola sul nome file (→ ${m2})`,
      targetFolder: 'C:\\JOKER80\\spool\\ (oppure crea prima la regola)',
      description: `File anonimo con nome fisso "04_nome_regola_linea2.csv" e soglie in attenzione (0.89g, 71.0°C).`,
      expectedResult: `Crea la regola "04_nome_regola_linea2.csv" → ${m2} qui sopra: il demone lo instrada automaticamente senza ID interno.`,
      content: [
        'timestamp_iso,vibrazione_cuscinetti_g,temperatura_inverter_c,corrente_assorbita_a,operational_state,alarm_code',
        `${ts},0.89,71.0,51.4,IN_MARCIA,OK`,
      ].join('\r\n') + '\r\n',
    },
    {
      id: 'wincc-bom-it',
      filename: '05_wincc_bom_italiano.csv',
      badge: 'WINCC BOM',
      tone: 'indigo',
      title: `Formato Siemens WinCC italiano (BOM + ; + virgola)`,
      targetFolder: `C:\\JOKER80\\spool\\${m1}\\`,
      description: `Esportazione WinCC verticale con UTF-8 BOM invisibile, separatore ";" e decimali con virgola (0,92 / 73,5 / 88,4). Mettilo nella sottocartella ${m1}.`,
      expectedResult: `Riconosce automaticamente OEM_SIEMENS_WINCC, converte le virgole e associa i dati a ${m1} grazie alla sottocartella.`,
      content: '\uFEFF' + [
        'VarName;TimeString;VarValue;Validity;Time_ms',
        `potenza_erogata_totale_kw;${winccTs};88,4;1;46122343750`,
        `temperatura_c;${winccTs};73,5;1;46122343751`,
        `vibrazione_cuscinetti_g;${winccTs};0,92;1;46122343752`,
      ].join('\r\n') + '\r\n',
    },
    {
      id: 'multi-machine-mix',
      filename: '06_mix_parametri_multimacchina.csv',
      badge: 'MIX MACCHINE',
      tone: 'cyan',
      title: `3 macchine diverse nello stesso CSV`,
      targetFolder: 'C:\\JOKER80\\spool\\',
      description: `Contiene righe miste per ${m1}, ${m2} e ${m3} con parametri eterogenei (RPM, batteria SoC, vuoto ventose, faultcode).`,
      expectedResult: 'Il demone separa ogni riga nel bucket corretto senza sovrascrivere le macchine tra loro.',
      content: [
        'timestamp_iso,machine_instance_id,operational_state,faultcode,vibrazione_cuscinetti_g,temperatura_inverter_c,rpm_tavola_bema,livello_batteria_soc_pct,pressione_vuoto_bar',
        `${ts},${m1},IN_MARCIA,0,0.31,46.0,52.0,,`,
        `${ts},${m2},IN_MARCIA,0,0.25,41.5,,24.0,`,
        `${ts},${m3},ALLARME,E_VACUUM_LOSS_12,0.84,69.2,,,-0.25`,
      ].join('\r\n') + '\r\n',
    },
    {
      id: 'empty-corrupt',
      filename: '07_file_vuoto_errore.csv',
      badge: 'ERRORE FILE',
      tone: 'slate',
      title: 'File vuoto / solo intestazione (test robustezza)',
      targetFolder: 'C:\\JOKER80\\spool\\',
      description: 'Contiene solo la riga di intestazione senza alcuna misura numerica.',
      expectedResult: 'Il demone NON va in crash e lo scarta in silenzio; nel caricamento manuale CSV dell\'app mostra errore leggibile.',
      content: 'timestamp_iso,machine_instance_id,temperatura_c\r\n',
    },
  ];
}

export function downloadCsvScenario(scenario: SpoolTestScenario): void {
  const blob = new Blob([scenario.content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = scenario.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
