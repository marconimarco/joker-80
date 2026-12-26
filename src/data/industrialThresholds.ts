/**
 * Modulo Centralizzato Soglie Industriali e Valutazione Allarmi JOKER 80 / SM.I.LE80.
 * Unica fonte di verità condivisa tra Engine, Catalogo Quantistico, Scanner e Chat Router
 * per prevenire discrepanze tra semafori UI, tabelle diagnostiche e notifiche automatiche.
 */

export type AlarmLevel = 'NORMALE' | 'ATTENZIONE' | 'CRITICO';

export interface UnifiedAlarmEvaluation {
  livelloAllarme: AlarmLevel;
  titolo: string;
  dettaglio: string;
  parametro: string;
  valore: string | number;
  azione: string;
}

export function extractDiagnosticSummary(res: Record<string, any> | undefined | null): string | undefined {
  if (!res) return undefined;
  return (
    res.indice_rischio_blocco ||
    res.livello_rischio ||
    res.rischio_stocastico ||
    res.efficienza_schedulazione ||
    res.validazione_qualita ||
    res.stato_sicurezza ||
    res.digital_twin_status ||
    res.diagnostica_integrita ||
    res.conformita_asrs ||
    res.stato_ottimizzazione_rotta ||
    res.validazione_logica_lotto ||
    res.efficienza_volumetrica ||
    res.efficienza_piazzale ||
    res.stato_polmone_buffer ||
    res.diagnostica_spettrale ||
    res.analisi_predittiva_film ||
    res.valutazione_traffico ||
    res.stato_flotta_bms ||
    res.diagnostica_pallettizzatore ||
    res.stato_ricarica ||
    res.diagnosi_integrita ||
    res.esito_collaudo ||
    res.validazione_zkp ||
    res.stato_track ||
    res.stato_processo ||
    res.stato_circuito ||
    res.stato_bilancio ||
    res.stato_controllo ||
    res.stato_flusso ||
    res.diagnosi ||
    undefined
  );
}

export const INDUSTRIAL_THRESHOLDS = {
  CAMION_ATTESA_WARN: 6,
  CAMION_ATTESA_CRIT: 10,
  WMS_SATURAZIONE_WARN: 80.0,
  WMS_SATURAZIONE_CRIT: 85.0,
  CONGESTIONE_INBOUND_CRIT: 85.0,
  MONTECARLO_RITARDO_CRIT: 60,
  MONTECARLO_VAR_CRIT: 5000.0,
  TURNO_ORE_MIN_WARN: 4,
  UMIDITA_MATERIE_WARN: 14.5,
  CONFORMITA_QUALITA_MIN: 90.0,
  SMARTSTORE_CELLE_MIN_WARN: 25,
  SMARTSTORE_CELLE_MIN_CRIT: 10,
  SCAFFALI_INCLINAZIONE_CRIT: 0.40,
  SCAFFALI_PRESSIONE_MAX_BAR: 18.0,
  SCAFFALI_FATTORE_SICUREZZA_MIN: 1.5,
  PICKING_NODI_MAX_WARN: 30,
  QGNN_TRAFFICO_WARN: 0.75,
  CARICO_PESO_WARN_KG: 28000,
  CARICO_PESO_CRIT_KG: 44000,
  BUFFER_PIAzzALE_WARN: 0.75,
  BUFFER_TEMPO_ATTESA_CRIT_MIN: 30.0,
  BEMA_RPM_WARN: 55.0,
  BEMA_VIBRAZIONE_CRIT_G: 0.50,
  BEMA_TENSIONE_WARN_N: 165.0,
  BEMA_TENSIONE_CRIT_N: 180.0,
  BEMA_SFORZO_CRIT_MPA: 18.0,
  BEMA_BARRA_TEMP_CRIT_C: 155.0,
  LGV_FLUIDITA_MIN_WARN: 60.0,
  LGV_FLUIDITA_MIN_CRIT: 45.0,
  LGV_LASER_OSTACOLO_MIN_MM: 1500,
  LGV_SOC_WARN_PCT: 50.0,
  LGV_SOC_CRIT_PCT: 20.0,
  LGV_TEMP_BATTERIA_WARN_C: 45.0,
  ROBOT_VUOTO_MAX_BAR: -0.65,
  ROBOT_COPPIA_MAX_NM: 400.0,
  ROBOT_PINZE_MIN_N: 300.0,
  MICROGRID_POTENZA_WARN_KW: 110.0,
  MICROGRID_POTENZA_CRIT_KW: 120.0,
  MICROGRID_TEMP_WARN_C: 45.0,
  MICROGRID_TEMP_CRIT_C: 65.0,
  WOODPECKER_FORZA_MIN_N: 2600.0,
  WOODPECKER_UMIDITA_MAX_PCT: 17.5,
  RAPTOR_AFFIDABILITA_MIN_PCT: 80.0,
  RAPTOR_TEMP_TESTINA_WARN_C: 65.0,
  SMART_TRACK_TEMP_WARN_C: 60.0,
  SMART_TRACK_TEMP_CRIT_C: 75.0,
  SMART_TRACK_ERR_WARN_UM: 50.0,
  SMART_TRACK_ERR_CRIT_UM: 100.0,
  SMART_TRACK_GAP_WARN_MM: 1.6,
  SMART_TRACK_GAP_CRIT_MM: 1.0,
  OEM_SCARTI_WARN_PCT: 2.0,
  OEM_SCARTI_CRIT_PCT: 5.0,
  OEM_TEMP_WARN_C: 85.0,
  OEM_TEMP_CRIT_C: 110.0,
  OEM_SCOSTAMENTO_WARN_UM: 10.0,
  OEM_SCOSTAMENTO_CRIT_UM: 25.0,
  FLUIDI_VIB_WARN_G: 0.45,
  FLUIDI_VIB_CRIT_G: 0.70,
  FLUIDI_PERDITA_ARIA_WARN_NL_MIN: 15.0,
  FLUIDI_TEMP_WARN_C: 65.0,
  FLUIDI_TEMP_CRIT_C: 85.0,
  FLUIDI_PRESS_WARN_BAR: 4.5,
  FLUIDI_PRESS_CRIT_BAR: 3.5,
  STRUMENTI_LIVELLO_MIN_WARN: 15.0,
  STRUMENTI_LIVELLO_MAX_WARN: 90.0,
  STRUMENTI_LIVELLO_MIN_CRIT: 5.0,
  STRUMENTI_LIVELLO_MAX_CRIT: 97.0,
  STRUMENTI_PRESS_WARN_BAR: 12.0,
  STRUMENTI_PRESS_CRIT_BAR: 18.0,
  STRUMENTI_PH_MIN_WARN: 5.5,
  STRUMENTI_PH_MAX_WARN: 8.5,
  STRUMENTI_PH_MIN_CRIT: 4.5,
  STRUMENTI_PH_MAX_CRIT: 9.5,
  PLC_SCAN_WARN_MS: 10.0,
  PLC_SCAN_CRIT_MS: 20.0,
  PLC_CPU_WARN_PCT: 75.0,
  PLC_CPU_CRIT_PCT: 90.0,
  PLC_BUS_ERR_WARN: 3,
  PLC_BUS_ERR_CRIT: 10,
  PLC_TEMP_WARN_C: 55.0,
  PLC_TEMP_CRIT_C: 70.0,
  CROSSFLOW_OEE_WARN_PCT: 80.0,
  CROSSFLOW_OEE_CRIT_PCT: 65.0,
  CROSSFLOW_SCARTI_WARN_PCT: 2.5,
  CROSSFLOW_SCARTI_CRIT_PCT: 5.0,
  CROSSFLOW_BUFFER_WARN: 0.78,
  CROSSFLOW_BUFFER_CRIT: 0.90,
} as const;

