import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Clock,
  Terminal,
  Save,
  Download,
  Check,
  Copy,
  AlertCircle,
  CheckCircle2,
  Activity,
  Zap,
  Radio,
  RefreshCw,
  Play,
  Layers,
  ShieldCheck,
  Server,
  Folder,
  HardDrive,
  Laptop,
  Globe,
  Signal,
  CheckCircle,
  Lock,
  Key,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  BellRing,
  FileText,
  Mail,
  Plus,
  Trash2,
  Sliders,
} from 'lucide-react';
import { FactoryTenant, UserAccount } from '../types/quantum';
import { PlantTelemetryHistoryService } from '../services/plantTelemetryHistory';
import {
  ALLOWED_SUMMARY_PRESETS_MIN,
  createDefaultTelemetryPolicyConfig,
  LOCAL_CHECK_INTERVAL_SEC,
  MIN_NORMAL_SUMMARY_MINUTES,
  sanitizeEmailList,
  type CustomParamRule,
  type TelemetryDaemonPolicyConfig,
} from '../types/telemetryPolicy';
import { signTelemetryPayloadBrowser } from '../utils/telemetrySigner';
import {
  buildDockerComposeContent,
  buildLinuxInstallContent,
  buildMacInstallContent,
  buildPlantMachinesManifest,
  buildPlantMachinesManifestJson,
  buildPythonDaemonSource,
  buildWindowsBatContent,
} from '../utils/daemonScriptBuilder';
import { SpoolRoutingCard } from './SpoolRoutingCard';

interface Props {
  activeTenant: FactoryTenant;
  currentUser: UserAccount;
  telemetryHistory: any[];
  onRefreshTelemetry: () => void;
  availableTenants?: FactoryTenant[];
  onSelectTenant?: (tenant: FactoryTenant) => void;
}

type OSType = 'linux' | 'mac' | 'windows' | 'docker';

interface WeeklyReportItem {
  id: string;
  stabilimentoId: string;
  stabilimentoNome: string;
  weekStartIso: string;
  weekEndIso: string;
  totalPacketsAnalyzed: number;
  alertsCount: number;
  summariesCount: number;
  pdfHashSha256: string;
  recipientsJson: string[];
  emailSent: boolean;
  emailError?: string | null;
  detailedRowsDeleted: number;
  syntheticRecordId?: string | null;
  createdAt: string;
}

