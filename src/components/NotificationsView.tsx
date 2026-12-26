import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Bell,
  AlertTriangle,
  CheckCircle2,
  Info,
  RotateCw,
  Cpu,
  Server,
  ChevronRight,
  Filter,
  Flame,
  Zap,
  Clock,
  Building2,
  Factory,
  ExternalLink,
  Wrench,
  ShieldAlert,
  FileSpreadsheet,
  Activity
} from 'lucide-react';
import {
  PlantNotification,
  AutoScanSummary,
  PlantTelemetryScanner
} from '../services/plantTelemetryScanner';
import {
  clearResolvedMachineAlerts,
  getMachineAlerts,
  MachineAlertEvent,
  updateMachineAlertStatus
} from '../services/machineAlertStore';
import { FactoryTenant, QuantumCalculationMeta } from '../types/quantum';

interface Props {
  summary: AutoScanSummary | null;
  isScanning: boolean;
  onRefreshScan: () => void;
  activeTenant: FactoryTenant;
  tenants?: FactoryTenant[];
  onSelectTenant?: (tenant: FactoryTenant) => void;
  onOpenCircuit: (calc: QuantumCalculationMeta, state?: string) => void;
}

interface ScopedNotification extends PlantNotification {
  stabilimentoId: string;
  stabilimentoNome: string;
  numeroStabilimento?: string | number;
}

