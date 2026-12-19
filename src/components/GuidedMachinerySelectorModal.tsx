import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Factory,
  FileSpreadsheet,
  Globe,
  Layers,
  Network,
  Plus,
  RotateCcw,
  Search,
  Server,
  Truck,
  X,
} from 'lucide-react';
import {
  EncyclopediaGroupId,
  EncyclopediaNodeType,
  FactoryTenant,
  MachineAsset,
} from '../types/quantum';
import {
  buildMachineAssetFromEncyclopedia,
  ENCYCLOPEDIA_GROUPS,
  EncyclopediaMachineModel,
  getCategoriesByCompany,
  getCompaniesByGroup,
  getModelsByCompanyAndCategory,
  INDUSTRIAL_ENCYCLOPEDIA,
  searchEncyclopediaModels,
} from '../data/industrialEncyclopedia';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  targetMode: 'form' | 'activePlant';
  activePlantLabel: string;
  activeCompanyName?: string;
  companyPlants?: FactoryTenant[];
  activeTenantId?: string;
  onConfirmAdd: (
    payload: {
      model: EncyclopediaMachineModel;
      machine: MachineAsset;
      targetTenantIds: string[];
    }
  ) => void;
}

const NODE_TYPE_HINT: Record<EncyclopediaNodeType, string> = {
  'Macchina Fissa': 'Asset produttivo o stazione di linea fissa',
  'Veicolo Mobile': 'Unità autonoma LGV/AGV/AMR o shuttle mobile',
  Controllore: 'PLC, DCS, CNC, I/O distribuito o unità safety',
  Software: 'Piattaforma MES, SCADA, WMS/WCS o ingegneria',
};

