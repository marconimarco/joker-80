import React, { useState, useMemo, useEffect } from 'react';
import { 
  Activity, 
  TrendingUp, 
  Calendar, 
  Clock, 
  Cpu, 
  Building2, 
  Factory, 
  Sliders, 
  CheckCircle2, 
  AlertTriangle, 
  AlertOctagon, 
  FileText, 
  Radio, 
  ChevronDown, 
  ArrowUpRight, 
  ArrowDownRight,
  Filter,
  Layers,
  Sparkles,
  Download,
  Database,
  Trash2,
  Archive,
  ShieldCheck
} from 'lucide-react';
import { FactoryTenant, QuantumCalculationMeta, UserAccount } from '../types/quantum';
import { PlantTelemetryHistoryService, PlantTelemetryRecord } from '../services/plantTelemetryHistory';
import { PLANT_MACHINERY_NODES } from '../data/plantNodeCalculations';
import { QUANTUM_CALCULATIONS } from '../data/calculationsMeta';
import { finiteOr } from '../utils/inputParser';
import {
  downloadPlantFinalReportCsv,
  downloadPlantFinalReportTxt,
  PlantFinalReportOptions,
} from '../utils/plantTrendReportExporter';

interface Props {
  activeTenant: FactoryTenant;
  currentUser: UserAccount;
  tenants: FactoryTenant[];
  onSelectTenant?: (tenant: FactoryTenant) => void;
  calculations?: QuantumCalculationMeta[];
  results?: Record<number, any>;
  formInputs?: Record<number, Record<string, any>>;
}