export const NotificationsView: React.FC<Props> = ({
  summary,
  isScanning,
  onRefreshScan,
  activeTenant,
  tenants = [],
  onSelectTenant,
  onOpenCircuit: _onOpenCircuit
}) => {
  const companyPlants = useMemo(() => {
    const activeCompany = (activeTenant.azienda || '').trim().toLowerCase();
    if (!activeCompany || tenants.length === 0) return [activeTenant];
    const matched = tenants.filter(
      t => (t.azienda || '').trim().toLowerCase() === activeCompany
    );
    return matched.length > 0 ? matched : [activeTenant];
  }, [tenants, activeTenant]);

  const hasMultiplePlants = companyPlants.length > 1;

  const [plantScope, setPlantScope] = useState<'ALL_COMPANY' | string>(() =>
    hasMultiplePlants ? 'ALL_COMPANY' : activeTenant.id
  );
  const [activeNotifTab, setActiveNotifTab] = useState<'machines' | 'calculations'>('machines');
  const [machineFilterMode, setMachineFilterMode] = useState<'ATTIVI' | 'CRITICI_PLC' | 'TUTTI'>('ATTIVI');
  const [selectedMachineFilter, setSelectedMachineFilter] = useState<string>('ALL');
  const [machineAlertsVersion, setMachineAlertsVersion] = useState(0);

  const [filterLevel, setFilterLevel] = useState<'ALL' | 'ANOMALIES' | 'CRITICO' | 'ATTENZIONE'>('ANOMALIES');
  const [selectedNotif, setSelectedNotif] = useState<ScopedNotification | null>(null);
  const [mobileTab, setMobileTab] = useState<'list' | 'detail'>('list');

  useEffect(() => {
    const onUpdated = () => setMachineAlertsVersion(v => v + 1);
    window.addEventListener('machine-alerts-updated', onUpdated);
    return () => window.removeEventListener('machine-alerts-updated', onUpdated);
  }, []);

  const [summariesByPlant, setSummariesByPlant] = useState<Record<string, AutoScanSummary>>(() => {
    const init: Record<string, AutoScanSummary> = {};
    if (summary && summary.stabilimentoId) {
      init[summary.stabilimentoId] = summary;
    }
    return init;
  });
  const [isScanningAll, setIsScanningAll] = useState(false);

  // Sync incoming single-plant summary into cache
  useEffect(() => {
    if (summary && summary.stabilimentoId) {
      setSummariesByPlant(prev => ({ ...prev, [summary.stabilimentoId]: summary }));
    }
  }, [summary]);

  // Reset scope sensibly when switching company
  useEffect(() => {
    setPlantScope(prev => {
      if (hasMultiplePlants && prev === 'ALL_COMPANY') return 'ALL_COMPANY';
      if (companyPlants.some(p => p.id === prev)) return prev;
      return hasMultiplePlants ? 'ALL_COMPANY' : activeTenant.id;
    });
  }, [activeTenant.azienda, activeTenant.id, hasMultiplePlants, companyPlants]);

  // Hydrate stored summaries for all company plants
  useEffect(() => {
    setSummariesByPlant(prev => {
      let changed = false;
      const next = { ...prev };
      for (const plant of companyPlants) {
        if (!next[plant.id]) {
          const stored = PlantTelemetryScanner.getStoredSummary(plant.id);
          if (stored) {
            next[plant.id] = stored;
            changed = true;
          }
        }
      }
      return changed ? next : prev;
    });
  }, [companyPlants]);

  const scanCompanyPlants = useCallback(async (targets: FactoryTenant[]) => {
    if (targets.length === 0) return;
    setIsScanningAll(true);
    try {
      const results = await Promise.all(
        targets.map(async plant => {
          const res = await PlantTelemetryScanner.scanPlantAndRun21Calculations(
            plant,
            'GATEWAY_AUTOSCAN'
          );
          return [plant.id, res] as const;
        })
      );
      setSummariesByPlant(prev => {
        const next = { ...prev };
        for (const [id, res] of results) {
          next[id] = res;
        }
        return next;
      });
    } catch (err) {
      console.error('Multi-plant notifications scan error:', err);
    } finally {
      setIsScanningAll(false);
    }
  }, []);

  // Automatically scan any sibling plants that don't have fresh data yet when in multi-plant view
  useEffect(() => {
    if (!hasMultiplePlants || plantScope !== 'ALL_COMPANY') return;
    const missing = companyPlants.filter(p => !summariesByPlant[p.id]);
    if (missing.length > 0) {
      void scanCompanyPlants(missing);
    }
  }, [hasMultiplePlants, plantScope, companyPlants, summariesByPlant, scanCompanyPlants]);

  const targetPlants = useMemo(() => {
    if (plantScope === 'ALL_COMPANY' && hasMultiplePlants) return companyPlants;
    const found = companyPlants.find(p => p.id === plantScope);
    return found ? [found] : [activeTenant];
  }, [plantScope, hasMultiplePlants, companyPlants, activeTenant]);

  const aggregated = useMemo(() => {
    let calcoliEseguiti = 0;
    let totalCalcoliCap = 0;
    let anomalieTrovate = 0;
    let criticiCount = 0;
    let attenzioneCount = 0;
    let nonApplicabiliCount = 0;
    let latestTimestamp = summary?.timestamp || '';
    const allNotifs: ScopedNotification[] = [];

    for (const plant of targetPlants) {
      const plantSummary =
        summariesByPlant[plant.id] ||
        (summary?.stabilimentoId === plant.id ? summary : null);
      if (!plantSummary) continue;

      calcoliEseguiti += plantSummary.calcoliEseguiti;
      totalCalcoliCap += 27;
      anomalieTrovate += plantSummary.anomalieTrovate;
      criticiCount += plantSummary.criticiCount;
      attenzioneCount += plantSummary.attenzioneCount;
      nonApplicabiliCount += plantSummary.nonApplicabiliCount || 0;
      if (plantSummary.timestamp) latestTimestamp = plantSummary.timestamp;

      for (const n of plantSummary.notifiche || []) {
        allNotifs.push({
          ...n,
          id: `${plant.id}__${n.id}`,
          stabilimentoId: plant.id,
          stabilimentoNome: plant.nome,
          numeroStabilimento: plant.numeroStabilimento
        });
      }
    }

    // Sort: CRITICO first, then ATTENZIONE, then NORMALE, then NON_APPLICABILE
    const rank = (lvl: PlantNotification['livelloAllarme']) => {
      if (lvl === 'CRITICO') return 0;
      if (lvl === 'ATTENZIONE') return 1;
      if (lvl === 'NORMALE') return 2;
      return 3;
    };
    allNotifs.sort((a, b) => rank(a.livelloAllarme) - rank(b.livelloAllarme) || a.calcoloId - b.calcoloId);

    return {
      calcoliEseguiti,
      totalCalcoliCap: totalCalcoliCap || targetPlants.length * 27,
      anomalieTrovate,
      criticiCount,
      attenzioneCount,
      nonApplicabiliCount,
      timestamp: latestTimestamp || '—',
      notifiche: allNotifs
    };
  }, [targetPlants, summariesByPlant, summary]);

  const filteredNotifs = aggregated.notifiche.filter(n => {
    if (filterLevel === 'ALL') return true;
    if (filterLevel === 'ANOMALIES') return n.livelloAllarme === 'CRITICO' || n.livelloAllarme === 'ATTENZIONE';
    if (filterLevel === 'CRITICO') return n.livelloAllarme === 'CRITICO';
    if (filterLevel === 'ATTENZIONE') return n.livelloAllarme === 'ATTENZIONE';
    return true;
  });

  // Scoped per-machine alerts (Tab 1)
  const scopedMachineAlerts = useMemo(() => {
    const list: Array<MachineAlertEvent & { stabilimentoId: string; stabilimentoNome: string }> = [];
    for (const plant of targetPlants) {
      const items = getMachineAlerts(plant.id);
      for (const item of items) {
        list.push({
          ...item,
          stabilimentoId: plant.id,
          stabilimentoNome: plant.nome,
        });
      }
    }
    const statusWeight = (s: MachineAlertEvent['stato_gestione']) =>
      s === 'ATTIVO' ? 3 : s === 'PRESO_IN_CARICO' ? 2 : 1;
    const sevWeight = (s: MachineAlertEvent['severity']) => (s === 'CRITICAL' ? 2 : 1);
    list.sort((a, b) => {
      const sw = statusWeight(b.stato_gestione) - statusWeight(a.stato_gestione);
      if (sw !== 0) return sw;
      const sv = sevWeight(b.severity) - sevWeight(a.severity);
      if (sv !== 0) return sv;
      return (Date.parse(b.ultimo_rilevamento_iso || b.timestampIso) || 0) - (Date.parse(a.ultimo_rilevamento_iso || a.timestampIso) || 0);
    });
    return list;
  }, [targetPlants, machineAlertsVersion]);

  const activeMachineAlertsCount = useMemo(
    () => scopedMachineAlerts.filter(a => a.stato_gestione !== 'RISOLTO').length,
    [scopedMachineAlerts]
  );
  const criticalMachineAlertsCount = useMemo(
    () => scopedMachineAlerts.filter(a => a.stato_gestione !== 'RISOLTO' && a.severity === 'CRITICAL').length,
    [scopedMachineAlerts]
  );

  const availableMachineOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of scopedMachineAlerts) {
      map.set(a.machine_instance_id, a.machine_name || a.machine_instance_id);
    }
    return Array.from(map.entries());
  }, [scopedMachineAlerts]);

  const filteredMachineAlerts = useMemo(() => {
    return scopedMachineAlerts.filter(a => {
      if (selectedMachineFilter !== 'ALL' && a.machine_instance_id !== selectedMachineFilter) {
        return false;
      }
      if (machineFilterMode === 'ATTIVI') {
        return a.stato_gestione !== 'RISOLTO';
      }
      if (machineFilterMode === 'CRITICI_PLC') {
        return a.stato_gestione !== 'RISOLTO' && a.severity === 'CRITICAL';
      }
      return true;
    });
  }, [scopedMachineAlerts, selectedMachineFilter, machineFilterMode]);

  const handleUpdateAlertStatus = (
    plantId: string,
    alertId: string,
    newStatus: MachineAlertEvent['stato_gestione']
  ) => {
    updateMachineAlertStatus(plantId, alertId, newStatus);
    setMachineAlertsVersion(v => v + 1);
    onRefreshScan();
  };

  const handleClearResolved = () => {
    for (const plant of targetPlants) {
      clearResolvedMachineAlerts(plant.id);
    }
    setMachineAlertsVersion(v => v + 1);
  };

  const handleManualRefresh = () => {
    if (hasMultiplePlants && plantScope === 'ALL_COMPANY') {
      void scanCompanyPlants(companyPlants);
    } else if (targetPlants[0] && targetPlants[0].id !== activeTenant.id) {
      void scanCompanyPlants([targetPlants[0]]);
    } else {
      onRefreshScan();
    }
  };

  const currentlyScanning = isScanning || isScanningAll;
  const scopeLabel =
    hasMultiplePlants && plantScope === 'ALL_COMPANY'
      ? `${activeTenant.azienda || activeTenant.nome} — Tutti gli stabilimenti (${companyPlants.length})`
      : targetPlants[0]?.nome || activeTenant.nome;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 sm:gap-3 py-1 overflow-y-auto md:overflow-hidden">
      {/* Top Banner Status Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 sm:p-4 shadow-lg shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Bell className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-white font-mono flex items-center gap-1.5">
                  Centro Notifiche & Diagnostica Real-Time 27 Calcoli
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                  {scopeLabel}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                {hasMultiplePlants
                  ? `Monitoraggio unificato dei ${companyPlants.length} stabilimenti di ${activeTenant.azienda} su tutti i 27 circuiti quantistici.`
                  : 'Download automatico della telemetria dei nodi industriali ed elaborazione simultanea di tutti i 27 circuiti quantistici.'}
              </p>
            </div>
          </div>

          {/* Right Status & Refresh */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={currentlyScanning}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600/30 border border-slate-700 hover:border-cyan-500/40 text-xs font-mono text-cyan-300 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Aggiorna la scansione degli stabilimenti selezionati"
            >
              <RotateCw className={`w-3.5 h-3.5 ${currentlyScanning ? 'animate-spin' : ''}`} />
              <span>Aggiorna</span>
            </button>
            <div className="px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 text-xs font-mono text-slate-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Sync Nodi Live</span>
            </div>
          </div>
        </div>

        {/* Multi-Plant Selector Bar (visible when company has > 1 plant) */}
        {hasMultiplePlants && (
          <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="text-slate-400 flex items-center gap-1.5 mr-1">
              <Building2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Stabilimenti {activeTenant.azienda}:</span>
            </span>

            <button
              type="button"
              onClick={() => {
                setPlantScope('ALL_COMPANY');
                setSelectedNotif(null);
              }}
              className={`px-2.5 py-1 rounded-lg border font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                plantScope === 'ALL_COMPANY'
                  ? 'bg-cyan-600/30 border-cyan-400 text-white shadow-sm'
                  : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <span>Tutti ({companyPlants.length})</span>
            </button>

            {companyPlants.map(plant => {
              const pSum = summariesByPlant[plant.id];
              const pAnom = pSum?.anomalieTrovate || 0;
              const pCrit = pSum?.criticiCount || 0;
              const isSelected = plantScope === plant.id;
              const shortName = plant.nome.includes(' - ')
                ? plant.nome.split(' - ').slice(1).join(' - ')
                : plant.nome;
              return (
                <button
                  key={plant.id}
                  type="button"
                  onClick={() => {
                    setPlantScope(plant.id);
                    setSelectedNotif(null);
                    if (!summariesByPlant[plant.id]) {
                      void scanCompanyPlants([plant]);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-cyan-600/30 border-cyan-400 text-white font-bold shadow-sm'
                      : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                  title={plant.nome}
                >
                  <Factory className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate max-w-[180px]">{shortName}</span>
                  {pSum && (
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                        pCrit > 0
                          ? 'bg-rose-500/25 text-rose-300 border border-rose-500/40'
                          : pAnom > 0
                            ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {pAnom}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Metric Counter Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3 pt-3 border-t border-slate-800/80">
          <div className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-slate-400 uppercase block">Calcoli Eseguiti</span>
              <span className="text-sm font-bold text-white font-mono">
                {aggregated.calcoliEseguiti} / {aggregated.totalCalcoliCap}
                {aggregated.nonApplicabiliCount > 0 && (
                  <span className="text-[10px] text-slate-400 font-normal ml-1.5">
                    ({aggregated.nonApplicabiliCount} n/a)
                  </span>
                )}
              </span>
            </div>
            <Cpu className="w-4 h-4 text-cyan-400" />
          </div>

          <div className="bg-rose-950/20 p-2.5 rounded-lg border border-rose-500/30 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-rose-300 uppercase block">Critici (Fuori Linea)</span>
              <span className="text-sm font-bold text-rose-400 font-mono">{aggregated.criticiCount}</span>
            </div>
            <Flame className="w-4 h-4 text-rose-400" />
          </div>

          <div className="bg-amber-950/20 p-2.5 rounded-lg border border-amber-500/30 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-amber-300 uppercase block">Attenzione Linea</span>
              <span className="text-sm font-bold text-amber-400 font-mono">{aggregated.attenzioneCount}</span>
            </div>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>

          <div className="bg-emerald-950/20 p-2.5 rounded-lg border border-emerald-500/30 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-emerald-300 uppercase block">Ultimo Download Nodi</span>
              <span className="text-xs font-bold text-emerald-400 font-mono flex items-center gap-1">
                <Clock className="w-3 h-3" /> {aggregated.timestamp}
              </span>
            </div>
            <Server className="w-4 h-4 text-emerald-400" />
          </div>
        </div>

        {/* Two-level Notification Center Tabs */}
        <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => setActiveNotifTab('machines')}
            className={`px-3.5 py-2 rounded-lg border font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeNotifTab === 'machines'
                ? 'bg-rose-600/25 border-rose-400/70 text-rose-100 shadow-sm'
                : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <span>Allarmi Macchine & PLC (Singolo Nodo)</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeMachineAlertsCount > 0
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {activeMachineAlertsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveNotifTab('calculations')}
            className={`px-3.5 py-2 rounded-lg border font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeNotifTab === 'calculations'
                ? 'bg-amber-500/20 border-amber-400/70 text-amber-100 shadow-sm'
                : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <Cpu className="w-4 h-4 text-amber-400" />
            <span>Allerte Moduli Quantistici (#1–#27)</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                aggregated.anomalieTrovate > 0
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {aggregated.anomalieTrovate}
            </span>
          </button>
        </div>
      </div>

      {activeNotifTab === 'machines' ? (
        <div className="flex-1 min-h-0 flex flex-col bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
          {/* Machine Alerts Filter Bar */}
          <div className="p-3 border-b border-slate-800 bg-slate-950/70 flex flex-wrap items-center justify-between gap-2.5 text-xs font-mono shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />
              {[
                { key: 'ATTIVI' as const, label: `Attivi (${activeMachineAlertsCount})` },
                { key: 'CRITICI_PLC' as const, label: `Critici PLC (${criticalMachineAlertsCount})` },
                { key: 'TUTTI' as const, label: `Tutti (${scopedMachineAlerts.length})` },
              ].map(btn => (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setMachineFilterMode(btn.key)}
                  className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition-all ${
                    machineFilterMode === btn.key
                      ? btn.key === 'CRITICI_PLC'
                        ? 'bg-rose-600/30 border-rose-400 text-rose-100'
                        : 'bg-cyan-600/30 border-cyan-400 text-cyan-100'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedMachineFilter}
                onChange={e => setSelectedMachineFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-400"
              >
                <option value="ALL">Tutte le macchine</option>
                {availableMachineOptions.map(([id, name]) => (
                  <option key={id} value={id}>
                    {id} — {name.slice(0, 32)}
                  </option>
                ))}
              </select>

              {scopedMachineAlerts.some(a => a.stato_gestione === 'RISOLTO') && (
                <button
                  type="button"
                  onClick={handleClearResolved}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[11px] font-bold cursor-pointer"
                >
                  Pulisci risolti
                </button>
              )}
            </div>
          </div>

          {/* Machine Alerts List */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
            {filteredMachineAlerts.length === 0 ? (
              <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center p-6 font-mono text-slate-400">
                <CheckCircle2 className="w-10 h-10 text-emerald-500/70 mb-2" />
                <p className="text-sm font-bold text-slate-200">
                  Nessun allarme macchina attivo in questo filtro
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-md">
                  Gli allarmi da demone locale 5s/20m e da caricamento manuale CSV (stati PLC FAULT/ERROR, codici allarme o parametri fuori soglia) appariranno qui automaticamente.
                </p>
              </div>
            ) : (
              filteredMachineAlerts.map(alert => {
                const isCrit = alert.severity === 'CRITICAL';
                const isResolved = alert.stato_gestione === 'RISOLTO';
                const isAck = alert.stato_gestione === 'PRESO_IN_CARICO';
                return (
                  <div
                    key={`${alert.stabilimentoId}_${alert.id}`}
                    className={`rounded-xl border p-3.5 transition-all ${
                      isResolved
                        ? 'bg-slate-950/50 border-slate-800/80 opacity-65'
                        : isCrit
                          ? 'bg-rose-950/20 border-rose-500/40'
                          : 'bg-amber-950/15 border-amber-500/35'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 font-mono">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              isCrit
                                ? 'bg-rose-600/30 border-rose-400/60 text-rose-200'
                                : 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                            }`}
                          >
                            {isCrit ? 'CRITICO PLC' : 'WARNING'}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 border border-slate-700 text-cyan-300">
                            {alert.machine_instance_id}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-950 border border-slate-700 text-slate-300">
                            {alert.template_code}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border flex items-center gap-1 ${
                              alert.sorgente === 'DEMONE_5S'
                                ? 'bg-indigo-500/20 border-indigo-400/40 text-indigo-200'
                                : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                            }`}
                          >
                            {alert.sorgente === 'DEMONE_5S' ? (
                              <Activity className="w-3 h-3" />
                            ) : (
                              <FileSpreadsheet className="w-3 h-3" />
                            )}
                            <span>{alert.sorgente === 'DEMONE_5S' ? 'Demone 5s' : 'CSV Manuale'}</span>
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 border border-slate-700 text-slate-300">
                            Occorrenze: {alert.occorrenze}
                          </span>
                          {hasMultiplePlants && (
                            <span className="text-[10px] text-slate-400">
                              • {alert.stabilimentoNome.includes(' - ') ? alert.stabilimentoNome.split(' - ').slice(1).join(' - ') : alert.stabilimentoNome}
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-bold text-white mt-1.5 font-mono flex flex-wrap items-center gap-2">
                          <span>{alert.machine_name}</span>
                          <span className="text-xs px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            Codice: {alert.alarm_code}
                          </span>
                          <span className="text-[11px] font-normal text-slate-400">
                            Stato: <strong className="text-slate-200">{alert.operational_state}</strong>
                          </span>
                        </h3>

                        <p className="text-xs text-slate-300 mt-1">{alert.alarm_description}</p>

                        <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono">
                          <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5">
                            <span className="text-slate-500 block text-[10px]">Parametro fuori soglia</span>
                            <span className="text-cyan-300 font-bold">{alert.parametro_anomalo}</span>
                          </div>
                          <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5">
                            <span className="text-slate-500 block text-[10px]">Valore / Soglia</span>
                            <span className={`font-bold ${isCrit ? 'text-rose-300' : 'text-amber-300'}`}>
                              {alert.valore_rilevato}
                            </span>{' '}
                            <span className="text-slate-400">({alert.soglia_superata})</span>
                          </div>
                          <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1.5">
                            <span className="text-slate-500 block text-[10px]">Primo / Ultimo rilevamento</span>
                            <span className="text-slate-200">
                              {alert.timestamp} → {alert.ultimo_rilevamento}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 text-[11px] text-cyan-200/90 bg-cyan-950/20 border border-cyan-500/20 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                          <Wrench className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                          <span>{alert.azione_suggerita}</span>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end gap-1.5 shrink-0 font-mono">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            isResolved
                              ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                              : isAck
                                ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                                : 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                          }`}
                        >
                          {alert.stato_gestione.replace(/_/g, ' ')}
                        </span>

                        {!isResolved && !isAck && (
                          <button
                            type="button"
                            onClick={() => handleUpdateAlertStatus(alert.stabilimentoId, alert.id, 'PRESO_IN_CARICO')}
                            className="px-2.5 py-1.5 rounded-lg bg-cyan-600/25 hover:bg-cyan-600/40 border border-cyan-400/50 text-cyan-100 text-[11px] font-bold cursor-pointer transition-colors"
                          >
                            Prendi in carico
                          </button>
                        )}
                        {!isResolved && (
                          <button
                            type="button"
                            onClick={() => handleUpdateAlertStatus(alert.stabilimentoId, alert.id, 'RISOLTO')}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/50 text-emerald-100 text-[11px] font-bold cursor-pointer transition-colors"
                          >
                            Segna risolto
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Tab Switcher (<md screens) */}
          <div className="md:hidden flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab('list')}
          className={`flex-1 py-2 px-3 rounded-lg font-bold transition-all text-center min-h-[40px] flex items-center justify-center gap-1.5 cursor-pointer ${
            mobileTab === 'list'
              ? 'bg-cyan-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <span>Elenco Log</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-900 border border-slate-700">
            {filteredNotifs.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('detail')}
          className={`flex-1 py-2 px-3 rounded-lg font-bold transition-all text-center min-h-[40px] flex items-center justify-center gap-1.5 cursor-pointer ${
            mobileTab === 'detail'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <span>Dettaglio & Risoluzione</span>
          {selectedNotif && (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          )}
        </button>
      </div>

      {/* Main Notification Area: Filters + Split List & Detail */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-3">
        {/* Left Column: Notification Feed */}
        <div className={`w-full md:w-7/12 flex-col bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden ${mobileTab === 'list' ? 'flex' : 'hidden md:flex'}`}>
          {/* Filter Bar */}
          <div className="px-3 py-2 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar touch-pan-x flex-nowrap">
            <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400">
              <Filter className="w-3.5 h-3.5 text-cyan-400" />
              <span>Filtra Log:</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setFilterLevel('ANOMALIES')}
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                  filterLevel === 'ANOMALIES'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Solo Anomalie ({aggregated.anomalieTrovate})
              </button>
              <button
                type="button"
                onClick={() => setFilterLevel('CRITICO')}
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                  filterLevel === 'CRITICO'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Critici ({aggregated.criticiCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterLevel('ALL')}
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                  filterLevel === 'ALL'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Tutti ({aggregated.notifiche.length})
              </button>
            </div>
          </div>

          {/* List Feed */}
          <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
            {currentlyScanning && aggregated.notifiche.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-slate-400 gap-3">
                <RotateCw className="w-8 h-8 text-cyan-400 animate-spin" />
                <div className="text-center font-mono">
                  <p className="text-sm font-semibold text-white">Download telemetria gateway ({targetPlants.length} stabilimenti)...</p>
                  <p className="text-xs text-slate-400">Esecuzione dei 27 circuiti quantistici su NVIDIA CUDA-Q...</p>
                </div>
              </div>
            ) : filteredNotifs.length === 0 ? (
              <div className="p-8 text-center text-slate-400 font-mono">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2 opacity-80" />
                <p className="text-sm font-semibold text-white">Nessuna anomalia riscontrata per questo filtro.</p>
                <p className="text-xs text-slate-500 mt-1">Tutti i nodi telemetrici selezionati rientrano nei parametri operativi normali.</p>
              </div>
            ) : (
              filteredNotifs.map((notif) => {
                const isSelected = selectedNotif?.id === notif.id;
                const isCritico = notif.livelloAllarme === 'CRITICO';
                const isAttenzione = notif.livelloAllarme === 'ATTENZIONE';
                const isNonApplicabile = notif.livelloAllarme === 'NON_APPLICABILE';
                const shortPlantName = notif.stabilimentoNome.includes(' - ')
                  ? notif.stabilimentoNome.split(' - ').slice(1).join(' - ')
                  : notif.stabilimentoNome;

                return (
                  <div
                    key={notif.id}
                    onClick={() => {
                      setSelectedNotif(notif);
                      setMobileTab('detail');
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer text-left ${
                      isSelected
                        ? 'bg-slate-800/90 border-cyan-400 shadow-md ring-1 ring-cyan-500/30'
                        : isCritico
                        ? 'bg-rose-950/15 border-rose-500/40 hover:bg-rose-950/25 hover:border-rose-400'
                        : isAttenzione
                        ? 'bg-amber-950/15 border-amber-500/40 hover:bg-amber-950/25 hover:border-amber-400'
                        : isNonApplicabile
                        ? 'bg-slate-900/40 border-slate-800 hover:bg-slate-900/70 hover:border-slate-700 opacity-80'
                        : 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-900/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {isCritico ? (
                          <span className="p-1 rounded bg-rose-500/20 text-rose-400 border border-rose-500/40 shrink-0">
                            <Flame className="w-3.5 h-3.5" />
                          </span>
                        ) : isAttenzione ? (
                          <span className="p-1 rounded bg-amber-500/20 text-amber-400 border border-amber-500/40 shrink-0">
                            <AlertTriangle className="w-3.5 h-3.5" />
                          </span>
                        ) : isNonApplicabile ? (
                          <span className="p-1 rounded bg-slate-800/70 text-slate-400 border border-slate-700 shrink-0">
                            <Info className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <span className="p-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </span>
                        )}

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {hasMultiplePlants && (
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-500/40">
                                {shortPlantName}
                              </span>
                            )}
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                              CALCOLO [{notif.calcoloId}]
                            </span>
                            <span className="text-[10px] font-mono text-cyan-400 font-semibold truncate">
                              {notif.moduloTecnico} ➔ {notif.sottoFunzione}
                            </span>
                          </div>
                          <h4 className="text-xs font-semibold text-slate-100 mt-0.5">
                            {notif.titoloProblematica}
                          </h4>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase border ${
                          isCritico
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : isAttenzione
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : isNonApplicabile
                            ? 'bg-slate-800/70 text-slate-400 border-slate-700'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        }`}>
                          {isNonApplicabile ? 'NON APPLICABILE' : notif.livelloAllarme}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 block mt-1">
                          {notif.timestamp}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 font-sans mt-2 line-clamp-2">
                      {notif.dettaglioProblematica}
                    </p>

                    {/* Parameter snippet */}
                    <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] font-mono">
                      <span className="text-slate-400">
                        {isNonApplicabile ? (
                          <>Stato modulo: <code className="text-slate-300 font-bold">famiglia_assente</code></>
                        ) : (
                          <>Parametro fuori linea: <code className="text-amber-300 font-bold">{notif.parametroCritico}</code> = <strong className="text-white">{notif.valoreRilevato}</strong></>
                        )}
                      </span>
                      <span className="text-cyan-400 flex items-center gap-1 hover:underline">
                        Dettagli <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Detailed Diagnostic & Resolution */}
        <div className={`w-full md:w-5/12 flex-col bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden p-3.5 ${mobileTab === 'detail' ? 'flex' : 'hidden md:flex'}`}>
          {/* Back button visible only on mobile */}
          <button
            type="button"
            onClick={() => setMobileTab('list')}
            className="md:hidden text-cyan-400 text-xs font-mono mb-2.5 flex items-center gap-1.5 hover:underline cursor-pointer bg-slate-950/80 px-2.5 py-1.5 rounded-lg border border-slate-800 w-fit"
          >
            <span>← Torna all'Elenco Log</span>
          </button>

          {selectedNotif ? (
            <div className="flex-1 flex flex-col justify-between overflow-y-auto space-y-3">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                      selectedNotif.livelloAllarme === 'CRITICO'
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : selectedNotif.livelloAllarme === 'ATTENZIONE'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : selectedNotif.livelloAllarme === 'NON_APPLICABILE'
                        ? 'bg-slate-800/70 text-slate-400 border-slate-700'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    }`}>
                      {selectedNotif.livelloAllarme === 'NON_APPLICABILE' ? 'NON APPLICABILE' : selectedNotif.livelloAllarme}
                    </span>
                    <span className="text-xs font-mono text-cyan-400 font-bold">
                      Calcolo [{selectedNotif.calcoloId}] - {selectedNotif.calcoloNome}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">
                    {selectedNotif.timestamp}
                  </span>
                </div>

                {/* Plant origin badge + quick switch */}
                <div className="mt-2.5 p-2.5 rounded-lg bg-indigo-950/30 border border-indigo-500/30 flex items-center justify-between gap-2 text-xs font-mono">
                  <span className="flex items-center gap-1.5 text-indigo-200 min-w-0">
                    <Factory className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span className="truncate font-bold">{selectedNotif.stabilimentoNome}</span>
                  </span>
                  {onSelectTenant && selectedNotif.stabilimentoId !== activeTenant.id && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = companyPlants.find(p => p.id === selectedNotif.stabilimentoId);
                        if (target) onSelectTenant(target);
                      }}
                      className="px-2 py-1 rounded bg-indigo-600/40 hover:bg-indigo-600/60 text-white border border-indigo-400/40 text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <span>Apri stabilimento</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="mt-3">
                  <h3 className="text-sm font-bold text-white font-mono">
                    {selectedNotif.titoloProblematica}
                  </h3>
                  <p className="text-xs text-slate-300 font-sans mt-1.5 leading-relaxed bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                    {selectedNotif.dettaglioProblematica}
                  </p>
                </div>

                {/* Directive & Immediate Action */}
                <div className="mt-3 p-3 rounded-lg bg-amber-950/25 border border-amber-500/40 text-xs">
                  <span className="text-[10px] font-mono uppercase font-bold text-amber-300 block mb-1 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    Direttiva Operativa Immediata SM.I.LE80:
                  </span>
                  <p className="text-amber-100 font-medium font-sans">
                    {selectedNotif.azioneImmediata}
                  </p>
                </div>

                {/* Input Telemetry Parameters read from plant */}
                <div className="mt-3">
                  <span className="text-[10px] font-mono uppercase font-bold text-slate-400 block mb-1.5">
                    Dati Telemetrici Ricevuti da Impianto:
                  </span>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-xs text-slate-300 space-y-1">
                    {Object.entries(selectedNotif.inputsUtilizzati).map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between border-b border-slate-800/60 pb-0.5">
                        <span className="text-slate-400">{k}:</span>
                        <span className="text-cyan-300 font-semibold">{JSON.stringify(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-500 font-mono">
              <Info className="w-10 h-10 text-slate-600 mb-2" />
              <p className="text-xs font-semibold text-slate-400">Seleziona una notifica dall'elenco a sinistra</p>
              <p className="text-[11px] text-slate-500 mt-1">
                Visualizzerai la causa scatenante dell'anomalia, lo stabilimento interessato, i valori telemetrici e la direttiva automatica per i PLC.
              </p>
            </div>
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
};