/**
 * Valuta in modo deterministico e coerente lo stato operativo (NORMALE / ATTENZIONE / CRITICO)
 * leggendo esclusivamente le proprietà reali restituite da QuantumEngine e gli input attuali.
 */
export function evaluateCalculationStatus(
  calcId: number,
  res: Record<string, any> | undefined | null,
  inputs: Record<string, any> = {},
  subFunction: string = 'Operazione'
): UnifiedAlarmEvaluation {
  if (!res || res.error) {
    return {
      livelloAllarme: res?.error ? 'CRITICO' : 'NORMALE',
      titolo: res?.error ? 'Errore Esecuzione Calcolo' : `In attesa di esecuzione (${subFunction})`,
      dettaglio: res?.error ? String(res.error) : 'Nessun risultato disponibile al momento.',
      parametro: 'Stato',
      valore: res?.error ? 'ERRORE' : 'N/D',
      azione: res?.error ? 'Verificare i parametri di ingresso.' : 'Avviare il calcolo per ottenere la diagnosi.'
    };
  }

  // Active per-machine PLC/threshold alerts linked to this calculation
  const rawMachineAlerts = Array.isArray(res.machine_alerts_attivi)
    ? res.machine_alerts_attivi
    : Array.isArray(inputs.machine_alerts)
      ? inputs.machine_alerts
      : [];
  const activeMachineAlerts = rawMachineAlerts.filter(
    (a: any) => a && a.stato_gestione !== 'RISOLTO'
  );
  const topCriticalMachineAlert = activeMachineAlerts.find(
    (a: any) => String(a.severity || '').toUpperCase() === 'CRITICAL'
  );
  const topMachineAlert = topCriticalMachineAlert || activeMachineAlerts[0];

  if (topCriticalMachineAlert) {
    const code = String(topCriticalMachineAlert.alarm_code || topCriticalMachineAlert.operational_state || 'PLC_ALARM');
    const machId = String(topCriticalMachineAlert.machine_instance_id || 'NODO');
    return {
      livelloAllarme: 'CRITICO',
      titolo: `Allarme Macchinario ${machId} (${code})`,
      dettaglio:
        res.motivo_allarme ||
        `${topCriticalMachineAlert.machine_name || machId}: ${topCriticalMachineAlert.parametro_anomalo} = ${topCriticalMachineAlert.valore_rilevato} (${topCriticalMachineAlert.soglia_superata}).`,
      parametro: String(topCriticalMachineAlert.parametro_anomalo || 'alarm_code'),
      valore: String(topCriticalMachineAlert.valore_rilevato ?? code),
      azione: String(
        topCriticalMachineAlert.azione_suggerita ||
          res.azione_correttiva_suggerita ||
          `Verificare immediatamente il nodo ${machId} (codice ${code}).`
      ),
    };
  }

  const textBag = [
    res.indice_rischio_blocco,
    res.livello_rischio,
    res.rischio_stocastico,
    res.classificazione_rischio,
    res.conformita_asrs,
    res.esito_sagoma,
    res.esito_cooperativo,
    res.stato_congestione,
    res.diagnosi_vibrazionale,
    res.stato_fasciatura,
    res.valutazione_traffico,
    res.tenuta_vuoto_pinza,
    res.stato_manutenzione,
    res.stato_termico,
    res.esito_collaudo,
    res.esito_lettura,
    res.validazione_logica_lotto,
    res.digital_twin_status,
    res.stato_sicurezza,
    res.efficienza_schedulazione,
    res.diagnostica_integrita,
    res.stato_ottimizzazione_rotta,
    res.efficienza_volumetrica,
    res.efficienza_piazzale,
    res.stato_polmone_buffer,
    res.diagnostica_spettrale,
    res.analisi_predittiva_film,
    res.stato_flotta_bms,
    res.diagnostica_pallettizzatore,
    res.stato_ricarica,
    res.diagnosi_integrita,
    res.validazione_zkp,
    res.stato_track,
    res.stato_processo,
    res.stato_circuito,
    res.stato_bilancio,
    res.stato_controllo,
    res.stato_flusso
  ]
    .filter(Boolean)
    .map(v => String(v).toUpperCase())
    .join(' | ');

  switch (calcId) {
    case 1: {
      const cong = Number(res.congestione_percentuale ?? 0);
      if (res.allarme_blocco_imminente || cong >= INDUSTRIAL_THRESHOLDS.CONGESTIONE_INBOUND_CRIT) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Collasso Inbound Imminente: Blocco Piazzale & Magazzino',
          dettaglio: res.motivo_allarme || `Indice di congestione al ${cong}% (soglia critica ${INDUSTRIAL_THRESHOLDS.CONGESTIONE_INBOUND_CRIT}%).`,
          parametro: 'congestione_percentuale',
          valore: `${cong}%`,
          azione: res.azione_correttiva_suggerita || 'Deviare bilici su polmone B3 e aprire varchi ausiliari.'
        };
      }
      if (cong >= 65) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Pressione Inbound Elevata',
          dettaglio: `Indice di congestione al ${cong}% in avvicinamento alla soglia critica.`,
          parametro: 'congestione_percentuale',
          valore: `${cong}%`,
          azione: 'Monitorare code in piazzale e preparare baia di sfogo.'
        };
      }
      break;
    }

    case 2: {
      const varEur = Number(res.costo_var_95_eur ?? 0);
      const prob = Number(res.probabilita_fermo_linea_pct ?? res.probabilita_fermo_pct ?? 0);
      if (res.rischio_critico || varEur >= INDUSTRIAL_THRESHOLDS.MONTECARLO_VAR_CRIT || prob > 70) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Rischio Fermo Linea a Valle (Monte Carlo)',
          dettaglio: `Probabilità fermo ${prob}% | Costo VaR 95%: €${varEur}.`,
          parametro: 'probabilita_fermo_linea_pct',
          valore: `${prob}%`,
          azione: res.azione_correttiva_suggerita || 'Attivare baia ausiliaria e buffer polmone B3.'
        };
      }
      if (prob > 35) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Rischio Ritardi Moderato in Banchina',
          dettaglio: `Probabilità fermo stimata al ${prob}% con VaR €${varEur}.`,
          parametro: 'probabilita_fermo_linea_pct',
          valore: `${prob}%`,
          azione: res.azione_correttiva_suggerita || 'Mantenere monitoraggio finestre di scarico.'
        };
      }
      break;
    }

    case 3: {
      const ore = Number(res.dati_elaborati?.ore_lavoro_disponibili ?? inputs.ore_lavoro_disponibili ?? 8);
      const eff = Number(res.efficienza_oraria_pct ?? 90);
      if (ore < INDUSTRIAL_THRESHOLDS.TURNO_ORE_MIN_WARN || eff < 82.0) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Saturazione Turno / Copertura Baie Ridotta',
          dettaglio: `Efficienza schedulazione al ${eff}% con ${ore}h disponibili.`,
          parametro: 'efficienza_oraria_pct',
          valore: `${eff}%`,
          azione: res.azione_correttiva_suggerita || 'Ribilanciare turni operatori sulle baie attive.'
        };
      }
      break;
    }

    case 4: {
      const conf = Number(res.indice_conformita_lotto_pct ?? 100);
      const umid = Number(res.umidita_rilevata_pct ?? inputs.umidita_rilevata ?? 12);
      if (conf < 80.0) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Lotto Materiale Fuori Specifica',
          dettaglio: `Conformità ${conf}% (umidità ${umid}%). ${res.esito_collaudo || ''}`,
          parametro: 'indice_conformita_lotto_pct',
          valore: `${conf}%`,
          azione: res.azione_correttiva_suggerita || 'Isolare lotto in quarantena.'
        };
      }
      if (conf < INDUSTRIAL_THRESHOLDS.CONFORMITA_QUALITA_MIN || umid > INDUSTRIAL_THRESHOLDS.UMIDITA_MATERIE_WARN) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Umidità / Tolleranza Materiale ai Limiti',
          dettaglio: `Conformità ${conf}% | Umidità rilevata ${umid}%.`,
          parametro: 'umidita_rilevata',
          valore: `${umid}%`,
          azione: res.azione_correttiva_suggerita || 'Attivare ricircolo deumidificatore e verificare interfalde.'
        };
      }
      break;
    }

    case 5: {
      const qIso = String(res.qualita_stampa_iso ?? inputs.qualita_stampa_iso ?? 'CLASSE_A').toUpperCase();
      if (qIso.includes('_F')) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Etichetta Illeggibile / Scarto Tracciabilità SHA3 (CLASSE_F)',
          dettaglio: res.stato_sicurezza || 'Stampa etichetta SSCC non leggibile (ISO Classe F).',
          parametro: 'qualita_stampa_iso',
          valore: qIso,
          azione: res.azione_correttiva_suggerita || 'Bloccare rilascio lotto e ristampare etichetta SSCC GS1.'
        };
      }
      if (res.integrita_verificata === false || textBag.includes('ANOMAL') || textBag.includes('NON CONFORME')) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Anomalia Dati Tracciabilità Lotto SHA3',
          dettaglio: res.stato_sicurezza || 'Dati lotto o fornitore incompleti per sigillo NIST.',
          parametro: 'id_lotto',
          valore: String(res.id_lotto || 'N/D'),
          azione: res.azione_correttiva_suggerita || 'Verificare codice fornitore e formato SSCC GS1.'
        };
      }
      break;
    }

    case 6: {
      const sagoma = Boolean(res.sagoma_fuori_asse ?? inputs.sagoma_fuori_asse);
      const celle = Number(res.celle_libere_3d ?? inputs.celle_libere_3d ?? 100);
      if (sagoma || celle < INDUSTRIAL_THRESHOLDS.SMARTSTORE_CELLE_MIN_CRIT || textBag.includes('ALLARME')) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: sagoma ? 'Allarme Sagoma Pallet Fuori Asse SmartStore' : 'Saturazione Critica Celle SmartStore 3D',
          dettaglio: `Celle libere: ${celle} | Sagoma fuori asse: ${sagoma ? 'SÌ' : 'NO'}.`,
          parametro: sagoma ? 'sagoma_fuori_asse' : 'celle_libere_3d',
          valore: sagoma ? 'FUORI ASSE' : `${celle} celle`,
          azione: res.azione_correttiva_suggerita || 'Bloccare ingresso shuttle e inviare pallet a stazione riallineamento.'
        };
      }
      if (celle < INDUSTRIAL_THRESHOLDS.SMARTSTORE_CELLE_MIN_WARN) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Celle Ad Alta Rotazione in Esaurimento',
          dettaglio: `Rimangono ${celle} celle 3D disponibili nello SmartStore.`,
          parametro: 'celle_libere_3d',
          valore: `${celle} celle`,
          azione: res.azione_correttiva_suggerita || 'Avviare compattazione e riallocazione corsie.'
        };
      }
      break;
    }

    case 7: {
      const fs = Number(res.fattore_sicurezza ?? 2.0);
      const incl = Number(res.micro_inclinazione ?? inputs.micro_inclinazione ?? 0);
      const press = Number(res.pressione_pattini_bar ?? inputs.pressione_pattini_bar ?? 15);
      if (
        fs < INDUSTRIAL_THRESHOLDS.SCAFFALI_FATTORE_SICUREZZA_MIN ||
        incl > INDUSTRIAL_THRESHOLDS.SCAFFALI_INCLINAZIONE_CRIT ||
        press > INDUSTRIAL_THRESHOLDS.SCAFFALI_PRESSIONE_MAX_BAR ||
        textBag.includes('ALLARME') ||
        res.carico_pattini_integri === false
      ) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Deformazione Strutturale Scaffalatura SmartStore',
          dettaglio: res.motivo_allarme || `Fattore sicurezza ${fs}x (min 1.5x) | Pressione ${press} bar | Inclinazione ${incl}°.`,
          parametro: press > INDUSTRIAL_THRESHOLDS.SCAFFALI_PRESSIONE_MAX_BAR ? 'pressione_pattini_bar' : 'fattore_sicurezza',
          valore: press > INDUSTRIAL_THRESHOLDS.SCAFFALI_PRESSIONE_MAX_BAR ? `${press} bar` : `${fs}x`,
          azione: res.azione_correttiva_suggerita || 'Bloccare trasloelevatore corsia per ispezione EN 15635.'
        };
      }
      break;
    }

    case 8: {
      const nodi = Number(res.nodi_prelievo_count ?? inputs.nodi_prelievo_count ?? 4);
      if (nodi > INDUSTRIAL_THRESHOLDS.PICKING_NODI_MAX_WARN) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Missione Picking Multi-Nodo Complessa',
          dettaglio: `${nodi} tappe in singolo ciclo picker (soglia consigliata <= ${INDUSTRIAL_THRESHOLDS.PICKING_NODI_MAX_WARN}).`,
          parametro: 'nodi_prelievo_count',
          valore: `${nodi} nodi`,
          azione: 'Suddividere la lista di prelievo in due sotto-missioni LGV.'
        };
      }
      break;
    }

    case 9: {
      const traffic = Number(res.coefficiente_traffico ?? inputs.coefficiente_traffico ?? 0.45);
      if (traffic >= INDUSTRIAL_THRESHOLDS.QGNN_TRAFFICO_WARN || textBag.includes('ALLERTA') || textBag.includes('RIFIUTATO')) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Congestione Traffico Flotta Navette LGV',
          dettaglio: `Coefficiente traffico al ${Math.round(traffic * 100)}% (soglia ${Math.round(INDUSTRIAL_THRESHOLDS.QGNN_TRAFFICO_WARN * 100)}%).`,
          parametro: 'coefficiente_traffico',
          valore: `${Math.round(traffic * 100)}%`,
          azione: res.azione_correttiva_suggerita || 'Ribilanciare batching e nodi di transito.'
        };
      }
      break;
    }

    case 10: {
      const peso = Number(res.peso_totale_kg ?? inputs.peso_totale_kg ?? 24500);
      const sat = Number(res.saturazione_volumetrica_pct ?? 90);
      if (peso > INDUSTRIAL_THRESHOLDS.CARICO_PESO_CRIT_KG) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Superamento Limite Portata Stradale (44 t)',
          dettaglio: `Peso complessivo ${peso} kg oltre il limite legale di 44.000 kg.`,
          parametro: 'peso_totale_kg',
          valore: `${peso} kg`,
          azione: res.azione_correttiva_suggerita || 'Rimuovere pallet in eccesso prima della partenza.'
        };
      }
      if (textBag.includes('CRITICO') || textBag.includes('ECCEDENZA')) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Eccedenza Volume Cassone Camion',
          dettaglio: res.motivo_allarme || `Capacità volumetrica cassone superata (${res.colli_allocati ?? ''} colli su ${res.volume_cassone_m3 ?? ''} m³).`,
          parametro: 'saturazione_volumetrica_pct',
          valore: `${sat}%`,
          azione: res.azione_correttiva_suggerita || 'Ridurre numero colli o suddividere su secondo bilico.'
        };
      }
      if (peso > INDUSTRIAL_THRESHOLDS.CARICO_PESO_WARN_KG || sat < 65) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: peso > INDUSTRIAL_THRESHOLDS.CARICO_PESO_WARN_KG ? 'Carico Pesante (>28 t)' : 'Saturazione Cassone Sub-Ottimale',
          dettaglio: `Peso: ${peso} kg | Saturazione volumetrica: ${sat}%.`,
          parametro: 'peso_totale_kg',
          valore: `${peso} kg`,
          azione: res.azione_correttiva_suggerita || 'Verificare ripartizione assi.'
        };
      }
      break;
    }

    case 11: {
      if (textBag.includes('ANOMAL') || textBag.includes('ERRORE')) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Verifica Firma Post-Quantum e-CMR Richiesta',
          dettaglio: res.stato_sicurezza || 'Payload e-CMR incompleto.',
          parametro: 'id_spedizione',
          valore: String(res.id_spedizione || 'N/D'),
          azione: res.azione_correttiva_suggerita || 'Controllare dati vettore prima del sigillo.'
        };
      }
      break;
    }

    case 12: {
      if (textBag.includes('CRITICO')) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Sbilanciamento Critico Piazzale / Baie Outbound',
          dettaglio: res.efficienza_piazzale || 'Coda camion elevata rispetto alle baie disponibili.',
          parametro: 'esito_cooperativo',
          valore: String(res.esito_cooperativo || 'CRITICO'),
          azione: res.azione_correttiva_suggerita || 'Aprire baie supplementari.'
        };
      }
      if (textBag.includes('SUB-OTTIMALE')) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Equilibrio Baie Sub-Ottimale (Attesa Vettori)',
          dettaglio: res.efficienza_piazzale || 'Slot piazzale non ancora Pareto-ottimali.',
          parametro: 'esito_cooperativo',
          valore: String(res.esito_cooperativo || 'SUB-OTTIMALE'),
          azione: res.azione_correttiva_suggerita || 'Riallocare finestre di carico.'
        };
      }
      break;
    }

    case 13: {
      const waitMin = Number(res.tempo_medio_attesa_min ?? 0);
      const bufPct = Number(res.saturazione_buffer_pct ?? 0);
      if (waitMin > INDUSTRIAL_THRESHOLDS.BUFFER_TEMPO_ATTESA_CRIT_MIN || bufPct >= 85 || textBag.includes('ROSSO')) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Congestione Yard & Buffer Polmone Critica',
          dettaglio: `Tempo attesa ${waitMin} min | Buffer al ${bufPct}%.`,
          parametro: 'tempo_medio_attesa_min',
          valore: `${waitMin} min`,
          azione: res.azione_correttiva_suggerita || 'Accelerare scarico baie e liberare polmone.'
        };
      }
      if (waitMin > 20 || bufPct >= INDUSTRIAL_THRESHOLDS.BUFFER_PIAzzALE_WARN * 100 || textBag.includes('GIALLO')) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Saturazione Yard & Buffer in Aumento',
          dettaglio: `Tempo attesa ${waitMin} min | Buffer al ${bufPct}%.`,
          parametro: 'tempo_medio_attesa_min',
          valore: `${waitMin} min`,
          azione: res.azione_correttiva_suggerita || 'Monitorare deflusso piazzale e pre-baie.'
        };
      }
      break;
    }

    case 14: {
      const vib = Number(res.vibrazione_cuscinetti_g ?? 0);
      const rpm = Number(res.rpm_tavola_bema ?? 0);
      const hasDynamicRpm = res.rpm_nominale_rif !== undefined && Number(res.rpm_nominale_rif) > 0;
      const isOverspeed = hasDynamicRpm
        ? Boolean(res.overspeed_rilevato)
        : rpm > INDUSTRIAL_THRESHOLDS.BEMA_RPM_WARN;
      if (vib > INDUSTRIAL_THRESHOLDS.BEMA_VIBRAZIONE_CRIT_G || isOverspeed || textBag.includes('ALLARME')) {
        const rpmRefTxt = hasDynamicRpm ? ` (${res.rapporto_regime_pct ?? ''}% di ${res.rpm_nominale_rif} RPM)` : '';
        return {
          livelloAllarme: 'CRITICO',
          titolo: hasDynamicRpm && Number(res.rpm_nominale_rif) > 120
            ? 'Allarme Spettro / Mandrino OEM (QFT)'
            : 'Allarme Spettro / Cuscinetto Bema Silkworm',
          dettaglio: `Vibrazione ${vib} g | Velocità ${rpm} RPM${rpmRefTxt}.`,
          parametro: 'vibrazione_cuscinetti_g',
          valore: `${vib} g (${rpm} RPM)`,
          azione: res.azione_correttiva_suggerita || 'Ridurre regime rotazione e programmare controllo cuscinetti.'
        };
      }
      break;
    }

    case 15: {
      const sforzo = Number(res.sforzo_unitario_mpa ?? 0);
      const tens = Number(res.tensione_newton ?? 0);
      if (sforzo > INDUSTRIAL_THRESHOLDS.BEMA_SFORZO_CRIT_MPA || tens > INDUSTRIAL_THRESHOLDS.BEMA_TENSIONE_CRIT_N || textBag.includes('ALLARME')) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Allarme Rottura Film Estensibile Bema',
          dettaglio: res.motivo_allarme || `Sforzo ${sforzo} MPa | Tensione ${tens} N.`,
          parametro: 'sforzo_unitario_mpa',
          valore: `${sforzo} MPa`,
          azione: res.azione_correttiva_suggerita || 'Ridurre tiro carrello Bema.'
        };
      }
      if (tens > INDUSTRIAL_THRESHOLDS.BEMA_TENSIONE_WARN_N) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Tensione Film Elevata (Pre-Allarme)',
          dettaglio: `Tensione a ${tens} N in avvicinamento al limite di rottura.`,
          parametro: 'tensione_newton',
          valore: `${tens} N`,
          azione: 'Monitorare pre-stiro sul carrello.'
        };
      }
      break;
    }

    case 16: {
      const fl = Number(res.indice_fluidita_flotta_pct ?? 100);
      if (fl < INDUSTRIAL_THRESHOLDS.LGV_FLUIDITA_MIN_CRIT || res.conflitto_rilevato) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Deadlock / Conflitto Incrocio Flotta LGV',
          dettaglio: `Fluidità flotta al ${fl}% con ${res.nodi_critici ?? 0} nodi bloccati.`,
          parametro: 'indice_fluidita_flotta_pct',
          valore: `${fl}%`,
          azione: res.azione_correttiva_suggerita || 'Deviare navette su corsie di by-pass.'
        };
      }
      if (fl < INDUSTRIAL_THRESHOLDS.LGV_FLUIDITA_MIN_WARN || textBag.includes('INTERFERENZA')) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Rallentamento Corridoi Navette LGV',
          dettaglio: `Fluidità flotta al ${fl}% (${res.nodi_critici ?? 0} nodi critici).`,
          parametro: 'indice_fluidita_flotta_pct',
          valore: `${fl}%`,
          azione: res.azione_correttiva_suggerita || 'Ribilanciare priorità incroci.'
        };
      }
      break;
    }

    case 17: {
      const matchEff = Number(res.efficienza_accoppiamento_pct ?? 100);
      const minSoc = Number(res.soc_min_rilevato_pct ?? res.soc_medio_flotta_pct ?? 100);
      const maxTemp = Number(res.temperatura_batterie_c ?? 30);
      const socCrit = Number(res.soglia_soc_crit_pct ?? INDUSTRIAL_THRESHOLDS.LGV_SOC_CRIT_PCT);
      const socWarn = Number(res.soglia_soc_warn_pct ?? INDUSTRIAL_THRESHOLDS.LGV_SOC_WARN_PCT);
      const tempWarn = Number(res.soglia_temp_warn_c ?? INDUSTRIAL_THRESHOLDS.LGV_TEMP_BATTERIA_WARN_C);
      const tempCrit = tempWarn + 10;
      const chemTxt = Array.isArray(res.chimiche_rilevate) && res.chimiche_rilevate.length > 0
        ? ` [${res.chimiche_rilevate.join('/')}]`
        : '';
      if (minSoc < socCrit || maxTemp > tempCrit || matchEff < 55) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: `Batteria Flotta Critica${chemTxt} / Accoppiamento Missioni Bloccato`,
          dettaglio: `SoC minimo ${minSoc}% (soglia ${socCrit}%) | Temp ${maxTemp}°C | Efficienza BMS ${matchEff}%.`,
          parametro: 'soc_medio_flotta_pct',
          valore: `${minSoc}%`,
          azione: res.azione_correttiva_suggerita || 'Inviare immediatamente i veicoli scarichi alla carica rapida.'
        };
      }
      if (minSoc < socWarn || maxTemp > tempWarn || matchEff < 65) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: `Batteria Flotta${chemTxt} Sotto Soglia di Attenzione`,
          dettaglio: `SoC ${minSoc}% (soglia ${socWarn}%) | Temperatura max ${maxTemp}°C (soglia ${tempWarn}°C).`,
          parametro: 'soc_medio_flotta_pct',
          valore: `${minSoc}%`,
          azione: 'Pianificare sosta di ricarica induttiva al termine della missione.'
        };
      }
      break;
    }

    case 18: {
      const pBar = Number(res.pressione_vuoto_bar ?? -0.8);
      const coppia = Number(res.coppia_motori_nm ?? 200);
      const pinze = Number(res.forza_pinze_n ?? inputs.forza_pinze_n ?? 480);
      const hasDynamicTorque = res.coppia_nominale_nm !== undefined && Number(res.coppia_nominale_nm) > 0;
      const torquePct = hasDynamicTorque
        ? Number(res.carico_coppia_pct ?? (coppia / Number(res.coppia_nominale_nm)) * 100)
        : (coppia / INDUSTRIAL_THRESHOLDS.ROBOT_COPPIA_MAX_NM) * 100;
      const torqueOver = hasDynamicTorque ? torquePct > 100.0 : coppia > INDUSTRIAL_THRESHOLDS.ROBOT_COPPIA_MAX_NM;
      if (
        pBar > INDUSTRIAL_THRESHOLDS.ROBOT_VUOTO_MAX_BAR ||
        torqueOver ||
        pinze < INDUSTRIAL_THRESHOLDS.ROBOT_PINZE_MIN_N ||
        textBag.includes('ALLARME') ||
        textBag.includes('ISPEZIONE')
      ) {
        const torqueLabel = hasDynamicTorque
          ? `${coppia} Nm (${torquePct.toFixed(1)}% di ${res.coppia_nominale_nm} Nm)`
          : `${coppia} Nm`;
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Allarme Presa Vuoto / Sovraccarico Robot',
          dettaglio: res.motivo_allarme || `Vuoto: ${pBar} bar | Coppia: ${torqueLabel} | Pinze: ${pinze} N.`,
          parametro: pinze < INDUSTRIAL_THRESHOLDS.ROBOT_PINZE_MIN_N ? 'forza_pinze_n' : (torqueOver ? 'coppia_motori_nm' : 'pressione_vuoto_bar'),
          valore: `${pBar} bar | ${torqueLabel}`,
          azione: res.azione_correttiva_suggerita || 'Verificare circuito ventose, pinze e riduttori assi robot.'
        };
      }
      break;
    }

    case 19: {
      const temp = Number(res.temp_piastre_c ?? 35);
      const kw = Number(res.potenza_erogata_totale_kw ?? 80);
      const critKw = Number(res.soglia_derating_kw ?? res.potenza_contrattuale_kw ?? INDUSTRIAL_THRESHOLDS.MICROGRID_POTENZA_CRIT_KW);
      const warnKw = Number(
        res.soglia_warn_kw ?? (critKw * (INDUSTRIAL_THRESHOLDS.MICROGRID_POTENZA_WARN_KW / INDUSTRIAL_THRESHOLDS.MICROGRID_POTENZA_CRIT_KW))
      );
      if (temp > INDUSTRIAL_THRESHOLDS.MICROGRID_TEMP_CRIT_C || kw > critKw || textBag.includes('ALLARME')) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Sovraccarico Rete / Surriscaldamento Piastre Induttive',
          dettaglio: res.motivo_allarme || `Potenza ${kw} / ${critKw} kW | Temp piastre ${temp}°C.`,
          parametro: 'potenza_erogata_totale_kw',
          valore: `${kw} kW | ${temp}°C`,
          azione: res.azione_correttiva_suggerita || 'Attivare modulazione knapsack e raffreddamento piastre.'
        };
      }
      if (temp > INDUSTRIAL_THRESHOLDS.MICROGRID_TEMP_WARN_C || kw > warnKw) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Picco Assorbimento Fast-Charge / Temp Piastre Elevata',
          dettaglio: res.motivo_allarme || `Potenza ${kw} / ${critKw} kW | Temp piastre ${temp}°C.`,
          parametro: 'temp_piastre_c',
          valore: `${temp}°C | ${kw} kW`,
          azione: res.azione_correttiva_suggerita || 'Modulare potenza stazioni fast-charge.'
        };
      }
      break;
    }

    case 20: {
      if (textBag.includes('SCARTATO') || res.esito_conforme === false) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Pallet Difettoso Scartato all\'Ingresso (Woodpecker)',
          dettaglio: res.motivo_allarme || `Tasso scarto stimato ${res.tasso_scarto_stimato_pct}%.`,
          parametro: 'forza_deformazione_pattini_n',
          valore: `${res.forza_deformazione_pattini_n ?? ''} N | ${res.umidita_legno_pct ?? ''}%`,
          azione: res.azione_correttiva_suggerita || 'Espellere pallet su rulliera scarti.'
        };
      }
      if (Number(res.tasso_scarto_stimato_pct ?? 0) > 6.0) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Incremento Tasso Scarto Pallet Rilevato',
          dettaglio: `Tasso scarto stimato al ${res.tasso_scarto_stimato_pct}%.`,
          parametro: 'tasso_scarto_stimato_pct',
          valore: `${res.tasso_scarto_stimato_pct}%`,
          azione: 'Monitorare lotto pallet in ingresso.'
        };
      }
      break;
    }

    case 21: {
      const aff = Number(res.affidabilita_ricostruzione_barcode_pct ?? 95);
      const tempHead = Number(res.temp_testina_termica_c ?? 54);
      const rawGrado = String(res.grado_qualita_stampa_iso ?? 'CLASSE_A').trim().toUpperCase().replace(/\s+/g, '_');
      const grado = /^(A|B|C|F)$/.test(rawGrado) ? `CLASSE_${rawGrado}` : rawGrado;
      if (grado.includes('_F') || aff < 65) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Scarto Stampa / Barcode Illeggibile Raptor (CLASSE_F)',
          dettaglio: `Affidabilità ${aff}% | Grado ${grado} | Temp testina ${tempHead}°C.`,
          parametro: 'grado_qualita_stampa_iso',
          valore: `${grado} (${aff}%)`,
          azione: res.azione_correttiva_suggerita || 'Fermare linea etichettatura, pulire ottica e sostituire testina/nastro.'
        };
      }
      if (tempHead > INDUSTRIAL_THRESHOLDS.RAPTOR_TEMP_TESTINA_WARN_C && aff >= INDUSTRIAL_THRESHOLDS.RAPTOR_AFFIDABILITA_MIN_PCT && !grado.includes('_C')) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Attenzione Surriscaldamento Testina Termica Raptor',
          dettaglio: `Grado ${grado} | Temp testina termica ${tempHead}°C (soglia ${INDUSTRIAL_THRESHOLDS.RAPTOR_TEMP_TESTINA_WARN_C}°C).`,
          parametro: 'temp_testina_termica_c',
          valore: `${tempHead}°C`,
          azione: 'Verificare raffreddamento testina e calibrare contrasto nastro.'
        };
      }
      if (aff < INDUSTRIAL_THRESHOLDS.RAPTOR_AFFIDABILITA_MIN_PCT || grado.includes('_C') || textBag.includes('ANOMAL')) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Degrado Qualità Stampa / Lettura GS1 Raptor',
          dettaglio: `Affidabilità ${aff}% | Grado ${grado} | Temp testina ${tempHead}°C.`,
          parametro: 'grado_qualita_stampa_iso',
          valore: `${grado} (${aff}%)`,
          azione: res.azione_correttiva_suggerita || 'Pulire ottica scanner e testina termica Raptor.'
        };
      }
      break;
    }

    case 22: {
      const tStat = Number(res.temp_statore_c ?? inputs.temp_statore_c ?? 44.8);
      const errUm = Number(res.errore_inseguimento_um ?? inputs.errore_inseguimento_um ?? 12.0);
      const gapMm = Number(res.gap_levitazione_mm ?? inputs.gap_levitazione_mm ?? 2.5);
      if (
        tStat > INDUSTRIAL_THRESHOLDS.SMART_TRACK_TEMP_CRIT_C ||
        errUm > INDUSTRIAL_THRESHOLDS.SMART_TRACK_ERR_CRIT_UM ||
        gapMm < INDUSTRIAL_THRESHOLDS.SMART_TRACK_GAP_CRIT_MM ||
        textBag.includes('CRITICO')
      ) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Derating / Rischio Collisione Mover Smart Track',
          dettaglio: `Temp statore ${tStat}°C | Errore inseguimento ${errUm} µm | Gap levitazione ${gapMm} mm.`,
          parametro: gapMm < INDUSTRIAL_THRESHOLDS.SMART_TRACK_GAP_CRIT_MM ? 'gap_levitazione_mm' : (errUm > INDUSTRIAL_THRESHOLDS.SMART_TRACK_ERR_CRIT_UM ? 'errore_inseguimento_um' : 'temp_statore_c'),
          valore: `${errUm} µm | ${tStat}°C`,
          azione: res.azione_correttiva_suggerita || 'Ridurre velocità mover e verificare raffreddamento bobine statore.'
        };
      }
      if (
        tStat > INDUSTRIAL_THRESHOLDS.SMART_TRACK_TEMP_WARN_C ||
        errUm > INDUSTRIAL_THRESHOLDS.SMART_TRACK_ERR_WARN_UM ||
        gapMm < INDUSTRIAL_THRESHOLDS.SMART_TRACK_GAP_WARN_MM ||
        textBag.includes('ATTENZIONE')
      ) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Deriva Termica o Inseguimento Mover Smart Track',
          dettaglio: `Temp statore ${tStat}°C | Errore inseguimento ${errUm} µm | Gap levitazione ${gapMm} mm.`,
          parametro: 'errore_inseguimento_um',
          valore: `${errUm} µm | ${tStat}°C`,
          azione: res.azione_correttiva_suggerita || 'Pianificare calibrazione encoder lineari e verifica dissipazione.'
        };
      }
      break;
    }

    case 23: {
      const scarti = Number(res.scarti_pct ?? inputs.scarti_pct ?? 0.15);
      const temp = Number(res.temperatura_processo_c ?? inputs.temperatura_processo_c ?? 58.2);
      const scost = Number(res.scostamento_contorno_um ?? inputs.scostamento_contorno_um ?? 2.1);
      if (
        scarti > INDUSTRIAL_THRESHOLDS.OEM_SCARTI_CRIT_PCT ||
        temp > INDUSTRIAL_THRESHOLDS.OEM_TEMP_CRIT_C ||
        scost > INDUSTRIAL_THRESHOLDS.OEM_SCOSTAMENTO_CRIT_UM ||
        textBag.includes('CRITICO')
      ) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Deriva Qualità / Fuori Tolleranza Processo OEM',
          dettaglio: `Scarti ${scarti}% | Temp processo ${temp}°C | Scostamento contorno ${scost} µm.`,
          parametro: scarti > INDUSTRIAL_THRESHOLDS.OEM_SCARTI_CRIT_PCT ? 'scarti_pct' : (temp > INDUSTRIAL_THRESHOLDS.OEM_TEMP_CRIT_C ? 'temperatura_processo_c' : 'scostamento_contorno_um'),
          valore: `${scarti}% | ${temp}°C`,
          azione: res.azione_correttiva_suggerita || 'Fermare lotto per taratura utensile/pressione e verifica termica OEM.'
        };
      }
      if (
        scarti > INDUSTRIAL_THRESHOLDS.OEM_SCARTI_WARN_PCT ||
        temp > INDUSTRIAL_THRESHOLDS.OEM_TEMP_WARN_C ||
        scost > INDUSTRIAL_THRESHOLDS.OEM_SCOSTAMENTO_WARN_UM ||
        textBag.includes('ATTENZIONE')
      ) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Deriva Termica / Incremento Scarti OEM',
          dettaglio: `Scarti ${scarti}% | Temp processo ${temp}°C | Scostamento contorno ${scost} µm.`,
          parametro: 'scarti_pct',
          valore: `${scarti}% | ${scost} µm`,
          azione: res.azione_correttiva_suggerita || 'Aumentare frequenza campionamento qualità e compensare offset.'
        };
      }
      break;
    }

    case 24: {
      const vib = Number(res.vibrazione_pompa_g ?? inputs.vibrazione_pompa_g ?? 0.28);
      const press = Number(res.pressione_linea_bar ?? inputs.pressione_linea_bar ?? 6.1);
      const temp = Number(res.temperatura_fluido_c ?? inputs.temperatura_fluido_c ?? 18.5);
      const perdita = Number(res.perdita_aria_nl_min ?? inputs.perdita_aria_nl_min ?? 3.4);
      if (
        vib > INDUSTRIAL_THRESHOLDS.FLUIDI_VIB_CRIT_G ||
        press < INDUSTRIAL_THRESHOLDS.FLUIDI_PRESS_CRIT_BAR ||
        temp > INDUSTRIAL_THRESHOLDS.FLUIDI_TEMP_CRIT_C ||
        textBag.includes('CRITICO')
      ) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Rischio Cavitazione / Caduta Pressione Circuito Fluidi',
          dettaglio: `Vibrazione pompa ${vib} g | Pressione ${press} bar | Temp fluido ${temp}°C.`,
          parametro: press < INDUSTRIAL_THRESHOLDS.FLUIDI_PRESS_CRIT_BAR ? 'pressione_linea_bar' : (vib > INDUSTRIAL_THRESHOLDS.FLUIDI_VIB_CRIT_G ? 'vibrazione_pompa_g' : 'temperatura_fluido_c'),
          valore: `${vib} g | ${press} bar`,
          azione: res.azione_correttiva_suggerita || 'Verificare aspirazione pompa, tenute meccaniche e valvole di sicurezza.'
        };
      }
      if (
        vib > INDUSTRIAL_THRESHOLDS.FLUIDI_VIB_WARN_G ||
        perdita > INDUSTRIAL_THRESHOLDS.FLUIDI_PERDITA_ARIA_WARN_NL_MIN ||
        temp > INDUSTRIAL_THRESHOLDS.FLUIDI_TEMP_WARN_C ||
        press < INDUSTRIAL_THRESHOLDS.FLUIDI_PRESS_WARN_BAR ||
        textBag.includes('ATTENZIONE')
      ) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Vibrazione Pompa o Perdite Aria Compressa',
          dettaglio: `Vibrazione ${vib} g | Perdita aria ${perdita} Nl/min | Pressione ${press} bar | Temp ${temp}°C.`,
          parametro: perdita > INDUSTRIAL_THRESHOLDS.FLUIDI_PERDITA_ARIA_WARN_NL_MIN ? 'perdita_aria_nl_min' : 'vibrazione_pompa_g',
          valore: `${perdita} Nl/min | ${vib} g`,
          azione: res.azione_correttiva_suggerita || 'Ispezionare raccordi pneumatici e cuscinetti gruppo pompante.'
        };
      }
      break;
    }

    case 25: {
      const liv = Number(res.livello_serbatoio_pct ?? inputs.livello_serbatoio_pct ?? 74.2);
      const press = Number(res.pressione_processo_bar ?? inputs.pressione_processo_bar ?? 3.15);
      const ph = Number(res.ph_valore ?? inputs.ph_valore ?? 6.85);
      if (
        liv < INDUSTRIAL_THRESHOLDS.STRUMENTI_LIVELLO_MIN_CRIT ||
        liv > INDUSTRIAL_THRESHOLDS.STRUMENTI_LIVELLO_MAX_CRIT ||
        press > INDUSTRIAL_THRESHOLDS.STRUMENTI_PRESS_CRIT_BAR ||
        ph < INDUSTRIAL_THRESHOLDS.STRUMENTI_PH_MIN_CRIT ||
        ph > INDUSTRIAL_THRESHOLDS.STRUMENTI_PH_MAX_CRIT ||
        textBag.includes('CRITICO')
      ) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Limite Critico Serbatoio / pH / Pressione Strumentazione',
          dettaglio: `Livello ${liv}% | Pressione ${press} bar | pH ${ph}.`,
          parametro: (liv < 5 || liv > 97) ? 'livello_serbatoio_pct' : (press > 18 ? 'pressione_processo_bar' : 'ph_valore'),
          valore: `${liv}% | pH ${ph}`,
          azione: res.azione_correttiva_suggerita || 'Attivare interlock valvole e verificare calibrazione sensori campo.'
        };
      }
      if (
        liv < INDUSTRIAL_THRESHOLDS.STRUMENTI_LIVELLO_MIN_WARN ||
        liv > INDUSTRIAL_THRESHOLDS.STRUMENTI_LIVELLO_MAX_WARN ||
        press > INDUSTRIAL_THRESHOLDS.STRUMENTI_PRESS_WARN_BAR ||
        ph < INDUSTRIAL_THRESHOLDS.STRUMENTI_PH_MIN_WARN ||
        ph > INDUSTRIAL_THRESHOLDS.STRUMENTI_PH_MAX_WARN ||
        textBag.includes('ATTENZIONE')
      ) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Deriva Chimico-Fisica o Livello Serbatoio ai Limiti',
          dettaglio: `Livello ${liv}% | Pressione ${press} bar | pH ${ph}.`,
          parametro: 'ph_valore',
          valore: `pH ${ph} | ${liv}%`,
          azione: res.azione_correttiva_suggerita || 'Monitorare bilancio di massa Coriolis e dosaggio reagenti.'
        };
      }
      break;
    }

    case 26: {
      const scan = Number(res.scan_time_ms ?? inputs.scan_time_ms ?? 1.8);
      const cpu = Number(res.cpu_load_pct ?? inputs.cpu_load_pct ?? 42.0);
      const errBus = Number(res.errori_bus ?? inputs.errori_bus ?? 0);
      const temp = Number(res.temp_quadro_o_igbt_c ?? inputs.temp_quadro_o_igbt_c ?? 41.2);
      if (
        scan > INDUSTRIAL_THRESHOLDS.PLC_SCAN_CRIT_MS ||
        cpu > INDUSTRIAL_THRESHOLDS.PLC_CPU_CRIT_PCT ||
        errBus >= INDUSTRIAL_THRESHOLDS.PLC_BUS_ERR_CRIT ||
        temp > INDUSTRIAL_THRESHOLDS.PLC_TEMP_CRIT_C ||
        textBag.includes('CRITICO')
      ) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Sovraccarico PLC / Errori Fieldbus Critici',
          dettaglio: `Scan ${scan} ms | CPU ${cpu}% | Errori bus ${errBus} | Temp quadro ${temp}°C.`,
          parametro: errBus >= INDUSTRIAL_THRESHOLDS.PLC_BUS_ERR_CRIT ? 'errori_bus' : (scan > INDUSTRIAL_THRESHOLDS.PLC_SCAN_CRIT_MS ? 'scan_time_ms' : (cpu > INDUSTRIAL_THRESHOLDS.PLC_CPU_CRIT_PCT ? 'cpu_load_pct' : 'temp_quadro_o_igbt_c')),
          valore: `${scan} ms | ${errBus} err`,
          azione: res.azione_correttiva_suggerita || 'Verificare cablaggio PROFINET/EtherCAT, switch OT e ventilazione quadro.'
        };
      }
      if (
        scan > INDUSTRIAL_THRESHOLDS.PLC_SCAN_WARN_MS ||
        cpu > INDUSTRIAL_THRESHOLDS.PLC_CPU_WARN_PCT ||
        errBus >= INDUSTRIAL_THRESHOLDS.PLC_BUS_ERR_WARN ||
        temp > INDUSTRIAL_THRESHOLDS.PLC_TEMP_WARN_C ||
        textBag.includes('ATTENZIONE')
      ) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Latenza PLC / Temperatura Quadro Elevata',
          dettaglio: `Scan ${scan} ms | CPU ${cpu}% | Errori bus ${errBus} | Temp quadro ${temp}°C.`,
          parametro: 'cpu_load_pct',
          valore: `${cpu}% | ${temp}°C`,
          azione: res.azione_correttiva_suggerita || 'Ottimizzare task ciclici PLC e controllare filtri armadio.'
        };
      }
      break;
    }

    case 27: {
      const oee = Number(res.oee_impianto_pct ?? inputs.oee_impianto_pct ?? 91.2);
      const scarti = Number(res.scarti_pct ?? inputs.scarti_pct ?? 0.45);
      const buf = Number(res.saturazione_buffer ?? inputs.saturazione_buffer ?? 0.58);
      if (
        oee < INDUSTRIAL_THRESHOLDS.CROSSFLOW_OEE_CRIT_PCT ||
        scarti > INDUSTRIAL_THRESHOLDS.CROSSFLOW_SCARTI_CRIT_PCT ||
        buf >= INDUSTRIAL_THRESHOLDS.CROSSFLOW_BUFFER_CRIT ||
        textBag.includes('CRITICO')
      ) {
        return {
          livelloAllarme: 'CRITICO',
          titolo: 'Sbilanciamento Critico End-to-End Impianto',
          dettaglio: res.motivo_allarme || `OEE ${oee}% | Scarti ${scarti}% | Buffer ${Math.round(buf * 100)}%.`,
          parametro: oee < INDUSTRIAL_THRESHOLDS.CROSSFLOW_OEE_CRIT_PCT ? 'oee_impianto_pct' : (buf >= INDUSTRIAL_THRESHOLDS.CROSSFLOW_BUFFER_CRIT ? 'saturazione_buffer' : 'scarti_pct'),
          valore: `OEE ${oee}%`,
          azione: res.azione_correttiva_suggerita || 'Ribilanciare cadenza linee a monte verso magazzini e baie di spedizione.'
        };
      }
      if (
        oee < INDUSTRIAL_THRESHOLDS.CROSSFLOW_OEE_WARN_PCT ||
        scarti > INDUSTRIAL_THRESHOLDS.CROSSFLOW_SCARTI_WARN_PCT ||
        buf >= INDUSTRIAL_THRESHOLDS.CROSSFLOW_BUFFER_WARN ||
        textBag.includes('ATTENZIONE')
      ) {
        return {
          livelloAllarme: 'ATTENZIONE',
          titolo: 'Deriva OEE o Saturazione Buffer Inter-Reparto',
          dettaglio: res.motivo_allarme || `OEE ${oee}% | Scarti ${scarti}% | Buffer ${Math.round(buf * 100)}%.`,
          parametro: 'oee_impianto_pct',
          valore: `OEE ${oee}%`,
          azione: res.azione_correttiva_suggerita || 'Ottimizzare flussi tra produzione OEM, AS/RS e spedizioni.'
        };
      }
      break;
    }
  }

  // Fallback testuale di sicurezza
  if (textBag.includes('CRITICO') || textBag.includes('ALLARME SOVRACCARICO') || textBag.includes('ROTTURA') || textBag.includes('SCARTATO')) {
    return {
      livelloAllarme: 'CRITICO',
      titolo: `Anomalia Critica (${subFunction})`,
      dettaglio: String(res.motivo_allarme || res.indice_rischio_blocco || res.diagnosi_integrita || 'Rilevata condizione critica.'),
      parametro: String(res.metrica_principale_etichetta || 'Stato'),
      valore: String(res.metrica_principale_valore || 'CRITICO'),
      azione: String(res.azione_correttiva_suggerita || 'Intervento operatore richiesto.')
    };
  }

  if (textBag.includes('ATTENZIONE') || textBag.includes('SUB-OTTIMALE') || textBag.includes('ALLERTA')) {
    return {
      livelloAllarme: 'ATTENZIONE',
      titolo: `Attenzione Parametri (${subFunction})`,
      dettaglio: String(res.motivo_allarme || res.livello_rischio || 'Parametri vicini alla soglia di guardia.'),
      parametro: String(res.metrica_principale_etichetta || 'Stato'),
      valore: String(res.metrica_principale_valore || 'ATTENZIONE'),
      azione: String(res.azione_correttiva_suggerita || 'Monitorare andamento sul turno.')
    };
  }

  if (topMachineAlert) {
    const code = String(topMachineAlert.alarm_code || topMachineAlert.operational_state || 'WARN');
    const machId = String(topMachineAlert.machine_instance_id || 'NODO');
    return {
      livelloAllarme: 'ATTENZIONE',
      titolo: `Allerta Macchinario ${machId} (${code})`,
      dettaglio:
        res.motivo_allarme ||
        `${topMachineAlert.machine_name || machId}: ${topMachineAlert.parametro_anomalo} = ${topMachineAlert.valore_rilevato} (${topMachineAlert.soglia_superata}).`,
      parametro: String(topMachineAlert.parametro_anomalo || 'Stato Macchina'),
      valore: String(topMachineAlert.valore_rilevato ?? code),
      azione: String(topMachineAlert.azione_suggerita || 'Monitorare il nodo sul turno corrente.'),
    };
  }

  return {
    livelloAllarme: 'NORMALE',
    titolo: `Processo Regolare (${subFunction})`,
    dettaglio: 'Tutti i parametri quantistici rientrano nelle tolleranze di processo ammesse dal circuito CUDA-Q.',
    parametro: String(res.metrica_principale_etichetta || 'Stato Globale'),
    valore: String(res.metrica_principale_valore || 'A NORMA'),
    azione: String(res.azione_correttiva_suggerita || 'Nessuna azione correttiva richiesta al momento.')
  };
}