export const DaemonFrequencyPanel: React.FC<Props> = ({
  activeTenant,
  currentUser,
  telemetryHistory,
  onRefreshTelemetry,
  availableTenants,
  onSelectTenant,
}) => {
  const [policy, setPolicy] = useState<TelemetryDaemonPolicyConfig>(() => createDefaultTelemetryPolicyConfig());
  const [summaryMinutesInput, setSummaryMinutesInput] = useState<number>(MIN_NORMAL_SUMMARY_MINUTES);
  const [antiNoiseInput, setAntiNoiseInput] = useState<number>(2);
  const [recipientsInput, setRecipientsInput] = useState<string>('');
  const [newParamKey, setNewParamKey] = useState<string>('');
  const [newParamLabel, setNewParamLabel] = useState<string>('');
  const [newParamDelta, setNewParamDelta] = useState<number>(20);
  const [newParamMax, setNewParamMax] = useState<string>('');

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);

  const [selectedOS, setSelectedOS] = useState<OSType>('windows');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const [gatewayClient, setGatewayClient] = useState<any>(null);
  const [physicalCount, setPhysicalCount] = useState<number>(0);
  const [browserSimCount, setBrowserSimCount] = useState<number>(0);
  const [predictiveAlerts, setPredictiveAlerts] = useState<any[]>([]);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState<boolean>(false);
  const [lastStatusCheckedAt, setLastStatusCheckedAt] = useState<string | null>(null);

  const [weeklyReports, setWeeklyReports] = useState<WeeklyReportItem[]>([]);
  const [smtpConfigured, setSmtpConfigured] = useState<boolean>(false);
  const [isRunningWeeklyReport, setIsRunningWeeklyReport] = useState(false);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [weeklyFeedback, setWeeklyFeedback] = useState<{ success: boolean; message: string; reportId?: string; stabilimentoId?: string; weekEndIso?: string } | null>(null);
  const [showThresholdDetails, setShowThresholdDetails] = useState(false);
  const [showAdvancedCustomParams, setShowAdvancedCustomParams] = useState(false);

  const serverOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const isOperator =
    currentUser.ruolo === 'Operatore di Linea' ||
    currentUser.ruolo?.toLowerCase().includes('operatore');

  const activeGatewayKey =
    activeTenant.wmsApiKey ||
    `JOKER80-NIS2-${(activeTenant.id || 'PEDRIGNANO').toUpperCase()}-GW-2026`;

  const lastHistoryCountRef = React.useRef<number | null>(null);

  const loadWeeklyReports = useCallback(() => {
    fetch(`/api/reports/weekly?stabilimentoId=${encodeURIComponent(activeTenant.id)}`)
      .then(async res => {
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) return await res.json();
        return null;
      })
      .then(data => {
        if (data?.success) {
          setWeeklyReports(Array.isArray(data.reports) ? data.reports : []);
          setSmtpConfigured(Boolean(data.smtpConfigured));
        }
      })
      .catch(() => {});
  }, [activeTenant.id]);

  const fetchGatewayStatus = useCallback((isManual = false) => {
    if (isManual) setIsRefreshingStatus(true);
    fetch(`/api/telemetry/latest?stabilimentoId=${encodeURIComponent(activeTenant.id)}`, { cache: 'no-store' })
      .then(async res => {
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) return await res.json();
        return null;
      })
      .then(data => {
        if (data?.success) {
          if (data.activeGatewayClient !== undefined) setGatewayClient(data.activeGatewayClient);
          if (data.physicalPacketsCount !== undefined) setPhysicalCount(data.physicalPacketsCount);
          if (data.browserSimPacketsCount !== undefined) setBrowserSimCount(data.browserSimPacketsCount);
          if (Array.isArray(data.latestPredictiveAlerts)) setPredictiveAlerts(data.latestPredictiveAlerts);
          if (typeof data.historyCountForPlant === 'number') {
            if (
              lastHistoryCountRef.current !== null &&
              data.historyCountForPlant !== lastHistoryCountRef.current
            ) {
              PlantTelemetryHistoryService.syncFromServer().catch(() => {});
            }
            lastHistoryCountRef.current = data.historyCountForPlant;
          }
          setLastStatusCheckedAt(new Date().toLocaleTimeString('it-IT'));
          onRefreshTelemetry();
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isManual) setIsRefreshingStatus(false);
      });
  }, [onRefreshTelemetry, activeTenant.id]);

  useEffect(() => {
    fetchGatewayStatus();
    loadWeeklyReports();
    const interval = setInterval(fetchGatewayStatus, 2500);
    return () => clearInterval(interval);
  }, [fetchGatewayStatus, loadWeeklyReports]);

  // Load saved telemetry policy config
  useEffect(() => {
    fetch('/api/telemetry/config')
      .then(async res => {
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) return await res.json();
        return null;
      })
      .then(data => {
        if (data?.config) {
          const cfg = data.config as TelemetryDaemonPolicyConfig;
          setPolicy(cfg);
          setSummaryMinutesInput(
            Math.max(MIN_NORMAL_SUMMARY_MINUTES, Number(cfg.normalSummaryIntervalMinutes || 20))
          );
          setAntiNoiseInput(Math.max(1, Number(cfg.antiNoiseConsecutiveReadings || 2)));
        }
      })
      .catch(() => {});
  }, []);

  // Keep recipient input synced with active plant config
  useEffect(() => {
    const existing = policy.weeklyReport?.recipientsByPlant?.[activeTenant.id] || [];
    setRecipientsInput(existing.join(', '));
  }, [activeTenant.id, policy.weeklyReport]);

  const activeTopologyKeys = useMemo(() => {
    const set = new Set<string>();
    const topo = activeTenant.plantTopology;
    if (!topo) return set;
    (topo.macchinari || []).forEach(m => {
      if (m.tipo) set.add(m.tipo);
      if (m.id) set.add(m.id);
    });
    if ((topo.fasciatoriSilkworm?.length || 0) > 0 || (topo.fasciatoriBema?.length || 0) > 0 || (topo.deepDataNodes?.fasciatoriSilkworm?.length || 0) > 0) {
      set.add('BEMA_FASCIATORE');
    }
    if ((topo.flottaAgv?.length || 0) > 0) set.add('FLOTTA_LGV');
    if ((topo.baie?.length || 0) > 0) set.add('BAIE_INBOUND_OUTBOUND');
    if ((topo.isolePallettizzazione?.length || 0) > 0 || (topo.isoleRobotPallettizzazione?.length || 0) > 0 || (topo.deepDataNodes?.isolePallettizzazione?.length || 0) > 0) {
      set.add('ISOLA_ROBOT');
    }
    if (topo.controlloWoodpecker || topo.deepDataNodes?.controlloWoodpecker) {
      set.add('WOODPECKER');
    }
    if ((topo.etichettatriciRaptor?.length || 0) > 0 || (topo.deepDataNodes?.etichettatriciRaptor?.length || 0) > 0) {
      set.add('RAPTOR');
    }
    return set;
  }, [activeTenant.plantTopology]);

  const effectiveSummaryMinutes = Math.max(
    MIN_NORMAL_SUMMARY_MINUTES,
    Math.floor(Number(summaryMinutesInput) || MIN_NORMAL_SUMMARY_MINUTES)
  );
  const isSummaryTooLow = Number(summaryMinutesInput) < MIN_NORMAL_SUMMARY_MINUTES;
  const maxNormalPacketsPerDay = Math.floor(1440 / effectiveSummaryMinutes);
  const estimatedKBytesPerDay = Math.round(maxNormalPacketsPerDay * 1.4);

  const savePolicyToServer = async (
    overrideSummaryMin?: number,
    overridePolicy?: TelemetryDaemonPolicyConfig
  ) => {
    const targetMinutes = Math.floor(
      Number(overrideSummaryMin !== undefined ? overrideSummaryMin : summaryMinutesInput)
    );
    if (!Number.isFinite(targetMinutes) || targetMinutes < MIN_NORMAL_SUMMARY_MINUTES) {
      setFeedback({
        success: false,
        message: `Valore non consentito: in condizioni normali l'intervallo di invio riepilogativo non può essere inferiore a ${MIN_NORMAL_SUMMARY_MINUTES} minuti.`,
      });
      return;
    }

    const basePolicy = overridePolicy || policy;
    const updatedRecipients = sanitizeEmailList(recipientsInput);
    const nextPayload: TelemetryDaemonPolicyConfig = {
      ...basePolicy,
      localCheckIntervalSec: LOCAL_CHECK_INTERVAL_SEC,
      normalSummaryIntervalMinutes: targetMinutes,
      antiNoiseConsecutiveReadings: Math.max(1, Math.min(10, Math.floor(antiNoiseInput || 2))),
      weeklyReport: {
        ...basePolicy.weeklyReport,
        recipientsByPlant: {
          ...(basePolicy.weeklyReport?.recipientsByPlant || {}),
          [activeTenant.id]: updatedRecipients,
        },
      },
      updatedBy: `${currentUser.nomeCompleto || currentUser.username} (${currentUser.ruolo})`,
      activePlant: activeTenant.nome,
    };

    setIsSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/telemetry/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextPayload),
      });
      const data = await res.json();
      if (res.ok && data.success && data.config) {
        setPolicy(data.config);
        setSummaryMinutesInput(data.config.normalSummaryIntervalMinutes);
        setAntiNoiseInput(data.config.antiNoiseConsecutiveReadings);
        setFeedback({
          success: true,
          message: `Regole salvate: controllo locale fisso a 5s (silenzioso se normale), invio selettivo immediato su allerta (anti-rumore ${data.config.antiNoiseConsecutiveReadings}x), riepilogo normale ogni ${data.config.normalSummaryIntervalMinutes} minuti.`,
        });
      } else {
        setFeedback({
          success: false,
          message: data.error || 'Errore durante il salvataggio delle regole daemon.',
        });
      }
    } catch (err: any) {
      setFeedback({
        success: false,
        message: 'Impossibile contattare il server: ' + (err?.message || err),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleApplySummaryPreset = (minutes: number) => {
    setSummaryMinutesInput(minutes);
    void savePolicyToServer(minutes);
  };

  const handleToggleCustomParam = (key: string) => {
    if (isOperator) return;
    setPolicy(prev => ({
      ...prev,
      alertRules: {
        ...prev.alertRules,
        customParams: prev.alertRules.customParams.map(item =>
          item.key === key ? { ...item, enabled: !item.enabled } : item
        ),
      },
    }));
  };

  const handleUpdateCustomParam = (key: string, field: 'deltaPct' | 'maxAbsolute', value: string) => {
    if (isOperator) return;
    setPolicy(prev => ({
      ...prev,
      alertRules: {
        ...prev.alertRules,
        customParams: prev.alertRules.customParams.map(item => {
          if (item.key !== key) return item;
          if (field === 'deltaPct') {
            return { ...item, deltaPct: Math.max(1, Number(value) || 20) };
          }
          return {
            ...item,
            maxAbsolute: value.trim() === '' ? undefined : Number(value),
          };
        }),
      },
    }));
  };

  const handleAddCustomParam = () => {
    if (isOperator) return;
    const cleanKey = newParamKey.trim().replace(/[^a-zA-Z0-9_.-]/g, '');
    if (!cleanKey) return;
    if (policy.alertRules.customParams.some(p => p.key === cleanKey)) {
      setFeedback({ success: false, message: `Il parametro "${cleanKey}" è già presente nella lista.` });
      return;
    }
    const added: CustomParamRule = {
      key: cleanKey,
      label: newParamLabel.trim() || cleanKey,
      machineKey: activeTenant.plantTopology?.macchinari?.[0]?.tipo || 'BEMA_FASCIATORE',
      enabled: true,
      deltaPct: Math.max(1, Math.min(500, Number(newParamDelta) || 20)),
      maxAbsolute: newParamMax.trim() !== '' ? Number(newParamMax) : undefined,
    };
    setPolicy(prev => ({
      ...prev,
      alertRules: {
        ...prev.alertRules,
        customParams: [...prev.alertRules.customParams, added],
      },
    }));
    setNewParamKey('');
    setNewParamLabel('');
    setNewParamDelta(20);
    setNewParamMax('');
  };

  const handleRemoveCustomParam = (key: string) => {
    if (isOperator) return;
    setPolicy(prev => ({
      ...prev,
      alertRules: {
        ...prev.alertRules,
        customParams: prev.alertRules.customParams.filter(p => p.key !== key),
      },
    }));
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleSendTestTelemetry = async (mode: 'SUMMARY_20M' | 'ALERT_5S') => {
    setIsSendingTest(true);
    setTestResult(null);

    const payload =
      mode === 'ALERT_5S'
        ? {
            packetType: 'ALERT_5S',
            plantId: activeTenant.id,
            plantName: activeTenant.nome,
            macchinarioId: 'bema-silkworm-01',
            nome: `Fasciatore BEMA Silkworm (${activeTenant.nome})`,
            tipo: 'BEMA_FASCIATORE',
            stato: 'ALLARME',
            // Invio SELETTIVO: contiene SOLO il singolo parametro in anomalia
            parametri: {
              vibrazioneCuscinettiG: 0.78,
            },
            alertedParams: {
              vibrazioneCuscinettiG: {
                categoria: 'VIBRAZIONI_MECCANICHE',
                valoreAttuale: 0.78,
                mediaRecente: 0.36,
                variazionePct: 116.7,
                lettureConsecutive: antiNoiseInput,
                motivo: `Picco vibrazione +116.7% oltre soglia (+${policy.alertRules.vibrations.deltaPct}% / max ${policy.alertRules.vibrations.maxAbsoluteG}g)`,
              },
            },
            nodeMetadata: {
              os: selectedOS === 'linux' ? 'Linux IPC (systemd)' : selectedOS === 'mac' ? 'Apple Mac (launchd)' : selectedOS === 'windows' ? 'Windows IPC' : 'Docker Container',
              plantId: activeTenant.id,
              plantName: activeTenant.nome,
              testTriggeredBy: currentUser.username,
            },
            timestamp: new Date().toISOString(),
          }
        : {
            packetType: 'SUMMARY_20M',
            plantId: activeTenant.id,
            plantName: activeTenant.nome,
            macchinarioId: 'bema-silkworm-01',
            nome: `Fasciatore BEMA Silkworm (${activeTenant.nome})`,
            tipo: 'BEMA_FASCIATORE',
            stato: 'IN_MARCIA',
            parametri: {
              velocitaRotazioneRpm: 34.4,
              tensioneFilmPreStiroPct: 295,
              temperaturaInverterC: 51.9,
              palletOra: 84,
              vibrazioneCuscinettiG: 0.36,
              potenzaKw: 84.2,
              correnteInverterA: 22.4,
              cadenzaControlloLocaleSec: LOCAL_CHECK_INTERVAL_SEC,
              cadenzaRiepilogoMin: effectiveSummaryMinutes,
            },
            summaryStats: {
              windowMinutes: effectiveSummaryMinutes,
              sampleCount: Math.round((effectiveSummaryMinutes * 60) / LOCAL_CHECK_INTERVAL_SEC),
              averages: {
                velocitaRotazioneRpm: 34.4,
                temperaturaInverterC: 51.9,
                vibrazioneCuscinettiG: 0.36,
                potenzaKw: 84.2,
              },
              peaks: {
                velocitaRotazioneRpm: { min: 33.8, max: 35.1 },
                temperaturaInverterC: { min: 50.6, max: 53.2 },
                vibrazioneCuscinettiG: { min: 0.33, max: 0.39 },
                potenzaKw: { min: 80.1, max: 87.5 },
              },
            },
            lgv: {
              id: 'LGV-04',
              modello: 'E80 CB60 Fast-Drop',
              batteriaSoC: 91,
              velocitaMs: 1.75,
              missione: `Riepilogo periodico impianto (ogni ${effectiveSummaryMinutes}m)`,
            },
            nodeMetadata: {
              os: selectedOS === 'linux' ? 'Linux IPC (systemd)' : selectedOS === 'mac' ? 'Apple Mac (launchd)' : selectedOS === 'windows' ? 'Windows IPC' : 'Docker Container',
              plantId: activeTenant.id,
              plantName: activeTenant.nome,
              testTriggeredBy: currentUser.username,
            },
            timestamp: new Date().toISOString(),
          };

    try {
      const signed = await signTelemetryPayloadBrowser(payload, activeGatewayKey);
      const res = await fetch('/api/telemetry/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Industrial-Gateway-Key': activeGatewayKey,
          'X-Payload-Timestamp': signed.timestamp,
          'X-Payload-Signature': signed.signature,
          'X-Packet-Type': mode,
        },
        body: signed.rawBody,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTestResult(
          mode === 'ALERT_5S'
            ? `Allerta Selettiva 5s verificata con HMAC-SHA256! ID: ${data.packetId} • Allarmi predittivi generati: ${(data.predictiveAlerts || []).length}`
            : `Riepilogo Periodico (${effectiveSummaryMinutes}m) verificato con HMAC-SHA256! ID: ${data.packetId} • Hash: ${String(data.payloadHash || '').slice(0, 12)}...`
        );
        PlantTelemetryHistoryService.syncFromServer().catch(() => {});
        fetchGatewayStatus();
        window.dispatchEvent(new CustomEvent('telemetry-alert-received', { detail: { tenantId: activeTenant.id, packetType: mode } }));
      } else {
        setTestResult(`Errore: ${data.error || 'Invio non riuscito'}`);
      }
    } catch (e: any) {
      setTestResult(`Errore di connessione: ${e.message}`);
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleDownloadWeeklyPdf = async (
    reportId: string,
    stabilimentoId: string,
    weekEndIso?: string
  ) => {
    setDownloadingPdfId(reportId);
    try {
      const res = await fetch(`/api/reports/weekly/${encodeURIComponent(reportId)}/pdf`, {
        method: 'GET',
        headers: {
          Accept: 'application/pdf',
          'X-Industrial-Gateway-Key': activeGatewayKey,
        },
        cache: 'no-store',
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok) {
        let errText = `Errore server (${res.status})`;
        if (ct.includes('application/json')) {
          const j = await res.json().catch(() => null);
          if (j?.error) errText = String(j.error);
        }
        setWeeklyFeedback({
          success: false,
          message: `Download PDF non riuscito: ${errText}`,
        });
        return;
      }
      if (!ct.includes('application/pdf')) {
        setWeeklyFeedback({
          success: false,
          message: 'Download PDF interrotto: il server non ha restituito un documento PDF valido.',
        });
        return;
      }
      const arrayBuf = await res.arrayBuffer();
      const header = new Uint8Array(arrayBuf.slice(0, 5));
      const isPdfMagic =
        header.length === 5 &&
        header[0] === 0x25 && // %
        header[1] === 0x50 && // P
        header[2] === 0x44 && // D
        header[3] === 0x46 && // F
        header[4] === 0x2d;   // -
      if (!isPdfMagic) {
        setWeeklyFeedback({
          success: false,
          message: 'Il file ricevuto risulta danneggiato o non è un PDF valido. Prova a rigenerare il report.',
        });
        return;
      }
      const blob = new Blob([arrayBuf], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const safePlant = String(stabilimentoId || 'impianto').replace(/[^a-zA-Z0-9_-]/g, '_');
      const dateTag = String(weekEndIso || '').slice(0, 10) || 'report';
      const a = document.createElement('a');
      a.href = url;
      a.download = `Report_Settimanale_${safePlant}_${dateTag}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err: any) {
      setWeeklyFeedback({
        success: false,
        message: 'Errore di rete durante il download del PDF: ' + (err?.message || err),
      });
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const applyQuickStep2Profile = (profile: 'standard' | 'sensitive' | 'eco') => {
    if (isOperator) return;
    if (profile === 'standard') {
      setAntiNoiseInput(2);
      setSummaryMinutesInput(20);
      setPolicy(prev => ({
        ...prev,
        normalSummaryIntervalMinutes: 20,
        antiNoiseConsecutiveReadings: 2,
        alertRules: {
          ...prev.alertRules,
          vibrations: { ...prev.alertRules.vibrations, enabled: true, deltaPct: 20, maxAbsoluteG: 0.65 },
          temperatures: { ...prev.alertRules.temperatures, enabled: true, deltaPct: 15, maxAbsoluteC: 65 },
          powerCurrent: { ...prev.alertRules.powerCurrent, enabled: true, deltaPct: 25, maxAbsoluteKw: 120, maxAbsoluteA: 48 },
          plcErrors: { ...prev.alertRules.plcErrors, enabled: true, immediateBypassAntiNoise: true },
        },
      }));
    } else if (profile === 'sensitive') {
      setAntiNoiseInput(1);
      setSummaryMinutesInput(20);
      setPolicy(prev => ({
        ...prev,
        normalSummaryIntervalMinutes: 20,
        antiNoiseConsecutiveReadings: 1,
        alertRules: {
          ...prev.alertRules,
          vibrations: { ...prev.alertRules.vibrations, enabled: true, deltaPct: 12, maxAbsoluteG: 0.5 },
          temperatures: { ...prev.alertRules.temperatures, enabled: true, deltaPct: 10, maxAbsoluteC: 58 },
          powerCurrent: { ...prev.alertRules.powerCurrent, enabled: true, deltaPct: 15, maxAbsoluteKw: 105, maxAbsoluteA: 42 },
          plcErrors: { ...prev.alertRules.plcErrors, enabled: true, immediateBypassAntiNoise: true },
        },
      }));
    } else {
      setAntiNoiseInput(3);
      setSummaryMinutesInput(60);
      setPolicy(prev => ({
        ...prev,
        normalSummaryIntervalMinutes: 60,
        antiNoiseConsecutiveReadings: 3,
        alertRules: {
          ...prev.alertRules,
          vibrations: { ...prev.alertRules.vibrations, enabled: true, deltaPct: 30, maxAbsoluteG: 0.8 },
          temperatures: { ...prev.alertRules.temperatures, enabled: true, deltaPct: 20, maxAbsoluteC: 72 },
          powerCurrent: { ...prev.alertRules.powerCurrent, enabled: true, deltaPct: 30, maxAbsoluteKw: 135, maxAbsoluteA: 55 },
          plcErrors: { ...prev.alertRules.plcErrors, enabled: true, immediateBypassAntiNoise: true },
        },
      }));
    }
  };

  const handleRunWeeklyReportNow = async () => {
    if (isOperator) return;
    setIsRunningWeeklyReport(true);
    setWeeklyFeedback(null);
    const emails = sanitizeEmailList(recipientsInput);
    let storedMachineAlerts: Array<Record<string, any>> = [];
    try {
      const raw = localStorage.getItem(`joker_machine_alerts_${activeTenant.id}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) storedMachineAlerts = parsed;
      }
    } catch {}
    try {
      const res = await fetch('/api/reports/weekly/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Industrial-Gateway-Key': activeGatewayKey,
          'X-User-Role': currentUser.ruolo || '',
        },
        body: JSON.stringify({
          stabilimentoId: activeTenant.id,
          stabilimentoNome: activeTenant.nome,
          azienda: activeTenant.azienda,
          recipients: emails,
          machineAlerts: storedMachineAlerts,
        }),
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!ct.includes('application/json')) {
        setWeeklyFeedback({
          success: false,
          message: `Risposta non valida dal server (${res.status}). Verifica che il server sia attivo e riprova.`,
        });
        return;
      }
      const data = await res.json();
      if (typeof data.smtpConfigured === 'boolean') {
        setSmtpConfigured(data.smtpConfigured);
      }
      const hashShort = String(data.pdfHashSha256 || '').slice(0, 12);
      if (res.ok && data.success && data.emailSent) {
        setWeeklyFeedback({
          success: true,
          message: `Report PDF certificato generato (${hashShort}...) e inviato via email a ${emails.join(', ')}. Database pulito: ${data.detailedRowsDeleted} record settimanali eliminati e 1 riga sintetica conservata.`,
          reportId: data.reportId,
          stabilimentoId: data.stabilimentoId || activeTenant.id,
          weekEndIso: data.weekEndIso,
        });
      } else if (res.ok && data.reportId && !data.emailSent) {
        setWeeklyFeedback({
          success: false,
          message: `PDF certificato pronto (Hash ${hashShort}...), ma invio email non riuscito: ${data.error || 'SMTP non configurato'}. Nessun record eliminato dal database.`,
          reportId: data.reportId,
          stabilimentoId: data.stabilimentoId || activeTenant.id,
          weekEndIso: data.weekEndIso,
        });
      } else {
        setWeeklyFeedback({
          success: false,
          message: data.error || 'Impossibile completare la chiusura settimanale.',
        });
      }
      loadWeeklyReports();
      PlantTelemetryHistoryService.syncFromServer().catch(() => {});
      onRefreshTelemetry();
    } catch (err: any) {
      setWeeklyFeedback({
        success: false,
        message: 'Errore chiamata chiusura settimanale: ' + (err?.message || err),
      });
    } finally {
      setIsRunningWeeklyReport(false);
    }
  };

  const downloadAsBlob = (content: string, filename: string, mimeType = 'text/plain;charset=utf-8') => {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error('Download error:', err);
    }
  };

  const effectivePolicyForScripts = useMemo<TelemetryDaemonPolicyConfig>(
    () => ({
      ...policy,
      localCheckIntervalSec: LOCAL_CHECK_INTERVAL_SEC,
      normalSummaryIntervalMinutes: effectiveSummaryMinutes,
      antiNoiseConsecutiveReadings: Math.max(1, Math.min(10, Math.floor(antiNoiseInput || 2))),
    }),
    [policy, effectiveSummaryMinutes, antiNoiseInput]
  );

  const plantManifest = useMemo(() => buildPlantMachinesManifest(activeTenant), [activeTenant]);
  const plantManifestJson = useMemo(() => buildPlantMachinesManifestJson(activeTenant), [activeTenant]);

  const bundleParams = useMemo(
    () => ({
      serverOrigin,
      gatewayKey: activeGatewayKey,
      plantId: activeTenant.id,
      plantName: activeTenant.nome,
      azienda: activeTenant.azienda,
      policy: effectivePolicyForScripts,
      manifestJson: plantManifestJson,
    }),
    [serverOrigin, activeGatewayKey, activeTenant.id, activeTenant.nome, activeTenant.azienda, effectivePolicyForScripts, plantManifestJson]
  );

  const pythonDaemonContent = useMemo(() => buildPythonDaemonSource(bundleParams), [bundleParams]);
  const windowsBatFullContent = useMemo(() => buildWindowsBatContent(bundleParams), [bundleParams]);
  const linuxInstallContent = useMemo(() => buildLinuxInstallContent(bundleParams), [bundleParams]);
  const macInstallContent = useMemo(() => buildMacInstallContent(bundleParams), [bundleParams]);
  const dockerComposeContent = useMemo(() => buildDockerComposeContent(bundleParams), [bundleParams]);

  const wizardSteps = [
    { step: 1 as const, label: 'Sistema Operativo', short: '1. Sistema' },
    { step: 2 as const, label: 'Regole 5s & >=20m', short: '2. Soglie & Invii' },
    { step: 3 as const, label: 'Scarica i 2 File', short: '3. Download' },
    { step: 4 as const, label: 'Salvataggio & Avvio', short: '4. Installazione' },
    { step: 5 as const, label: 'Handshake, Feed & PDF', short: '5. Live & Report' },
  ];

  const safeTenantFileId = (activeTenant.id || 'plant').toLowerCase().replace(/[^a-z0-9_-]/g, '_');

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <div className="bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border-2 border-cyan-500/50 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-cyan-500/30 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 shrink-0 shadow-lg shadow-cyan-500/20">
              <Laptop className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white font-mono tracking-tight">
                  Wizard Gateway Demoni & Regole Telemetria Selettiva
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  Passaggio {wizardStep} di 5
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 font-sans mt-1">
                Controllo locale fisso a 5 secondi (zero traffico se normale), invio selettivo istantaneo su anomalia con filtro anti-rumore, riepilogo normale ≥ 20 minuti e Report PDF settimanale certificato.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-cyan-500/40">
              <span className="text-xs font-mono text-slate-400 font-bold shrink-0">Stabilimento:</span>
              {availableTenants && availableTenants.length > 0 && onSelectTenant ? (
                <select
                  value={activeTenant.id}
                  onChange={e => {
                    const found = availableTenants.find(t => t.id === e.target.value);
                    if (found) onSelectTenant(found);
                  }}
                  className="bg-transparent text-cyan-200 font-mono font-bold text-xs focus:outline-none cursor-pointer max-w-[240px] truncate"
                >
                  {availableTenants.map(t => (
                    <option key={t.id} value={t.id} className="bg-slate-900 text-slate-100">
                      {t.azienda ? `${t.azienda} - ` : ''}
                      {t.nome} (#{t.numeroStabilimento || 1})
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-cyan-300 font-mono font-bold text-xs truncate max-w-[200px]">
                  {activeTenant.nome}
                </span>
              )}
            </div>

            <span
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 border shadow-sm ${
                gatewayClient?.mac || gatewayClient?.hostname
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  gatewayClient?.mac || gatewayClient?.hostname ? 'bg-emerald-400' : 'bg-amber-400 animate-ping'
                }`}
              />
              <span>
                {gatewayClient?.mac || gatewayClient?.hostname ? 'PC Fisico Connesso' : 'In attesa primo PC...'}
              </span>
            </span>
          </div>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono">
          {wizardSteps.map(item => {
            const isActive = wizardStep === item.step;
            const isCompleted = wizardStep > item.step;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => setWizardStep(item.step)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  isActive
                    ? 'bg-cyan-600/25 border-cyan-400 text-white shadow-md ring-1 ring-cyan-400/50'
                    : isCompleted
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300 hover:bg-emerald-950/50'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-cyan-400 text-slate-950'
                      : isCompleted
                        ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isCompleted ? '✓' : item.step}
                </span>
                <span className="text-xs font-bold truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* STEP 1: OS */}
        {wizardStep === 1 && (
          <div className="p-5 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-5 animate-in fade-in duration-150">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-cyan-300 font-mono font-bold text-sm sm:text-base">
                <Server className="w-5 h-5 text-cyan-400" />
                <span>Passaggio 1: Seleziona il Sistema Operativo del Computer di Linea</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 font-sans leading-relaxed">
                Scegli su quale computer verrà installato il demone di telemetria per <strong>{activeTenant.nome}</strong>. Nel passaggio successivo imposterai le soglie di scatto selettive (controllo locale fisso a 5s) e l'intervallo di riepilogo normale (minimo 20 minuti).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => setSelectedOS('windows')}
                className={`p-4 rounded-xl font-bold flex flex-col items-start gap-2 transition-all cursor-pointer border text-left ${
                  selectedOS === 'windows'
                    ? 'bg-cyan-500/20 text-white border-cyan-400 shadow-lg ring-1 ring-cyan-500/50'
                    : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="text-base">🪟 Windows (.bat)</span>
                <span className="text-[11px] font-sans font-normal text-slate-400">
                  Windows 10/11 IoT Enterprise (Script Batch .BAT)
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOS('linux')}
                className={`p-4 rounded-xl font-bold flex flex-col items-start gap-2 transition-all cursor-pointer border text-left ${
                  selectedOS === 'linux'
                    ? 'bg-amber-500/20 text-white border-amber-400 shadow-lg ring-1 ring-amber-500/50'
                    : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="text-base">🐧 Linux (.sh)</span>
                <span className="text-[11px] font-sans font-normal text-slate-400">
                  Linux Ubuntu / Debian / RHEL (Servizio systemd)
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOS('mac')}
                className={`p-4 rounded-xl font-bold flex flex-col items-start gap-2 transition-all cursor-pointer border text-left ${
                  selectedOS === 'mac'
                    ? 'bg-purple-500/20 text-white border-purple-400 shadow-lg ring-1 ring-purple-500/50'
                    : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="text-base">🍎 macOS (.sh)</span>
                <span className="text-[11px] font-sans font-normal text-slate-400">
                  Apple macOS Silicon & Intel (launchd daemon)
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOS('docker')}
                className={`p-4 rounded-xl font-bold flex flex-col items-start gap-2 transition-all cursor-pointer border text-left ${
                  selectedOS === 'docker'
                    ? 'bg-blue-500/20 text-white border-blue-400 shadow-lg ring-1 ring-blue-500/50'
                    : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="text-base">🐳 Docker (.yml)</span>
                <span className="text-[11px] font-sans font-normal text-slate-400">
                  Docker / Podman (Container isolato)
                </span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-purple-950/30 border border-purple-500/40 text-xs sm:text-sm font-sans text-slate-200 flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
              <div>
                <strong>Firma Digitale HMAC-SHA256 + Marca Temporale + Certificato NIS2:</strong> Ogni pacchetto trasmesso (allerta selettiva 5s o riepilogo ≥ 20m) viene firmato crittograficamente e verificato dalla piattaforma prima dell'analisi predittiva.
              </div>
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setWizardStep(2)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-mono text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg cursor-pointer"
              >
                <span>Avanti: Configura Controllo 5s & Soglie Selettive</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: FIXED 5S LOCAL CHECK + SELECTIVE 5S ALERTS + ANTI-NOISE + >=20M SUMMARY */}
        {wizardStep === 2 && (
          <div className="p-5 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-5 animate-in fade-in duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 shrink-0">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-white font-mono">
                      Passaggio 2: Controllo Locale 5s, Allerte Selettive & Riepilogo Normale (≥ 20m)
                    </h3>
                    <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Check Locale: 5s (Fisso) • Riepilogo: {policy.normalSummaryIntervalMinutes}m
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 font-sans mt-1">
                    Seleziona i parametri da monitorare per l'invio selettivo immediato su anomalia e imposta l'intervallo minimo obbligatorio (≥ 20 minuti) per i riepiloghi di impianto attivo su <strong>{activeTenant.nome}</strong>.
                  </p>
                </div>
              </div>
            </div>

            {isOperator && (
              <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 text-xs font-mono flex items-start gap-3">
                <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-amber-300">Accesso Sola Lettura (Operatore di Linea)</div>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed">
                    La modifica delle soglie di scatto e della cadenza è riservata al Responsabile di Stabilimento e all'Amministratore.
                  </p>
                </div>
              </div>
            )}

            {/* BLOCCO 1: CONTROLLO LOCALE FISSO 5 SECONDI (BLOCCATO / SOLA LETTURA) */}
            <div className="p-4 rounded-xl bg-slate-900/95 border-2 border-slate-700/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-slate-800 border border-slate-600 text-amber-300 shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-mono font-bold text-white">
                      Ciclo di Controllo Locale Macchinari: 5 Secondi Fissi
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      BLOCCATO / NON MODIFICABILE
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed">
                    Il Daemon sul PC locale legge e verifica i sensori dei macchinari esattamente ogni <strong>5 secondi</strong>. Se tutti i parametri rientrano nella normalità, <strong>non invia nulla al cloud</strong> (zero spreco di banda e database leggero).
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 bg-slate-950 px-3 py-2 rounded-xl border border-slate-700">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="number"
                  value={LOCAL_CHECK_INTERVAL_SEC}
                  readOnly
                  disabled
                  aria-label="Ciclo controllo locale fisso in secondi"
                  className="w-12 text-center bg-slate-900 border border-slate-700 rounded-lg py-1 text-slate-300 font-mono font-bold text-sm cursor-not-allowed opacity-80"
                />
                <span className="text-xs font-mono text-slate-400 font-bold">sec (Fisso)</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* BLOCCO 2: INVIO SELETTIVO A 5 SECONDI (MODALITÀ SEMPLIFICATA) */}
              <div className="lg:col-span-7 p-4 rounded-xl bg-slate-900/90 border border-rose-500/35 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h4 className="text-xs sm:text-sm font-mono font-bold text-rose-300 flex items-center gap-2">
                      <BellRing className="w-4 h-4 text-rose-400" />
                      <span>Controllo Rapido Allerte (5s)</span>
                    </h4>
                    <p className="text-xs text-slate-300 font-sans mt-0.5">
                      Scegli un profilo pronto con 1 clic: i parametri avanzati restano nascosti finché non li apri.
                    </p>
                  </div>
                </div>

                {/* 3 Profili Rapidi 1-Clic */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
                  <button
                    type="button"
                    disabled={isOperator}
                    onClick={() => applyQuickStep2Profile('standard')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-40 ${
                      antiNoiseInput === 2 && Number(summaryMinutesInput) === 20
                        ? 'bg-cyan-950/50 border-cyan-400 text-white'
                        : 'bg-slate-950 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="font-bold text-cyan-300">Standard Consigliato</div>
                    <div className="text-[10px] font-sans text-slate-400 mt-0.5">2 letture anti-rumore • Riepilogo 20m</div>
                  </button>
                  <button
                    type="button"
                    disabled={isOperator}
                    onClick={() => applyQuickStep2Profile('sensitive')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-40 ${
                      antiNoiseInput === 1 && Number(summaryMinutesInput) === 20
                        ? 'bg-rose-950/40 border-rose-400 text-white'
                        : 'bg-slate-950 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="font-bold text-rose-300">Alta Sensibilità</div>
                    <div className="text-[10px] font-sans text-slate-400 mt-0.5">1 lettura immediata • Riepilogo 20m</div>
                  </button>
                  <button
                    type="button"
                    disabled={isOperator}
                    onClick={() => applyQuickStep2Profile('eco')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-40 ${
                      antiNoiseInput === 3 && Number(summaryMinutesInput) === 60
                        ? 'bg-emerald-950/40 border-emerald-400 text-white'
                        : 'bg-slate-950 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="font-bold text-emerald-300">Risparmio Banda</div>
                    <div className="text-[10px] font-sans text-slate-400 mt-0.5">3 letture anti-rumore • Riepilogo 60m</div>
                  </button>
                </div>

                {/* Toggle compatto per mostrare/nascondere le soglie numeriche */}
                {(() => {
                  const activeBaseCount = [
                    policy.alertRules.vibrations.enabled,
                    policy.alertRules.temperatures.enabled,
                    policy.alertRules.powerCurrent.enabled,
                    policy.alertRules.plcErrors.enabled,
                  ].filter(Boolean).length;
                  const activeCustomCount = policy.alertRules.customParams.filter(p => p.enabled).length;
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-mono text-slate-400">
                        Sensori principali: <strong className="text-slate-200">{activeBaseCount}/4</strong> • Custom PLC: <strong className="text-cyan-300">{activeCustomCount}</strong> • Totale attive: <strong className="text-white">{activeBaseCount + activeCustomCount}</strong> • Anti-rumore: {antiNoiseInput}x
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowThresholdDetails(prev => !prev)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono text-cyan-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Sliders className="w-3 h-3" />
                        <span>{showThresholdDetails ? 'Nascondi soglie' : 'Personalizza soglie'}</span>
                        {showThresholdDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  );
                })()}

                {/* 4 Standard Sensor Category Rules (compatti di default) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Vibrazioni */}
                  <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="flex items-center gap-2 text-xs font-mono font-bold text-white">
                        <input
                          type="checkbox"
                          disabled={isOperator}
                          checked={policy.alertRules.vibrations.enabled}
                          onChange={e =>
                            setPolicy(prev => ({
                              ...prev,
                              alertRules: {
                                ...prev.alertRules,
                                vibrations: { ...prev.alertRules.vibrations, enabled: e.target.checked },
                              },
                            }))
                          }
                          className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                        />
                        <span>Vibrazioni</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        +{policy.alertRules.vibrations.deltaPct}% / {policy.alertRules.vibrations.maxAbsoluteG}g
                      </span>
                    </label>
                    {showThresholdDetails && policy.alertRules.vibrations.enabled && (
                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono pt-1 border-t border-slate-800/80">
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-slate-400 block">+% vs media</span>
                          <input
                            type="number"
                            min={1}
                            max={500}
                            disabled={isOperator}
                            value={policy.alertRules.vibrations.deltaPct}
                            onChange={e =>
                              setPolicy(prev => ({
                                ...prev,
                                alertRules: {
                                  ...prev.alertRules,
                                  vibrations: { ...prev.alertRules.vibrations, deltaPct: Number(e.target.value) || 20 },
                                },
                              }))
                            }
                            className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-cyan-200"
                          />
                        </label>
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-slate-400 block">Max (g)</span>
                          <input
                            type="number"
                            step="0.05"
                            min={0.05}
                            disabled={isOperator}
                            value={policy.alertRules.vibrations.maxAbsoluteG}
                            onChange={e =>
                              setPolicy(prev => ({
                                ...prev,
                                alertRules: {
                                  ...prev.alertRules,
                                  vibrations: { ...prev.alertRules.vibrations, maxAbsoluteG: Number(e.target.value) || 0.5 },
                                },
                              }))
                            }
                            className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-rose-200"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Temperature */}
                  <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="flex items-center gap-2 text-xs font-mono font-bold text-white">
                        <input
                          type="checkbox"
                          disabled={isOperator}
                          checked={policy.alertRules.temperatures.enabled}
                          onChange={e =>
                            setPolicy(prev => ({
                              ...prev,
                              alertRules: {
                                ...prev.alertRules,
                                temperatures: { ...prev.alertRules.temperatures, enabled: e.target.checked },
                              },
                            }))
                          }
                          className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                        />
                        <span>Temperature</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        +{policy.alertRules.temperatures.deltaPct}% / {policy.alertRules.temperatures.maxAbsoluteC}°C
                      </span>
                    </label>
                    {showThresholdDetails && policy.alertRules.temperatures.enabled && (
                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono pt-1 border-t border-slate-800/80">
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-slate-400 block">+% vs media</span>
                          <input
                            type="number"
                            min={1}
                            max={500}
                            disabled={isOperator}
                            value={policy.alertRules.temperatures.deltaPct}
                            onChange={e =>
                              setPolicy(prev => ({
                                ...prev,
                                alertRules: {
                                  ...prev.alertRules,
                                  temperatures: { ...prev.alertRules.temperatures, deltaPct: Number(e.target.value) || 15 },
                                },
                              }))
                            }
                            className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-cyan-200"
                          />
                        </label>
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-slate-400 block">Max (°C)</span>
                          <input
                            type="number"
                            min={10}
                            disabled={isOperator}
                            value={policy.alertRules.temperatures.maxAbsoluteC}
                            onChange={e =>
                              setPolicy(prev => ({
                                ...prev,
                                alertRules: {
                                  ...prev.alertRules,
                                  temperatures: { ...prev.alertRules.temperatures, maxAbsoluteC: Number(e.target.value) || 65 },
                                },
                              }))
                            }
                            className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-rose-200"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Assorbimenti Elettrici */}
                  <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="flex items-center gap-2 text-xs font-mono font-bold text-white">
                        <input
                          type="checkbox"
                          disabled={isOperator}
                          checked={policy.alertRules.powerCurrent.enabled}
                          onChange={e =>
                            setPolicy(prev => ({
                              ...prev,
                              alertRules: {
                                ...prev.alertRules,
                                powerCurrent: { ...prev.alertRules.powerCurrent, enabled: e.target.checked },
                              },
                            }))
                          }
                          className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                        />
                        <span>Energia / Corrente</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {policy.alertRules.powerCurrent.maxAbsoluteKw}kW / {policy.alertRules.powerCurrent.maxAbsoluteA}A
                      </span>
                    </label>
                    {showThresholdDetails && policy.alertRules.powerCurrent.enabled && (
                      <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono pt-1 border-t border-slate-800/80">
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-slate-400 block">+%</span>
                          <input
                            type="number"
                            min={1}
                            max={500}
                            disabled={isOperator}
                            value={policy.alertRules.powerCurrent.deltaPct}
                            onChange={e =>
                              setPolicy(prev => ({
                                ...prev,
                                alertRules: {
                                  ...prev.alertRules,
                                  powerCurrent: { ...prev.alertRules.powerCurrent, deltaPct: Number(e.target.value) || 25 },
                                },
                              }))
                            }
                            className="w-full px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-cyan-200"
                          />
                        </label>
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-slate-400 block">kW</span>
                          <input
                            type="number"
                            min={1}
                            disabled={isOperator}
                            value={policy.alertRules.powerCurrent.maxAbsoluteKw}
                            onChange={e =>
                              setPolicy(prev => ({
                                ...prev,
                                alertRules: {
                                  ...prev.alertRules,
                                  powerCurrent: { ...prev.alertRules.powerCurrent, maxAbsoluteKw: Number(e.target.value) || 120 },
                                },
                              }))
                            }
                            className="w-full px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-rose-200"
                          />
                        </label>
                        <label className="space-y-0.5">
                          <span className="text-[10px] text-slate-400 block">A</span>
                          <input
                            type="number"
                            min={1}
                            disabled={isOperator}
                            value={policy.alertRules.powerCurrent.maxAbsoluteA}
                            onChange={e =>
                              setPolicy(prev => ({
                                ...prev,
                                alertRules: {
                                  ...prev.alertRules,
                                  powerCurrent: { ...prev.alertRules.powerCurrent, maxAbsoluteA: Number(e.target.value) || 48 },
                                },
                              }))
                            }
                            className="w-full px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-rose-200"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  {/* Stati operativi e Codici Errore PLC */}
                  <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="flex items-center gap-2 text-xs font-mono font-bold text-white">
                        <input
                          type="checkbox"
                          disabled={isOperator}
                          checked={policy.alertRules.plcErrors.enabled}
                          onChange={e =>
                            setPolicy(prev => ({
                              ...prev,
                              alertRules: {
                                ...prev.alertRules,
                                plcErrors: { ...prev.alertRules.plcErrors, enabled: e.target.checked },
                              },
                            }))
                          }
                          className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                        />
                        <span>Allarmi / Errori PLC</span>
                      </span>
                      <span className="text-[10px] font-mono text-amber-300">
                        {policy.alertRules.plcErrors.immediateBypassAntiNoise ? 'Istantaneo' : `${antiNoiseInput}x`}
                      </span>
                    </label>
                    {showThresholdDetails && policy.alertRules.plcErrors.enabled && (
                      <label className="flex items-center gap-2 text-[11px] font-sans text-slate-300 cursor-pointer pt-1 border-t border-slate-800/80">
                        <input
                          type="checkbox"
                          disabled={isOperator}
                          checked={policy.alertRules.plcErrors.immediateBypassAntiNoise}
                          onChange={e =>
                            setPolicy(prev => ({
                              ...prev,
                              alertRules: {
                                ...prev.alertRules,
                                plcErrors: {
                                  ...prev.alertRules.plcErrors,
                                  immediateBypassAntiNoise: e.target.checked,
                                },
                              },
                            }))
                          }
                          className="w-3.5 h-3.5 accent-amber-500 rounded"
                        />
                        <span>Scatto immediato (salta anti-rumore)</span>
                      </label>
                    )}
                  </div>
                </div>

                {/* Anti-noise compatto visibile solo in Personalizza soglie */}
                {showThresholdDetails && (
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-cyan-500/30 flex items-center justify-between gap-3 text-xs font-mono">
                    <span className="text-cyan-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-cyan-400" />
                      <span>Letture consecutive anti-rumore (x5s):</span>
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      disabled={isOperator}
                      value={antiNoiseInput}
                      onChange={e => setAntiNoiseInput(Math.max(1, Math.min(10, parseInt(e.target.value, 10) || 1)))}
                      className="w-16 text-center py-1 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold disabled:opacity-50"
                    />
                  </div>
                )}

                {/* Accordion Opzioni Avanzate (Parametri Custom / Tag PLC) — chiuso di default */}
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedCustomParams(prev => !prev)}
                    className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-xs font-mono text-slate-300 hover:bg-slate-900/70 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-bold text-cyan-300 text-left">
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      <span>Opzioni Avanzate (Parametri Custom / Tag PLC)</span>
                    </span>
                    <span className="flex items-center gap-2 text-[11px] text-slate-400 shrink-0">
                      <span>{policy.alertRules.customParams.filter(p => p.enabled).length} custom attivi (extra)</span>
                      {showAdvancedCustomParams ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </button>

                  {showAdvancedCustomParams && (
                    <div className="p-3 pt-2 border-t border-slate-800 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] font-sans text-slate-300">
                        <span>
                          <strong>Tutti i dati dei macchinari vengono comunque sempre letti e inviati nel riepilogo (≥20 min)</strong> e nei calcoli. Queste spunte servono solo ad attivare l'<strong>allerta istantanea ogni 5 secondi</strong> per singoli parametri extra (indipendenti dai 4 sensori principali sopra).
                        </span>
                        {!isOperator && (
                          <div className="flex items-center gap-1.5 font-mono shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setPolicy(prev => ({
                                  ...prev,
                                  alertRules: {
                                    ...prev.alertRules,
                                    customParams: prev.alertRules.customParams.map(p => ({ ...p, enabled: true })),
                                  },
                                }))
                              }
                              className="px-2 py-0.5 rounded bg-cyan-950/60 hover:bg-cyan-900/70 border border-cyan-500/40 text-cyan-200 cursor-pointer"
                            >
                              Attiva tutti
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPolicy(prev => ({
                                  ...prev,
                                  alertRules: {
                                    ...prev.alertRules,
                                    customParams: prev.alertRules.customParams.map(p => ({ ...p, enabled: false })),
                                  },
                                }))
                              }
                              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 cursor-pointer"
                            >
                              Disattiva tutti
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {policy.alertRules.customParams.map(item => {
                          const isPlantMachine = !item.machineKey || activeTopologyKeys.has(item.machineKey);
                          return (
                            <div
                              key={item.key}
                              className={`p-2 rounded-lg border text-xs font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                                item.enabled
                                  ? 'bg-cyan-950/20 border-cyan-500/40 text-white'
                                  : 'bg-slate-900/70 border-slate-800 text-slate-400'
                              }`}
                            >
                              <label className="flex items-center gap-2 cursor-pointer min-w-0">
                                <input
                                  type="checkbox"
                                  disabled={isOperator}
                                  checked={item.enabled}
                                  onChange={() => handleToggleCustomParam(item.key)}
                                  className="w-3.5 h-3.5 accent-cyan-500 rounded shrink-0"
                                />
                                <span className="truncate">{item.label}</span>
                                {isPlantMachine && item.machineKey && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
                                    In impianto
                                  </span>
                                )}
                              </label>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[10px] text-slate-400">+%</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={500}
                                  disabled={isOperator || !item.enabled}
                                  value={item.deltaPct}
                                  onChange={e => handleUpdateCustomParam(item.key, 'deltaPct', e.target.value)}
                                  className="w-14 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-200 text-center text-[11px] disabled:opacity-40"
                                />
                                <span className="text-[10px] text-slate-400">Max</span>
                                <input
                                  type="number"
                                  step="any"
                                  placeholder="-"
                                  disabled={isOperator || !item.enabled}
                                  value={item.maxAbsolute ?? ''}
                                  onChange={e => handleUpdateCustomParam(item.key, 'maxAbsolute', e.target.value)}
                                  className="w-16 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-rose-200 text-center text-[11px] disabled:opacity-40"
                                />
                                <button
                                  type="button"
                                  disabled={isOperator}
                                  onClick={() => handleRemoveCustomParam(item.key)}
                                  title="Rimuovi parametro custom"
                                  className="p-1 text-slate-500 hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {!isOperator && (
                        <div className="pt-2 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs font-mono">
                          <input
                            type="text"
                            placeholder="Tag PLC (es. pressioneOlio)"
                            value={newParamKey}
                            onChange={e => setNewParamKey(e.target.value)}
                            className="sm:col-span-4 px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-200"
                          />
                          <input
                            type="text"
                            placeholder="Etichetta descrittiva"
                            value={newParamLabel}
                            onChange={e => setNewParamLabel(e.target.value)}
                            className="sm:col-span-4 px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-200"
                          />
                          <input
                            type="number"
                            placeholder="+%"
                            value={newParamDelta}
                            onChange={e => setNewParamDelta(Number(e.target.value) || 20)}
                            className="sm:col-span-2 px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-cyan-200"
                          />
                          <button
                            type="button"
                            onClick={handleAddCustomParam}
                            className="sm:col-span-2 px-2.5 py-1.5 rounded bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-500/40 text-cyan-200 font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Aggiungi</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* BLOCCO 3: INVIO REGOLARE IN CONDIZIONI NORMALI (MINIMO 20 MINUTI) */}
              <div className="lg:col-span-5 space-y-4">
                <div className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/35 space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs sm:text-sm font-mono font-bold text-cyan-300 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-cyan-400" />
                        <span>Riepilogo Regolare Normale (≥ 20m)</span>
                      </h4>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                        Min. 20 min
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 font-sans mt-1 leading-relaxed">
                      Quando i parametri non subiscono variazioni significative, il Daemon invia comunque un pacchetto di riepilogo con <strong>medie e picchi del periodo</strong> per confermare che l'impianto è attivo.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-mono text-slate-300 block">
                      Intervallo riepilogo normale (minuti — minimo obbligatorio 20):
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isOperator || summaryMinutesInput <= MIN_NORMAL_SUMMARY_MINUTES}
                        onClick={() =>
                          setSummaryMinutesInput(prev => Math.max(MIN_NORMAL_SUMMARY_MINUTES, prev - 5))
                        }
                        className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 border border-slate-700 rounded-xl font-mono font-bold text-sm cursor-pointer disabled:cursor-not-allowed"
                      >
                        -5
                      </button>
                      <input
                        type="number"
                        min={MIN_NORMAL_SUMMARY_MINUTES}
                        max={1440}
                        disabled={isOperator}
                        value={summaryMinutesInput}
                        onChange={e => setSummaryMinutesInput(parseInt(e.target.value, 10) || MIN_NORMAL_SUMMARY_MINUTES)}
                        className={`flex-1 text-center py-2 rounded-xl bg-slate-950 border font-mono font-bold text-base focus:outline-none ${
                          isSummaryTooLow
                            ? 'border-rose-500 text-rose-300'
                            : 'border-slate-700 text-white focus:border-cyan-500'
                        }`}
                      />
                      <button
                        type="button"
                        disabled={isOperator}
                        onClick={() => setSummaryMinutesInput(prev => Math.min(1440, Math.max(20, prev) + 5))}
                        className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 border border-slate-700 rounded-xl font-mono font-bold text-sm cursor-pointer disabled:cursor-not-allowed"
                      >
                        +5
                      </button>
                    </div>
                    {isSummaryTooLow && (
                      <p className="text-xs font-mono text-rose-400">
                        Limite minimo obbligatorio: 20 minuti. Valori inferiori sono bloccati.
                      </p>
                    )}
                  </div>

                  {/* Allowed Presets >= 20 min */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-mono font-bold text-slate-300 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>Valori Consigliati (≥ 20 minuti):</span>
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                      {ALLOWED_SUMMARY_PRESETS_MIN.map(minVal => (
                        <button
                          key={minVal}
                          type="button"
                          disabled={isOperator}
                          onClick={() => handleApplySummaryPreset(minVal)}
                          className={`p-2 rounded-lg border text-center transition-all cursor-pointer disabled:opacity-40 ${
                            Number(summaryMinutesInput) === minVal
                              ? 'bg-cyan-600/30 border-cyan-400 text-white font-bold'
                              : 'bg-slate-950 hover:bg-cyan-950/50 border-slate-800 text-cyan-300'
                          }`}
                        >
                          {minVal} min
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Impact Summary */}
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Check Locale (Fisso):</span>
                      <span className="text-amber-300 font-bold">Ogni 5s (Zero invio se normale)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Allerta Selettiva 5s:</span>
                      <span className="text-rose-300 font-bold">Solo parametri anomali ({antiNoiseInput}x)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Riepiloghi Normali / giorno:</span>
                      <span className="text-cyan-300 font-bold">{maxNormalPacketsPerDay} pacchetti (ogni {effectiveSummaryMinutes}m)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Banda Giornaliera Normale:</span>
                      <span className="text-emerald-400 font-bold">~{estimatedKBytesPerDay} KB / giorno</span>
                    </div>
                  </div>

                  {/* Save Button */}
                  <button
                    type="button"
                    onClick={() => void savePolicyToServer()}
                    disabled={isSaving || isOperator || isSummaryTooLow}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-mono text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{isOperator ? 'Sola Lettura' : 'Salva Regole e Soglie Prima del Download'}</span>
                  </button>

                  {feedback && (
                    <div
                      className={`p-3 rounded-xl border text-xs font-mono flex items-start gap-2 ${
                        feedback.success
                          ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                          : 'bg-rose-950/30 border-rose-500/40 text-rose-300'
                      }`}
                    >
                      {feedback.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <span>{feedback.message}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setWizardStep(1)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Indietro</span>
              </button>
              <button
                type="button"
                onClick={() => setWizardStep(3)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-mono text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg cursor-pointer"
              >
                <span>Avanti: Scarica i 2 File (5s / {effectiveSummaryMinutes}m)</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: DOWNLOAD 2 FILES */}
        {wizardStep === 3 && (
          <div className="p-5 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-5 animate-in fade-in duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white font-mono">
                  Passaggio 3: Scarica i 2 File Configurati ({selectedOS === 'windows' ? 'Windows .BAT' : selectedOS === 'linux' ? 'Linux .SH' : selectedOS === 'mac' ? 'macOS .SH' : 'Docker .YML'})
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 font-sans mt-0.5">
                  Gli script contengono già il controllo fisso a <strong>5s</strong>, le tue soglie selettive con filtro anti-rumore <strong>{antiNoiseInput}x</strong>, firma HMAC-SHA256 e riepilogo normale ogni <strong className="text-cyan-300 font-mono">{effectiveSummaryMinutes} minuti</strong>.
                </p>
              </div>
              <div className="flex items-center gap-2 self-start">
                <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40">
                  5s Check • {effectiveSummaryMinutes}m Summary
                </span>
              </div>
            </div>

            {isOperator && (
              <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 text-xs font-mono flex items-start gap-3">
                <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-amber-300">Download riservato a Responsabile / Amministratore</div>
                  <p className="text-xs text-slate-300 font-sans">
                    In conformità alle direttive NIS2, il download dei file demone e certificato è riservato a Responsabile o Amministratore.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-900/80 border border-cyan-500/40 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="text-xs sm:text-sm font-mono font-bold text-cyan-300">
                    1. File Demone {selectedOS === 'windows' ? 'Windows (.BAT)' : selectedOS === 'linux' ? 'Linux (.SH)' : selectedOS === 'mac' ? 'macOS (.SH)' : 'Docker (.YML)'}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 font-sans leading-relaxed">
                    Include controllo locale 5s bloccato, invio selettivo su anomalia, anti-rumore ({antiNoiseInput} letture), riepilogo ≥{effectiveSummaryMinutes}m con medie/picchi e firma digitale HMAC-SHA256.
                  </p>
                </div>

                <div className="space-y-2">
                  {selectedOS === 'windows' && (
                    <button
                      type="button"
                      disabled={isOperator}
                      onClick={() => downloadAsBlob(windowsBatFullContent, `avvia_gateway_${safeTenantFileId}.bat`)}
                      className="w-full py-2.5 px-3.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-mono text-xs sm:text-sm font-bold flex items-center justify-between transition-colors shadow-sm cursor-pointer disabled:opacity-40"
                    >
                      <span className="flex items-center gap-2">
                        <HardDrive className="w-4 h-4" />
                        <span>1. Scarica Demone Windows (.BAT)</span>
                      </span>
                      <Download className="w-4 h-4 shrink-0" />
                    </button>
                  )}

                  {selectedOS === 'linux' && (
                    <button
                      type="button"
                      disabled={isOperator}
                      onClick={() => downloadAsBlob(linuxInstallContent, `install_linux_${safeTenantFileId}.sh`)}
                      className="w-full py-2.5 px-3.5 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-mono text-xs sm:text-sm font-bold flex items-center justify-between transition-colors shadow-sm cursor-pointer disabled:opacity-40"
                    >
                      <span className="flex items-center gap-2">
                        <Server className="w-4 h-4" />
                        <span>1. Scarica Demone Linux (.SH)</span>
                      </span>
                      <Download className="w-4 h-4 shrink-0" />
                    </button>
                  )}

                  {selectedOS === 'mac' && (
                    <button
                      type="button"
                      disabled={isOperator}
                      onClick={() => downloadAsBlob(macInstallContent, `install_mac_${safeTenantFileId}.sh`)}
                      className="w-full py-2.5 px-3.5 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-mono text-xs sm:text-sm font-bold flex items-center justify-between transition-colors shadow-sm cursor-pointer disabled:opacity-40"
                    >
                      <span className="flex items-center gap-2">
                        <Laptop className="w-4 h-4" />
                        <span>1. Scarica Demone macOS (.SH)</span>
                      </span>
                      <Download className="w-4 h-4 shrink-0" />
                    </button>
                  )}

                  {selectedOS === 'docker' && (
                    <button
                      type="button"
                      disabled={isOperator}
                      onClick={() =>
                        downloadAsBlob(dockerComposeContent, `docker-compose_${safeTenantFileId}.yml`, 'text/yaml;charset=utf-8')
                      }
                      className="w-full py-2.5 px-3.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-mono text-xs sm:text-sm font-bold flex items-center justify-between transition-colors shadow-sm cursor-pointer disabled:opacity-40"
                    >
                      <span className="flex items-center gap-2">
                        <Layers className="w-4 h-4" />
                        <span>1. Scarica Docker Compose (.YML)</span>
                      </span>
                      <Download className="w-4 h-4 shrink-0" />
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isOperator}
                      onClick={() => downloadAsBlob(pythonDaemonContent, `smile80_daemon_${safeTenantFileId}.py`)}
                      className="py-2 px-3 rounded-lg bg-slate-950 hover:bg-slate-800 text-emerald-300 border border-emerald-500/40 font-mono text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Scarica .PY</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const code =
                          selectedOS === 'windows'
                            ? windowsBatFullContent
                            : selectedOS === 'linux'
                              ? linuxInstallContent
                              : selectedOS === 'mac'
                                ? macInstallContent
                                : dockerComposeContent;
                        handleCopy(code, 'quick-script-copy');
                      }}
                      className="py-2 px-3 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 font-mono text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedKey === 'quick-script-copy' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-cyan-400" />
                      )}
                      <span>{copiedKey === 'quick-script-copy' ? 'Copiato!' : 'Copia Script'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-purple-500/40 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="text-xs sm:text-sm font-mono font-bold text-purple-300">
                    2. File Certificato NIS2 (.PFX)
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 font-sans leading-relaxed">
                    <strong>La piattaforma usa questo certificato per riconoscere il PC dello stabilimento</strong> (
                    <code className="text-purple-200 font-mono">{activeTenant.id}</code>) e verificare le firme crittografiche HMAC-SHA256.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isOperator}
                  onClick={() => {
                    const certText = `-----BEGIN JOKER 80 INDUSTRIAL GATEWAY CERTIFICATE-----\nPlant-ID: ${activeTenant.id}\nPlant-Name: ${activeTenant.nome}\nCompany: ${activeTenant.azienda || 'Azienda'}\nEndpoint: ${activeTenant.endpoint}\nKey: ${activeGatewayKey}\nSecurity: NIS2 / HMAC-SHA256 Certified\n-----END JOKER 80 INDUSTRIAL GATEWAY CERTIFICATE-----\n`;
                    downloadAsBlob(certText, `certificato_nis2_${safeTenantFileId}.pfx.txt`);
                  }}
                  className="w-full py-2.5 px-3.5 rounded-lg bg-purple-600/35 hover:bg-purple-600/55 text-purple-100 border border-purple-500/50 font-mono text-xs sm:text-sm font-bold flex items-center justify-between transition-colors shadow-sm cursor-pointer disabled:opacity-40"
                >
                  <span className="flex items-center gap-2">
                    <Key className="w-4 h-4 text-purple-300" />
                    <span>2. Scarica Certificato NIS2 (.PFX)</span>
                  </span>
                  <Download className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>

            {/* Manifest Macchine Impianto (opzionale / sincronizzato automaticamente) */}
            <div className="p-3.5 rounded-xl bg-slate-900/70 border border-indigo-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-mono font-bold text-indigo-300 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <span>Manifest Macchinari Impianto ({plantManifest.machines.length} nodi G1–G4 / E80)</span>
                </div>
                <p className="text-[11px] font-sans text-slate-400">
                  Mappa ogni macchina registrata al proprio <code className="text-indigo-200">encyclopedia_id</code> e ai 10 Template CSV Universali (già incorporato nello script e sincronizzabile online).
                </p>
              </div>
              <button
                type="button"
                disabled={isOperator}
                onClick={() => downloadAsBlob(plantManifestJson, `plant_machines_manifest_${safeTenantFileId}.json`, 'application/json;charset=utf-8')}
                className="px-3.5 py-2 rounded-lg bg-indigo-600/25 hover:bg-indigo-600/45 border border-indigo-500/40 text-indigo-200 font-mono text-xs font-bold flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5 text-indigo-300" />
                <span>Scarica plant_machines_manifest.json</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setWizardStep(2)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Indietro</span>
              </button>
              <button
                type="button"
                onClick={() => setWizardStep(4)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-mono text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg cursor-pointer"
              >
                <span>Avanti: Dove Salvare e Avvio</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: INSTALL */}
        {wizardStep === 4 && (
          <div className="p-5 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-5 animate-in fade-in duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-purple-200 font-mono font-bold text-sm sm:text-base">
                <Key className="w-5 h-5 text-purple-400 shrink-0" />
                <span>Passaggio 4: Dove Salvare i 2 File & Avvio sul Computer di Linea</span>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 self-start">
                Regola Fondamentale: Stessa Cartella
              </span>
            </div>

            <div className="p-4 rounded-xl bg-purple-950/35 border border-purple-500/40 space-y-3 text-xs sm:text-sm font-sans text-slate-200 leading-relaxed">
              <div className="space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-purple-500/30 border border-purple-400/60 text-purple-100 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <p>
                    <strong>Crea manualmente una nuova cartella vuota</strong> sul computer collegato ai macchinari (non viene creata in automatico dal browser): ad esempio{' '}
                    <code className="text-cyan-300 font-mono bg-black/40 px-1.5 py-0.5 rounded">C:\JOKER80\</code> su Windows,{' '}
                    <code className="text-amber-300 font-mono bg-black/40 px-1.5 py-0.5 rounded">/opt/smile80-daemon/</code> su Linux o{' '}
                    <code className="text-purple-200 font-mono bg-black/40 px-1.5 py-0.5 rounded">~/smile80-daemon/</code> su macOS.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-purple-500/30 border border-purple-400/60 text-purple-100 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <p>
                    <strong>Sposta entrambi i file scaricati</strong> (<strong>1. File Demone</strong> e <strong>2. File Certificato NIS2</strong>) dentro quella{' '}
                    <strong className="text-purple-200 font-mono bg-purple-950/80 px-1.5 py-0.5 rounded border border-purple-500/40">
                      STESSA IDENTICA CARTELLA
                    </strong>.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-purple-500/30 border border-purple-400/60 text-purple-100 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <p>
                    <strong>Avvia il file demone</strong> seguendo il comando indicato sotto per il tuo sistema operativo.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-purple-200 bg-purple-900/25 p-2.5 rounded-lg border border-purple-500/30">
                <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0" />
                <span>
                  Non rinominare <code className="text-white">certificato_nis2_{safeTenantFileId}.pfx.txt</code>: viene rilevato e firmato automaticamente.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedOS === 'windows' && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2.5">
                  <div className="font-bold flex items-center gap-2 text-amber-300 font-mono text-xs sm:text-sm">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Esecuzione su Windows:</span>
                  </div>
                  <p className="text-xs sm:text-sm text-amber-100 font-sans leading-relaxed">
                    Fai clic destro su <code className="text-amber-200 font-mono bg-black/40 px-1.5 py-0.5 rounded">avvia_gateway_{safeTenantFileId}.bat</code> e seleziona <strong>"Esegui come amministratore"</strong>.
                  </p>
                </div>
              )}

              {selectedOS === 'linux' && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2.5">
                  <div className="font-bold flex items-center gap-2 text-amber-300 font-mono text-xs sm:text-sm">
                    <Terminal className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Esecuzione su Linux:</span>
                  </div>
                  <code className="text-xs block bg-black/60 p-2.5 rounded-lg text-cyan-300 font-mono select-all">
                    chmod +x install_linux_{safeTenantFileId}.sh && sudo ./install_linux_{safeTenantFileId}.sh
                  </code>
                </div>
              )}

              {selectedOS === 'mac' && (
                <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/40 space-y-2.5">
                  <div className="font-bold flex items-center gap-2 text-purple-300 font-mono text-xs sm:text-sm">
                    <Terminal className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Esecuzione su macOS:</span>
                  </div>
                  <code className="text-xs block bg-black/60 p-2.5 rounded-lg text-cyan-300 font-mono select-all">
                    chmod +x install_mac_{safeTenantFileId}.sh && ./install_mac_{safeTenantFileId}.sh
                  </code>
                </div>
              )}

              {selectedOS === 'docker' && (
                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/40 space-y-2.5">
                  <div className="font-bold flex items-center gap-2 text-blue-300 font-mono text-xs sm:text-sm">
                    <Layers className="w-4 h-4 text-blue-400 shrink-0" />
                    <span>Avvio Container Docker:</span>
                  </div>
                  <code className="text-xs block bg-black/60 p-2.5 rounded-lg text-cyan-300 font-mono select-all">
                    docker compose -f docker-compose_{safeTenantFileId}.yml up -d
                  </code>
                </div>
              )}

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 font-mono text-xs">
                <div className="text-cyan-400 font-bold flex items-center gap-1.5 text-xs sm:text-sm">
                  <Folder className="w-4 h-4" />
                  <span>Sottocartella Spool (file CSV dei macchinari):</span>
                </div>
                <p className="font-sans text-[11px] text-slate-400 leading-snug">
                  I due file scaricati vanno nella cartella principale creata sopra; <code className="text-slate-200 font-mono">spool/</code> è la <strong>sottocartella</strong> dove le macchine salvano gli export CSV da leggere (puoi anche crearla manualmente).
                </p>
                <div className="space-y-1 text-xs text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  <div>• Windows: <code className="text-cyan-300">C:\JOKER80\spool\</code></div>
                  <div>• Linux: <code className="text-amber-300">/opt/smile80-daemon/spool/</code></div>
                  <div>• macOS: <code className="text-purple-300">~/smile80-daemon/spool/</code></div>
                  <div>• Rete condivisa: <code className="text-slate-100">\\server-stabilimento\e80_export\</code></div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setWizardStep(3)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Indietro</span>
              </button>
              <button
                type="button"
                onClick={() => setWizardStep(5)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-mono text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg cursor-pointer"
              >
                <span>Avanti: Handshake, Feed & Report PDF</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: HANDSHAKE, VERIFIED FEED, PREDICTIVE ALERTS & CERTIFIED WEEKLY PDF REPORT */}
        {wizardStep === 5 && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="p-5 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-white font-mono">
                      Passaggio 5: Verifica Certificata, Allerte Predittive & Chiusura Settimanale PDF
                    </h3>
                    {gatewayClient?.isOnline ? (
                      <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        <span>ONLINE</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-slate-800 border border-slate-700 text-slate-300 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                        <span>IN ASCOLTO</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 font-sans mt-1">
                    Ogni pacchetto ricevuto viene autenticato tramite <strong>firma digitale HMAC-SHA256 e timestamp</strong>. Le allerte 5s attivano subito le notifiche e il motore predittivo.
                  </p>
                </div>

                <div className="flex flex-col items-start sm:items-end gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={isRefreshingStatus}
                    onClick={() => fetchGatewayStatus(true)}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-slate-200 border border-slate-700 font-mono text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingStatus ? 'animate-spin' : ''}`} />
                    <span>{isRefreshingStatus ? 'Verifica...' : 'Aggiorna'}</span>
                  </button>
                  {lastStatusCheckedAt && (
                    <span className="text-[10px] font-mono text-slate-400">
                      Ultimo controllo: {lastStatusCheckedAt}
                    </span>
                  )}
                </div>
              </div>

              {/* Hardware Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
                    <span>PC Host / MAC</span>
                    <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                  </div>
                  <div className="text-sm font-bold text-white font-mono truncate">
                    {gatewayClient?.hostname || <span className="text-slate-500 font-normal italic">In attesa PC...</span>}
                  </div>
                  <span className="text-[11px] text-emerald-300 font-mono block truncate">
                    MAC: {gatewayClient?.macAddress || 'N/D'}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
                    <span>Cadenza Attiva</span>
                    <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  </div>
                  <div className="text-sm font-bold text-cyan-300 font-mono truncate">
                    5s Locale • {effectiveSummaryMinutes}m Riepilogo
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono block">
                    Anti-rumore: {antiNoiseInput} letture consecutive
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
                    <span>Pacchetti Ricevuti</span>
                    <Signal className="w-3.5 h-3.5 text-slate-500" />
                  </div>
                  <div className="text-sm font-bold font-mono text-emerald-400">
                    {physicalCount} PC Reali <span className="text-slate-400 text-xs">({browserSimCount} test)</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono block">
                    Stabilimento: {activeTenant.nome}
                  </span>
                </div>
              </div>

              {/* Active Predictive Alerts from 5s Selective Triggers */}
              {predictiveAlerts.length > 0 && (
                <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/40 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-mono font-bold text-rose-300">
                    <BellRing className="w-4 h-4 text-rose-400 animate-pulse" />
                    <span>Allerte Predittive Attivate da Invii Selettivi 5s ({predictiveAlerts.length})</span>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {predictiveAlerts.slice(0, 5).map((al, i) => (
                      <div key={al.id || i} className="p-2.5 rounded-lg bg-slate-950/80 border border-rose-500/30 text-xs font-mono flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <span className="text-rose-200 font-bold">
                            [{al.categoria}] {al.parametro}: {al.valore}
                          </span>
                          <p className="text-[11px] text-slate-300 font-sans">{al.motivo} — {al.azione}</p>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {new Date(al.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Live Test + Verified Feed */}
              <div className="pt-4 border-t border-slate-800 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-white font-mono flex items-center gap-2">
                      <Activity className="w-4 h-4 text-emerald-400" />
                      <span>Feed Pacchetti Verificati ({telemetryHistory.length})</span>
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Collauda la firma HMAC-SHA256 simulando sia un riepilogo normale ≥20m che un'allerta selettiva a 5s.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSendTestTelemetry('SUMMARY_20M')}
                      disabled={isSendingTest}
                      className="px-3 py-2 rounded-lg bg-blue-600/80 hover:bg-blue-600 text-white font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 border border-blue-500/40"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Test Riepilogo (≥20m)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSendTestTelemetry('ALERT_5S')}
                      disabled={isSendingTest}
                      className="px-3 py-2 rounded-lg bg-rose-600/85 hover:bg-rose-600 text-white font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 border border-rose-500/40"
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      <span>Test Allerta Selettiva 5s</span>
                    </button>
                  </div>
                </div>

                {testResult && (
                  <div className="p-3 rounded-xl bg-slate-900 border border-emerald-500/40 text-emerald-300 font-mono text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{testResult}</span>
                  </div>
                )}

                {telemetryHistory.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400 font-mono">
                    Nessun pacchetto ricevuto finora.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {telemetryHistory.slice(0, 10).map((pkt, pIdx) => {
                      const isAlarm = pkt.packetType === 'ALERT_5S' || pkt.stato === 'ALLARME';
                      const isRealPC = pkt.isPhysicalPC || pkt.rawPayload?.clientType === 'PHYSICAL_PC_DAEMON';
                      return (
                        <div
                          key={`${pkt.id}-${pIdx}`}
                          className={`p-3 rounded-xl border text-xs font-mono flex flex-wrap items-center justify-between gap-2 ${
                            isAlarm
                              ? 'bg-rose-950/20 border-rose-500/40 text-rose-200'
                              : isRealPC
                                ? 'bg-emerald-950/20 border-emerald-500/40 text-slate-200'
                                : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${isAlarm ? 'bg-rose-500' : 'bg-emerald-400'}`} />
                            <strong className="text-white">{pkt.nomeMacchinario}</strong>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                                isAlarm ? 'bg-rose-500/25 text-rose-200' : 'bg-cyan-500/20 text-cyan-200'
                              }`}
                            >
                              {pkt.packetType || (isAlarm ? 'ALERT_5S' : 'SUMMARY_20M')}
                            </span>
                            {pkt.signatureVerified && (
                              <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                ✓ Firma Verificata
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {pkt.parametri?.vibrazioneCuscinettiG !== undefined
                              ? `Vib: ${pkt.parametri.vibrazioneCuscinettiG}g • `
                              : ''}
                            {pkt.parametri?.velocitaRotazioneRpm !== undefined
                              ? `${pkt.parametri.velocitaRotazioneRpm} RPM • `
                              : ''}
                            {pkt.parametri?.temperaturaInverterC !== undefined
                              ? `${pkt.parametri.temperaturaInverterC}°C • `
                              : ''}
                            {new Date(pkt.receivedAt).toLocaleTimeString()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* WEEKLY CERTIFIED PDF REPORT & SAFE DB CLEANUP SECTION */}
              <div className="pt-4 border-t border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-white font-mono flex items-center gap-2">
                      <FileText className="w-4 h-4 text-purple-400" />
                      <span>Chiusura Settimanale via Email, Report PDF Certificato & Pulizia Sicura DB</span>
                    </h4>
                    <p className="text-xs text-slate-300 font-sans mt-0.5 leading-relaxed">
                      Ogni domenica notte la piattaforma aggrega gli ultimi 7 giorni per impianto e macchinario, genera un Report PDF certificato con hash SHA-256 e lo invia ai referenti. <strong>I record dettagliati vengono eliminati solo dopo conferma di invio email riuscito</strong> (conservando 1 riga sintetica di storico).
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border self-start shrink-0 ${
                      smtpConfigured
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    {smtpConfigured ? 'SMTP Attivo' : 'SMTP da Configurare (.env)'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
                  <div className="md:col-span-6 space-y-1">
                    <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Email Referenti Stabilimento (separate da virgola):</span>
                    </label>
                    <input
                      type="text"
                      disabled={isOperator}
                      placeholder="es. direttore.impianto@azienda.it, manutenzione@azienda.it"
                      value={recipientsInput}
                      onChange={e => setRecipientsInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <button
                      type="button"
                      disabled={isOperator || isSaving}
                      onClick={() => void savePolicyToServer()}
                      className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40 font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Salva Destinatari</span>
                    </button>
                  </div>
                  <div className="md:col-span-3">
                    <button
                      type="button"
                      disabled={isOperator || isRunningWeeklyReport}
                      onClick={() => void handleRunWeeklyReportNow()}
                      className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shadow"
                    >
                      {isRunningWeeklyReport ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileText className="w-3.5 h-3.5" />
                      )}
                      <span>Genera & Invia Ora</span>
                    </button>
                  </div>
                </div>

                {weeklyFeedback && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                      weeklyFeedback.success
                        ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                        : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {weeklyFeedback.success ? (
                        <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      )}
                      <span>{weeklyFeedback.message}</span>
                    </div>
                    {weeklyFeedback.reportId && (
                      <button
                        type="button"
                        disabled={downloadingPdfId === weeklyFeedback.reportId}
                        onClick={() =>
                          void handleDownloadWeeklyPdf(
                            weeklyFeedback.reportId!,
                            weeklyFeedback.stabilimentoId || activeTenant.id,
                            weeklyFeedback.weekEndIso
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-purple-600/40 hover:bg-purple-600/60 text-white border border-purple-400/50 font-bold flex items-center gap-1.5 self-start sm:self-center shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {downloadingPdfId === weeklyFeedback.reportId ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>Scarica PDF Subito</span>
                      </button>
                    )}
                  </div>
                )}

                {weeklyReports.length > 0 && (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {weeklyReports.map(rep => (
                      <div
                        key={rep.id}
                        className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-white font-bold">
                              {new Date(rep.weekStartIso).toLocaleDateString('it-IT')} →{' '}
                              {new Date(rep.weekEndIso).toLocaleDateString('it-IT')}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                rep.emailSent
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              }`}
                            >
                              {rep.emailSent
                                ? `Email Inviata • DB Pulito (-${rep.detailedRowsDeleted} righe)`
                                : 'Email Non Inviata • Dati DB Preservati'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Pacchetti: {rep.totalPacketsAnalyzed ?? 0} ({rep.alertsCount ?? 0} allerte 5s) • Hash SHA-256:{' '}
                            <code className="text-cyan-300">{String(rep.pdfHashSha256 || '').slice(0, 16)}...</code>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={downloadingPdfId === rep.id}
                          onClick={() =>
                            void handleDownloadWeeklyPdf(rep.id, rep.stabilimentoId, rep.weekEndIso)
                          }
                          className="px-3 py-1.5 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/40 font-bold flex items-center gap-1.5 self-start sm:self-center shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          {downloadingPdfId === rep.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>Scarica PDF</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setWizardStep(4)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Indietro</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40 font-mono text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Torna all'inizio (Step 1)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* File Spool & Associazioni Macchina (quarantena + regole persistenti) */}
      <SpoolRoutingCard activeTenant={activeTenant} isOperator={isOperator} />
    </div>
  );
};