export const PlantTelemetryTrendCharts: React.FC<Props> = ({
  activeTenant,
  currentUser,
  tenants,
  onSelectTenant,
  calculations = QUANTUM_CALCULATIONS,
  results = {},
  formInputs = {},
}) => {
  const isAdmin = currentUser.ruolo === 'Amministratore';
  const canExportAndManageDb =
    currentUser.ruolo === 'Amministratore' || currentUser.ruolo === 'Responsabile di Stabilimento';

  // Scope level: 'azienda' (Total Company) | 'stabilimento' (Specific Plant) | 'macchinario' (Specific Machinery)
  const [scopeLevel, setScopeLevel] = useState<'azienda' | 'stabilimento' | 'macchinario'>('stabilimento');

  // Time scope: 'ALL' (Da quando sono stati inseriti i primi dati) | '365D' | '30D' | '7D' | '24H' | 'SHIFT'
  const [timeRange, setTimeRange] = useState<'ALL' | '365D' | '30D' | '7D' | '24H' | 'SHIFT'>('ALL');

  // Selected company (for company scope)
  const [selectedAzienda, setSelectedAzienda] = useState<string>(activeTenant.azienda || 'Barilla G. e R. Fratelli');

  // Selected machinery node (for machinery scope)
  const [selectedMachineKey, setSelectedMachineKey] = useState<string>(() => {
    if (currentUser.allowedMachineIds && currentUser.allowedMachineIds.length > 0) {
      return currentUser.allowedMachineIds[0];
    }
    return 'BEMA_FASCIATORE';
  });

  // Hovered point for interactive tooltip
  const [hoveredPoint, setHoveredPoint] = useState<PlantTelemetryRecord | null>(null);

  // Available machinery for this user
  const availableMachines = useMemo(() => {
    if (isAdmin || !currentUser.allowedMachineIds || currentUser.allowedMachineIds.length === 0) {
      return PLANT_MACHINERY_NODES;
    }
    return PLANT_MACHINERY_NODES.filter(m => currentUser.allowedMachineIds?.includes(m.key));
  }, [isAdmin, currentUser.allowedMachineIds]);

  // Unique companies available
  const availableCompanies = useMemo(() => {
    if (isAdmin) {
      const set = new Set<string>();
      tenants.forEach(t => {
        if (t.azienda) set.add(t.azienda);
      });
      return Array.from(set);
    }
    // Non-admin can ONLY see their assigned company
    return [currentUser.azienda || activeTenant.azienda || 'Barilla G. e R. Fratelli'];
  }, [isAdmin, tenants, currentUser.azienda, activeTenant.azienda]);

  // Plants available for this user (all authorized plants for Admin or permitted in allowedTenantIds)
  const availablePlants = useMemo(() => {
    let pool: FactoryTenant[] = [];
    if (isAdmin) {
      pool = tenants;
    } else if (currentUser.allowedTenantIds && currentUser.allowedTenantIds.length > 0) {
      pool = tenants.filter(t => currentUser.allowedTenantIds!.includes(t.id));
    } else if (currentUser.tenantId) {
      pool = tenants.filter(t => t.id === currentUser.tenantId);
    } else {
      pool = tenants.filter(t => t.azienda === (currentUser.azienda || activeTenant.azienda));
    }
    return pool;
  }, [tenants, isAdmin, currentUser, activeTenant.azienda]);

  const [selectedPlantId, setSelectedPlantId] = useState<string>(() => {
    return activeTenant.id;
  });
  const [isPlantDropdownOpen, setIsPlantDropdownOpen] = useState(false);
  const [isMachineDropdownOpen, setIsMachineDropdownOpen] = useState(false);

  // Keep selectedPlantId synchronized with available plants
  useEffect(() => {
    if (availablePlants.some(p => p.id === activeTenant.id)) {
      setSelectedPlantId(activeTenant.id);
    } else if (availablePlants.length > 0) {
      setSelectedPlantId(availablePlants[0].id);
    }
  }, [activeTenant.id, availablePlants]);

  const selectedPlantTenant = useMemo(() => {
    return tenants.find(t => t.id === selectedPlantId) || activeTenant;
  }, [tenants, selectedPlantId, activeTenant]);

  const [historyVersion, setHistoryVersion] = useState(0);

  useEffect(() => {
    const handler = () => {
      setHistoryVersion(v => v + 1);
    };
    window.addEventListener('telemetry-history-updated', handler);
    PlantTelemetryHistoryService.syncFromServer().catch(() => {});
    return () => {
      window.removeEventListener('telemetry-history-updated', handler);
    };
  }, []);

  // Query records from history service
  const records = useMemo(() => {
    let companyFilter: string | undefined = undefined;
    let plantFilter: string | undefined = undefined;

    if (scopeLevel === 'azienda') {
      companyFilter = selectedAzienda;
    } else if (scopeLevel === 'stabilimento' || scopeLevel === 'macchinario') {
      plantFilter = selectedPlantId;
    }

    const filtered = PlantTelemetryHistoryService.getFilteredHistory({
      azienda: companyFilter,
      stabilimentoId: plantFilter,
      timeRange
    });

    return filtered;
  }, [scopeLevel, selectedAzienda, selectedPlantId, timeRange, historyVersion]);

  // Earliest record timestamp
  const firstRecord = records[0];
  const lastRecord = records[records.length - 1];

  // Selected machine definition
  const currentMachineDef = useMemo(() => {
    return PLANT_MACHINERY_NODES.find(m => m.key === selectedMachineKey) || PLANT_MACHINERY_NODES[0];
  }, [selectedMachineKey]);

  // Chart coordinates calculation (SVG SVG viewBox: 0 0 800 240)
  const chartWidth = 800;
  const chartHeight = 220;
  const paddingX = 40;
  const paddingY = 30;
  const graphW = chartWidth - paddingX * 2;
  const graphH = chartHeight - paddingY * 2;

  const pointsData = useMemo(() => {
    if (records.length === 0) return [];
    const minVal = 40;
    const maxVal = 100;

    return records.map((r, i) => {
      const x = paddingX + (i / Math.max(1, records.length - 1)) * graphW;
      
      // Metric 1: Indice di salute / stabilità (0-100)
      const health = finiteOr(r.indiceSaluteGlobale, 85);
      const yHealth = chartHeight - paddingY - ((health - minVal) / (maxVal - minVal)) * graphH;

      // Metric 2: OEE %
      const oee = finiteOr(r.oee, 80);
      const yOee = chartHeight - paddingY - ((oee - minVal) / (maxVal - minVal)) * graphH;

      // Metric 3: Parametro fisico macchina
      const machData = r.macchinari?.[selectedMachineKey];
      let machineVal = 0;
      let machineUnit = '';
      if (selectedMachineKey === 'BEMA_FASCIATORE') {
        machineVal = finiteOr(machData?.vibrazioneG, 0.36);
        machineUnit = 'g';
      } else if (selectedMachineKey === 'FLOTTA_LGV') {
        machineVal = finiteOr(machData?.batteriaSoC, 85);
        machineUnit = '% SoC';
      } else if (selectedMachineKey === 'BAIE_INBOUND_OUTBOUND') {
        machineVal = finiteOr(machData?.ritardoMinuti, 12);
        machineUnit = 'min ritardo';
      } else {
        machineVal = finiteOr(machData?.cicliOra, 85);
        machineUnit = 'cicli/h';
      }

      return {
        record: r,
        x,
        yHealth: Math.max(paddingY, Math.min(chartHeight - paddingY, yHealth)),
        yOee: Math.max(paddingY, Math.min(chartHeight - paddingY, yOee)),
        health,
        oee,
        machineVal,
        machineUnit
      };
    });
  }, [records, selectedMachineKey, graphW, graphH, chartHeight]);

  // Build SVG path strings
  const healthPath = useMemo(() => {
    if (pointsData.length === 0) return '';
    return pointsData.reduce((acc, p, idx) => {
      return idx === 0 ? `M ${p.x} ${p.yHealth}` : `${acc} L ${p.x} ${p.yHealth}`;
    }, '');
  }, [pointsData]);

  const oeePath = useMemo(() => {
    if (pointsData.length === 0) return '';
    return pointsData.reduce((acc, p, idx) => {
      return idx === 0 ? `M ${p.x} ${p.yOee}` : `${acc} L ${p.x} ${p.yOee}`;
    }, '');
  }, [pointsData]);

  const machinePath = useMemo(() => {
    if (scopeLevel !== 'macchinario' || pointsData.length === 0) return '';
    const vals = pointsData.map(p => p.machineVal);
    const minM = Math.min(...vals);
    const maxM = Math.max(...vals);
    const span = maxM - minM || 1;
    return pointsData.reduce((acc, p, idx) => {
      const norm = maxM === minM ? 0.5 : (p.machineVal - minM) / span;
      const y = chartHeight - paddingY - norm * graphH;
      const clampedY = Math.max(paddingY, Math.min(chartHeight - paddingY, y));
      return idx === 0 ? `M ${p.x} ${clampedY}` : `${acc} L ${p.x} ${clampedY}`;
    }, '');
  }, [scopeLevel, pointsData, chartHeight, paddingY, graphH]);

  const healthAreaPath = useMemo(() => {
    if (pointsData.length === 0) return '';
    const firstX = pointsData[0].x;
    const lastX = pointsData[pointsData.length - 1].x;
    const bottomY = chartHeight - paddingY;
    return `${healthPath} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  }, [healthPath, pointsData, chartHeight, paddingY]);

  // Overall plant / machine status badge
  const currentStatus = useMemo(() => {
    if (!lastRecord) return { label: 'A REGIME', color: 'emerald', icon: CheckCircle2 };
    if (lastRecord.criticiCount > 0) return { label: 'CRITICO - INTERVENTO', color: 'rose', icon: AlertOctagon };
    if (lastRecord.attenzioneCount > 0) return { label: 'ATTENZIONE', color: 'amber', icon: AlertTriangle };
    return { label: 'OTTIMALE', color: 'emerald', icon: CheckCircle2 };
  }, [lastRecord]);

  // Manager / Admin only: Final Report status & DB maintenance state
  const [reportBanner, setReportBanner] = useState<string | null>(null);
  const [showDbCleanupPanel, setShowDbCleanupPanel] = useState<boolean>(false);
  const [isDbBusy, setIsDbBusy] = useState<boolean>(false);
  const [pendingDbAction, setPendingDbAction] = useState<
    | { type: 'compact'; days: number; label: string }
    | { type: 'prune'; days: number; label: string }
    | null
  >(null);
  const [dbStatusBanner, setDbStatusBanner] = useState<string | null>(null);

  const dbAgeStats = useMemo(() => {
    const all = PlantTelemetryHistoryService.getHistoryRecords().filter(
      r => !String(r.id).startsWith('seed-')
    );
    const now = Date.now();
    const dayMs = 24 * 3600 * 1000;
    return {
      totalReal: all.length,
      olderThan90: all.filter(r => r.timestampEpoch < now - 90 * dayMs).length,
      olderThan180: all.filter(r => r.timestampEpoch < now - 180 * dayMs).length,
      olderThan270: all.filter(r => r.timestampEpoch < now - 270 * dayMs).length,
      olderThan365: all.filter(r => r.timestampEpoch < now - 365 * dayMs).length,
    };
  }, [historyVersion]);

  const companyPlants = useMemo(() => {
    const targetLower = selectedAzienda.toLowerCase().trim();
    const matched = availablePlants.filter(
      p => (p.azienda || '').toLowerCase().trim() === targetLower
    );
    return matched.length > 0 ? matched : [selectedPlantTenant];
  }, [availablePlants, selectedAzienda, selectedPlantTenant]);

  const handleDownloadFinalReport = (format: 'txt' | 'csv') => {
    if (!canExportAndManageDb) return;
    const opts: PlantFinalReportOptions = {
      scopeLevel,
      timeRange,
      aziendaName: selectedAzienda,
      selectedPlant: selectedPlantTenant,
      companyPlants,
      machineDef: currentMachineDef,
      records,
      calculations,
      results,
      formInputs,
      currentUser,
    };
    const fileName =
      format === 'txt'
        ? downloadPlantFinalReportTxt(opts)
        : downloadPlantFinalReportCsv(opts);
    setReportBanner(
      `Report finale scaricato (${fileName}). Nessun dato è stato rimosso o modificato dal database.`
    );
  };

  const handleExecuteDbAction = async () => {
    if (!canExportAndManageDb || !pendingDbAction || isDbBusy) return;
    setIsDbBusy(true);
    setDbStatusBanner(null);
    try {
      if (pendingDbAction.type === 'compact') {
        const res = await PlantTelemetryHistoryService.compactHistoryOlderThanDays(
          pendingDbAction.days
        );
        const totRemoved = Math.max(res.localRemoved, res.cloudRemoved, res.serverRemoved);
        setDbStatusBanner(
          `Compattazione completata (> ${pendingDbAction.days}g): ${totRemoved} campioni multipli riassunti in medie giornaliere (${res.remaining} record attivi in archivio).`
        );
      } else {
        const res = await PlantTelemetryHistoryService.pruneHistoryOlderThanDays(
          pendingDbAction.days
        );
        const totRemoved = Math.max(res.localRemoved, res.cloudRemoved, res.serverRemoved);
        setDbStatusBanner(
          `Pulizia completata (> ${pendingDbAction.days}g): ${totRemoved} record obsoleti rimossi (${res.remaining} record conservati per i grafici).`
        );
      }
      setHistoryVersion(v => v + 1);
      setPendingDbAction(null);
    } catch {
      setDbStatusBanner('Operazione di manutenzione DB non completata. Riprova tra qualche istante.');
    } finally {
      setIsDbBusy(false);
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-900/90 via-slate-900/70 to-slate-950 border border-cyan-500/30 shadow-2xl space-y-4 font-mono text-xs">
      
      {/* Intestazione e Controlli del Grafico di Andamento */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm sm:text-base flex items-center gap-2">
                Andamento Dati & Risultati Quantistici
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  Storico Continuo
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Monitoraggio evolutivo di telemetria, OEE e rischio QPU da quando sono stati inseriti i primi dati.
              </p>
            </div>
          </div>
        </div>

        {/* Selettore Livello Aggregazione (Società / Stabilimento / Singolo Macchinario) */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950/80 border border-slate-800 self-start lg:self-center">
          <button
            type="button"
            onClick={() => setScopeLevel('azienda')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              scopeLevel === 'azienda'
                ? 'bg-purple-600 text-white shadow-sm shadow-purple-900/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
            title="Visualizza aggregato di tutti gli stabilimenti della società"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Totale Società</span>
          </button>

          <button
            type="button"
            onClick={() => setScopeLevel('stabilimento')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              scopeLevel === 'stabilimento'
                ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-900/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
            title="Visualizza dati dello stabilimento attivo"
          >
            <Factory className="w-3.5 h-3.5" />
            <span>Stabilimento</span>
          </button>

          <button
            type="button"
            onClick={() => setScopeLevel('macchinario')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              scopeLevel === 'macchinario'
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-900/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
            title="Visualizza parametri del singolo macchinario o nodo autorizzato"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Singolo Macchinario</span>
          </button>
        </div>
      </div>

      {/* Barra Filtri Secondari (Azienda, Macchinario e Arco Temporale) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/80">
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Selettore Azienda (se livello 'azienda') */}
          {scopeLevel === 'azienda' && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400">Società:</span>
              {availableCompanies.length > 1 ? (
                <select
                  value={selectedAzienda}
                  onChange={e => setSelectedAzienda(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-purple-500"
                >
                  {availableCompanies.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              ) : (
                <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[11px] font-bold">
                  {selectedAzienda}
                </span>
              )}
            </div>
          )}

          {/* Selettore Stabilimento a comparsa a scalare (se livello 'stabilimento' o 'macchinario') */}
          {(scopeLevel === 'stabilimento' || scopeLevel === 'macchinario') && (
            <div className="flex items-center gap-1.5 relative">
              <span className="text-[11px] text-slate-400">Stabilimento:</span>
              {availablePlants.length > 1 ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlantDropdownOpen(!isPlantDropdownOpen);
                      setIsMachineDropdownOpen(false);
                    }}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-cyan-500/50 hover:border-cyan-400 text-cyan-300 font-bold text-xs shadow-md transition-all cursor-pointer group"
                    title="Clicca per aprire il menu a comparsa degli stabilimenti autorizzati"
                  >
                    <Factory className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="truncate max-w-[190px]">
                      {selectedPlantTenant.nome.includes(' - ') ? selectedPlantTenant.nome.split(' - ')[1] : selectedPlantTenant.nome}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      #{selectedPlantTenant.numeroStabilimento || 1}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-cyan-400 transition-transform duration-200 ${isPlantDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isPlantDropdownOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setIsPlantDropdownOpen(false)} />
                      <div className="absolute left-0 top-full mt-1.5 z-40 w-72 rounded-xl bg-slate-900 border border-cyan-500/50 shadow-2xl p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-150 font-mono">
                        <div className="px-2.5 py-1 text-[10px] text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800 flex items-center justify-between">
                          <span>Stabilimenti Abilitati</span>
                          <span className="text-cyan-400 font-bold">{availablePlants.length}</span>
                        </div>
                        <div className="max-h-56 overflow-y-auto space-y-1 scrollbar-thin">
                          {availablePlants.map(p => {
                            const isSelected = p.id === selectedPlantId;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setSelectedPlantId(p.id);
                                  setIsPlantDropdownOpen(false);
                                  if (onSelectTenant) onSelectTenant(p);
                                }}
                                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-all flex items-center justify-between cursor-pointer ${
                                  isSelected 
                                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/50 font-bold shadow-sm' 
                                    : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
                                }`}
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <div className={`w-2 h-2 rounded-full shrink-0 ${isSelected ? 'bg-cyan-400 animate-pulse' : 'bg-slate-500'}`} />
                                  <div className="truncate">
                                    <div className="text-xs truncate">{p.nome.includes(' - ') ? p.nome.split(' - ')[1] : p.nome}</div>
                                    <div className="text-[10px] text-slate-400 truncate">{p.sito || p.azienda}</div>
                                  </div>
                                </div>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950 text-cyan-300 border border-slate-800 shrink-0 font-bold">
                                  #{p.numeroStabilimento || 1}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <span className="px-2.5 py-1 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[11px] font-bold flex items-center gap-1.5">
                  <Factory className="w-3.5 h-3.5 text-cyan-400" />
                  {availablePlants[0]?.nome.includes(' - ') ? availablePlants[0]?.nome.split(' - ')[1] : (availablePlants[0]?.nome || activeTenant.nome)}
                </span>
              )}
            </div>
          )}

          {/* Selettore Macchinario / Nodo a comparsa a scalare (se livello 'macchinario') */}
          {scopeLevel === 'macchinario' && (
            <div className="flex items-center gap-1.5 relative">
              <span className="text-[11px] text-slate-400">Macchinario:</span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setIsMachineDropdownOpen(!isMachineDropdownOpen);
                    setIsPlantDropdownOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-emerald-500/50 hover:border-emerald-400 text-emerald-300 font-bold text-xs shadow-md transition-all cursor-pointer group"
                  title="Clicca per aprire il menu a comparsa dei macchinari"
                >
                  <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="truncate max-w-[210px]">
                    {currentMachineDef.label.split('(')[0].trim()}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-emerald-400 transition-transform duration-200 ${isMachineDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isMachineDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setIsMachineDropdownOpen(false)} />
                    <div className="absolute left-0 top-full mt-1.5 z-40 w-72 rounded-xl bg-slate-900 border border-emerald-500/50 shadow-2xl p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-150 font-mono">
                      <div className="px-2.5 py-1 text-[10px] text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800 flex items-center justify-between">
                        <span>Nodi e Macchine ({availableMachines.length})</span>
                      </div>
                      <div className="max-h-56 overflow-y-auto space-y-1 scrollbar-thin">
                        {availableMachines.map(m => {
                          const isSelected = m.key === selectedMachineKey;
                          return (
                            <button
                              key={m.key}
                              type="button"
                              onClick={() => {
                                setSelectedMachineKey(m.key);
                                setIsMachineDropdownOpen(false);
                              }}
                              className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-all flex items-center justify-between cursor-pointer ${
                                isSelected 
                                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/50 font-bold shadow-sm' 
                                  : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
                              }`}
                            >
                              <div className="flex items-center gap-2 truncate">
                                <div className={`w-2 h-2 rounded-full shrink-0 ${isSelected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                                <div className="truncate">
                                  <div className="text-xs truncate">{m.label.split('(')[0].trim()}</div>
                                  <div className="text-[10px] text-slate-400 truncate">{m.desc || m.key}</div>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Dettaglio del Target Attuale */}
          <div className="text-[11px] text-slate-300 flex items-center gap-1.5">
            <span className="text-slate-500">Target:</span>
            <strong className="text-cyan-300">
              {scopeLevel === 'azienda' 
                ? selectedAzienda 
                : scopeLevel === 'stabilimento' 
                  ? selectedPlantTenant.nome 
                  : `${selectedPlantTenant.nome.split(' - ')[1] || selectedPlantTenant.nome} • ${currentMachineDef.label.split('(')[0].trim()}`}
            </strong>
          </div>
        </div>

        {/* Selettore Arco Temporale */}
        <div className="flex items-center gap-1 flex-wrap">
          <span className="text-[10px] text-slate-400 mr-1 flex items-center gap-1">
            <Clock className="w-3 h-3 text-cyan-400" />
            <span>Arco:</span>
          </span>
          <button
            type="button"
            onClick={() => setTimeRange('ALL')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
              timeRange === 'ALL'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Dall'inserimento dei primi dati (storico completo)"
          >
            Da Inizio Dati
          </button>

          <button
            type="button"
            onClick={() => setTimeRange('365D')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
              timeRange === '365D'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Tutti i dati caricati negli ultimi 12 mesi (365 giorni)"
          >
            1 Anno
          </button>

          <button
            type="button"
            onClick={() => setTimeRange('30D')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
              timeRange === '30D'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            1 Mese
          </button>

          <button
            type="button"
            onClick={() => setTimeRange('7D')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
              timeRange === '7D'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            7 Giorni
          </button>

          <button
            type="button"
            onClick={() => setTimeRange('24H')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
              timeRange === '24H'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            24 Ore
          </button>

          <button
            type="button"
            onClick={() => setTimeRange('SHIFT')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
              timeRange === 'SHIFT'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Turno (8h)
          </button>
        </div>
      </div>

      {/* KPI Riassuntivi dell'Arco Temporale */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
          <div className="text-[10px] text-slate-400">Primo Dato Registrato</div>
          <div className="text-xs font-bold text-white mt-1 truncate">
            {firstRecord ? firstRecord.timestamp : 'In attesa'}
          </div>
          <div className="text-[9px] text-cyan-400 mt-0.5 truncate">
            {firstRecord?.fonte.replace(/_/g, ' ') || 'Archivio'}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
          <div className="text-[10px] text-slate-400">Ultimo Campionamento</div>
          <div className="text-xs font-bold text-white mt-1 truncate">
            {lastRecord ? lastRecord.timestamp : 'Oggi'}
          </div>
          <div className="text-[9px] text-emerald-400 mt-0.5 truncate flex items-center gap-1">
            <Radio className="w-2.5 h-2.5 animate-pulse" />
            <span>{lastRecord?.fonte.replace(/_/g, ' ') || 'Live Gateway'}</span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
          <div className="text-[10px] text-slate-400">Punti Campionati</div>
          <div className="text-xs font-bold text-cyan-300 mt-1">
            {records.length} campioni nel tempo
          </div>
          <div className="text-[9px] text-slate-400 mt-0.5">
            Campionamento continuo
          </div>
        </div>

        <div className={`p-3 rounded-xl border bg-slate-950/70 ${
          currentStatus.color === 'rose'
            ? 'border-rose-500/40 text-rose-300'
            : currentStatus.color === 'amber'
              ? 'border-amber-500/40 text-amber-300'
              : 'border-emerald-500/40 text-emerald-300'
        }`}>
          <div className="text-[10px] text-slate-400">Stato Impianto / Nodo</div>
          <div className="text-xs font-bold mt-1 flex items-center gap-1.5">
            <currentStatus.icon className="w-3.5 h-3.5 shrink-0" />
            <span>{currentStatus.label}</span>
          </div>
          <div className="text-[9px] opacity-80 mt-0.5">
            {lastRecord?.criticiCount ? `${lastRecord.criticiCount} allarmi attivi` : 'Nessuna anomalia critica'}
          </div>
        </div>
      </div>

      {/* Grafico SVG Responsivo con Curve di Andamento */}
      <div className="p-3 sm:p-4 rounded-xl bg-slate-950/90 border border-slate-800 relative">
        <div className="flex items-center justify-between text-[11px] mb-2 px-1">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1.5 text-cyan-400 font-bold">
              <span className="w-3 h-1 bg-cyan-400 rounded-full" />
              <span>Indice di Stabilità & Salute Quantistica (%)</span>
            </div>
            <div className="flex items-center gap-1.5 text-purple-400 font-bold">
              <span className="w-3 h-1 bg-purple-400 rounded-full" />
              <span>OEE di Linea (%)</span>
            </div>
            {scopeLevel === 'macchinario' && (
              <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <span className="w-3 h-1 bg-emerald-400 rounded-full" />
                <span>
                  Parametro Fisico ({
                    selectedMachineKey === 'BEMA_FASCIATORE'
                      ? 'Vibrazioni (g)'
                      : selectedMachineKey === 'FLOTTA_LGV'
                        ? 'Batteria SoC (%)'
                        : selectedMachineKey === 'BAIE_INBOUND_OUTBOUND'
                          ? 'Ritardo (min)'
                          : 'Cicli/ora'
                  })
                </span>
              </div>
            )}
          </div>
          <span className="text-[10px] text-slate-500 hidden sm:inline">
            Passa il mouse sui nodi per i dettagli dell'evento
          </span>
        </div>

        {/* SVG Container */}
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-44 sm:h-56 select-none"
          >
            <defs>
              <linearGradient id="healthGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Griglia orizzontale */}
            {[100, 80, 60].map((level) => {
              const y = chartHeight - paddingY - ((level - 40) / 60) * graphH;
              return (
                <g key={level}>
                  <line
                    x1={paddingX}
                    y1={y}
                    x2={chartWidth - paddingX}
                    y2={y}
                    stroke="#1e293b"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={paddingX - 8}
                    y={y + 3}
                    fill="#64748b"
                    fontSize="9"
                    textAnchor="end"
                    fontFamily="monospace"
                  >
                    {level}%
                  </text>
                </g>
              );
            })}

            {/* Area riempita sotto la curva di salute */}
            {healthAreaPath && (
              <path d={healthAreaPath} fill="url(#healthGradient)" />
            )}

            {/* Linea OEE */}
            {oeePath && (
              <path
                d={oeePath}
                fill="none"
                stroke="#a855f7"
                strokeWidth="2"
                strokeDasharray="2 2"
                strokeLinecap="round"
              />
            )}

            {/* Linea Indice Salute Quantistica */}
            {healthPath && (
              <path
                d={healthPath}
                fill="none"
                stroke="#06b6d4"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}

            {/* Linea Parametro Fisico Macchinario */}
            {scopeLevel === 'macchinario' && machinePath && (
              <path
                d={machinePath}
                fill="none"
                stroke="#34d399"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}

            {/* Punti campionati nel tempo */}
            {pointsData.map((pt, i) => {
              const hasAlert = pt.record.criticiCount > 0;
              const hasWarning = pt.record.attenzioneCount > 0;
              const isHovered = hoveredPoint?.id === pt.record.id;

              return (
                <g key={pt.record.id} className="cursor-pointer">
                  {/* Punto sulla linea salute */}
                  <circle
                    cx={pt.x}
                    cy={pt.yHealth}
                    r={isHovered ? 6 : hasAlert ? 4.5 : 3.5}
                    fill={hasAlert ? '#f43f5e' : hasWarning ? '#f59e0b' : '#06b6d4'}
                    stroke="#020617"
                    strokeWidth="1.5"
                    onMouseEnter={() => setHoveredPoint(pt.record)}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />

                  {/* Asse orizzontale timestamp label (mostra solo alcuni punti per leggibilità) */}
                  {(i === 0 || i === Math.floor(pointsData.length / 2) || i === pointsData.length - 1) && (
                    <text
                      x={pt.x}
                      y={chartHeight - 8}
                      fill="#64748b"
                      fontSize="9"
                      textAnchor={i === 0 ? 'start' : i === pointsData.length - 1 ? 'end' : 'middle'}
                      fontFamily="monospace"
                    >
                      {pt.record.timestamp.split(' ')[0]}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Tooltip Dinamico al passaggio del mouse */}
        {hoveredPoint && (
          <div className="absolute top-4 right-4 z-20 p-3 rounded-xl bg-slate-900 border border-cyan-500/50 shadow-2xl text-[11px] font-mono text-slate-200 pointer-events-none animate-in fade-in duration-150">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-1.5 mb-1.5">
              <span className="font-bold text-white">{hoveredPoint.timestamp}</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                {hoveredPoint.fonte.replace(/_/g, ' ')}
              </span>
            </div>
            <div className="space-y-1">
              <div>Salute Quantistica: <strong className="text-cyan-400">{hoveredPoint.indiceSaluteGlobale}%</strong></div>
              <div>OEE Linea: <strong className="text-purple-400">{hoveredPoint.oee}%</strong></div>
              <div>Throughput: <strong className="text-slate-300">{hoveredPoint.throughputPalletOra} pallet/ora</strong></div>
              {scopeLevel === 'macchinario' && (() => {
                const hoveredPt = pointsData.find(p => p.record.id === hoveredPoint.id);
                if (!hoveredPt) return null;
                return (
                  <div>Parametro Nodo: <strong className="text-emerald-400">{hoveredPt.machineVal} {hoveredPt.machineUnit}</strong></div>
                );
              })()}
              {hoveredPoint.criticiCount > 0 ? (
                <div className="text-rose-400 font-bold">⚠️ {hoveredPoint.criticiCount} Problematica Critica Rilevata</div>
              ) : hoveredPoint.attenzioneCount > 0 ? (
                <div className="text-amber-400 font-bold">⚡ {hoveredPoint.attenzioneCount} Parametri in Attenzione</div>
              ) : (
                <div className="text-emerald-400">✓ Operazioni regolari a regime</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Controlli Riservati a Responsabili di Stabilimento & Amministratore */}
      {canExportAndManageDb && (
        <div className="space-y-3 pt-2 border-t border-slate-800/80">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-950/80 border border-cyan-500/25">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Report Finale Calcoli & Andamento (Solo Responsabili)</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Esporta risultati finali dei calcoli e andamento per{' '}
                <strong className="text-slate-200">
                  {scopeLevel === 'azienda'
                    ? `Totale Società (${selectedAzienda})`
                    : scopeLevel === 'macchinario'
                      ? `Singolo Macchinario (${currentMachineDef.label.split('(')[0].trim()})`
                      : `Stabilimento (${selectedPlantTenant.nome})`}
                </strong>
                . Sola lettura: non cancella mai il database.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleDownloadFinalReport('txt')}
                className="px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                title="Scarica Report Finale completo in formato testo"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Scarica Report (.TXT)</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadFinalReport('csv')}
                className="px-3 py-2 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                title="Scarica Report Finale in formato CSV per Excel"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Esporta Excel (.CSV)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowDbCleanupPanel(v => !v);
                  setPendingDbAction(null);
                }}
                className={`px-3 py-2 rounded-lg border font-bold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer ${
                  showDbCleanupPanel
                    ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                }`}
                title="Gestisci la conservazione e pulizia dei dati storici nel DB"
              >
                <Database className="w-3.5 h-3.5 text-amber-400" />
                <span>Manutenzione DB Storico</span>
              </button>
            </div>
          </div>

          {reportBanner && (
            <div className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{reportBanner}</span>
              </span>
              <button
                type="button"
                onClick={() => setReportBanner(null)}
                className="text-emerald-400 hover:text-white cursor-pointer text-[10px] underline shrink-0"
              >
                Chiudi
              </button>
            </div>
          )}

          {showDbCleanupPanel && (
            <div className="p-3.5 rounded-xl bg-slate-950/90 border border-amber-500/30 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div>
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Archive className="w-4 h-4 text-amber-400" />
                    <span>Politica di Conservazione & Pulizia Database</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Consigliato: conserva <strong className="text-slate-200">12 mesi</strong> per il grafico annuale e compatta in 1 media al giorno i dati oltre 90 giorni.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-300 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700">
                    Record reali: <strong>{dbAgeStats.totalReal}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700">
                    &gt;90g: <strong>{dbAgeStats.olderThan90}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700">
                    &gt;6m: <strong>{dbAgeStats.olderThan180}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700">
                    &gt;9m: <strong>{dbAgeStats.olderThan270}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700">
                    &gt;12m: <strong>{dbAgeStats.olderThan365}</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isDbBusy}
                  onClick={() =>
                    setPendingDbAction({
                      type: 'compact',
                      days: 90,
                      label: 'Compatta in 1 punto giornaliero i dati più vecchi di 90 giorni (mantiene intatto il grafico a 12 mesi)',
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/40 text-cyan-200 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Archive className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Compatta dati &gt; 90g (Consigliato)</span>
                </button>

                <button
                  type="button"
                  disabled={isDbBusy}
                  onClick={() =>
                    setPendingDbAction({
                      type: 'prune',
                      days: 365,
                      label: 'Elimina definitivamente dal DB i dati più vecchi di 12 mesi (365 giorni)',
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-200 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Elimina &gt; 12 Mesi (Consigliato)</span>
                </button>

                <button
                  type="button"
                  disabled={isDbBusy}
                  onClick={() =>
                    setPendingDbAction({
                      type: 'prune',
                      days: 270,
                      label: 'Elimina definitivamente dal DB i dati più vecchi di 9 mesi (270 giorni)',
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-amber-600/15 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Elimina &gt; 9 Mesi</span>
                </button>

                <button
                  type="button"
                  disabled={isDbBusy}
                  onClick={() =>
                    setPendingDbAction({
                      type: 'prune',
                      days: 180,
                      label: 'Elimina definitivamente dal DB i dati più vecchi di 6 mesi (180 giorni)',
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-rose-600/15 hover:bg-rose-600/30 border border-rose-500/40 text-rose-200 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>Elimina &gt; 6 Mesi</span>
                </button>
              </div>

              {pendingDbAction && (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-[11px] text-amber-200">
                    Confermi: <strong>{pendingDbAction.label}</strong>? (I dati più recenti resteranno intatti).
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isDbBusy}
                      onClick={() => setPendingDbAction(null)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                    >
                      Annulla
                    </button>
                    <button
                      type="button"
                      disabled={isDbBusy}
                      onClick={handleExecuteDbAction}
                      className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] cursor-pointer disabled:opacity-50"
                    >
                      {isDbBusy ? 'Esecuzione...' : 'Conferma Azione DB'}
                    </button>
                  </div>
                </div>
              )}

              {dbStatusBanner && (
                <div className="px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-200 text-[11px]">
                  {dbStatusBanner}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Nota Operativa */}
      <div className="text-[10px] text-slate-400 flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-slate-800/60">
        <span>
          Visualizzazione automatica aggiornata con ogni acquisizione da demone locale o caricamento file CSV.
        </span>
        <span className="text-cyan-400">
          Esportazione report in sola lettura • Pulizia automatica oltre 12 mesi attiva.
        </span>
      </div>

    </div>
  );
};
