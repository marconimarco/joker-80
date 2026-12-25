import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Folder,
  Link2,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Plus,
  RefreshCw,
  Download,
  FlaskConical,
  Copy,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { FactoryTenant } from '../types/quantum';
import {
  buildSpoolTestKit,
  downloadCsvScenario,
  type SpoolTestScenario,
} from '../utils/spoolTestKitBuilder';

interface SourceRoutingRule {
  id: string;
  pattern: string;
  machineInstanceId: string;
  machineName?: string;
  encyclopediaId?: string | null;
  createdAt: string;
}

interface UnassignedSpoolFile {
  relativePath: string;
  filename: string;
  detectedOemPresetId?: string | null;
  detectedTemplateCode?: string | null;
  sampleColumns: string[];
  rowCount: number;
  firstSeenAt: string;
  lastSeenAt: string;
}

interface Props {
  activeTenant: FactoryTenant;
  isOperator: boolean;
}

export const SpoolRoutingCard: React.FC<Props> = ({ activeTenant, isOperator }) => {
  const [rules, setRules] = useState<SourceRoutingRule[]>([]);
  const [unassignedFiles, setUnassignedFiles] = useState<UnassignedSpoolFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedByFile, setSelectedByFile] = useState<Record<string, string>>({});
  const [newPattern, setNewPattern] = useState('');
  const [newMachineId, setNewMachineId] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [showTestKit, setShowTestKit] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const plantMachines = useMemo(() => {
    const topo = activeTenant?.plantTopology;
    const list: Array<{ id: string; label: string; encyclopediaId?: string | null }> = [];
    if (Array.isArray(topo?.macchinari)) {
      for (const m of topo.macchinari) {
        if (!m?.id) continue;
        list.push({
          id: String(m.id),
          label: `${m.nome || m.id} [${m.id}]`,
          encyclopediaId: m.encyclopediaId || null,
        });
      }
    }
    if (Array.isArray(topo?.flottaAgv)) {
      for (const a of topo.flottaAgv) {
        if (!a?.id) continue;
        list.push({
          id: String(a.id),
          label: `Navetta ${a.id} (${a.modello || 'LGV'})`,
          encyclopediaId: a.encyclopediaId || 'G3-E80-LGV-01',
        });
      }
    }
    return list;
  }, [activeTenant]);

  const testScenarios = useMemo(() => buildSpoolTestKit(plantMachines), [plantMachines]);

  const handleCopyScenario = async (scenario: SpoolTestScenario) => {
    try {
      await navigator.clipboard.writeText(scenario.content);
      setCopiedId(scenario.id);
      setTimeout(() => setCopiedId(prev => (prev === scenario.id ? null : prev)), 1800);
    } catch {
      setFeedback({ ok: false, text: 'Impossibile copiare negli appunti.' });
    }
  };

  const handleDownloadAllScenarios = () => {
    testScenarios.forEach((sc, idx) => {
      setTimeout(() => downloadCsvScenario(sc), idx * 250);
    });
    setFeedback({
      ok: true,
      text: `Download avviato per tutti i ${testScenarios.length} CSV di test (tarati su ${activeTenant.nome}).`,
    });
  };

  const toneClasses: Record<SpoolTestScenario['tone'], string> = {
    emerald: 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300',
    rose: 'bg-rose-950/40 border-rose-500/40 text-rose-300',
    amber: 'bg-amber-950/40 border-amber-500/40 text-amber-300',
    cyan: 'bg-cyan-950/40 border-cyan-500/40 text-cyan-300',
    indigo: 'bg-indigo-950/40 border-indigo-500/40 text-indigo-300',
    slate: 'bg-slate-800/80 border-slate-600/60 text-slate-300',
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/daemon/routing-rules?plantId=${encodeURIComponent(activeTenant.id)}`);
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (data?.success) {
          setRules(Array.isArray(data.rules) ? data.rules : []);
          setUnassignedFiles(Array.isArray(data.unassignedFiles) ? data.unassignedFiles : []);
        }
      }
    } catch {
      // Transient network error ignored
    } finally {
      setLoading(false);
    }
  }, [activeTenant.id]);

  useEffect(() => {
    void loadData();
    const timer = setInterval(() => void loadData(), 15000);
    return () => clearInterval(timer);
  }, [loadData]);

  const saveRule = async (pattern: string, machineInstanceId: string) => {
    const trimmedPat = pattern.trim();
    if (!trimmedPat || !machineInstanceId) {
      setFeedback({ ok: false, text: 'Inserisci un nome file/sottocartella e seleziona una macchina.' });
      return;
    }
    const targetMachine = plantMachines.find(m => m.id === machineInstanceId);
    try {
      const res = await fetch('/api/daemon/routing-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plantId: activeTenant.id,
          pattern: trimmedPat,
          machineInstanceId,
          machineName: targetMachine?.label.split(' [')[0] || machineInstanceId,
          encyclopediaId: targetMachine?.encyclopediaId || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setRules(Array.isArray(data.rules) ? data.rules : []);
        setUnassignedFiles(Array.isArray(data.unassignedFiles) ? data.unassignedFiles : []);
        setNewPattern('');
        setFeedback({ ok: true, text: `Regola salvata: "${trimmedPat}" -> ${machineInstanceId}. Il demone la applicherà automaticamente.` });
      } else {
        setFeedback({ ok: false, text: data?.error || 'Errore nel salvataggio della regola.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'Errore di rete durante il salvataggio della regola.' });
    }
  };

  const deleteRule = async (ruleId: string) => {
    try {
      const res = await fetch(
        `/api/daemon/routing-rules?plantId=${encodeURIComponent(activeTenant.id)}&ruleId=${encodeURIComponent(ruleId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (res.ok && data?.success) {
        setRules(Array.isArray(data.rules) ? data.rules : []);
        setUnassignedFiles(Array.isArray(data.unassignedFiles) ? data.unassignedFiles : []);
        setFeedback({ ok: true, text: 'Regola rimossa.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'Errore nella rimozione della regola.' });
    }
  };

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h4 className="text-sm font-bold font-mono text-white flex items-center gap-2">
            <Link2 className="w-4 h-4 text-cyan-400" />
            <span>File Spool & Associazioni Macchina ({activeTenant.nome})</span>
          </h4>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Se una macchina esporta un CSV senza colonna ID (es. <code className="text-cyan-300 font-mono">export.csv</code>), mettilo in una sottocartella <code className="text-cyan-300 font-mono">spool/&lt;ID_MACCHINA&gt;/</code> oppure abbinalo qui una volta sola.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-mono flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Aggiorna</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-2.5 rounded-xl border text-xs font-mono flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
          }`}
        >
          {feedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Quarantine Inbox: unassigned anonymous CSV files */}
      <div className="space-y-2">
        <div className="text-xs font-mono font-bold text-amber-300 flex items-center gap-2">
          <Folder className="w-4 h-4" />
          <span>File da assegnare ({unassignedFiles.length})</span>
        </div>

        {unassignedFiles.length === 0 ? (
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs font-sans text-slate-400">
            Nessun file anonimo in attesa. Ogni CSV arrivato finora contiene già un ID macchina o è coperto da una regola attiva.
          </div>
        ) : (
          <div className="space-y-2">
            {unassignedFiles.map(file => {
              const chosenId = selectedByFile[file.relativePath] || '';
              return (
                <div
                  key={file.relativePath}
                  className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/40 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs font-mono"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="font-bold text-amber-200 truncate">{file.relativePath}</div>
                    <div className="text-[11px] text-slate-400 font-sans">
                      {file.detectedOemPresetId ? `Formato rilevato: ${file.detectedOemPresetId} • ` : ''}
                      {file.detectedTemplateCode ? `${file.detectedTemplateCode} • ` : ''}
                      Colonne: {file.sampleColumns.join(', ') || '—'}
                    </div>
                  </div>
                  {!isOperator && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={chosenId}
                        onChange={e => setSelectedByFile(prev => ({ ...prev, [file.relativePath]: e.target.value }))}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                      >
                        <option value="">Scegli macchina...</option>
                        {plantMachines.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!chosenId}
                        onClick={() => void saveRule(file.relativePath, chosenId)}
                        className="px-3 py-1.5 rounded-lg bg-amber-600/30 hover:bg-amber-600/50 border border-amber-500/50 text-amber-100 font-bold cursor-pointer disabled:opacity-40"
                      >
                        Assegna &amp; Ricorda
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Saved Rules + Manual Creator */}
      <div className="space-y-2 pt-2 border-t border-slate-800">
        <div className="text-xs font-mono font-bold text-cyan-300">
          Regole di Associazione Attive ({rules.length})
        </div>

        {rules.length > 0 && (
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {rules.map(rule => (
              <div
                key={rule.id}
                className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs font-mono"
              >
                <div className="truncate">
                  <code className="text-cyan-300">{rule.pattern}</code>
                  <span className="text-slate-500 mx-2">→</span>
                  <span className="text-white font-bold">{rule.machineName || rule.machineInstanceId}</span>
                  <span className="text-slate-500 ml-1.5">[{rule.machineInstanceId}]</span>
                </div>
                {!isOperator && (
                  <button
                    type="button"
                    onClick={() => void deleteRule(rule.id)}
                    title="Rimuovi regola"
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {!isOperator && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1 text-xs font-mono">
            <input
              type="text"
              placeholder="Nome file o sottocartella (es. linea2/ oppure export.csv)"
              value={newPattern}
              onChange={e => setNewPattern(e.target.value)}
              className="sm:col-span-5 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500"
            />
            <select
              value={newMachineId}
              onChange={e => setNewMachineId(e.target.value)}
              className="sm:col-span-5 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
            >
              <option value="">Seleziona macchina destinataria...</option>
              {plantMachines.map(m => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void saveRule(newPattern, newMachineId)}
              className="sm:col-span-2 px-3 py-2 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-500/40 text-cyan-100 font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Aggiungi</span>
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Spool Test CSV Kit */}
      <div className="pt-2 border-t border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowTestKit(v => !v)}
            className="text-xs font-mono font-bold text-emerald-300 hover:text-emerald-200 flex items-center gap-2 cursor-pointer"
          >
            <FlaskConical className="w-4 h-4" />
            <span>Kit Test CSV Pronti ({testScenarios.length} scenari per {activeTenant.nome})</span>
            {showTestKit ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showTestKit && (
            <button
              type="button"
              onClick={handleDownloadAllScenarios}
              className="px-3 py-1.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-100 text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Scarica tutti ({testScenarios.length})</span>
            </button>
          )}
        </div>

        {showTestKit && (
          <div className="space-y-2">
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] font-sans text-slate-300">
              Scarica i file di prova e inseriscili uno alla volta in <code className="text-cyan-300 font-mono">C:\JOKER80\spool\</code> (o nella sottocartella indicata) mentre il demone gira sul tuo PC. Ad ogni nuovo CSV il demone invia subito il pacchetto entro 5 secondi.
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
              {testScenarios.map(sc => (
                <div
                  key={sc.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${toneClasses[sc.tone]}`}>
                        {sc.badge}
                      </span>
                      <code className="text-[11px] font-mono text-slate-400 truncate">{sc.filename}</code>
                    </div>
                    <div className="text-xs font-mono font-bold text-white">{sc.title}</div>
                    <p className="text-[11px] font-sans text-slate-400 leading-snug">{sc.description}</p>
                    <div className="text-[11px] font-sans text-slate-300">
                      <span className="font-semibold text-cyan-300">Dove:</span>{' '}
                      <code className="font-mono text-[10px] text-cyan-200">{sc.targetFolder}</code>
                    </div>
                    <div className="text-[11px] font-sans text-emerald-200/90 leading-snug">
                      <span className="font-semibold">Risultato atteso:</span> {sc.expectedResult}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => downloadCsvScenario(sc)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-mono font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Scarica CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyScenario(sc)}
                      title="Copia contenuto CSV"
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-mono flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedId === sc.id ? 'Copiato' : 'Copia'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