export const GuidedMachinerySelectorModal: React.FC<Props> = ({
  isOpen,
  onClose,
  targetMode,
  activePlantLabel,
  activeCompanyName,
  companyPlants = [],
  activeTenantId,
  onConfirmAdd,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<EncyclopediaGroupId | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [selectedCategoryCode, setSelectedCategoryCode] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<EncyclopediaMachineModel | null>(null);

  // Editable instance metadata on Step 4 confirmation card
  const [instanceNome, setInstanceNome] = useState('');
  const [instanceReparto, setInstanceReparto] = useState('');
  const [instancePlcTag, setInstancePlcTag] = useState('');
  const [instanceStato, setInstanceStato] = useState<MachineAsset['stato']>('IN_MARCIA');
  const [selectedTargetPlantIds, setSelectedTargetPlantIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    if (activeTenantId) {
      setSelectedTargetPlantIds([activeTenantId]);
    } else if (companyPlants.length > 0) {
      setSelectedTargetPlantIds([companyPlants[0].id]);
    } else {
      setSelectedTargetPlantIds([]);
    }
  }, [isOpen, activeTenantId, companyPlants]);

  const companiesInGroup = useMemo(() => {
    if (!selectedGroupId) return [];
    return getCompaniesByGroup(selectedGroupId);
  }, [selectedGroupId]);

  const categoriesInCompany = useMemo(() => {
    if (!selectedCompanyId) return [];
    return getCategoriesByCompany(selectedCompanyId);
  }, [selectedCompanyId]);

  const modelsInCategory = useMemo(() => {
    if (!selectedCompanyId || !selectedCategoryCode) return [];
    return getModelsByCompanyAndCategory(selectedCompanyId, selectedCategoryCode);
  }, [selectedCompanyId, selectedCategoryCode]);

  const quickSearchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchEncyclopediaModels(searchQuery, 24);
  }, [searchQuery]);

  const populateModelFields = (model: EncyclopediaMachineModel) => {
    const cleanName = model.modelName.split('(')[0].split('+')[0].trim();
    setSelectedModel(model);
    setInstanceNome(cleanName);
    setInstanceReparto(model.defaultReparto);
    setInstancePlcTag(model.defaultPlcTag);
    setInstanceStato('IN_MARCIA');
  };

  const handleSelectGroup = (groupId: EncyclopediaGroupId) => {
    setSelectedGroupId(groupId);
    setSelectedCompanyId(null);
    setSelectedCategoryCode(null);
    setSelectedModel(null);
  };

  const handleSelectCompany = (companyId: string) => {
    setSelectedCompanyId(companyId);
    const cats = getCategoriesByCompany(companyId);
    if (cats.length === 1) {
      setSelectedCategoryCode(cats[0].code);
      const mods = getModelsByCompanyAndCategory(companyId, cats[0].code);
      if (mods.length === 1) {
        populateModelFields(mods[0]);
      } else {
        setSelectedModel(null);
      }
    } else {
      setSelectedCategoryCode(null);
      setSelectedModel(null);
    }
  };

  const handleSelectCategory = (catCode: string) => {
    setSelectedCategoryCode(catCode);
    if (!selectedCompanyId) return;
    const mods = getModelsByCompanyAndCategory(selectedCompanyId, catCode);
    if (mods.length === 1) {
      populateModelFields(mods[0]);
    } else {
      setSelectedModel(null);
    }
  };

  const handlePickSearchResult = (model: EncyclopediaMachineModel) => {
    setSelectedGroupId(model.groupId);
    setSelectedCompanyId(model.companyId);
    setSelectedCategoryCode(model.categoryCode);
    populateModelFields(model);
    setSearchQuery('');
  };

  const handleResetFlow = () => {
    setSearchQuery('');
    setSelectedGroupId(null);
    setSelectedCompanyId(null);
    setSelectedCategoryCode(null);
    setSelectedModel(null);
    setInstanceNome('');
    setInstanceReparto('');
    setInstancePlcTag('');
  };

  const toggleTargetPlant = (plantId: string) => {
    setSelectedTargetPlantIds(prev => {
      if (prev.includes(plantId)) {
        return prev.length > 1 ? prev.filter(id => id !== plantId) : prev;
      }
      return [...prev, plantId];
    });
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModel) return;

    const machine = buildMachineAssetFromEncyclopedia(
      selectedModel,
      activePlantLabel || 'PLT',
      1,
      {
        nome: instanceNome.trim() || undefined,
        reparto: instanceReparto.trim() || undefined,
        plcTag: instancePlcTag.trim() || undefined,
        stato: instanceStato,
      }
    );

    const targetIds =
      targetMode === 'activePlant' && selectedTargetPlantIds.length > 0
        ? selectedTargetPlantIds
        : activeTenantId
          ? [activeTenantId]
          : [];

    onConfirmAdd({
      model: selectedModel,
      machine,
      targetTenantIds: targetIds,
    });
    handleResetFlow();
    onClose();
  };

  if (!isOpen) return null;

  const activeCompanyObj = companiesInGroup.find(c => c.id === selectedCompanyId) || null;
  const activeStepNumber = !selectedGroupId ? 1 : !selectedCompanyId ? 2 : !selectedCategoryCode ? 3 : 4;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div
        className="w-full max-w-6xl max-h-[92vh] rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl flex flex-col overflow-hidden text-slate-100"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Cpu className="w-5 h-5 text-cyan-400 shrink-0" />
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-white truncate">
                Selezione Guidata Macchinari, Robot, PLC & Intralogistica
              </h3>
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums flex-wrap">
              <span>{INDUSTRIAL_ENCYCLOPEDIA.length} Modelli Indicizzati</span>
              <span aria-hidden="true">·</span>
              <span>4 Gruppi di Filiera</span>
              <span aria-hidden="true">·</span>
              <span>
                Destinazione:{' '}
                <strong className="text-cyan-300">
                  {targetMode === 'form' ? 'Modulo Stabilimento' : activePlantLabel}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(selectedGroupId || searchQuery) && (
              <button
                type="button"
                onClick={handleResetFlow}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reimposta Filtri</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
              title="Chiudi finestra"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra di Ricerca Rapida + Breadcrumb dei 4 Step */}
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 space-y-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Ricerca rapida per nome, costruttore, categoria o ID (es. Dragon LGV, Siemens S7-1500, FANUC M-410, G3-E80-FAS-01, Daifuku)..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Indicatore Avanzamento 4 Step a Cascata */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleResetFlow()}
              className={`px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                activeStepNumber === 1
                  ? 'bg-cyan-950/60 border-cyan-500 text-cyan-200'
                  : selectedGroupId
                    ? 'bg-slate-950 border-emerald-600/60 text-slate-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <div className="text-[11px] font-mono text-slate-400">Step 1 · Livello 1 ID</div>
              <div className="font-semibold truncate mt-0.5">
                {selectedGroupId ? `[${selectedGroupId}] Gruppo Filiera` : '1. Gruppo di Filiera'}
              </div>
            </button>

            <button
              type="button"
              disabled={!selectedGroupId}
              onClick={() => {
                if (selectedGroupId) {
                  setSelectedCompanyId(null);
                  setSelectedCategoryCode(null);
                  setSelectedModel(null);
                }
              }}
              className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                !selectedGroupId
                  ? 'bg-slate-950/40 border-slate-800/60 text-slate-600 cursor-not-allowed'
                  : activeStepNumber === 2
                    ? 'bg-cyan-950/60 border-cyan-500 text-cyan-200 cursor-pointer'
                    : selectedCompanyId
                      ? 'bg-slate-950 border-emerald-600/60 text-slate-200 cursor-pointer'
                      : 'bg-slate-950 border-slate-800 text-slate-300 cursor-pointer'
              }`}
            >
              <div className="text-[11px] font-mono text-slate-400">Step 2 · Livello 2 ID</div>
              <div className="font-semibold truncate mt-0.5">
                {activeCompanyObj ? `${activeCompanyObj.id} · ${activeCompanyObj.name}` : '2. Costruttore / Azienda'}
              </div>
            </button>

            <button
              type="button"
              disabled={!selectedCompanyId}
              onClick={() => {
                if (selectedCompanyId) {
                  setSelectedCategoryCode(null);
                  setSelectedModel(null);
                }
              }}
              className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                !selectedCompanyId
                  ? 'bg-slate-950/40 border-slate-800/60 text-slate-600 cursor-not-allowed'
                  : activeStepNumber === 3
                    ? 'bg-cyan-950/60 border-cyan-500 text-cyan-200 cursor-pointer'
                    : selectedCategoryCode
                      ? 'bg-slate-950 border-emerald-600/60 text-slate-200 cursor-pointer'
                      : 'bg-slate-950 border-slate-800 text-slate-300 cursor-pointer'
              }`}
            >
              <div className="text-[11px] font-mono text-slate-400">Step 3 · Livello 3 ID</div>
              <div className="font-semibold truncate mt-0.5">
                {selectedCategoryCode
                  ? `[${selectedCategoryCode}] Tipologia Nodo`
                  : '3. Tipologia Macchinario'}
              </div>
            </button>

            <div
              className={`px-3 py-2 rounded-lg border text-left ${
                !selectedCategoryCode
                  ? 'bg-slate-950/40 border-slate-800/60 text-slate-600'
                  : selectedModel
                    ? 'bg-emerald-950/40 border-emerald-500 text-emerald-200'
                    : 'bg-cyan-950/60 border-cyan-500 text-cyan-200'
              }`}
            >
              <div className="text-[11px] font-mono text-slate-400">Step 4 · Livello 4 ID</div>
              <div className="font-semibold truncate mt-0.5">
                {selectedModel ? selectedModel.id : '4. Modello Specifico'}
              </div>
            </div>
          </div>
        </div>

        {/* Corpo Scorrevole */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-6">
          {/* Risultati Ricerca Rapida */}
          {searchQuery.trim().length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  Risultati ricerca per "<strong className="text-slate-200">{searchQuery}</strong>"
                </span>
                <span className="font-mono tabular-nums">{quickSearchResults.length} trovati</span>
              </div>

              {quickSearchResults.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-sm text-slate-400">
                  Nessun modello trovato. Prova a cercare un costruttore (es. Siemens, FANUC, Elettric80, Daifuku) o un tipo (es. LGV, PLC, Cobot, ASRS).
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {quickSearchResults.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handlePickSearchResult(m)}
                      className="p-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-cyan-500/60 text-left transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums">
                          {m.id}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {m.nodeType}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-white truncate">{m.modelName}</div>
                      <div className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                        <span>{m.companyName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{m.country}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{m.categoryName}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* STEP 1 – GRUPPO DI FILIERA */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-300">
                1. Scegli il Gruppo di Filiera (Livello 1 ID)
              </h4>
              {selectedGroupId && (
                <span className="text-xs font-mono text-cyan-300">Attivo: {selectedGroupId}</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ENCYCLOPEDIA_GROUPS.map(group => {
                const isSelected = selectedGroupId === group.id;
                const companyCount = getCompaniesByGroup(group.id).length;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => handleSelectGroup(group.id)}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-cyan-950/50 border-cyan-400 text-white'
                        : 'bg-slate-950/80 border-slate-800 hover:border-slate-600 text-slate-200'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
                        <span>[{group.shortLabel}]</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-slate-400">{companyCount} costruttori</span>
                      </div>
                      <div className="text-sm font-semibold text-white">{group.name}</div>
                      <p className="text-xs text-slate-400 line-clamp-2">{group.subtitle}</p>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 mt-1 ${
                        isSelected ? 'text-cyan-300' : 'text-slate-500'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </section>

          {/* STEP 2 – COSTRUTTORE / AZIENDA */}
          {selectedGroupId && (
            <section className="space-y-2.5 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-300">
                  2. Scegli il Costruttore / Azienda in [{selectedGroupId}] ({companiesInGroup.length})
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {companiesInGroup.map(company => {
                  const isSelected = selectedCompanyId === company.id;
                  const modelsCount = INDUSTRIAL_ENCYCLOPEDIA.filter(
                    m => m.companyId === company.id
                  ).length;
                  return (
                    <button
                      key={company.id}
                      type="button"
                      onClick={() => handleSelectCompany(company.id)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
                        isSelected
                          ? 'bg-cyan-950/50 border-cyan-400 text-white'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-600 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-mono">
                        <span className="text-cyan-300 font-semibold tabular-nums">{company.id}</span>
                        <span className="text-slate-400">{company.country}</span>
                      </div>
                      <div className="text-sm font-semibold text-white truncate">
                        {company.name}
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-1">
                        {company.specialty}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                        {modelsCount} modelli catalogati
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* STEP 3 – TIPOLOGIA DI MACCHINARIO / NODO */}
          {selectedCompanyId && (
            <section className="space-y-2.5 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-300">
                  3. Scegli la Tipologia di Macchinario / Nodo — {activeCompanyObj?.name}
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {categoriesInCompany.map(cat => {
                  const isSelected = selectedCategoryCode === cat.code;
                  const count = getModelsByCompanyAndCategory(selectedCompanyId, cat.code).length;
                  return (
                    <button
                      key={cat.code}
                      type="button"
                      onClick={() => handleSelectCategory(cat.code)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-cyan-950/50 border-cyan-400 text-white'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-600 text-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono text-cyan-300 font-semibold">
                          [{cat.code}]
                        </div>
                        <div className="text-sm font-medium text-white truncate mt-0.5">
                          {cat.name.replace(/^\[[A-Z0-9]+\]\s*/, '')}
                        </div>
                      </div>
                      <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* STEP 4 – MODELLO SPECIFICO CON ID GERARCHICO */}
          {selectedCompanyId && selectedCategoryCode && (
            <section className="space-y-2.5 pt-2 border-t border-slate-800">
              <h4 className="text-xs font-semibold text-slate-300">
                4. Seleziona il Modello Specifico (Livello 4 ID)
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {modelsInCategory.map(model => {
                  const isSelected = selectedModel?.id === model.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => populateModelFields(model)}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'bg-emerald-950/40 border-emerald-400 text-white'
                          : 'bg-slate-950 border-slate-800 hover:border-cyan-500/60 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-mono">
                        <span className="text-cyan-300 font-semibold tabular-nums">
                          {model.id}
                        </span>
                        <span className="text-slate-400">{model.nodeType}</span>
                      </div>
                      <div className="text-sm font-semibold text-white">
                        {model.modelName}
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2">{model.descrizione}</p>
                      <div className="text-[11px] font-mono text-slate-500 flex items-center gap-2 flex-wrap">
                        <span>CSV: {model.templateCsv}</span>
                        <span aria-hidden="true">·</span>
                        <span>Nodo: {model.associatedNodeKey}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* SCHEDA RIEPILOGATIVA E CONFERMA REGISTRAZIONE */}
          {selectedModel && (
            <form
              onSubmit={handleConfirm}
              className="p-5 rounded-2xl bg-slate-950 border border-emerald-500/50 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <div className="text-xs font-mono text-emerald-400 font-semibold">
                    Scheda Riepilogativa Nodo Selezionato
                  </div>
                  <h4 className="text-base font-bold text-white mt-0.5">
                    {selectedModel.id} — {selectedModel.modelName}
                  </h4>
                </div>
                <span className="text-xs font-mono text-slate-300">
                  Macro-Nodo: <strong className="text-cyan-300">{selectedModel.associatedNodeKey}</strong>
                </span>
              </div>

              {/* Tabella Metadati Enciclopedia */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="text-slate-400">ID Gerarchico Completo</div>
                  <div className="font-mono font-semibold text-cyan-300 tabular-nums">
                    {selectedModel.id}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="text-slate-400">Costruttore & Paese</div>
                  <div className="font-semibold text-white flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{selectedModel.companyName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-300 shrink-0">{selectedModel.country}</span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="text-slate-400">Dominio Tecnologico</div>
                  <div className="font-semibold text-white truncate">{selectedModel.domain}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="text-slate-400">Tipo Nodo</div>
                  <div className="font-semibold text-white flex items-center gap-1.5">
                    {selectedModel.nodeType === 'Veicolo Mobile' ? (
                      <Truck className="w-3.5 h-3.5 text-cyan-400" />
                    ) : selectedModel.nodeType === 'Controllore' ? (
                      <Server className="w-3.5 h-3.5 text-cyan-400" />
                    ) : selectedModel.nodeType === 'Software' ? (
                      <Layers className="w-3.5 h-3.5 text-cyan-400" />
                    ) : (
                      <Factory className="w-3.5 h-3.5 text-cyan-400" />
                    )}
                    <span>{selectedModel.nodeType}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {NODE_TYPE_HINT[selectedModel.nodeType]}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1 sm:col-span-2">
                  <div className="text-slate-400">Template CSV Associato</div>
                  <div className="font-mono font-semibold text-amber-300 flex items-center gap-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                    <span>{selectedModel.templateCsv}</span>
                  </div>
                </div>
              </div>

              {/* Campi Personalizzazione Istanza in Stabilimento */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800">
                <div className="space-y-1">
                  <label className="text-slate-300 font-semibold block">
                    Nome Identificativo sullo Stabilimento *
                  </label>
                  <input
                    type="text"
                    required
                    value={instanceNome}
                    onChange={e => setInstanceNome(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 font-semibold block">
                    Reparto / Linea di Installazione
                  </label>
                  <input
                    type="text"
                    value={instanceReparto}
                    onChange={e => setInstanceReparto(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 font-semibold flex items-center gap-1.5">
                    <Network className="w-3.5 h-3.5 text-amber-400" />
                    <span>Tag PLC / Endpoint OPC-UA / MQTT</span>
                  </label>
                  <input
                    type="text"
                    value={instancePlcTag}
                    onChange={e => setInstancePlcTag(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-amber-400 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-300 font-semibold flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Stato Operativo Iniziale</span>
                  </label>
                  <select
                    value={instanceStato}
                    onChange={e => setInstanceStato(e.target.value as MachineAsset['stato'])}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-400 cursor-pointer font-mono"
                  >
                    <option value="IN_MARCIA">IN_MARCIA (Operativo)</option>
                    <option value="STANDBY">STANDBY (In Attesa)</option>
                    <option value="ALLARME">ALLARME (Verifica Richiesta)</option>
                  </select>
                </div>
              </div>

              {/* Registrazione su uno o più stabilimenti della stessa società */}
              {targetMode === 'activePlant' && companyPlants.length > 1 && (
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-cyan-400" />
                      <span>
                        Registra sugli stabilimenti di {activeCompanyName || 'questa società'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedTargetPlantIds(companyPlants.map(p => p.id))}
                      className="text-xs font-mono text-cyan-400 hover:underline cursor-pointer"
                    >
                      Seleziona tutti ({companyPlants.length})
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {companyPlants.map(p => {
                      const checked = selectedTargetPlantIds.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 cursor-pointer ${
                            checked
                              ? 'bg-cyan-950/40 border-cyan-500/60 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleTargetPlant(p.id)}
                            className="rounded text-cyan-500 cursor-pointer"
                          />
                          <span className="truncate font-medium">{p.nome}</span>
                          {p.id === activeTenantId && (
                            <span className="text-[10px] font-mono text-cyan-300 shrink-0">
                              (Attivo)
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pulsanti Conferma / Annulla */}
              <div className="pt-2 border-t border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {targetMode === 'form'
                      ? 'Aggiungi al Modulo Stabilimento'
                      : selectedTargetPlantIds.length > 1
                        ? `Registra in ${selectedTargetPlantIds.length} Stabilimenti`
                        : 'Conferma & Registra nello Stabilimento'}
                  </span>
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
