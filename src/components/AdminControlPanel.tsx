import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Plus, 
  Users, 
  ShieldCheck, 
  Server, 
  Activity, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  AlertTriangle,
  Network,
  Cpu,
  Globe,
  HardDrive,
  Key,
  Sliders,
  Radio,
  ExternalLink,
  RefreshCw,
  Sparkles,
  Copy,
  Check,
  Zap,
  Boxes,
  Truck,
  Layers,
  Wifi,
  WifiOff,
  Pencil,
  Edit3,
  Save,
  CheckSquare,
  Square,
  UserCheck,
  Building,
  Factory,
  Lock,
  FileCode,
  UploadCloud,
  FileText,
  Eye,
  EyeOff,
  Shield,
  Play,
  Pause,
  Terminal,
  HelpCircle,
  Send,
  Download,
  Clock,
  Search,
  Filter,
  X,
  UserPlus
} from 'lucide-react';
import { FactoryTenant, UserAccount, IndustrialProtocol, UserRole, MachineAsset } from '../types/quantum';
import { AuthStorage } from '../services/authStorage';
import { 
  PlantAutoDiscoveryService, 
  AutoDiscoveryResult 
} from '../services/plantAutoDiscovery';
import { DaemonFrequencyPanel } from './DaemonFrequencyPanel';
import { PLANT_MACHINERY_NODES } from '../data/plantNodeCalculations';
import { signTelemetryPayloadBrowser } from '../utils/telemetrySigner';
import { 
  getPlantActiveNodeKeys,
  buildDefaultMachineForNode,
  generateMachinesForNodes,
  buildTopologyWithNodes,
  addNodeToPlant,
  removeNodeFromPlant,
  addMachineToPlant,
  removeMachineFromPlant,
  setMachineStateInPlant,
  setAgvStateInPlant,
  removeAgvFromPlant,
  setBayStateInPlant,
  removeBayFromPlant
} from '../utils/plantTopologyUtils';
import { mapMachineTipoToNodeKey } from '../data/e80MachineryCatalog';
import { GuidedMachinerySelectorModal } from './GuidedMachinerySelectorModal';
import { EncyclopediaMachineModel } from '../data/industrialEncyclopedia';

interface Props {
  tenants: FactoryTenant[];
  onUpdateTenants: (tenants: FactoryTenant[]) => void;
  activeTenant: FactoryTenant;
  onSelectTenant: (tenant: FactoryTenant) => void;
  currentUser: UserAccount;
  onOpenCsvModalForPlant?: (tenant: FactoryTenant) => void;
  onSwitchToOperator?: (user: UserAccount) => void;
}

export const AdminControlPanel: React.FC<Props> = ({
  tenants,
  onUpdateTenants,
  activeTenant,
  onSelectTenant,
  currentUser,
  onOpenCsvModalForPlant,
  onSwitchToOperator
}) => {
  const isResponsabile = currentUser.ruolo === 'Responsabile di Stabilimento';
  const serverOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => new Date().toLocaleTimeString('it-IT'));

  const [activeTab, setActiveTab] = useState<'discovery' | 'topology' | 'operators' | 'mtls' | 'daemon_frequency'>(() => {
    return currentUser.ruolo === 'Responsabile di Stabilimento' ? 'operators' : 'discovery';
  });
  const [adminSubView, setAdminSubView] = useState<'aziende' | 'stabilimenti' | 'nuovo_stabilimento'>('stabilimenti');
  const [plantForOperatorsModal, setPlantForOperatorsModal] = useState<FactoryTenant | null>(null);
  const [quickOpUsername, setQuickOpUsername] = useState('');
  const [quickOpPassword, setQuickOpPassword] = useState('');
  const [quickOpNome, setQuickOpNome] = useState('');
  const [quickOpLinea, setQuickOpLinea] = useState('');
  const [quickOpFeedback, setQuickOpFeedback] = useState<string | null>(null);
  const [plantSearchTerm, setPlantSearchTerm] = useState('');
  const [panelFeedback, setPanelFeedback] = useState<{ type: 'error' | 'info' | 'success'; message: string } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
  } | null>(null);

  const showPanelNotice = (message: string, type: 'error' | 'info' | 'success' = 'error') => {
    setPanelFeedback({ type, message });
    setTimeout(() => {
      setPanelFeedback(prev => (prev?.message === message ? null : prev));
    }, 5000);
  };

  const [users, setUsers] = useState<UserAccount[]>(() => AuthStorage.getUsers());

  // Granular Operator / Responsabile Permissions Modal State (Azienda, Stabilimenti, Nodi/Macchinari)
  const [editingPermissionsUser, setEditingPermissionsUser] = useState<UserAccount | null>(null);
  const [permRuolo, setPermRuolo] = useState<UserRole>('Operatore di Linea');
  const [permAzienda, setPermAzienda] = useState<string>('');
  const [permTenantId, setPermTenantId] = useState<string>('');
  const [permAllowedTenantIds, setPermAllowedTenantIds] = useState<string[]>([]);
  const [permAllowedMachines, setPermAllowedMachines] = useState<string[]>([]);

  // PFX / PKCS#12 Certificate Upload State
  const [pfxFile, setPfxFile] = useState<File | null>(null);
  const [pfxPassword, setPfxPassword] = useState('');
  const [showPfxPassword, setShowPfxPassword] = useState(false);
  const [isUploadingPfx, setIsUploadingPfx] = useState(false);
  const [pfxUploadFeedback, setPfxUploadFeedback] = useState<{ success: boolean; message: string; fingerprint?: string } | null>(null);
  const [mtlsStatus, setMtlsStatus] = useState<any>(null);

  // Live Telemetry from Local PC state
  const [telemetryHistory, setTelemetryHistory] = useState<any[]>([]);
  const [isSendingSimTelemetry, setIsSendingSimTelemetry] = useState(false);
  const [simTelemetrySuccess, setSimTelemetrySuccess] = useState<string | null>(null);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [isStreamingActive, setIsStreamingActive] = useState(false);
  const [streamingCycle, setStreamingCycle] = useState(0);
  const [customJsonPayload, setCustomJsonPayload] = useState<string>(() => JSON.stringify({
    macchinarioId: 'bema-silkworm-01',
    nome: 'Fasciatore Robotico BEMA Silkworm (Linea 1)',
    tipo: 'BEMA_FASCIATORE',
    stato: 'IN_MARCIA',
    parametri: {
      velocitaRotazioneRpm: 34.2,
      tensioneFilmPreStiroPct: 295,
      temperaturaInverterC: 51.6,
      palletOra: 82,
      vibrazioneCuscinettiG: 0.38,
      pressioneAriaBar: 6.2
    },
    lgv: {
      id: 'LGV-04',
      modello: 'E80 CB60 Fast-Drop',
      batteriaSoC: 88,
      velocitaMs: 1.75,
      missione: 'Carico pallet linea 1'
    }
  }, null, 2));
  const [isSendingCustom, setIsSendingCustom] = useState(false);

  useEffect(() => {
    fetch('/api/mtls/status')
      .then(async r => {
        const contentType = r.headers.get('content-type') || '';
        if (r.ok && contentType.includes('application/json')) {
          return await r.json();
        }
        return null;
      })
      .then(d => {
        if (d) setMtlsStatus(d);
      })
      .catch(() => {});
  }, []);

  // Poll latest telemetry from local machine when on mtls tab
  useEffect(() => {
    let interval: any = null;
    const fetchLatest = () => {
      fetch('/api/telemetry/latest')
        .then(async r => {
          const ct = r.headers.get('content-type') || '';
          if (r.ok && ct.includes('application/json')) return await r.json();
          return null;
        })
        .then(d => {
          if (d && Array.isArray(d.recentPackets)) {
            setTelemetryHistory(d.recentPackets);
          }
        })
        .catch(() => {});
    };

    fetchLatest();
    if (activeTab === 'mtls') {
      interval = setInterval(fetchLatest, 2500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeTab]);

  const handleSendSimulatedPacket = async (tipo: 'bema' | 'lgv' | 'allarme' = 'bema') => {
    setIsSendingSimTelemetry(true);
    setSimTelemetrySuccess(null);
    try {
      let samplePayload: any;
      if (tipo === 'allarme') {
        samplePayload = {
          macchinarioId: 'bema-silkworm-01',
          nome: 'Fasciatore Robotico BEMA Silkworm (Linea 1)',
          tipo: 'BEMA_FASCIATORE',
          stato: 'ALLARME',
          parametri: {
            velocitaRotazioneRpm: 0,
            tensioneFilmPreStiroPct: 0,
            temperaturaInverterC: 68.4,
            vibrazioneCuscinettiG: 1.85,
            palletOra: 0,
            allarmeAttivo: 'ERR_402_ROTTURA_FILM_E_SOVRATEMPERATURA'
          },
          lgv: {
            id: 'LGV-04',
            modello: 'E80 CB60 Fast-Drop',
            batteriaSoC: 45,
            missione: 'Arresto di sicurezza per linea bloccata',
            velocitaMs: 0
          },
          timestamp: new Date().toISOString()
        };
      } else if (tipo === 'lgv') {
        samplePayload = {
          macchinarioId: 'lgv-fleet-e80',
          nome: 'Flotta Navette AGV/LGV E80',
          tipo: 'LGV_FLEET',
          stato: 'IN_MARCIA',
          parametri: {
            veicoliAttivi: 8,
            missioniCompletateOra: 42,
            efficienzaNavettePct: 98.2,
            tempoMedioCicloSec: 114
          },
          lgv: {
            id: 'LGV-02',
            modello: 'E80 CB60 Laser-Guided',
            batteriaSoC: 84,
            missione: 'Trasferimento Pallet Pedrignano -> Baia di Carico 02',
            velocitaMs: 1.65,
            coordinate: { x: 12450, y: 8200 }
          },
          baia: {
            id: 'BAIA-02',
            stato: 'OCCUPATA',
            camionAssegnato: 'CAM-884-E80 (Scania R500)'
          },
          timestamp: new Date().toISOString()
        };
      } else {
        samplePayload = {
          macchinarioId: 'bema-silkworm-01',
          nome: 'Fasciatore Robotico BEMA Silkworm (Linea 1)',
          tipo: 'BEMA_FASCIATORE',
          stato: 'IN_MARCIA',
          parametri: {
            velocitaRotazioneRpm: 34.2,
            tensioneFilmPreStiroPct: 295,
            temperaturaInverterC: 51.6,
            vibrazioneCuscinettiG: 0.38,
            palletOra: 82,
            metriFilmRimanenti: 1280,
            allarmeAttivo: null
          },
          lgv: {
            id: 'LGV-04',
            modello: 'E80 CB60 Fast-Drop',
            batteriaSoC: 91,
            missione: 'Alimentazione automatica pallet su rulliera Bema',
            velocitaMs: 1.8
          },
          timestamp: new Date().toISOString()
        };
      }

      const packetType = tipo === 'allarme' ? 'ALERT_5S' : 'SUMMARY_20M';
      const enrichedPayload = {
        ...samplePayload,
        packetType,
        plantId: activeTenant?.id || 'barilla',
        plantName: activeTenant?.nome || 'Stabilimento',
        ...(tipo === 'allarme'
          ? {
              alertedParams: {
                temperaturaInverterC: {
                  categoria: 'TEMPERATURE_MOTORI',
                  valoreAttuale: 68.4,
                  mediaRecente: 51.6,
                  variazionePct: 32.6,
                  lettureConsecutive: 2,
                  motivo: 'Sovratemperatura inverter / rottura film BEMA',
                },
                vibrazioneCuscinettiG: {
                  categoria: 'VIBRAZIONI_MECCANICHE',
                  valoreAttuale: 1.85,
                  mediaRecente: 0.37,
                  variazionePct: 400,
                  lettureConsecutive: 2,
                  motivo: 'Picco vibrazioni meccaniche cuscinetti BEMA',
                },
              },
            }
          : {}),
      };
      const gwKey =
        activeTenant?.wmsApiKey ||
        `JOKER80-NIS2-${(activeTenant?.id || 'PEDRIGNANO').toUpperCase()}-GW-2026`;
      const signed = await signTelemetryPayloadBrowser(enrichedPayload, gwKey);

      const res = await fetch('/api/telemetry/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Industrial-Gateway-Key': gwKey,
          'X-Payload-Timestamp': signed.timestamp,
          'X-Payload-Signature': signed.signature,
          'X-Packet-Type': packetType,
        },
        body: signed.rawBody,
      });
      let data: any = null;
      try {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          data = await res.json();
        } else {
          const txt = await res.text().catch(() => '');
          data = { success: false, error: txt || `HTTP ${res.status}` };
        }
      } catch (parseErr: any) {
        data = { success: false, error: 'Errore decodifica risposta: ' + parseErr.message };
      }

      if (res.ok && data?.success) {
        setSimTelemetrySuccess(`✅ Pacchetto "${samplePayload.nome}" acquisito e registrato sul server via canale mTLS!`);
        // Refresh history
        try {
          const rLatest = await fetch('/api/telemetry/latest');
          const ct = rLatest.headers.get('content-type') || '';
          if (rLatest.ok && ct.includes('application/json')) {
            const dLatest = await rLatest.json();
            if (dLatest?.recentPackets) setTelemetryHistory(dLatest.recentPackets);
          }
        } catch {
          // ignore latest polling error
        }
      } else {
        setSimTelemetrySuccess(`❌ Errore: ${data?.error || 'Invio fallito'}`);
      }
    } catch (err: any) {
      setSimTelemetrySuccess(`❌ Errore invio: ${err?.message || err}`);
    } finally {
      setIsSendingSimTelemetry(false);
    }
  };

  // Continuous real-time telemetry streaming simulation (green march)
  useEffect(() => {
    if (!isStreamingActive) return;

    let cycle = streamingCycle;
    const streamInterval = setInterval(async () => {
      cycle++;
      setStreamingCycle(cycle);
      const rpm = (34.0 + (Math.sin(cycle * 0.45) * 0.8)).toFixed(1);
      const temp = (51.2 + (Math.sin(cycle * 0.25) * 1.6)).toFixed(1);
      const pallets = 82 + Math.floor(cycle / 4);
      const lgvSpeed = (1.6 + (Math.cos(cycle * 0.35) * 0.2)).toFixed(2);
      const battery = Math.max(15, 92 - Math.floor(cycle * 0.15));

      const payload = {
        macchinarioId: 'bema-silkworm-01',
        nome: 'Fasciatore Robotico BEMA Silkworm (Linea 1)',
        tipo: 'BEMA_FASCIATORE',
        stato: 'IN_MARCIA',
        parametri: {
          velocitaRotazioneRpm: parseFloat(rpm),
          tensioneFilmPreStiroPct: 295,
          temperaturaInverterC: parseFloat(temp),
          vibrazioneCuscinettiG: +(0.36 + Math.random() * 0.04).toFixed(2),
          palletOra: pallets,
          metriFilmRimanenti: Math.max(80, 1280 - cycle * 3),
          allarmeAttivo: null
        },
        lgv: {
          id: 'LGV-04',
          modello: 'E80 CB60 Fast-Drop',
          batteriaSoC: battery,
          missione: `Alimentazione continua rulliera Bema [Ciclo #${cycle}]`,
          velocitaMs: parseFloat(lgvSpeed)
        },
        timestamp: new Date().toISOString()
      };

      try {
        const gwKey =
          activeTenant?.wmsApiKey ||
          `JOKER80-NIS2-${(activeTenant?.id || 'PEDRIGNANO').toUpperCase()}-GW-2026`;
        const signed = await signTelemetryPayloadBrowser(
          {
            ...payload,
            packetType: 'SUMMARY_20M',
            plantId: activeTenant?.id || 'barilla',
            plantName: activeTenant?.nome || 'Stabilimento',
          },
          gwKey
        );
        const res = await fetch('/api/telemetry/push', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Industrial-Gateway-Key': gwKey,
            'X-Payload-Timestamp': signed.timestamp,
            'X-Payload-Signature': signed.signature,
            'X-Packet-Type': 'SUMMARY_20M',
          },
          body: signed.rawBody,
        });
        if (res.ok) {
          const rLatest = await fetch('/api/telemetry/latest');
          const ct = rLatest.headers.get('content-type') || '';
          if (rLatest.ok && ct.includes('application/json')) {
            const dLatest = await rLatest.json();
            if (dLatest?.recentPackets) setTelemetryHistory(dLatest.recentPackets);
          }
        }
      } catch (e) {
        console.error('Errore durante streaming telemetrico:', e);
      }
    }, 2200);

    return () => clearInterval(streamInterval);
  }, [isStreamingActive, streamingCycle]);

  const handleSendCustomPayload = async () => {
    setIsSendingCustom(true);
    setSimTelemetrySuccess(null);
    try {
      let parsed: any;
      try {
        parsed = JSON.parse(customJsonPayload);
      } catch (jsonErr: any) {
        // Fallback: try parsing with relaxed quotes or formatting
        try {
          const relaxed = customJsonPayload
            .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
            .replace(/'/g, '"');
          parsed = JSON.parse(relaxed);
        } catch {
          setSimTelemetrySuccess(`❌ JSON non valido: ${jsonErr?.message}`);
          setIsSendingCustom(false);
          return;
        }
      }

      const packetType =
        String(parsed?.packetType || parsed?.stato || '').toUpperCase().includes('ALLARM')
          ? 'ALERT_5S'
          : 'SUMMARY_20M';
      const gwKey =
        activeTenant?.wmsApiKey ||
        `JOKER80-NIS2-${(activeTenant?.id || 'PEDRIGNANO').toUpperCase()}-GW-2026`;
      const signed = await signTelemetryPayloadBrowser(
        {
          ...parsed,
          packetType,
          plantId: parsed?.plantId || activeTenant?.id || 'barilla',
          plantName: parsed?.plantName || activeTenant?.nome || 'Stabilimento',
        },
        gwKey
      );

      const res = await fetch('/api/telemetry/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Industrial-Gateway-Key': gwKey,
          'X-Payload-Timestamp': signed.timestamp,
          'X-Payload-Signature': signed.signature,
          'X-Packet-Type': packetType,
        },
        body: signed.rawBody,
      });
      let data: any = null;
      try {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          data = await res.json();
        } else {
          const txt = await res.text().catch(() => '');
          data = { success: false, error: txt || `HTTP ${res.status}` };
        }
      } catch (parseErr: any) {
        data = { success: false, error: 'Errore decodifica risposta server: ' + parseErr.message };
      }

      if (res.ok && data?.success) {
        setSimTelemetrySuccess(`✅ Telemetria personalizzata acquisita con successo sul server! Record: ${data.packetId}`);
        try {
          const rLatest = await fetch('/api/telemetry/latest');
          const ct = rLatest.headers.get('content-type') || '';
          if (rLatest.ok && ct.includes('application/json')) {
            const dLatest = await rLatest.json();
            if (dLatest?.recentPackets) setTelemetryHistory(dLatest.recentPackets);
          }
        } catch {
          // ignore
        }
      } else {
        setSimTelemetrySuccess(`❌ Errore server: ${data?.error || 'Invio fallito'}`);
      }
    } catch (err: any) {
      setSimTelemetrySuccess(`❌ Errore connessione: ${err?.message || err}`);
    } finally {
      setIsSendingCustom(false);
    }
  };

  const handleUploadPfx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pfxFile) {
      setPfxUploadFeedback({ success: false, message: 'Seleziona prima il file .pfx dal tuo Desktop.' });
      return;
    }
    setIsUploadingPfx(true);
    setPfxUploadFeedback(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const result = event.target?.result as string;
        const base64Content = result.includes(',') ? result.split(',')[1] : result;
        const response = await fetch('/api/mtls/upload-pfx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pfxBase64: base64Content,
            passphrase: pfxPassword,
            filename: pfxFile.name
          })
        });

        const contentType = response.headers.get('content-type') || '';
        let resData: any = null;
        if (contentType.includes('application/json')) {
          try {
            resData = await response.json();
          } catch {
            resData = null;
          }
        }

        if (!resData) {
          const rawText = await response.text().catch(() => '');
          throw new Error(rawText ? `Risposta dal server: ${rawText.slice(0, 140)}` : `Errore HTTP ${response.status}`);
        }

        if (response.ok && resData.success) {
          setPfxUploadFeedback({
            success: true,
            message: resData.message || 'File .PFX decifrato e validato con successo!',
            fingerprint: resData.fingerprint
          });
          if (resData.status) {
            setMtlsStatus(resData.status);
          }
        } else {
          setPfxUploadFeedback({
            success: false,
            message: resData.error || 'Errore di decifratura. Verifica la password del file .PFX.'
          });
        }
      } catch (err: any) {
        setPfxUploadFeedback({
          success: false,
          message: err?.message || 'Errore di comunicazione con il server.'
        });
      } finally {
        setIsUploadingPfx(false);
      }
    };
    reader.onerror = () => {
      setPfxUploadFeedback({ success: false, message: 'Impossibile leggere il file selezionato dal computer locale.' });
      setIsUploadingPfx(false);
    };
    reader.readAsDataURL(pfxFile);
  };

  // User company and scoped plants for Responsabile di Stabilimento
  const userAzienda = (currentUser.azienda || activeTenant.azienda || '').trim();

  // Helper to strictly test if a user belongs to a specific company
  const isUserInCompany = React.useCallback((user: UserAccount, targetCompany: string): boolean => {
    if (!targetCompany) return false;
    const targetClean = targetCompany.toLowerCase().trim();
    const userAz = (user.azienda || '').toLowerCase().trim();
    if (userAz) {
      if (userAz === targetClean || userAz.includes(targetClean) || targetClean.includes(userAz)) return true;
    }
    const userTenant = tenants.find(t => t.id === user.tenantId);
    if (userTenant?.azienda) {
      const tAz = userTenant.azienda.toLowerCase().trim();
      if (tAz === targetClean || tAz.includes(targetClean) || targetClean.includes(tAz)) return true;
    }
    if (user.allowedTenantIds && user.allowedTenantIds.length > 0) {
      for (const tid of user.allowedTenantIds) {
        const matchT = tenants.find(t => t.id === tid);
        if (matchT?.azienda) {
          const tAz = matchT.azienda.toLowerCase().trim();
          if (tAz === targetClean || tAz.includes(targetClean) || targetClean.includes(tAz)) return true;
        }
      }
    }
    return false;
  }, [tenants]);

  // Scoped tenants: if Responsabile di Stabilimento, strictly only plants belonging to their company (and within their allowedTenantIds if defined)
  const scopedTenants = React.useMemo(() => {
    if (!isResponsabile) return tenants;
    const cleanUserAzienda = userAzienda.toLowerCase();
    return tenants.filter(t => {
      const cleanTenantAzienda = (t.azienda || '').toLowerCase().trim();
      const sameCompany = cleanUserAzienda ? cleanTenantAzienda === cleanUserAzienda : false;
      if (!sameCompany) return false;
      if (currentUser.allowedTenantIds && currentUser.allowedTenantIds.length > 0) {
        return currentUser.allowedTenantIds.includes(t.id);
      }
      return currentUser.tenantId ? t.id === currentUser.tenantId : true;
    });
  }, [isResponsabile, tenants, currentUser, userAzienda]);

  // Company / Establishment Hierarchy Filter
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState<string>('all');

  const companies = React.useMemo(() => {
    if (isResponsabile) {
      return [userAzienda || 'Barilla G. e R. Fratelli'];
    }
    return Array.from(new Set(tenants.map(t => t.azienda || 'Azienda Industriale'))).filter(Boolean);
  }, [isResponsabile, userAzienda, tenants]);

  const displayedTenants = React.useMemo(() => {
    const baseList = isResponsabile ? scopedTenants : tenants;
    if (selectedCompanyFilter === 'all') {
      return baseList;
    }
    return baseList.filter(t => (t.azienda || '').toLowerCase() === selectedCompanyFilter.toLowerCase());
  }, [isResponsabile, scopedTenants, tenants, selectedCompanyFilter]);

  // Ensure active plant is within scopedTenants if user is Responsabile
  useEffect(() => {
    if (isResponsabile && scopedTenants.length > 0) {
      const isValid = scopedTenants.some(t => t.id === activeTenant.id);
      if (!isValid) {
        onSelectTenant(scopedTenants[0]);
      }
    }
  }, [isResponsabile, scopedTenants, activeTenant.id, onSelectTenant]);

  // Discovery & Plant Edit/Create Form State
  const [selectedExistingTenantId, setSelectedExistingTenantId] = useState<string | null>(() => activeTenant.id || null);
  const [isEditingMode, setIsEditingMode] = useState<boolean>(false);
  const [showAllPlants, setShowAllPlants] = useState<boolean>(true);

  // Form Fields: Società, Numero Stabilimento, Nome, Sito, Endpoint, ecc.
  const [plantAzienda, setPlantAzienda] = useState(() => activeTenant.azienda || 'Barilla G. e R. Fratelli');
  const [plantNumeroStabilimento, setPlantNumeroStabilimento] = useState<number | string>(() => activeTenant.numeroStabilimento || 1);
  const [plantNome, setPlantNome] = useState(() => activeTenant.nome || '');
  const [plantSito, setPlantSito] = useState(() => activeTenant.sito || '');
  const [plantEndpoint, setPlantEndpoint] = useState(() => activeTenant.endpoint || '');
  const [plantProtocol, setPlantProtocol] = useState<IndustrialProtocol>(() => activeTenant.protocol || 'REST_HTTPS');
  const [plantPlcIp, setPlantPlcIp] = useState(() => activeTenant.plcIp || '');
  const [plantColor, setPlantColor] = useState(() => activeTenant.logoColor || '#3b82f6');
  const [plantApiKey, setPlantApiKey] = useState(() => `E80_SEC_${(activeTenant.id || 'GW').toUpperCase()}_TOKEN_2026`);
  const [selectedOperatorIds, setSelectedOperatorIds] = useState<string[]>(() => activeTenant.operatoriAssegnati || []);

  // Nodi & Macchinari nel Form di Creazione / Modifica Stabilimento
  const [plantMachineryNodes, setPlantMachineryNodes] = useState<string[]>(() => {
    const active = getPlantActiveNodeKeys(activeTenant);
    return active.length > 0 ? active : PLANT_MACHINERY_NODES.map(m => m.key);
  });
  const [plantCustomMachines, setPlantCustomMachines] = useState<MachineAsset[]>(() => {
    return activeTenant.plantTopology?.macchinari && activeTenant.plantTopology.macchinari.length > 0
      ? activeTenant.plantTopology.macchinari
      : generateMachinesForNodes(PLANT_MACHINERY_NODES.map(m => m.key), activeTenant.id || 'E80');
  });

  // Modal State for adding an individual machine in Tab Topology or in Form
  const [isAddMachineModalOpen, setIsAddMachineModalOpen] = useState(false);
  const [addMachineTarget, setAddMachineTarget] = useState<'form' | 'activePlant'>('activePlant');

  // Quick feedback toast in topology
  const [topologyToast, setTopologyToast] = useState<string | null>(null);
  const [unifiedNodeFilter, setUnifiedNodeFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [unifiedNodeSearch, setUnifiedNodeSearch] = useState('');
  const showTopologyToast = (msg: string) => {
    setTopologyToast(msg);
    setTimeout(() => setTopologyToast(null), 3500);
  };

  // Node toggle inside the form
  const handleToggleNodeInForm = (nodeKey: string) => {
    setPlantMachineryNodes(prev => {
      const isPresent = prev.includes(nodeKey);
      const updated = isPresent ? prev.filter(k => k !== nodeKey) : [...prev, nodeKey];
      if (isPresent) {
        setPlantCustomMachines(cur => cur.filter(m => mapMachineTipoToNodeKey(m.tipo, m.nome) !== nodeKey));
      } else {
        const newMac = buildDefaultMachineForNode(nodeKey, plantNome || 'PLANT', plantCustomMachines.length + 1);
        setPlantCustomMachines(cur => [...cur, newMac]);
      }
      return updated;
    });
  };

  const handleRemoveMachineFromForm = (machineId: string) => {
    setPlantCustomMachines(prev => prev.filter(m => m.id !== machineId));
  };

  // Node toggle inside active plant (Tab 2: Topology)
  const handleToggleNodeInActivePlant = (nodeKey: string) => {
    const activeKeys = getPlantActiveNodeKeys(activeTenant);
    let updatedTenant: FactoryTenant;
    if (activeKeys.includes(nodeKey)) {
      updatedTenant = removeNodeFromPlant(activeTenant, nodeKey);
      showTopologyToast(`Nodo "${nodeKey}" rimosso dallo stabilimento ${activeTenant.nome}`);
    } else {
      updatedTenant = addNodeToPlant(activeTenant, nodeKey);
      showTopologyToast(`Nodo "${nodeKey}" aggiunto con successo allo stabilimento ${activeTenant.nome}`);
    }
    AuthStorage.updateTenant(updatedTenant);
    const all = AuthStorage.getTenants();
    onUpdateTenants(all);
    onSelectTenant(updatedTenant);
  };

  // Remove single machine from active plant
  const handleRemoveMachineFromActivePlant = (machineId: string) => {
    const mac = activeTenant.plantTopology?.macchinari.find(m => m.id === machineId);
    const updatedTenant = removeMachineFromPlant(activeTenant, machineId);
    AuthStorage.updateTenant(updatedTenant);
    const all = AuthStorage.getTenants();
    onUpdateTenants(all);
    onSelectTenant(updatedTenant);
    showTopologyToast(`Macchinario "${mac?.nome || machineId}" rimosso dal Digital Twin`);
  };

  const handleToggleMachineStateInActivePlant = (machineId: string) => {
    const mac = activeTenant.plantTopology?.macchinari.find(m => m.id === machineId);
    if (!mac) return;
    const nextStato: MachineAsset['stato'] = mac.stato === 'STANDBY' ? 'IN_MARCIA' : 'STANDBY';
    const updatedTenant = setMachineStateInPlant(activeTenant, machineId, nextStato);
    AuthStorage.updateTenant(updatedTenant);
    onUpdateTenants(AuthStorage.getTenants());
    onSelectTenant(updatedTenant);
    showTopologyToast(`"${mac.nome}" impostato su ${nextStato === 'IN_MARCIA' ? 'ATTIVO' : 'DISATTIVATO'}`);
  };

  const handleToggleAgvStateInActivePlant = (agvId: string) => {
    const agv = activeTenant.plantTopology?.flottaAgv.find(a => a.id === agvId);
    if (!agv) return;
    const isOff = agv.stato === 'IDLE';
    const nextStato = isOff ? 'MISSIONE' : 'IDLE';
    const updatedTenant = setAgvStateInPlant(activeTenant, agvId, nextStato);
    AuthStorage.updateTenant(updatedTenant);
    onUpdateTenants(AuthStorage.getTenants());
    onSelectTenant(updatedTenant);
    showTopologyToast(`Veicolo "${agv.id}" impostato su ${isOff ? 'ATTIVO' : 'DISATTIVATO'}`);
  };

  const handleRemoveAgvFromActivePlant = (agvId: string) => {
    const updatedTenant = removeAgvFromPlant(activeTenant, agvId);
    AuthStorage.updateTenant(updatedTenant);
    onUpdateTenants(AuthStorage.getTenants());
    onSelectTenant(updatedTenant);
    showTopologyToast(`Veicolo "${agvId}" rimosso dallo stabilimento`);
  };

  const handleToggleBayStateInActivePlant = (bayId: string) => {
    const bay = activeTenant.plantTopology?.baie.find(b => b.id === bayId);
    if (!bay) return;
    const isOff = bay.stato === 'MANUTENZIONE';
    const nextStato = isOff ? 'LIBERA' : 'MANUTENZIONE';
    const updatedTenant = setBayStateInPlant(activeTenant, bayId, nextStato);
    AuthStorage.updateTenant(updatedTenant);
    onUpdateTenants(AuthStorage.getTenants());
    onSelectTenant(updatedTenant);
    showTopologyToast(`"${bay.nome}" impostato su ${isOff ? 'ATTIVO' : 'DISATTIVATO'}`);
  };

  const handleRemoveBayFromActivePlant = (bayId: string) => {
    const updatedTenant = removeBayFromPlant(activeTenant, bayId);
    AuthStorage.updateTenant(updatedTenant);
    onUpdateTenants(AuthStorage.getTenants());
    onSelectTenant(updatedTenant);
    showTopologyToast(`Baia "${bayId}" rimossa dallo stabilimento`);
  };

  // Add single machine from Guided 4-Step Encyclopedia Selector (supports multi-plant within same company)
  const handleConfirmGuidedMachine = ({
    model,
    machine,
    targetTenantIds
  }: {
    model: EncyclopediaMachineModel;
    machine: MachineAsset;
    targetTenantIds: string[];
  }) => {
    if (addMachineTarget === 'form') {
      setPlantCustomMachines(prev => [...prev, machine]);
      const matchingNode = PLANT_MACHINERY_NODES.find(n => n.key === model.associatedNodeKey);
      if (matchingNode && !plantMachineryNodes.includes(matchingNode.key)) {
        setPlantMachineryNodes(prev => [...prev, matchingNode.key]);
      }
      showTopologyToast(`Nodo ${model.id} ("${machine.nome}") aggiunto al modulo stabilimento`);
      return;
    }

    const idsToUpdate = targetTenantIds.length > 0 ? targetTenantIds : [activeTenant.id];
    let updatedActiveTenant: FactoryTenant | null = null;
    let updatedCount = 0;

    idsToUpdate.forEach((tid, idx) => {
      const targetPlant = tenants.find(t => t.id === tid);
      if (!targetPlant) return;
      const prefix = (targetPlant.id || targetPlant.nome || 'PLT')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 6);
      const uniqueMachine: MachineAsset =
        idx === 0
          ? machine
          : {
              ...machine,
              id: `M-${prefix}-${model.id}-${Date.now().toString(36).toUpperCase().slice(-4)}-${idx}`
            };
      const updatedPlant = addMachineToPlant(targetPlant, uniqueMachine);
      AuthStorage.updateTenant(updatedPlant);
      updatedCount++;
      if (targetPlant.id === activeTenant.id) {
        updatedActiveTenant = updatedPlant;
      }
    });

    const all = AuthStorage.getTenants();
    onUpdateTenants(all);
    if (updatedActiveTenant) {
      onSelectTenant(updatedActiveTenant);
    }

    showTopologyToast(
      updatedCount > 1
        ? `${model.id} ("${machine.nome}") registrato su ${updatedCount} stabilimenti della società`
        : `${model.id} ("${machine.nome}") registrato nel Digital Twin di ${activeTenant.nome}`
    );
  };

  // Feedback notifications
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  // Execution states
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoveryStep, setDiscoveryStep] = useState<string>('');
  const [discoveryResult, setDiscoveryResult] = useState<AutoDiscoveryResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<string | null>(null);

  // Manual Operator / Responsabile Creation State (Tab 3)
  const [newOpUsername, setNewOpUsername] = useState('');
  const [newOpNomeCompleto, setNewOpNomeCompleto] = useState('');
  const [newOpRuolo, setNewOpRuolo] = useState<UserRole>('Operatore di Linea');
  const [newOpPassword, setNewOpPassword] = useState('linea2026');
  const [newOpLinea, setNewOpLinea] = useState('Linea 1 - Inbound & Scarico Baie');
  const [newOpTenantId, setNewOpTenantId] = useState(() => (isResponsabile ? scopedTenants[0]?.id : activeTenant.id) || activeTenant.id);
  const [newOpSuccess, setNewOpSuccess] = useState<string | null>(null);
  const [operatorFilterTenant, setOperatorFilterTenant] = useState<string>('all');

  // Auto-align newOpTenantId with scopedTenants if user is Responsabile
  useEffect(() => {
    if (isResponsabile && scopedTenants.length > 0) {
      if (!scopedTenants.some(t => t.id === newOpTenantId)) {
        setNewOpTenantId(scopedTenants[0].id);
      }
    }
  }, [isResponsabile, scopedTenants, newOpTenantId]);

  // Handle Selecting an Existing Saved Plant to load into Form
  const handleSelectExistingTenant = (tenant: FactoryTenant) => {
    setSelectedExistingTenantId(tenant.id);
    setIsEditingMode(true);
    setPlantAzienda(isResponsabile ? userAzienda : (tenant.azienda || 'Azienda'));
    setPlantNumeroStabilimento(tenant.numeroStabilimento || 1);
    setPlantNome(tenant.nome);
    setPlantSito(tenant.sito);
    setPlantEndpoint(tenant.endpoint);
    setPlantProtocol(tenant.protocol || 'REST_HTTPS');
    setPlantPlcIp(tenant.plcIp || '');
    setPlantColor(tenant.logoColor || '#3b82f6');
    setPlantApiKey(`E80_SEC_${tenant.id.toUpperCase()}_TOKEN_2026`);
    setSelectedOperatorIds(tenant.operatoriAssegnati || []);
    const activeKeys = getPlantActiveNodeKeys(tenant);
    setPlantMachineryNodes(activeKeys.length > 0 ? activeKeys : PLANT_MACHINERY_NODES.map(m => m.key));
    setPlantCustomMachines(tenant.plantTopology?.macchinari && tenant.plantTopology.macchinari.length > 0 ? tenant.plantTopology.macchinari : generateMachinesForNodes(activeKeys, tenant.id));
    setDiscoveryResult(null);
    setSaveSuccessMessage(null);
  };

  // Edit Tenant action with smooth scroll to form
  const handleEditTenant = (tenant: FactoryTenant) => {
    handleSelectExistingTenant(tenant);
    setAdminSubView('nuovo_stabilimento');
    const formEl = document.getElementById('plant-form-section');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Reset form to enter a completely new plant
  const handleClearForm = () => {
    setSelectedExistingTenantId(null);
    setIsEditingMode(false);
    // Suggest next establishment number for the company
    const currentComp = isResponsabile
      ? userAzienda
      : (selectedCompanyFilter !== 'all' ? selectedCompanyFilter : plantAzienda);
    const sameCompTenants = tenants.filter(t => (t.azienda || '').toLowerCase() === currentComp.toLowerCase());
    setPlantAzienda(currentComp);
    setPlantNumeroStabilimento(sameCompTenants.length + 1);
    setPlantNome('');
    setPlantSito('');
    setPlantEndpoint('');
    setPlantProtocol('REST_HTTPS');
    setPlantPlcIp('');
    setPlantColor('#3b82f6');
    setPlantApiKey('');
    setSelectedOperatorIds([]);
    setPlantMachineryNodes(PLANT_MACHINERY_NODES.map(m => m.key));
    setPlantCustomMachines(generateMachinesForNodes(PLANT_MACHINERY_NODES.map(m => m.key), 'PLANT'));
    setDiscoveryResult(null);
    setSaveSuccessMessage(null);
    setAdminSubView('nuovo_stabilimento');

    const formEl = document.getElementById('plant-form-section');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCreateQuickOperatorForPlant = (tenant: FactoryTenant) => {
    if (!quickOpUsername.trim() || !quickOpPassword.trim() || !quickOpNome.trim()) return;
    const assignedAzienda = tenant.azienda || (isResponsabile ? userAzienda : 'Barilla G. e R. Fratelli');
    const newOp: UserAccount = {
      id: `usr-op-${Date.now()}`,
      username: quickOpUsername.trim(),
      password: quickOpPassword.trim(),
      nomeCompleto: quickOpNome.trim(),
      ruolo: 'Operatore di Linea',
      tenantId: tenant.id,
      azienda: assignedAzienda,
      allowedTenantIds: [tenant.id],
      allowedMachineIds: PLANT_MACHINERY_NODES.map(m => m.key),
      lineaAssegnata: quickOpLinea.trim() || `Linea Generale - ${tenant.nome}`,
      attivo: true,
      createdAt: new Date().toISOString().split('T')[0]
    };
    AuthStorage.addUser(newOp);
    setUsers(AuthStorage.getUsers());

    // Link operator to tenant
    const updatedTenants = tenants.map(t => {
      if (t.id === tenant.id) {
        const currentOps = t.operatoriAssegnati || [];
        if (!currentOps.includes(newOp.username) && !currentOps.includes(newOp.id)) {
          return { ...t, operatoriAssegnati: [...currentOps, newOp.username] };
        }
      }
      return t;
    });
    AuthStorage.saveTenants(updatedTenants);
    onUpdateTenants(updatedTenants);

    setQuickOpFeedback(`✅ Operatore "${newOp.nomeCompleto}" (@${newOp.username}) creato e assegnato a ${tenant.nome} (${assignedAzienda})!`);
    setQuickOpUsername('');
    setQuickOpPassword('');
    setQuickOpNome('');
    setQuickOpLinea('');
    setTimeout(() => setQuickOpFeedback(null), 3500);
  };

  const handleToggleOperatorForTenant = (tenant: FactoryTenant, operatorUsername: string) => {
    const currentOps = tenant.operatoriAssegnati || [];
    const isAssigned = currentOps.includes(operatorUsername);
    const updatedOps = isAssigned
      ? currentOps.filter(u => u !== operatorUsername)
      : [...currentOps, operatorUsername];

    const updated = { ...tenant, operatoriAssegnati: updatedOps };
    AuthStorage.updateTenant(updated);
    const all = AuthStorage.getTenants();
    onUpdateTenants(all);
    setPlantForOperatorsModal(updated);
    if (activeTenant.id === tenant.id) {
      onSelectTenant(updated);
    }
  };

  // Toggle operator assignment
  const handleToggleOperator = (opId: string) => {
    setSelectedOperatorIds(prev => 
      prev.includes(opId) ? prev.filter(id => id !== opId) : [...prev, opId]
    );
  };

  // Direct Save Plant Handler (Pulsante "Salva")
  const handleSavePlantDirectly = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!plantNome.trim() || !plantEndpoint.trim()) {
      showPanelNotice('Compilare almeno il Nome Stabilimento e l\'Endpoint Gateway!');
      return;
    }

    if (selectedExistingTenantId && isEditingMode) {
      // Modifica stabilimento esistente
      const existing = tenants.find(t => t.id === selectedExistingTenantId);
      if (!existing) return;

      const updatedTopology = buildTopologyWithNodes(
        plantMachineryNodes,
        plantCustomMachines,
        existing.id,
        existing.plantTopology
      );

      const updated: FactoryTenant = {
        ...existing,
        nome: plantNome.trim(),
        azienda: plantAzienda.trim() || 'Azienda Industriale',
        numeroStabilimento: Number(plantNumeroStabilimento) || 1,
        sito: plantSito.trim() || 'Stabilimento di Produzione',
        endpoint: plantEndpoint.trim(),
        protocol: plantProtocol,
        plcIp: plantPlcIp.trim() || existing.plcIp,
        logoColor: plantColor || existing.logoColor,
        plantTopology: updatedTopology,
        operatoriAssegnati: selectedOperatorIds
      };

      AuthStorage.updateTenant(updated);

      // Sincronizza permessi operatori selezionati
      const currentUsers = AuthStorage.getUsers();
      currentUsers.forEach(u => {
        if (selectedOperatorIds.includes(u.id)) {
          const currentAllowed = u.allowedTenantIds || (u.tenantId ? [u.tenantId] : []);
          if (!currentAllowed.includes(updated.id)) {
            AuthStorage.updateUser({ ...u, allowedTenantIds: [...currentAllowed, updated.id] });
          }
        }
      });
      setUsers(AuthStorage.getUsers());

      const allTenants = AuthStorage.getTenants();
      onUpdateTenants(allTenants);
      if (activeTenant.id === updated.id) {
        onSelectTenant(updated);
      }
      setSaveSuccessMessage(`Stabilimento "${updated.nome}" (#${updated.numeroStabilimento}) con ${updatedTopology.macchinari.length} macchinari salvato con successo!`);
      setTimeout(() => setSaveSuccessMessage(null), 4000);
    } else {
      // Creazione nuovo stabilimento
      const slug = plantNome.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 16);
      const uniqueId = `tenant_${slug}_${Date.now().toString(36)}`;

      const newTopology = buildTopologyWithNodes(
        plantMachineryNodes,
        plantCustomMachines.length > 0 ? plantCustomMachines : generateMachinesForNodes(plantMachineryNodes, uniqueId),
        uniqueId
      );

      const finalAzienda = isResponsabile ? userAzienda : (plantAzienda.trim() || 'Nuova Società');
      const newTenant: FactoryTenant = {
        id: uniqueId,
        nome: plantNome.trim(),
        azienda: finalAzienda,
        numeroStabilimento: Number(plantNumeroStabilimento) || 1,
        sito: plantSito.trim() || 'Stabilimento Industriale',
        endpoint: plantEndpoint.trim(),
        protocol: plantProtocol,
        connectionStatus: 'CONNESSO',
        plcIp: plantPlcIp.trim() || `${plantEndpoint.replace(/^https?:\/\//, '').split('/')[0]}:502`,
        qpuTarget: 'Simulatore GPU CUDA-Q (cuStateVec)',
        logoColor: plantColor || '#3b82f6',
        plantTopology: newTopology,
        operatoriAssegnati: selectedOperatorIds,
        createdAt: new Date().toISOString()
      };

      AuthStorage.addTenant(newTenant);

      // Sincronizza permessi operatori selezionati
      const currentUsers = AuthStorage.getUsers();
      currentUsers.forEach(u => {
        if (selectedOperatorIds.includes(u.id)) {
          const currentAllowed = u.allowedTenantIds || (u.tenantId ? [u.tenantId] : []);
          if (!currentAllowed.includes(uniqueId)) {
            AuthStorage.updateUser({ ...u, allowedTenantIds: [...currentAllowed, uniqueId] });
          }
        }
      });

      // Se responsabile, assegna automaticamente anche al responsabile stesso il nuovo stabilimento
      if (isResponsabile && currentUser) {
        const curAllowed = currentUser.allowedTenantIds || (currentUser.tenantId ? [currentUser.tenantId] : []);
        if (!curAllowed.includes(uniqueId)) {
          const updatedResp: UserAccount = { ...currentUser, allowedTenantIds: [...curAllowed, uniqueId] };
          AuthStorage.updateUser(updatedResp);
          AuthStorage.setCurrentUser(updatedResp);
        }
      }

      setUsers(AuthStorage.getUsers());

      const allTenants = AuthStorage.getTenants();
      onUpdateTenants(allTenants);
      onSelectTenant(newTenant);
      setSelectedExistingTenantId(newTenant.id);
      setIsEditingMode(true);
      setSaveSuccessMessage(`Nuovo stabilimento "${newTenant.nome}" (#${newTenant.numeroStabilimento}) per "${newTenant.azienda}" con ${newTopology.macchinari.length} macchinari creato e salvato con successo!`);
      setTimeout(() => setSaveSuccessMessage(null), 4000);
    }
  };

  // Generate Automatic Safe Token
  const handleGenerateToken = () => {
    const raw = Math.random().toString(36).substring(2, 10).toUpperCase();
    setPlantApiKey(`E80_GW_AUTH_${raw}_2026`);
  };

  // Run Auto-Discovery / Reconnection and Automatic Operator Provisioning
  const handleStartAutoDiscovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plantNome.trim() || !plantEndpoint.trim()) return;

    setIsDiscovering(true);
    setDiscoveryResult(null);

    const isReconnecting = !!selectedExistingTenantId;

    try {
      setDiscoveryStep(isReconnecting
        ? '1/4: Stabilimento handshake mTLS con Gateway e verifica latenza...'
        : '1/4: Stabilimento handshake di rete e verifica certificati mTLS...');
      await new Promise(r => setTimeout(r, 600));

      setDiscoveryStep(isReconnecting
        ? '2/4: Interrogazione SM.I.LE80 e controllo modifiche topologiche reparti...'
        : '2/4: Scansione topologica SM.I.LE80 (Reparti Inbound, WMS, BEMA, Outbound)...');
      await new Promise(r => setTimeout(r, 700));

      setDiscoveryStep(isReconnecting
        ? '3/4: Rilevamento telemetria live e scansione nuovi macchinari / flotta AGV...'
        : '3/4: Rilevamento telemetria macchine, tag PLC e flotta AGV...');
      await new Promise(r => setTimeout(r, 600));

      setDiscoveryStep(isReconnecting
        ? '4/4: Ricalcolo matrice QPU ed allineamento credenziali operatori...'
        : '4/4: Dimensionamento matrice QPU e generazione automatica account operatori...');
      
      const result = await PlantAutoDiscoveryService.discoverAndConnectPlant({
        nome: plantNome,
        azienda: isResponsabile ? userAzienda : plantAzienda,
        numeroStabilimento: Number(plantNumeroStabilimento) || 1,
        sito: plantSito || 'Stabilimento di Produzione',
        endpoint: plantEndpoint,
        protocol: plantProtocol,
        plcIp: plantPlcIp,
        logoColor: plantColor,
        wmsApiKey: plantApiKey,
        existingTenantId: selectedExistingTenantId || undefined,
        operatoriAssegnati: selectedOperatorIds
      });

      // Update state in app
      const updatedTenants = AuthStorage.getTenants();
      const updatedUsers = AuthStorage.getUsers();
      onUpdateTenants(updatedTenants);
      setUsers(updatedUsers);
      onSelectTenant(result.tenant);

      // Se responsabile, assegna automaticamente anche al responsabile stesso il nuovo stabilimento
      if (isResponsabile && currentUser) {
        const curAllowed = currentUser.allowedTenantIds || (currentUser.tenantId ? [currentUser.tenantId] : []);
        if (!curAllowed.includes(result.tenant.id)) {
          const updatedResp: UserAccount = { ...currentUser, allowedTenantIds: [...curAllowed, result.tenant.id] };
          AuthStorage.updateUser(updatedResp);
          AuthStorage.setCurrentUser(updatedResp);
        }
      }

      setDiscoveryResult(result);
      setSelectedExistingTenantId(result.tenant.id);
      setIsEditingMode(true);
      setShowAllPlants(true);
      setSaveSuccessMessage(`Stabilimento "${result.tenant.nome}" collegato e configurato con successo!`);
      setTimeout(() => setSaveSuccessMessage(null), 4000);
    } catch (err: any) {
      showPanelNotice(`Errore durante il collegamento: ${err.message}`);
    } finally {
      setIsDiscovering(false);
      setDiscoveryStep('');
    }
  };

  // Re-sync existing plant telemetry
  const handleResync = async (tenant: FactoryTenant) => {
    setIsSyncing(tenant.id);
    try {
      const updated = await PlantAutoDiscoveryService.resyncTenant(tenant);
      const allTenants = AuthStorage.getTenants();
      onUpdateTenants(allTenants);
      if (activeTenant.id === tenant.id) {
        onSelectTenant(updated);
      }
      const nowStr = new Date().toLocaleTimeString('it-IT');
      setLastSyncTime(nowStr);
      setTopologyToast(`Telemetria SM.I.LE80 sincronizzata alle ore ${nowStr}`);
      setTimeout(() => setTopologyToast(null), 3500);
    } finally {
      setIsSyncing(null);
    }
  };


  // Delete Tenant
  const handleDeleteTenant = (id: string, nome: string) => {
    if (id === 'local') {
      showPanelNotice('Non è possibile eliminare l\'ambiente locale di simulazione base.');
      return;
    }
    setConfirmDialog({
      title: 'Conferma Rimozione Stabilimento',
      message: `Sei sicuro di voler rimuovere lo stabilimento "${nome}"? Gli operatori assegnati non potranno più accedere.`,
      confirmLabel: 'Rimuovi Stabilimento',
      onConfirm: () => {
        AuthStorage.deleteTenant(id);
        const updated = AuthStorage.getTenants();
        onUpdateTenants(updated);
        if (activeTenant.id === id && updated.length > 0) {
          onSelectTenant(updated[0]);
        }
        showPanelNotice(`Stabilimento "${nome}" rimosso con successo.`, 'success');
      }
    });
  };

  // Copy helper
  const handleCopyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Manual Operator Creation Handler (Tab 3)
  const handleCreateManualOperator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOpUsername.trim() || !newOpNomeCompleto.trim()) return;

    if (users.some(u => u.username.toLowerCase() === newOpUsername.trim().toLowerCase())) {
      showPanelNotice('Un operatore con questo username esiste già!');
      return;
    }

    const availablePool = isResponsabile ? scopedTenants : tenants;
    const targetTenant = availablePool.find(t => t.id === newOpTenantId) || availablePool[0];
    if (!targetTenant) {
      showPanelNotice('Seleziona uno stabilimento valido per la tua società.');
      return;
    }

    const assignedAzienda = isResponsabile ? userAzienda : (targetTenant?.azienda || 'Barilla G. e R. Fratelli');
    const created = AuthStorage.addUser({
      username: newOpUsername.trim(),
      nomeCompleto: newOpNomeCompleto.trim(),
      ruolo: newOpRuolo,
      password: newOpPassword.trim() || 'linea2026',
      lineaAssegnata: newOpLinea,
      tenantId: targetTenant.id,
      azienda: assignedAzienda,
      allowedTenantIds: [targetTenant.id],
      allowedMachineIds: PLANT_MACHINERY_NODES.map(m => m.key),
      attivo: true
    });

    const updatedUsers = AuthStorage.getUsers();
    setUsers(updatedUsers);
    setNewOpSuccess(`${newOpRuolo === 'Responsabile di Stabilimento' ? 'Responsabile' : 'Operatore'} "${created.nomeCompleto}" (${created.username}) abilitato all'accesso per ${targetTenant.nome} (${assignedAzienda})!`);
    setNewOpUsername('');
    setNewOpNomeCompleto('');
    setTimeout(() => setNewOpSuccess(null), 5000);
  };

  const handleOpenPermissionsModal = (op: UserAccount) => {
    if (isResponsabile && !isUserInCompany(op, userAzienda)) {
      showPanelNotice(`Accesso non autorizzato: come Responsabile di ${userAzienda} puoi visualizzare e gestire esclusivamente gli operatori del tuo gruppo.`);
      return;
    }
    setEditingPermissionsUser(op);
    setPermRuolo(op.ruolo);
    const assignedTenant = tenants.find(t => t.id === op.tenantId);
    setPermAzienda(isResponsabile ? userAzienda : (op.azienda || assignedTenant?.azienda || 'Barilla G. e R. Fratelli'));
    setPermTenantId(op.tenantId || (isResponsabile ? scopedTenants[0]?.id : tenants[0]?.id) || '');
    setPermAllowedTenantIds(op.allowedTenantIds || (op.tenantId ? [op.tenantId] : []));
    setPermAllowedMachines(op.allowedMachineIds || PLANT_MACHINERY_NODES.map(m => m.key));
  };

  const handleSavePermissions = () => {
    if (!editingPermissionsUser) return;
    const finalAzienda = isResponsabile ? userAzienda : permAzienda;
    const finalAllowedTenants = isResponsabile
      ? permAllowedTenantIds.filter(tid => scopedTenants.some(st => st.id === tid))
      : permAllowedTenantIds;
    const finalPrimaryTenant = isResponsabile && !scopedTenants.some(st => st.id === permTenantId)
      ? (scopedTenants[0]?.id || permTenantId)
      : permTenantId;

    const updated: UserAccount = {
      ...editingPermissionsUser,
      ruolo: permRuolo,
      azienda: finalAzienda,
      tenantId: finalPrimaryTenant,
      allowedTenantIds: finalAllowedTenants.length > 0 ? finalAllowedTenants : [finalPrimaryTenant],
      allowedMachineIds: permAllowedMachines
    };
    AuthStorage.updateUser(updated);
    setUsers(AuthStorage.getUsers());
    setEditingPermissionsUser(null);
  };

  const handleDeleteUser = (id: string, username: string) => {
    if (username === 'admin') {
      showPanelNotice('Non puoi eliminare l\'amministratore principale.');
      return;
    }
    const targetUser = users.find(u => u.id === id);
    if (isResponsabile && targetUser && !isUserInCompany(targetUser, userAzienda)) {
      showPanelNotice(`Operazione non consentita: puoi rimuovere solo operatori della società ${userAzienda}.`);
      return;
    }
    setConfirmDialog({
      title: 'Conferma Rimozione Utente',
      message: `Sei sicuro di voler rimuovere l'utente "${username}"?`,
      confirmLabel: 'Rimuovi Utente',
      onConfirm: () => {
        AuthStorage.deleteUser(id);
        setUsers(AuthStorage.getUsers());
        showPanelNotice(`Utente "${username}" rimosso.`, 'success');
      }
    });
  };

  const handleToggleUserActive = (id: string) => {
    const targetUser = users.find(u => u.id === id);
    if (isResponsabile && targetUser && !isUserInCompany(targetUser, userAzienda)) {
      showPanelNotice(`Operazione non consentita: puoi modificare lo stato solo di operatori della società ${userAzienda}.`);
      return;
    }
    const updated = users.map(u => {
      if (u.id === id && u.username !== 'admin') {
        return { ...u, attivo: !u.attivo };
      }
      return u;
    });
    AuthStorage.saveUsers(updated);
    setUsers(updated);
  };

  const filteredOperators = users.filter(u => {
    if (u.ruolo === 'Amministratore') return false;
    if (isResponsabile) {
      if (!isUserInCompany(u, userAzienda)) return false;
    }
    if (operatorFilterTenant === 'all') {
      if (isResponsabile) {
        const opTenant = u.tenantId;
        const allowed = u.allowedTenantIds || (opTenant ? [opTenant] : []);
        const scopedIds = scopedTenants.map(t => t.id);
        return allowed.some(id => scopedIds.includes(id)) || scopedIds.includes(opTenant || '');
      }
      return true;
    }
    return u.tenantId === operatorFilterTenant || (u.allowedTenantIds && u.allowedTenantIds.includes(operatorFilterTenant));
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {panelFeedback && (
        <div className={`p-3.5 rounded-xl border font-mono text-xs flex items-center justify-between gap-3 shadow-lg ${
          panelFeedback.type === 'error'
            ? 'bg-rose-950/90 border-rose-500/50 text-rose-200'
            : panelFeedback.type === 'success'
            ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
            : 'bg-cyan-950/90 border-cyan-500/50 text-cyan-200'
        }`}>
          <span>{panelFeedback.message}</span>
          <button
            type="button"
            onClick={() => setPanelFeedback(null)}
            className="p-1 rounded-lg hover:bg-white/10 text-current cursor-pointer shrink-0"
            title="Chiudi avviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Banner: Informazioni Ruolo & Stabilimento */}
      <div className={`p-4 sm:p-5 rounded-2xl bg-slate-900 border shadow-xl space-y-4 ${
        isResponsabile 
          ? 'border-amber-500/30 bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-950'
          : 'border-purple-500/20 bg-gradient-to-r from-purple-950/40 via-slate-900 to-cyan-950/30'
      }`}>
        <div className="flex items-start sm:items-center gap-3.5">
          <div className={`p-3 rounded-2xl border shrink-0 ${
            isResponsabile 
              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 shadow-md shadow-amber-950/40' 
              : 'bg-purple-500/20 border-purple-500/40 text-purple-300 shadow-md shadow-purple-950/40'
          }`}>
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-bold font-mono text-white tracking-tight">
                {isResponsabile ? 'Pannello Responsabile di Stabilimento' : 'Pannello Amministratore Joker 80'}
              </h2>
              <span className={`text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1.5 ${
                isResponsabile 
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-xs' 
                  : 'bg-purple-500/20 text-purple-300 border-purple-500/40 shadow-xs'
              }`}>
                <Building className="w-3.5 h-3.5 shrink-0" />
                <span>{isResponsabile ? `Coordinamento ${currentUser.azienda || activeTenant.azienda}` : 'Super-Admin Multi-Società'}</span>
              </span>
            </div>
            <p className="text-xs text-slate-300/90 font-mono leading-relaxed max-w-4xl">
              {isResponsabile 
                ? `Gestione stabilimenti, aggiunta/rimozione nodi e macchinari, e abilitazione operatori per la società ${currentUser.azienda || activeTenant.azienda}.`
                : 'Pannello Amministratore: gestione multi-società, selezione guidata macchinari e nodi industriali (G1–G4), creazione stabilimenti e abilitazione operatori.'}
            </p>
          </div>
        </div>

        {/* Tab Navigation - Disposta su due righe compatte con margine minimo */}
        <div className="flex flex-col gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono w-full">
          {/* Prima riga: Operatori & Permessi, Digital Twin & Macchine, Stabilimenti & Nodi */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 w-full">
            <button
              onClick={() => setActiveTab('operators')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap min-h-[34px] ${
                activeTab === 'operators'
                  ? isResponsabile ? 'bg-amber-600 text-white shadow-sm' : 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Operatori & Permessi Macchinari ({filteredOperators.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('topology')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap min-h-[34px] ${
                activeTab === 'topology'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Boxes className="w-3.5 h-3.5 shrink-0" />
              <span>Digital Twin & Macchine ({activeTenant.plantTopology?.macchinari.length || 0})</span>
            </button>

            <button
              onClick={() => setActiveTab('discovery')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap min-h-[34px] ${
                activeTab === 'discovery'
                  ? isResponsabile ? 'bg-amber-600 text-white shadow-sm' : 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>{isResponsabile ? `Stabilimenti / Plant Società (${scopedTenants.length})` : `Connessione Rapida & Sedi (${tenants.length})`}</span>
            </button>
          </div>

          {/* Seconda riga: Gateway Demoni (Linux / Mac / Win) con Sicurezza NIS2 Integrata */}
          <div className="w-full">
            <button
              onClick={() => setActiveTab('daemon_frequency')}
              className={`w-full px-3 py-1.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap min-h-[34px] cursor-pointer ${
                activeTab === 'daemon_frequency'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span>Gateway Demoni (Linux / Mac / Win) & Sicurezza NIS2</span>
              <span className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                Certificati Inclusi
              </span>
            </button>
          </div>
        </div>
      </div>


      {/* TAB 1: CONNESSIONE RAPIDA, AUTO-DISCOVERY & SEDI */}
      {activeTab === 'discovery' && (
        <div className="space-y-6">
          {/* SELEZIONE SOCIETÀ E GESTIONE STABILIMENTI */}
          {/* BARRA DI CONTROLLO IN ALTO A DESTRA: TUTTE LE AZIENDE | TUTTI GLI STABILIMENTI | NUOVO STABILIMENTO */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-mono font-bold text-slate-200 flex items-center gap-2">
                  <Building className="w-4 h-4 text-cyan-400" />
                  {isResponsabile ? `Gestione Stabilimenti • ${userAzienda}` : 'Gestione Multi-Impianto & Stabilimenti Industriali'}
                </span>
                <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                  {isResponsabile 
                    ? `Accesso circoscritto agli stabilimenti autorizzati per ${userAzienda} con isolamento multi-tenant garantito.`
                    : 'Visualizzazione globale amministratore: consulta le aziende, esplora gli stabilimenti o registra un nuovo impianto.'}
                </p>
              </div>

              {/* I 3 PULSANTI IN ALTO A DESTRA */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => setAdminSubView('aziende')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    adminSubView === 'aziende'
                      ? 'bg-purple-600 text-white shadow-sm border border-purple-400/40'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
                  }`}
                  title={isResponsabile ? `Visualizza il riepilogo della tua società (${userAzienda})` : "Visualizza l'elenco di tutte le aziende e società registrate"}
                >
                  <Building2 className="w-3.5 h-3.5 text-purple-300" />
                  <span>{isResponsabile ? 'La tua Società' : 'Tutte le aziende'}</span>
                  <span className="px-1.5 py-0.2 rounded bg-black/40 text-[10px]">
                    {companies.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setAdminSubView('stabilimenti')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    adminSubView === 'stabilimenti'
                      ? 'bg-cyan-600 text-white shadow-sm border border-cyan-400/40'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
                  }`}
                  title={isResponsabile ? `Visualizza gli stabilimenti di ${userAzienda}` : "Visualizza l'elenco di tutti gli stabilimenti registrati"}
                >
                  <Factory className="w-3.5 h-3.5 text-cyan-300" />
                  <span>{isResponsabile ? `Stabilimenti (${scopedTenants.length})` : 'Tutti gli stabilimenti'}</span>
                  <span className="px-1.5 py-0.2 rounded bg-black/40 text-[10px]">
                    {scopedTenants.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleClearForm();
                    setAdminSubView('nuovo_stabilimento');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    adminSubView === 'nuovo_stabilimento'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm border border-emerald-400/40'
                      : 'text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:text-white'
                  }`}
                  title="Apri il modulo per registrare un nuovo stabilimento o modificare quello selezionato"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Nuovo stabilimento</span>
                </button>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* SOTTO-VISTA 1: SOLO TUTTE LE AZIENDE                                      */}
            {/* ========================================================================= */}
            {adminSubView === 'aziende' && (
              <div className="space-y-4 pt-1 animate-in fade-in duration-150">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      <Building2 className="w-4 h-4" />
                    </span>
                    <div>
                      <h4 className="text-xs font-bold font-mono text-white">
                        Società e Gruppi Industriali ({companies.length})
                      </h4>
                      <p className="text-[11px] font-mono text-slate-400">
                        Panoramica aziendale con stabilimenti associati, macchinari Elettric80 e personale operatore.
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-slate-500">
                    Totale Stabilimenti {isResponsabile ? `di ${userAzienda}` : 'nel Network'}: <strong className="text-cyan-400">{scopedTenants.length}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {companies.map(comp => {
                    const companyTenants = (isResponsabile ? scopedTenants : tenants).filter(t => (t.azienda || '').toLowerCase() === comp.toLowerCase());
                    const companyNodes = companyTenants.reduce((acc, t) => acc + (t.plantTopology?.macchinari?.length || 0), 0);
                    const assignedUsers = users.filter(u => 
                      companyTenants.some(t => (t.operatoriAssegnati || []).includes(u.id) || u.tenantId === t.id)
                    );
                    const primeColor = companyTenants[0]?.logoColor || '#a855f7';

                    return (
                      <div
                        key={comp}
                        className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-purple-500/50 shadow-lg space-y-3 flex flex-col justify-between transition-all"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span 
                                className="w-3 h-3 rounded-full shrink-0" 
                                style={{ backgroundColor: primeColor }}
                              />
                              <h5 className="font-mono font-bold text-sm text-slate-100 truncate">
                                {comp}
                              </h5>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40 shrink-0">
                              {companyTenants.length} {companyTenants.length === 1 ? 'stabilimento' : 'stabilimenti'}
                            </span>
                          </div>

                          {/* Stats Pills */}
                          <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                            <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800/80">
                              <span className="text-[9px] text-slate-400 block">Stabilimenti</span>
                              <strong className="text-xs text-purple-300">{companyTenants.length}</strong>
                            </div>
                            <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800/80">
                              <span className="text-[9px] text-slate-400 block">Macchine/Nodi</span>
                              <strong className="text-xs text-cyan-300">{companyNodes || (companyTenants.length * 6)}</strong>
                            </div>
                            <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800/80">
                              <span className="text-[9px] text-slate-400 block">Operatori</span>
                              <strong className="text-xs text-emerald-300">{assignedUsers.length}</strong>
                            </div>
                          </div>

                          {/* Plant Badges list */}
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono text-slate-500 block">
                              Stabilimenti registrati:
                            </span>
                            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1 custom-scrollbar">
                              {companyTenants.map(t => (
                                <span
                                  key={t.id}
                                  className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-900 border border-slate-800 text-slate-300 flex items-center gap-1"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                                  <span className="truncate max-w-[150px]">#{t.numeroStabilimento || 1} {t.nome}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCompanyFilter(comp);
                              setAdminSubView('stabilimenti');
                            }}
                            className="flex-1 py-1.5 px-2 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-[11px] font-mono font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                          >
                            <Factory className="w-3 h-3" />
                            <span>Vedi Stabilimenti ({companyTenants.length})</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handleClearForm();
                              setPlantAzienda(comp);
                              setPlantNumeroStabilimento(companyTenants.length + 1);
                              setAdminSubView('nuovo_stabilimento');
                            }}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-purple-600/30 hover:border-purple-400/50 text-slate-300 hover:text-purple-200 border border-slate-700 text-[11px] font-mono transition-all cursor-pointer"
                            title={`Aggiungi nuovo stabilimento per ${comp}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* SOTTO-VISTA 2: SOLO TUTTI GLI STABILIMENTI                                */}
            {/* ========================================================================= */}
            {adminSubView === 'stabilimenti' && (
              <div className="space-y-4 pt-1 animate-in fade-in duration-150">
                {/* Search & Company Filter Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/80 p-3 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-0.5 custom-scrollbar">
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold shrink-0 flex items-center gap-1">
                      <Filter className="w-3 h-3 text-cyan-400" /> Filtra:
                    </span>

                    {!isResponsabile && (
                      <button
                        type="button"
                        onClick={() => setSelectedCompanyFilter('all')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all shrink-0 cursor-pointer border flex items-center gap-1.5 ${
                          selectedCompanyFilter === 'all'
                            ? 'bg-cyan-600 text-white border-cyan-400 shadow-xs'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        <span>Tutte le Società</span>
                        <span className="px-1.5 py-0.2 rounded bg-black/40 text-[10px]">
                          {tenants.length}
                        </span>
                      </button>
                    )}

                    {isResponsabile && (
                      <div className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 shrink-0 shadow-xs">
                        <Building className="w-3.5 h-3.5 text-amber-400" />
                        <span>Stabilimenti {userAzienda}</span>
                        <span className="px-1.5 py-0.2 rounded bg-black/40 text-[10px]">
                          {scopedTenants.length}
                        </span>
                      </div>
                    )}

                    {!isResponsabile && companies.map(comp => {
                      const count = tenants.filter(t => (t.azienda || '').toLowerCase() === comp.toLowerCase()).length;
                      const isSelected = selectedCompanyFilter.toLowerCase() === comp.toLowerCase();
                      return (
                        <button
                          key={comp}
                          type="button"
                          onClick={() => setSelectedCompanyFilter(comp)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all shrink-0 cursor-pointer border flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-purple-600 text-white border-purple-400 shadow-xs'
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                          }`}
                        >
                          <span>{comp}</span>
                          <span className="px-1.5 py-0.2 rounded bg-black/40 text-[10px]">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Search input */}
                  <div className="relative min-w-[200px]">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Cerca stabilimento o città..."
                      value={plantSearchTerm}
                      onChange={e => setPlantSearchTerm(e.target.value)}
                      className="w-full pl-8 pr-3 py-1 text-xs font-mono rounded-lg bg-slate-900 border border-slate-800 text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                {/* PANORAMICA STABILIMENTO ATTIVO & AZIONI RAPIDE */}
                {(() => {
                  const currentActive = tenants.find(t => t.id === activeTenant.id) || activeTenant;
                  const activeOps = users.filter(u => 
                    (currentActive.operatoriAssegnati || []).includes(u.id) || u.tenantId === currentActive.id
                  );

                  return (
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-cyan-500/50 shadow-xl space-y-3.5">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
                        <div className="flex items-start sm:items-center gap-3">
                          <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10 shrink-0">
                            <Factory className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold text-sm text-white">
                                Stabilimento Attivo: {currentActive.nome}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                {currentActive.azienda || 'Azienda'} #{currentActive.numeroStabilimento || 1}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                CONNESSO & ATTIVO
                              </span>
                            </div>
                            <p className="text-[11px] font-mono text-slate-400 mt-1">
                              Sito: <span className="text-slate-300">{currentActive.sito}</span> • Gateway: <code className="text-cyan-300">{currentActive.endpoint}</code> • Protocollo: <strong className="text-slate-200">{currentActive.protocol || 'REST_HTTPS'}</strong> • Nodi/Macchine: <strong className="text-cyan-400">{currentActive.plantTopology?.macchinari?.length || 0}</strong>
                            </p>
                          </div>
                        </div>

                        {/* Azioni rapide pertinenti per questo stabilimento */}
                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          {/* 1. OPERATORI DELLO STABILIMENTO */}
                          <button
                            type="button"
                            onClick={() => setPlantForOperatorsModal(currentActive)}
                            className="px-3 py-1.5 rounded-xl bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-200 border border-cyan-400/50 text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer min-h-[36px]"
                            title="Visualizza e gestisci gli operatori per questo stabilimento"
                          >
                            <Users className="w-3.5 h-3.5 text-cyan-300" />
                            <span>Operatori</span>
                            <span className="px-1.5 py-0.2 rounded bg-black/40 text-[10px]">
                              {activeOps.length}
                            </span>
                          </button>

                          {/* 2. CARICA CSV MACCHINE */}
                          <button
                            type="button"
                            onClick={() => onOpenCsvModalForPlant ? onOpenCsvModalForPlant(currentActive) : null}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer min-h-[36px]"
                            title="Carica file CSV per configurare nodi e macchine di questo stabilimento"
                          >
                            <FileText className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Importa CSV Macchine</span>
                          </button>

                          {/* 3. MODIFICA STABILIMENTO */}
                          <button
                            type="button"
                            onClick={() => handleEditTenant(currentActive)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-bold flex items-center gap-1 transition-all cursor-pointer border border-slate-700 min-h-[36px]"
                            title="Modifica parametri dello stabilimento"
                          >
                            <Pencil className="w-3 h-3 text-cyan-300" />
                            <span>Modifica</span>
                          </button>

                          {/* 4. VAI A GATEWAY DEMONI */}
                          <button
                            type="button"
                            onClick={() => {
                              onSelectTenant(currentActive);
                              setActiveTab('daemon_frequency');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer min-h-[36px] shadow-sm"
                            title="Apri console di avvio gateway, frequenza e download certificati NIS2 per questo stabilimento"
                          >
                            <Terminal className="w-3.5 h-3.5" />
                            <span>Console Gateway & Demone →</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* ELENCO DEGLI STABILIMENTI */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {displayedTenants
                    .filter(t => {
                      if (!plantSearchTerm.trim()) return true;
                      const term = plantSearchTerm.toLowerCase();
                      return (
                        t.nome.toLowerCase().includes(term) ||
                        (t.azienda || '').toLowerCase().includes(term) ||
                        (t.sito || '').toLowerCase().includes(term) ||
                        t.endpoint.toLowerCase().includes(term)
                      );
                    })
                    .map(t => {
                      const isSelected = selectedExistingTenantId === t.id;
                      const isActive = activeTenant.id === t.id;
                      const assignedOps = users.filter(u => 
                        (t.operatoriAssegnati && t.operatoriAssegnati.includes(u.id)) || u.tenantId === t.id
                      );
                      const nodeCount = t.plantTopology?.macchinari?.length || 0;

                      return (
                        <div
                          key={t.id}
                          className={`p-3.5 rounded-xl transition-all border flex flex-col justify-between gap-3 ${
                            isSelected
                              ? 'bg-cyan-950/60 border-cyan-400 ring-1 ring-cyan-500/50 shadow-md'
                              : isActive
                              ? 'bg-slate-950/90 border-cyan-500/50 shadow-sm'
                              : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="space-y-2">
                            {/* Header: Company & Stabilimento # */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30 truncate max-w-[170px]">
                                {t.azienda || 'Azienda Industriale'}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shrink-0">
                                Stabilimento #{t.numeroStabilimento || 1}
                              </span>
                            </div>

                            {/* Plant Name & Site */}
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span 
                                  className="w-2.5 h-2.5 rounded-full shrink-0" 
                                  style={{ backgroundColor: t.logoColor || '#06b6d4' }}
                                />
                                <h4 className="text-xs font-bold font-mono text-slate-100 truncate">
                                  {t.nome}
                                </h4>
                              </div>
                              <p className="text-[11px] font-mono text-slate-400 mt-0.5 flex items-center gap-1">
                                <Globe className="w-3 h-3 text-slate-500" />
                                <span>{t.sito}</span>
                                {nodeCount > 0 && (
                                  <span className="ml-1 text-cyan-400">
                                    • {nodeCount} Nodi/Macchine
                                  </span>
                                )}
                              </p>
                            </div>

                            {/* Assigned Operators Badges */}
                            <div className="space-y-1">
                              <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500 flex items-center justify-between">
                                <span className="flex items-center gap-1">
                                  <Users className="w-2.5 h-2.5" /> Operatori Assegnati ({assignedOps.length}):
                                </span>
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {assignedOps.length > 0 ? (
                                  assignedOps.slice(0, 3).map((op, oIdx) => (
                                    <span 
                                      key={`${op.id || 'op'}-${oIdx}`}
                                      className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono text-cyan-300 truncate max-w-[120px]"
                                      title={`${op.nomeCompleto} (@${op.username})`}
                                    >
                                      {op.nomeCompleto.split(' ')[0]} (@{op.username})
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-[10px] font-mono text-slate-500 italic">
                                    Nessun operatore assegnato
                                  </span>
                                )}
                                {assignedOps.length > 3 && (
                                  <span className="px-1 py-0.5 text-[9px] font-mono text-slate-400">
                                    +{assignedOps.length - 3} altri
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Gateway info */}
                            <div className="text-[10px] font-mono text-slate-500 flex flex-wrap items-center gap-x-2">
                              <span>GW: <code className="text-slate-300 truncate max-w-[130px] inline-block align-bottom">{t.endpoint}</code></span>
                              <span>•</span>
                              <span>{t.protocol || 'REST_HTTPS'}</span>
                            </div>

                            {/* CANALE GATEWAY MQTLS & LINK DIRETTO */}
                            <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-2 text-[10px] font-mono">
                              <div className="flex items-center gap-1.5 text-slate-300">
                                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                <span>Gateway mTLS: <strong className="text-slate-100">{t.protocol || 'REST_HTTPS'}</strong></span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectTenant(t);
                                  setActiveTab('daemon_frequency');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-blue-500/15 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30 font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0"
                                title={`Apri la guida e scarica il demone per ${t.nome} nella pagina Gateway Demoni`}
                              >
                                <span>🚀 Gateway Demone →</span>
                              </button>
                            </div>
                          </div>

                          {/* Action buttons: Operatori, Modifica, Attiva, Elimina */}
                          <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-800/80 flex-wrap">
                            <div className="flex items-center gap-1 flex-wrap">
                              {/* IL PULSANTE OPERATORI PER OGNI SINGOLO STABILIMENTO */}
                              <button
                                type="button"
                                onClick={() => setPlantForOperatorsModal(t)}
                                className="px-2 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-[11px] font-mono font-bold flex items-center gap-1 transition-all cursor-pointer"
                                title="Visualizza e gestisci gli operatori assegnati a questo stabilimento"
                              >
                                <Users className="w-3 h-3 text-cyan-300" />
                                <span>Operatori</span>
                                <span className="px-1 py-0.2 rounded bg-black/40 text-[9px] text-cyan-200">
                                  {assignedOps.length}
                                </span>
                              </button>

                              {/* MODIFICA */}
                              <button
                                type="button"
                                onClick={() => handleEditTenant(t)}
                                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-mono font-bold flex items-center gap-1 transition-all cursor-pointer"
                                title="Modifica stabilimento nel modulo"
                              >
                                <Pencil className="w-3 h-3 text-cyan-300" />
                                <span>Modifica</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              {!isActive ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectTenant(t)}
                                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-cyan-600 hover:text-white text-slate-300 text-[11px] font-mono border border-slate-700 transition-all cursor-pointer"
                                >
                                  Attiva
                                </button>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                                  <CheckCircle2 className="w-2.5 h-2.5" /> In Uso
                                </span>
                              )}

                              {t.id !== 'local' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTenant(t.id, t.nome)}
                                  className="p-1 rounded text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                  title="Elimina stabilimento"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          {/* SOTTO-VISTA 3: SOLO NUOVO STABILIMENTO (MODULO CREAZIONE / MODIFICA) */}
          {adminSubView === 'nuovo_stabilimento' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-150">
            
            {/* Left: Complete Data Input & Edit Form */}
            <div id="plant-form-section" className="lg:col-span-7 p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
              <div className="border-b border-slate-800 pb-3 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold font-mono text-white flex items-center gap-2">
                    {isEditingMode ? (
                      <>
                        <Pencil className="w-4 h-4 text-cyan-400" />
                        <span>Modifica Stabilimento: {plantNome || 'Stabilimento'} (#{plantNumeroStabilimento})</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 text-emerald-400" />
                        <span>Nuovo Stabilimento per Società</span>
                      </>
                    )}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 font-mono">
                    {isEditingMode
                      ? 'Modifica i dati della società, la numerazione stabilimento, i parametri di rete e assegna gli operatori abilitati.'
                      : 'Inserisci i parametri dello stabilimento da aggiungere alla società e assegna gli operatori.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* IL PULSANTE OPERATORI SUL NUOVO STABILIMENTO */}
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedExistingTenantId) {
                        const currentT = tenants.find(t => t.id === selectedExistingTenantId);
                        if (currentT) {
                          setPlantForOperatorsModal(currentT);
                          return;
                        }
                      }
                      setActiveTab('operators');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                    title="Visualizza e gestisci gli operatori per questo stabilimento"
                  >
                    <Users className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Operatori</span>
                    <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-[10px]">
                      {selectedOperatorIds.length}
                    </span>
                  </button>

                  {selectedExistingTenantId && (
                    <button
                      type="button"
                      onClick={handleClearForm}
                      className="text-[11px] font-mono text-slate-400 hover:text-white px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors shrink-0 border border-slate-700 cursor-pointer"
                      title="Pulisci modulo per inserire un nuovo stabilimento"
                    >
                      + Nuovo Stabilimento
                    </button>
                  )}
                </div>
              </div>

              {/* Banner Successo Salvataggio */}
              {saveSuccessMessage && (
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-200 text-xs font-mono flex items-center gap-2 shadow-lg animate-in fade-in duration-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{saveSuccessMessage}</span>
                </div>
              )}

              {/* Status Banner when existing plant is selected for editing */}
              {selectedExistingTenantId && (
                <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-[11px] font-mono text-cyan-300 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Modifica attiva: {plantNome} ({plantAzienda} #{plantNumeroStabilimento})</span>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px] font-bold">
                    IN EDIT
                  </span>
                </div>
              )}

              <form onSubmit={handleStartAutoDiscovery} className="space-y-4 text-xs font-mono">
                {/* 1. Azienda / Società (Brand) */}
                <div className="space-y-1">
                  <label className="text-slate-300 flex items-center gap-1 font-bold">
                    <Building className="w-3.5 h-3.5 text-purple-400" />
                    1. Azienda / Società (Brand) *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isResponsabile}
                    list={!isResponsabile ? "companies-datalist" : undefined}
                    placeholder="Es. Barilla G. e R. Fratelli, Nestlé, Ferrero..."
                    value={isResponsabile ? userAzienda : plantAzienda}
                    onChange={e => setPlantAzienda(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder:text-slate-600 font-mono ${
                      isResponsabile ? 'opacity-85 bg-slate-900/90 cursor-not-allowed border-amber-500/30' : 'focus:border-purple-500 focus:outline-none'
                    }`}
                  />
                  {!isResponsabile && (
                    <datalist id="companies-datalist">
                      {companies.map(c => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  )}
                  <p className="text-[10px] text-slate-500 font-mono">
                    {isResponsabile 
                      ? `Come Responsabile, puoi registrare e gestire esclusivamente stabilimenti per la società ${userAzienda}.`
                      : "Digita il nome della società capogruppo o selezionala dall'elenco esistente."}
                  </p>
                </div>

                {/* 2. Numero Stabilimento */}
                <div className="space-y-1">
                  <label className="text-slate-300 flex items-center gap-1 font-bold">
                    <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                    2. Numero Stabilimento (Prog. Impianto) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={plantNumeroStabilimento}
                    onChange={e => setPlantNumeroStabilimento(e.target.value)}
                    placeholder="Es. 1, 2, 3..."
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none text-slate-100 placeholder:text-slate-600 font-mono"
                  />
                  <p className="text-[10px] text-slate-500 font-mono">
                    Identificativo progressivo per la stessa azienda (es. Stabilimento 1, Stabilimento 2).
                  </p>
                </div>

                {/* 3. Nome Stabilimento */}
                <div className="space-y-1">
                  <label className="text-slate-300 flex items-center gap-1 font-bold">
                    <Building2 className="w-3.5 h-3.5 text-emerald-400" />
                    3. Nome dello Stabilimento *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Es. Stabilimento Pedrignano (Linea Pasta), Alba Polo 2..."
                    value={plantNome}
                    onChange={e => setPlantNome(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:outline-none text-slate-100 placeholder:text-slate-600"
                  />
                </div>

                {/* 4. Ubicazione */}
                <div className="space-y-1">
                  <label className="text-slate-300 flex items-center gap-1 font-bold">
                    <Globe className="w-3.5 h-3.5 text-cyan-400" />
                    4. Città / Sito Geografico
                  </label>
                  <input
                    type="text"
                    placeholder="Es. Parma (PR), Alba (CN), Rubbiano (PR)..."
                    value={plantSito}
                    onChange={e => setPlantSito(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none text-slate-100 placeholder:text-slate-600"
                  />
                </div>

                {/* 5. Endpoint Gateway SM.I.LE80 */}
                <div className="space-y-1">
                  <label className="text-slate-300 flex items-center gap-1 font-bold">
                    <Network className="w-3.5 h-3.5 text-emerald-400" />
                    5. Host Gateway o URL Middleware SM.I.LE80 *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Es. https://barilla-pedrignano.smile80.net/api/v1 o 192.168.10.20:8080"
                    value={plantEndpoint}
                    onChange={e => setPlantEndpoint(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:outline-none text-slate-100 placeholder:text-slate-600 font-mono"
                  />
                </div>

                {/* 6. Protocollo & Colore */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-slate-300 flex items-center gap-1 font-bold">
                      <Radio className="w-3.5 h-3.5 text-cyan-400" />
                      6. Protocollo Industriale
                    </label>
                    <select
                      value={plantProtocol}
                      onChange={e => setPlantProtocol(e.target.value as IndustrialProtocol)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none text-slate-100"
                    >
                      <option value="REST_HTTPS">REST API (HTTPS / JSON)</option>
                      <option value="OPC_UA">OPC-UA (Binary TCP:4840)</option>
                      <option value="MQTT">MQTT Broker (Telemetry E80)</option>
                      <option value="SIEMENS_S7">Siemens S7-1500 (Industrial Ethernet)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-slate-300 flex items-center gap-1 font-bold">
                      <Sliders className="w-3.5 h-3.5 text-purple-400" />
                      Colore Badge Fabbrica
                    </label>
                    <div className="flex items-center gap-2 pt-0.5">
                      <input
                        type="color"
                        value={plantColor}
                        onChange={e => setPlantColor(e.target.value)}
                        className="w-8 h-8 rounded-lg bg-transparent border border-slate-800 cursor-pointer"
                      />
                      <span className="text-[11px] text-slate-400 font-mono">{plantColor}</span>
                    </div>
                  </div>
                </div>

                {/* 7. Token / Chiave Gateway con generatore automatico */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-300 flex items-center gap-1 font-bold">
                      <Key className="w-3.5 h-3.5 text-amber-400" />
                      7. Token Gateway / Password API
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateToken}
                      className="text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 underline"
                    >
                      <Sparkles className="w-3 h-3" /> Genera Token Automatico
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Esempio: E80_SEC_TOKEN_2026..."
                    value={plantApiKey}
                    onChange={e => setPlantApiKey(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-amber-500 focus:outline-none text-slate-100 placeholder:text-slate-600 font-mono"
                  />
                </div>

                {/* 8. Nodi & Macchinari Industriali dello Stabilimento */}
                <div className="space-y-3 pt-3 border-t border-slate-800">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <label className="text-slate-300 flex items-center gap-1.5 font-bold">
                      <Boxes className="w-3.5 h-3.5 text-emerald-400" />
                      <span>8. Nodi & Macchinari Industriali ({plantMachineryNodes.length}/{PLANT_MACHINERY_NODES.length} macro-nodi attivi)</span>
                    </label>
                    <div className="flex items-center gap-2 text-[10px] font-mono">
                      <button
                        type="button"
                        onClick={() => {
                          setPlantMachineryNodes(PLANT_MACHINERY_NODES.map(m => m.key));
                          setPlantCustomMachines(generateMachinesForNodes(PLANT_MACHINERY_NODES.map(m => m.key), plantNome || 'PLANT'));
                        }}
                        className="text-cyan-400 hover:underline cursor-pointer"
                      >
                        Tutti i Nodi (8/8)
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => {
                          setPlantMachineryNodes([]);
                          setPlantCustomMachines([]);
                        }}
                        className="text-slate-400 hover:underline cursor-pointer"
                      >
                        Deseleziona
                      </button>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono">
                    Attiva i macro-nodi d'impianto o usa il selettore guidato a 4 step per inserire macchinari, robot, PLC, veicoli AGV/LGV e software di qualsiasi costruttore.
                  </p>

                  {/* 8 Macro-Nodi Selector */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PLANT_MACHINERY_NODES.map(node => {
                      const isChecked = plantMachineryNodes.includes(node.key);
                      return (
                        <div
                          key={node.key}
                          onClick={() => handleToggleNodeInForm(node.key)}
                          className={`p-2.5 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-emerald-950/40 border-emerald-500/50 text-white shadow-xs'
                              : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="mt-0.5 rounded text-emerald-500 focus:ring-0 cursor-pointer pointer-events-none"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs truncate text-slate-200">
                                {node.label.split('(')[0].trim()}
                              </span>
                              <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono shrink-0 font-bold ${
                                isChecked ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'
                              }`}>
                                {isChecked ? 'ATTIVO' : 'ESCLUSO'}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 block line-clamp-1">
                              {node.desc}
                            </span>
                            <div className="flex items-center gap-1 pt-0.5 text-[9px] text-cyan-400">
                              <span>Calcoli: [{node.calcIds.join(', ')}]</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Elenco Macchine Fisiche Dettagliate per lo Stabilimento */}
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 mt-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Macchinari, Robot, PLC & Nodi ({plantCustomMachines.length} configurati)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAddMachineTarget('form');
                          setIsAddMachineModalOpen(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border border-cyan-500/50 text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Selettore Guidato Macchinario / Nodo</span>
                      </button>
                    </div>

                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                      {plantCustomMachines.length === 0 ? (
                        <div className="text-[10px] text-slate-500 p-2 text-center">
                          Nessun macchinario specifico presente. Seleziona almeno un nodo sopra o usa il selettore guidato a 4 step.
                        </div>
                      ) : (
                        plantCustomMachines.map((mac, mIdx) => (
                          <div
                            key={mac.id || mIdx}
                            className="p-2 rounded-lg bg-slate-900 border border-slate-800/80 flex items-center justify-between gap-2 text-[11px] font-mono"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {mac.encyclopediaId && (
                                  <span className="text-[10px] text-cyan-300 font-semibold">{mac.encyclopediaId}</span>
                                )}
                                <span className="font-bold text-slate-200 truncate">{mac.nome}</span>
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-slate-500 flex-wrap">
                                {mac.manufacturer && <span className="text-slate-300">{mac.manufacturer}</span>}
                                {mac.manufacturer && <span aria-hidden="true">·</span>}
                                <span>{mac.reparto}</span>
                                <span aria-hidden="true">·</span>
                                <code className="text-cyan-400">{mac.plcTag}</code>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                                {mac.stato}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveMachineFromForm(mac.id)}
                                className="p-1 rounded text-rose-400 hover:text-white hover:bg-rose-500/30 transition-colors cursor-pointer"
                                title="Rimuovi macchinario da questo stabilimento"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* 9. Assegna & Abilita Operatori sullo Stabilimento e sui Nodi */}
                <div className="space-y-2 pt-3 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-300 flex items-center gap-1 font-bold">
                      <Users className="w-3.5 h-3.5 text-cyan-400" />
                      <span>9. Assegna & Abilita Operatori ({selectedOperatorIds.length} selezionati)</span>
                    </label>
                    <div className="flex items-center gap-2 text-[10px] font-mono">
                      <button
                        type="button"
                        onClick={() => {
                          const opUsers = users.filter(u => {
                            if (u.ruolo !== 'Operatore di Linea') return false;
                            if (isResponsabile) {
                              const rAz = (currentUser.azienda || activeTenant.azienda || '').toLowerCase().trim();
                              const uAz = (u.azienda || '').toLowerCase().trim();
                              return !rAz || !uAz || rAz === uAz;
                            }
                            return true;
                          });
                          setSelectedOperatorIds(opUsers.map(u => u.id));
                        }}
                        className="text-cyan-400 hover:underline cursor-pointer"
                      >
                        Seleziona Tutti
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => setSelectedOperatorIds([])}
                        className="text-slate-400 hover:underline cursor-pointer"
                      >
                        Deseleziona
                      </button>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono">
                    Abilita gli operatori su questo stabilimento e clicca su "Configura Nodi" per definire a quali specifici macchinari e calcoli hanno accesso.
                  </p>

                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 border border-slate-800 rounded-xl p-2 bg-slate-950/80 custom-scrollbar">
                    {users.filter(u => {
                      if (u.ruolo !== 'Operatore di Linea') return false;
                      if (isResponsabile) {
                        const rAz = (currentUser.azienda || activeTenant.azienda || '').toLowerCase().trim();
                        const uAz = (u.azienda || '').toLowerCase().trim();
                        return !rAz || !uAz || rAz === uAz;
                      }
                      return true;
                    }).length === 0 ? (
                      <div className="text-[11px] font-mono text-slate-500 p-2 text-center">
                        Nessun account operatore registrato per questa società.
                      </div>
                    ) : (
                      users.filter(u => {
                        if (u.ruolo !== 'Operatore di Linea') return false;
                        if (isResponsabile) {
                          const rAz = (currentUser.azienda || activeTenant.azienda || '').toLowerCase().trim();
                          const uAz = (u.azienda || '').toLowerCase().trim();
                          return !rAz || !uAz || rAz === uAz;
                        }
                        return true;
                      }).map((op, oIdx) => {
                        const isChecked = selectedOperatorIds.includes(op.id);
                        const allowedCount = op.allowedMachineIds?.length ?? PLANT_MACHINERY_NODES.length;
                        return (
                          <div
                            key={`${op.id || 'op'}-${oIdx}`}
                            className={`flex items-center justify-between p-2 rounded-lg text-[11px] font-mono transition-all border ${
                              isChecked
                                ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-200'
                                : 'bg-slate-900/50 border-slate-800/80 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                            }`}
                          >
                            <label className="flex items-center gap-2.5 truncate cursor-pointer flex-1">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleOperator(op.id)}
                                className="w-3.5 h-3.5 rounded bg-slate-950 border-slate-700 text-cyan-500 focus:ring-0 cursor-pointer"
                              />
                              <div className="truncate">
                                <span className="font-bold text-slate-200">{op.nomeCompleto}</span>
                                <span className="ml-2 text-[10px] text-slate-500">(@{op.username})</span>
                              </div>
                            </label>
                            
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleOpenPermissionsModal(op)}
                                className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 hover:bg-cyan-600/30 text-cyan-300 hover:text-white border border-slate-700 hover:border-cyan-500/40 transition-colors cursor-pointer"
                                title="Configura a quali specifici nodi/macchinari questo operatore è abilitato"
                              >
                                <Sliders className="w-2.5 h-2.5 inline mr-1" />
                                <span>Nodi Abilitati ({allowedCount}/{PLANT_MACHINERY_NODES.length})</span>
                              </button>
                              <span className="text-[10px] text-slate-400 shrink-0 hidden sm:inline">
                                {op.lineaAssegnata}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* PULSANTE SALVA DIRETTO */}
                <button
                  type="button"
                  onClick={handleSavePlantDirectly}
                  disabled={!plantNome.trim() || !plantEndpoint.trim()}
                  className="w-full py-3 px-4 rounded-xl text-white font-bold flex items-center justify-center gap-2 shadow-lg disabled:opacity-40 transition-all cursor-pointer text-xs bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 shadow-emerald-600/20"
                >
                  <Save className="w-4 h-4" />
                  <span>{isEditingMode ? '💾 Salva Modifiche Stabilimento' : '💾 Salva Nuovo Stabilimento'}</span>
                </button>

                {/* PULSANTE COLLAUDA & AUTO-DISCOVERY */}
                <button
                  type="submit"
                  disabled={isDiscovering || !plantNome.trim() || !plantEndpoint.trim()}
                  className="w-full py-2.5 px-4 rounded-xl text-slate-200 font-bold flex items-center justify-center gap-2 border border-slate-700 hover:border-cyan-500 hover:text-white bg-slate-800 hover:bg-slate-700 transition-all cursor-pointer text-xs disabled:opacity-40"
                >
                  {isDiscovering ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      <span>{discoveryStep || 'Connessione e Auto-Discovery in corso...'}</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 text-cyan-400" />
                      <span>⚡ Salva & Collauda Connessione SM.I.LE80 (Auto-Discovery)</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Right: Live Discovery Result & Connected Plants */}
            <div className="lg:col-span-6 space-y-4">
              
              {/* If Discovering / Connecting: Live Step Progress Card */}
              {isDiscovering && (
                <div className="p-4 rounded-2xl bg-cyan-950/40 border border-cyan-500/40 shadow-xl space-y-3 animate-in fade-in duration-200">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold font-mono text-cyan-200">
                        {selectedExistingTenantId 
                          ? 'Riconnessione & Scansione Nuovi Macchinari in Corso...' 
                          : 'Connessione e Auto-Discovery SM.I.LE80 in Corso...'}
                      </h4>
                      <p className="text-[11px] font-mono text-slate-300 mt-0.5">
                        {discoveryStep || 'Verifica handshake di rete e scansione macchinari...'}
                      </p>
                    </div>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-500 h-1.5 rounded-full animate-pulse w-3/4" />
                  </div>
                </div>
              )}

              {/* If Discovery/Reconnection Completed: Beautiful Summary Card */}
              {discoveryResult && (
                <div className="p-5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-between border-b border-emerald-500/30 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold font-mono text-white">
                          {discoveryResult.isReconnection 
                            ? 'Riconnessione & Auto-Discovery Completati con Successo!' 
                            : 'Auto-Discovery SM.I.LE80 Completato con Successo!'}
                        </h4>
                        <p className="text-[11px] text-emerald-300/80 font-mono">
                          Impianto: <strong className="text-white">{discoveryResult.tenant.nome}</strong> (Latenza: {discoveryResult.summary.handshakeLatencyMs}ms)
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {discoveryResult.summary.newMachinesDiscoveredCount && discoveryResult.summary.newMachinesDiscoveredCount > 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          +{discoveryResult.summary.newMachinesDiscoveredCount} Nuovi Asset
                        </span>
                      ) : null}
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        ATTIVO & SINCRONIZZATO
                      </span>
                    </div>
                  </div>

                  {/* Discovered Topology Stats */}
                  <div className="grid grid-cols-4 gap-2 text-center font-mono">
                    <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Reparti</div>
                      <div className="text-sm font-bold text-cyan-400">{discoveryResult.summary.repartiCount}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Macchinari</div>
                      <div className="text-sm font-bold text-purple-400">{discoveryResult.summary.macchinariCount}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Flotta LGV</div>
                      <div className="text-sm font-bold text-emerald-400">{discoveryResult.summary.agvCount}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800">
                      <div className="text-[10px] text-slate-400">QPU Qubits</div>
                      <div className="text-sm font-bold text-amber-400">{discoveryResult.summary.qubitsAllocated}</div>
                    </div>
                  </div>

                  {/* Discovered / Updated Events List */}
                  {discoveryResult.newDiscoveredItems && discoveryResult.newDiscoveredItems.length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-emerald-500/20 space-y-1.5">
                      <div className="text-[11px] font-mono font-bold text-emerald-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Dettagli Scansione e Rilevamenti Topologia:</span>
                      </div>
                      <div className="space-y-1 text-[10px] font-mono text-slate-300">
                        {discoveryResult.newDiscoveredItems.map((item, idx) => (
                          <div key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Created/Verified Operator Credentials Table */}
                  <div className="space-y-2">
                    <div className="text-xs font-mono font-bold text-slate-200 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-cyan-300">
                        <Users className="w-3.5 h-3.5" />
                        Account Operatori di Linea Allineati ({discoveryResult.createdOperators.length}):
                      </span>
                    </div>

                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                      {discoveryResult.createdOperators.map((op, oIdx) => (
                        <div
                          key={`${op.id || 'op'}-${oIdx}`}
                          className="p-2 rounded-lg bg-slate-950/90 border border-slate-800 flex items-center justify-between text-[11px] font-mono"
                        >
                          <div>
                            <div className="text-slate-200 font-bold">{op.nomeCompleto}</div>
                            <div className="text-slate-400 flex items-center gap-2">
                              <span>User: <code className="text-cyan-400">{op.username}</code></span>
                              <span>•</span>
                              <span>Pass: <code className="text-amber-400">{op.password}</code></span>
                            </div>
                          </div>

                          <button
                            onClick={() => handleCopyText(`${op.username} / ${op.password}`, op.id)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 hover:text-white text-slate-300 transition-colors"
                            title="Copia credenziali di login"
                          >
                            {copiedKey === op.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Informative / Plant Context Card when not actively running discovery */}
              {!discoveryResult && !isDiscovering && (
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                        <Cpu className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div>
                        <h4 className="text-xs font-mono font-bold text-white">
                          Architettura & Nodi Elettric80
                        </h4>
                        <p className="text-[11px] font-mono text-slate-400">
                          {isEditingMode ? `Modifica topologia per: ${plantNome}` : "Configurazione nuovo impianto"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs font-mono text-slate-300 space-y-2 leading-relaxed">
                    <p>
                      Ogni azienda possiede i propri stabilimenti industriali. In ciascuno stabilimento, SM.I.LE80 gestisce la topologia dei <strong className="text-cyan-300">nodi hardware</strong>:
                    </p>
                    <ul className="space-y-1.5 pl-2 text-[11px] text-slate-400 border-l border-slate-800">
                      <li>• <strong className="text-slate-200">Veicoli a guida laser (LGV/AGV)</strong>: Navette pallet e stoccaggio.</li>
                      <li>• <strong className="text-slate-200">Fasciatori Bema Silkworm</strong>: Avvolgimento stretch ad alta velocità.</li>
                      <li>• <strong className="text-slate-200">Magazzini automatici SmartStore</strong>: Corsie multipiano e trasloelevatori.</li>
                      <li>• <strong className="text-slate-200">Baie di Carico</strong>: Banchine robotizzate per carico camion.</li>
                    </ul>
                    <div className="p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30 text-[11px] text-cyan-200 mt-2">
                      💡 <strong>Filtro Dinamico 27 Calcoli:</strong> Il Catalogo Quantistico e il Chat Terminal mostrano esclusivamente i calcoli supportati dai nodi presenti nello stabilimento attivo.
                    </div>
                  </div>

                  {/* Operatori assegnati a questo stabilimento */}
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-cyan-400" />
                        Operatori abilitati:
                      </span>
                      <span className="font-bold text-cyan-300">
                        {selectedOperatorIds.length} {selectedOperatorIds.length === 1 ? "operatore" : "operatori"}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (selectedExistingTenantId) {
                          const currentT = tenants.find(t => t.id === selectedExistingTenantId);
                          if (currentT) {
                            setPlantForOperatorsModal(currentT);
                            return;
                          }
                        }
                        setActiveTab("operators");
                      }}
                      className="w-full py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Gestisci Operatori per Questo Stabilimento</span>
                    </button>
                  </div>

                  {/* GATEWAY STATUS & LINK AL PANNELLO DEDICATO */}
                  {(() => {
                    const currentTargetPlant = (selectedExistingTenantId && tenants.find(t => t.id === selectedExistingTenantId)) || activeTenant;
                    return (
                      <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 font-mono text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-200 font-bold flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                            Gateway Stabilimento & NIS2:
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            NIS2 PRONTO
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Nella console <strong>Gateway Demoni & Sicurezza NIS2</strong> scarichi il file di avvio (.BAT) e il certificato che la piattaforma usa per riconoscere il PC dello stabilimento che le invia i dati.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectTenant(currentTargetPlant);
                            setActiveTab('daemon_frequency');
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-blue-600/25 hover:bg-blue-600/40 text-blue-200 border border-blue-500/40 font-mono text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                        >
                          <Terminal className="w-3.5 h-3.5 text-blue-400" />
                          <span>Vai a Gateway Demoni ({currentTargetPlant.nome}) →</span>
                        </button>
                      </div>
                    );
                  })()}

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setAdminSubView("stabilimenti")}
                      className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-mono transition-all text-center cursor-pointer border border-slate-700"
                    >
                      ← Vedi tutti gli stabilimenti
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminSubView("aziende")}
                      className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-mono transition-all text-center cursor-pointer border border-slate-700"
                    >
                      ← Vedi tutte le aziende
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    )}

      {/* TAB 2: DIGITAL TWIN & MACCHINE DELLO STABILIMENTO ATTIVO */}
      {activeTab === 'topology' && (
        <div className="space-y-6">
          {/* Active Plant Topology Header */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <span 
                  className="w-4 h-4 rounded-full shrink-0"
                  style={{ backgroundColor: activeTenant.logoColor || '#06b6d4' }}
                />
                <div>
                  <h3 className="text-sm font-bold font-mono text-white flex items-center gap-2">
                    Digital Twin: {activeTenant.nome}
                    <span className="px-2 py-0.5 text-[10px] rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      LIVE TELEMETRY
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Sito: {activeTenant.sito} | Gateway: <code className="text-cyan-400">{activeTenant.endpoint}</code> [{activeTenant.protocol || 'REST_HTTPS'}]
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 self-start sm:self-auto">
                <div className="text-[11px] font-mono text-slate-400 text-left sm:text-right">
                  <span className="text-slate-500">Ultimo sync telemetria: </span>
                  <strong className="text-emerald-400 font-bold">{lastSyncTime}</strong>
                </div>

                <button
                  onClick={() => handleResync(activeTenant)}
                  disabled={isSyncing === activeTenant.id}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-cyan-600 hover:text-white text-slate-300 text-xs font-mono border border-slate-700 flex items-center gap-2 transition-colors cursor-pointer"
                  title="Interroga istantaneamente il gateway SM.I.LE80 e riallinea lo stato live delle macchine"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing === activeTenant.id ? 'animate-spin' : ''}`} />
                  <span>Aggiorna Dati da SM.I.LE80</span>
                </button>
              </div>
            </div>

            {/* Selettore Stabilimento / Plant direttamente nella scheda Digital Twin */}
            {(isResponsabile ? scopedTenants : tenants).length > 1 && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 p-3 rounded-xl bg-slate-950/90 border border-cyan-500/30 font-mono text-xs">
                <span className="text-cyan-300 font-bold flex items-center gap-1.5 shrink-0">
                  <Factory className="w-4 h-4 text-cyan-400" />
                  <span>Stabilimento / Plant da gestire:</span>
                </span>
                <select
                  value={activeTenant.id}
                  onChange={(e) => {
                    const chosen = (isResponsabile ? scopedTenants : tenants).find(t => t.id === e.target.value);
                    if (chosen) onSelectTenant(chosen);
                  }}
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 focus:border-cyan-400 focus:outline-none text-white font-bold text-xs cursor-pointer"
                >
                  {(isResponsabile ? scopedTenants : tenants).map(t => (
                    <option key={t.id} value={t.id}>
                      {t.nome} — {t.sito} ({t.plantTopology?.macchinari?.length || 0} macchinari)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* QPU Dimensioning & Hamiltonian Matrix Spec */}
            {activeTenant.plantTopology && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-slate-400 text-[11px] flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-cyan-400" /> QPU Qubits Allocati:
                  </div>
                  <div className="text-base font-bold text-white mt-1">
                    {activeTenant.plantTopology.qubitCapacity} Qubit Logici
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-slate-400 text-[11px] flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-purple-400" /> Matrice Hamiltoniana:
                  </div>
                  <div className="text-base font-bold text-purple-300 mt-1 truncate">
                    {activeTenant.plantTopology.qpuDimensioning.hamiltonianSize}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-slate-400 text-[11px] flex items-center gap-1.5">
                    <Server className="w-3.5 h-3.5 text-emerald-400" /> Backend Simulatore:
                  </div>
                  <div className="text-xs font-bold text-emerald-300 mt-1 truncate">
                    {activeTenant.plantTopology.qpuDimensioning.simulatorBackend}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Feedback Toast in Topology */}
          {topologyToast && (
            <div className="p-3 rounded-xl bg-cyan-950/80 border border-cyan-500/50 text-cyan-200 text-xs font-mono flex items-center justify-between shadow-xl animate-in fade-in duration-150">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{topologyToast}</span>
              </span>
              <button 
                type="button" 
                onClick={() => setTopologyToast(null)} 
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* UNICO MODULO UNIFICATO: Macchinari & Nodi dello Stabilimento */}
          {(() => {
            const macchinari = activeTenant.plantTopology?.macchinari || [];
            const flottaAgv = activeTenant.plantTopology?.flottaAgv || [];
            const baie = activeTenant.plantTopology?.baie || [];

            const presentFamilyKeys = new Set<string>();
            macchinari.forEach(m => presentFamilyKeys.add(mapMachineTipoToNodeKey(m.tipo, m.nome)));
            if (flottaAgv.length > 0) presentFamilyKeys.add('FLOTTA_LGV');
            if (baie.length > 0) presentFamilyKeys.add('BAIE_INBOUND_OUTBOUND');

            const absentFamilies = PLANT_MACHINERY_NODES.filter(n => !presentFamilyKeys.has(n.key));

            type UnifiedEntry =
              | { kind: 'machine'; key: string; isActive: boolean; searchText: string; machine: MachineAsset }
              | { kind: 'agv'; key: string; isActive: boolean; searchText: string; agv: NonNullable<FactoryTenant['plantTopology']>['flottaAgv'][number] }
              | { kind: 'bay'; key: string; isActive: boolean; searchText: string; bay: NonNullable<FactoryTenant['plantTopology']>['baie'][number] }
              | { kind: 'absent'; key: string; isActive: false; searchText: string; node: (typeof PLANT_MACHINERY_NODES)[number] };

            const allEntries: UnifiedEntry[] = [
              ...macchinari.map<UnifiedEntry>(machine => ({
                kind: 'machine',
                key: `m-${machine.id}`,
                isActive: machine.stato !== 'STANDBY',
                searchText: `${machine.nome} ${machine.id} ${machine.reparto} ${machine.plcTag} ${machine.manufacturer || ''} ${machine.encyclopediaId || ''}`.toLowerCase(),
                machine,
              })),
              ...flottaAgv.map<UnifiedEntry>(agv => ({
                kind: 'agv',
                key: `a-${agv.id}`,
                isActive: agv.stato !== 'IDLE',
                searchText: `${agv.id} ${agv.modello} ${agv.posizione} lgv agv amr navetta`.toLowerCase(),
                agv,
              })),
              ...baie.map<UnifiedEntry>(bay => ({
                kind: 'bay',
                key: `b-${bay.id}`,
                isActive: bay.stato !== 'MANUTENZIONE',
                searchText: `${bay.id} ${bay.nome} ${bay.tipo} ${bay.camionAssegnato || ''} baia piazzale`.toLowerCase(),
                bay,
              })),
              ...absentFamilies.map<UnifiedEntry>(node => ({
                kind: 'absent',
                key: `n-${node.key}`,
                isActive: false,
                searchText: `${node.label} ${node.desc} ${node.key} ${node.hardwareTags.join(' ')}`.toLowerCase(),
                node,
              })),
            ];

            const activeCount = allEntries.filter(e => e.isActive).length;
            const disabledCount = allEntries.filter(e => e.kind !== 'absent' && !e.isActive).length;
            const absentCount = absentFamilies.length;
            const q = unifiedNodeSearch.trim().toLowerCase();

            const filteredEntries = allEntries.filter(entry => {
              if (unifiedNodeFilter === 'active' && !entry.isActive) return false;
              if (unifiedNodeFilter === 'inactive' && entry.isActive) return false;
              if (q && !entry.searchText.includes(q)) return false;
              return true;
            });

            return (
              <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-5">
                {/* Header + Big Add Button */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="space-y-1">
                    <h4 className="text-sm sm:text-base font-bold font-mono text-white flex items-center gap-2">
                      <Boxes className="w-5 h-5 text-cyan-400" />
                      <span>Macchinari &amp; Nodi dello Stabilimento — {activeTenant.nome}</span>
                    </h4>
                    <p className="text-xs font-sans text-slate-400">
                      Unico elenco completo di tutto ciò che produce dati in impianto (macchine fisse, robot, veicoli LGV/AGV, baie, sensori e PLC). Ogni dato raccolto entra automaticamente nei calcoli collegati.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 font-bold">
                        {activeCount} attivi
                      </span>
                      {disabledCount > 0 && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/35 font-bold">
                          {disabledCount} disattivati
                        </span>
                      )}
                      {absentCount > 0 && (
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-bold">
                          {absentCount} non ancora presenti
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAddMachineTarget('activePlant');
                      setIsAddMachineModalOpen(true);
                    }}
                    className="px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white text-sm font-mono font-bold flex items-center justify-center gap-2 shadow-lg shadow-cyan-600/25 transition-all cursor-pointer shrink-0"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Aggiungi Macchinario / Nodo</span>
                  </button>
                </div>

                {/* Filter + Search bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                    {([
                      { id: 'all', label: `Tutti (${allEntries.length})` },
                      { id: 'active', label: `Attivi (${activeCount})` },
                      { id: 'inactive', label: `Disattivati / Assenti (${disabledCount + absentCount})` },
                    ] as const).map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setUnifiedNodeFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-lg border font-bold cursor-pointer transition-colors ${
                          unifiedNodeFilter === tab.id
                            ? 'bg-cyan-600/30 border-cyan-500/60 text-cyan-100'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-72">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={unifiedNodeSearch}
                      onChange={e => setUnifiedNodeSearch(e.target.value)}
                      placeholder="Cerca macchina, tag PLC, reparto..."
                      className="w-full pl-8 pr-8 py-1.5 rounded-lg bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none text-xs font-mono text-slate-100 placeholder:text-slate-500"
                    />
                    {unifiedNodeSearch && (
                      <button
                        type="button"
                        onClick={() => setUnifiedNodeSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Single Unified Grid */}
                {filteredEntries.length === 0 ? (
                  <div className="p-8 rounded-xl bg-slate-950/70 border border-slate-800 text-center text-xs font-mono text-slate-400">
                    Nessun macchinario o nodo corrisponde al filtro selezionato.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredEntries.map(entry => {
                      if (entry.kind === 'machine') {
                        const mac = entry.machine;
                        const targetNodeKey = mapMachineTipoToNodeKey(mac.tipo, mac.nome);
                        const matchingNode = PLANT_MACHINERY_NODES.find(n => n.key === targetNodeKey);
                        const authorizedOpsCount = users.filter(u => {
                          if (u.ruolo !== 'Operatore di Linea') return false;
                          if (!matchingNode) return true;
                          return !u.allowedMachineIds || u.allowedMachineIds.includes(matchingNode.key);
                        }).length;
                        const isAlarm = mac.stato === 'ALLARME';

                        return (
                          <div
                            key={entry.key}
                            className={`p-3.5 rounded-xl border space-y-2.5 font-mono text-xs flex flex-col justify-between transition-all ${
                              !entry.isActive
                                ? 'bg-slate-950/60 border-slate-800 opacity-75'
                                : isAlarm
                                ? 'bg-rose-950/20 border-rose-500/50'
                                : 'bg-slate-950 border-emerald-500/35'
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="text-[10px] text-cyan-300 font-semibold truncate">
                                    {mac.encyclopediaId || mac.id}
                                  </div>
                                  <span className="font-bold text-slate-100 block truncate">{mac.nome}</span>
                                </div>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                                    !entry.isActive
                                      ? 'bg-slate-800 text-slate-400 border-slate-700'
                                      : isAlarm
                                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  }`}
                                >
                                  {!entry.isActive ? 'DISATTIVATO' : isAlarm ? 'ALLARME' : 'ATTIVO'}
                                </span>
                              </div>

                              {(mac.manufacturer || mac.nodeType) && (
                                <div className="text-[10px] text-slate-400 flex items-center gap-1.5 flex-wrap">
                                  {mac.manufacturer && <span className="text-slate-200 font-semibold">{mac.manufacturer}</span>}
                                  {mac.nodeType && <span className="text-cyan-400">· {mac.nodeType}</span>}
                                </div>
                              )}

                              <div className="text-[11px] text-slate-400 truncate">
                                Reparto: <span className="text-slate-300">{mac.reparto}</span>
                              </div>

                              <div className="text-[10px] text-amber-300/90 flex items-center gap-1 flex-wrap">
                                <span>PLC:</span> <code className="bg-slate-900 px-1 py-0.5 rounded truncate max-w-full">{mac.plcTag}</code>
                              </div>

                              {matchingNode && (
                                <div className="text-[10px] text-cyan-400">
                                  Calcoli alimentati: [{matchingNode.calcIds.join(', ')}]
                                </div>
                              )}

                              {mac.telemetria && Object.keys(mac.telemetria).length > 0 && (
                                <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-400 flex flex-wrap gap-1">
                                  {Object.entries(mac.telemetria).map(([k, v]) => (
                                    <span key={k} className="bg-slate-900/90 px-1.5 py-0.5 rounded text-cyan-300">
                                      {k}: <strong>{String(v)}</strong>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="space-y-2 pt-2 border-t border-slate-800/80">
                              <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span className="flex items-center gap-1">
                                  <Users className="w-3 h-3 text-cyan-400" />
                                  <span>Operatori: <strong className="text-white">{authorizedOpsCount}</strong></span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('operators')}
                                  className="text-cyan-400 hover:underline cursor-pointer"
                                >
                                  Gestisci
                                </button>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleToggleMachineStateInActivePlant(mac.id)}
                                  className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold border flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                                    entry.isActive
                                      ? 'bg-amber-950/40 hover:bg-amber-900/50 text-amber-200 border-amber-500/40'
                                      : 'bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border-emerald-500/40'
                                  }`}
                                >
                                  {entry.isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                  <span>{entry.isActive ? 'Disattiva' : 'Attiva'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMachineFromActivePlant(mac.id)}
                                  className="py-1.5 px-2.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-500/40 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                                  title={`Rimuovi "${mac.nome}"`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Rimuovi</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      if (entry.kind === 'agv') {
                        const agv = entry.agv;
                        return (
                          <div
                            key={entry.key}
                            className={`p-3.5 rounded-xl border space-y-2.5 font-mono text-xs flex flex-col justify-between transition-all ${
                              entry.isActive
                                ? 'bg-slate-950 border-emerald-500/35'
                                : 'bg-slate-950/60 border-slate-800 opacity-75'
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                                    <Truck className="w-3 h-3" />
                                    <span>VEICOLO MOBILE</span>
                                  </div>
                                  <span className="font-bold text-white block truncate">{agv.id}</span>
                                </div>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                                    !entry.isActive
                                      ? 'bg-slate-800 text-slate-400 border-slate-700'
                                      : agv.stato === 'IN_CARICA'
                                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                      : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                  }`}
                                >
                                  {entry.isActive ? agv.stato : 'DISATTIVATO'}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">{agv.modello}</div>
                              <div className="text-[10px] text-slate-400 truncate">Pos: <span className="text-slate-200">{agv.posizione}</span></div>
                              <div className="text-[10px] text-cyan-400">Calcoli alimentati: [16, 17, 19]</div>
                              <div className="pt-2 border-t border-slate-800 text-[10px] flex flex-wrap gap-1">
                                <span className="bg-slate-900/90 px-1.5 py-0.5 rounded text-cyan-300">
                                  batteria_soc: <strong className={agv.batteriaSoC > 50 ? 'text-emerald-400' : 'text-amber-400'}>{agv.batteriaSoC}%</strong>
                                </span>
                                <span className="bg-slate-900/90 px-1.5 py-0.5 rounded text-cyan-300">
                                  temp: <strong>{agv.temperatura}°C</strong>
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                              <button
                                type="button"
                                onClick={() => handleToggleAgvStateInActivePlant(agv.id)}
                                className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold border flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                                  entry.isActive
                                    ? 'bg-amber-950/40 hover:bg-amber-900/50 text-amber-200 border-amber-500/40'
                                    : 'bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border-emerald-500/40'
                                }`}
                              >
                                {entry.isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                <span>{entry.isActive ? 'Disattiva' : 'Attiva'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveAgvFromActivePlant(agv.id)}
                                className="py-1.5 px-2.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-500/40 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Rimuovi</span>
                              </button>
                            </div>
                          </div>
                        );
                      }

                      if (entry.kind === 'bay') {
                        const bay = entry.bay;
                        return (
                          <div
                            key={entry.key}
                            className={`p-3.5 rounded-xl border space-y-2.5 font-mono text-xs flex flex-col justify-between transition-all ${
                              entry.isActive
                                ? 'bg-slate-950 border-emerald-500/35'
                                : 'bg-slate-950/60 border-slate-800 opacity-75'
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="text-[10px] text-purple-300 font-semibold flex items-center gap-1">
                                    <Building2 className="w-3 h-3" />
                                    <span>BAIA {bay.tipo}</span>
                                  </div>
                                  <span className="font-bold text-white block truncate">{bay.nome}</span>
                                </div>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                                    !entry.isActive
                                      ? 'bg-slate-800 text-slate-400 border-slate-700'
                                      : bay.stato === 'OCCUPATA'
                                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  }`}
                                >
                                  {entry.isActive ? bay.stato : 'DISATTIVATA'}
                                </span>
                              </div>
                              {bay.camionAssegnato && (
                                <div className="text-[10px] text-amber-300/90 truncate">
                                  Veicolo: {bay.camionAssegnato}
                                </div>
                              )}
                              <div className="text-[10px] text-cyan-400">Calcoli alimentati: [1, 2, 3, 10, 12, 13]</div>
                            </div>
                            <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                              <button
                                type="button"
                                onClick={() => handleToggleBayStateInActivePlant(bay.id)}
                                className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold border flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                                  entry.isActive
                                    ? 'bg-amber-950/40 hover:bg-amber-900/50 text-amber-200 border-amber-500/40'
                                    : 'bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border-emerald-500/40'
                                }`}
                              >
                                {entry.isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                                <span>{entry.isActive ? 'Disattiva' : 'Attiva'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveBayFromActivePlant(bay.id)}
                                className="py-1.5 px-2.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-500/40 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Rimuovi</span>
                              </button>
                            </div>
                          </div>
                        );
                      }

                      // Absent standard plant node / machine family -> 1-click Add directly inside the same single grid
                      const node = entry.node;
                      return (
                        <div
                          key={entry.key}
                          className="p-3.5 rounded-xl bg-slate-950/40 border border-dashed border-slate-700 hover:border-emerald-500/50 space-y-2.5 font-mono text-xs flex flex-col justify-between transition-all"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-bold text-slate-300 leading-snug">
                                {node.label.split('(')[0].trim()}
                              </span>
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-800 text-slate-400 border border-slate-700 shrink-0">
                                NON PRESENTE
                              </span>
                            </div>
                            <p className="text-[11px] font-sans text-slate-400 leading-snug">{node.desc}</p>
                            <div className="text-[10px] text-cyan-400/80">
                              Calcoli alimentati: [{node.calcIds.join(', ')}]
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleNodeInActivePlant(node.key)}
                            className="w-full py-2 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/40 hover:border-emerald-400 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Aggiungi all'Impianto</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* TAB 3: GESTIONE OPERATORI & PERSONALE */}
      {activeTab === 'operators' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left: Manual Operator Form (optional addition) */}
          <div className="lg:col-span-5 p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold font-mono text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                Aggiungi Singolo Operatore Manuale
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                Gli account operatore per gli stabilimenti vengono normalmente generati in automatico durante l'Auto-Discovery. Qui puoi crearne di addizionali se necessario.
              </p>
            </div>

            {newOpSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{newOpSuccess}</span>
              </div>
            )}

            <form onSubmit={handleCreateManualOperator} className="space-y-4 text-xs font-mono">
              {/* Azienda / Società */}
              {isResponsabile ? (
                <div className="space-y-1">
                  <label className="text-slate-300 flex items-center gap-1 font-bold">
                    <Building2 className="w-3.5 h-3.5 text-purple-400" />
                    Azienda di Appartenenza (Vincolata al tuo Profilo)
                  </label>
                  <div className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-amber-500/40 text-amber-300 font-bold flex items-center justify-between">
                    <span>{userAzienda}</span>
                    <span className="text-[10px] text-amber-400 font-mono px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30">
                      RISERVATA {userAzienda.split(' ')[0]}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono">
                    Come Responsabile puoi abilitare e gestire esclusivamente operatori della società {userAzienda}.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="text-slate-300 flex items-center gap-1 font-bold">
                    <Building2 className="w-3.5 h-3.5 text-purple-400" />
                    Azienda di Appartenenza (Globale Admin)
                  </label>
                  <div className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 font-bold flex items-center justify-between">
                    <span>{tenants.find(t => t.id === newOpTenantId)?.azienda || 'Azienda Industriale'}</span>
                    <span className="text-[10px] text-cyan-400 font-mono px-2 py-0.5 rounded bg-cyan-500/10">
                      AUTO-ALLINEATA
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-slate-300 flex items-center gap-1 font-bold">
                  <Building2 className="w-3.5 h-3.5 text-purple-400" />
                  Stabilimento Assegnato *
                </label>
                <select
                  value={newOpTenantId}
                  onChange={e => setNewOpTenantId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-purple-500 focus:outline-none text-slate-100"
                >
                  {(isResponsabile ? scopedTenants : tenants).map(t => (
                    <option key={t.id} value={t.id}>{t.nome}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 flex items-center gap-1 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  Ruolo Profilo *
                </label>
                <select
                  value={newOpRuolo}
                  onChange={e => setNewOpRuolo(e.target.value as UserRole)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-amber-500 focus:outline-none text-slate-100"
                >
                  <option value="Operatore di Linea">Operatore di Linea (Nodi & Macchine Specifiche)</option>
                  <option value="Responsabile di Stabilimento">Responsabile di Stabilimento (Supervisione Nodi & Impianti Gruppo)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 flex items-center gap-1 font-bold">
                  <Users className="w-3.5 h-3.5 text-cyan-400" />
                  Nome e Cognome *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Es. Mario Rossi, Laura Bianchi..."
                  value={newOpNomeCompleto}
                  onChange={e => setNewOpNomeCompleto(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none text-slate-100 placeholder:text-slate-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 flex items-center gap-1 font-bold">
                  <Key className="w-3.5 h-3.5 text-amber-400" />
                  Username di Accesso *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Es. op_rossi, op_ferrero_3..."
                  value={newOpUsername}
                  onChange={e => setNewOpUsername(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-amber-500 focus:outline-none text-slate-100 placeholder:text-slate-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 flex items-center gap-1 font-bold">
                  <Key className="w-3.5 h-3.5 text-purple-400" />
                  Password Assegnata *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Password di login..."
                  value={newOpPassword}
                  onChange={e => setNewOpPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-purple-500 focus:outline-none text-slate-100 placeholder:text-slate-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-300 flex items-center gap-1 font-bold">
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  Linea di Produzione Assegnata
                </label>
                <input
                  type="text"
                  value={newOpLinea}
                  onChange={e => setNewOpLinea(e.target.value)}
                  placeholder="Es. Linea 1 - Inbound, Linea 3 - Bema Silkworm..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:outline-none text-slate-100"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-cyan-600/20 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Salva Operatore</span>
              </button>
            </form>
          </div>

          {/* Right: Existing Operators List with Tenant Badges */}
          <div className="lg:col-span-7 p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold font-mono text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-400" />
                  Personale & Operatori Abilitati ({filteredOperators.length})
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 font-mono">
                  Accesso ristretto e vincolato rigorosamente al rispettivo stabilimento.
                </p>
              </div>

              {/* Filter by Tenant */}
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="text-slate-400">Filtra:</span>
                <select
                  value={operatorFilterTenant}
                  onChange={e => setOperatorFilterTenant(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:border-cyan-400 focus:outline-none cursor-pointer"
                >
                  <option value="all">
                    {isResponsabile ? `Tutti gli Stabilimenti ${userAzienda}` : 'Tutti gli Stabilimenti'}
                  </option>
                  {(isResponsabile ? scopedTenants : tenants).map(t => {
                    const countForPlant = users.filter(u => {
                      if (u.ruolo === 'Amministratore') return false;
                      if (isResponsabile && !isUserInCompany(u, userAzienda)) return false;
                      return u.tenantId === t.id || (u.allowedTenantIds && u.allowedTenantIds.includes(t.id));
                    }).length;
                    return (
                      <option key={t.id} value={t.id}>
                        {t.nome} ({countForPlant})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="space-y-2.5 max-h-[550px] overflow-y-auto pr-1">
              {filteredOperators.length === 0 ? (
                <div className="p-6 text-center rounded-xl border border-dashed border-slate-800 bg-slate-950/40 font-mono text-xs text-slate-400">
                  Nessun operatore abilitato per lo stabilimento selezionato.
                </div>
              ) : (
                filteredOperators.map((op, opIdx) => {
                const opTenantIds = (op.allowedTenantIds && op.allowedTenantIds.length > 0)
                  ? op.allowedTenantIds
                  : (op.tenantId ? [op.tenantId] : []);
                const opTenants = opTenantIds
                  .map(tid => tenants.find(t => t.id === tid))
                  .filter((t): t is FactoryTenant => Boolean(t));
                return (
                  <div
                    key={`${op.id || 'op'}-${opIdx}`}
                    className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      op.attivo
                        ? 'bg-slate-950/60 border-slate-800'
                        : 'bg-slate-950/30 border-slate-900 opacity-60'
                    }`}
                  >
                    <div className="space-y-1 font-mono">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-slate-100">
                          {op.nomeCompleto}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          op.ruolo === 'Responsabile di Stabilimento'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                        }`}>
                          {op.ruolo === 'Responsabile di Stabilimento' ? 'RESPONSABILE' : 'OPERATORE'}
                        </span>
                        {op.azienda && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            {op.azienda}
                          </span>
                        )}
                        {opTenants.map(pt => (
                          <span 
                            key={pt.id}
                            className="px-2 py-0.5 rounded text-[10px] font-bold text-white"
                            style={{ backgroundColor: `${pt.logoColor || '#3b82f6'}33`, border: `1px solid ${pt.logoColor || '#3b82f6'}88` }}
                          >
                            {pt.nome.includes(' - ') ? pt.nome.split(' - ')[1] : pt.nome.split('(')[0].trim()}
                          </span>
                        ))}
                        {!op.attivo && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/40">
                            DISABILITATO
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-400">
                        Linea: <span className="text-slate-300">{op.lineaAssegnata}</span>
                      </div>

                      {/* Nodi e Macchinari Abilitati per questo operatore */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-[10px] text-slate-500 font-bold">Nodi Abilitati:</span>
                        {op.allowedMachineIds && op.allowedMachineIds.length > 0 ? (
                          op.allowedMachineIds.map(mKey => {
                            const mDef = PLANT_MACHINERY_NODES.find(m => m.key === mKey);
                            return (
                              <span key={mKey} className="px-1.5 py-0.2 rounded text-[9px] bg-slate-800 text-cyan-300 border border-slate-700 font-bold">
                                {mDef ? mDef.key.replace(/_/g, ' ') : mKey}
                              </span>
                            );
                          })
                        ) : (
                          <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                            Tutti i macchinari dell'impianto
                          </span>
                        )}
                      </div>

                      <div className="text-[10px] text-slate-500 flex items-center gap-3 pt-0.5">
                        <span>Username: <code className="text-cyan-400">{op.username}</code></span>
                        <span>Password: <code className="text-amber-400">{op.password}</code></span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0 flex-wrap">
                      {/* Tasto Configura Abilitazioni Macchinari / Stabilimenti / Azienda */}
                      <button
                        onClick={() => handleOpenPermissionsModal(op)}
                        className="px-2.5 py-1.5 rounded-lg text-[10px] font-mono font-bold bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-200 border border-cyan-500/50 flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                        title="Configura l'azienda, gli stabilimenti e i singoli macchinari abilitati per questo operatore"
                      >
                        <Sliders className="w-3 h-3 text-cyan-400" />
                        <span>Abilita Macchinari</span>
                      </button>

                      {/* Tasto Simula Accesso come questo Operatore */}
                      {onSwitchToOperator && (
                        <button
                          onClick={() => onSwitchToOperator(op)}
                          className="px-2.5 py-1.5 rounded-lg text-[10px] font-mono font-bold bg-purple-600 hover:bg-purple-500 text-white flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                          title={`Accedi subito simulando la visualizzazione ristretta di ${op.nomeCompleto}`}
                        >
                          <UserCheck className="w-3 h-3 text-purple-200" />
                          <span>Accedi come Op.</span>
                        </button>
                      )}

                      <button
                        onClick={() => handleCopyText(`${op.username} / ${op.password}`, op.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                        title="Copia credenziali"
                      >
                        {copiedKey === op.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        onClick={() => handleToggleUserActive(op.id)}
                        className={`px-2 py-1 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                          op.attivo
                            ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        }`}
                      >
                        {op.attivo ? 'Sospendi' : 'Riattiva'}
                      </button>

                      <button
                        onClick={() => handleDeleteUser(op.id, op.username)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Rimuovi account"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SICUREZZA mTLS & CARICAMENTO BUNDLE .PFX (PKCS#12) */}
      {activeTab === 'mtls' && (
        <div className="space-y-6 animate-in fade-in duration-200 font-mono">
          {/* Card di Stato Attuale */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-2xl ${mtlsStatus?.configured ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}`}>
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    Infrastruttura di Sicurezza mTLS (Mutual TLS 1.3 - Direttiva NIS2)
                    <span className={`px-2.5 py-0.5 text-xs rounded-full border ${mtlsStatus?.configured ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}`}>
                      {mtlsStatus?.configured ? 'ATTIVO & SICURO' : 'NON CONFIGURATO'}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    La piattaforma usa il certificato mTLS per riconoscere il PC dello stabilimento / Gateway SM.I.LE80 che le invia i dati verso i server Google Cloud.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    fetch('/api/mtls/status')
                      .then(async r => {
                        const contentType = r.headers.get('content-type') || '';
                        if (r.ok && contentType.includes('application/json')) {
                          return await r.json();
                        }
                        return null;
                      })
                      .then(d => {
                        if (d) setMtlsStatus(d);
                      })
                      .catch(() => {});
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Verifica Stato</span>
                </button>
              </div>
            </div>

            {/* Griglia Diagnostica */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <div className="text-slate-400 text-[11px]">Root CA Industriale (/certs/):</div>
                <div className="text-emerald-400 font-bold mt-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ca_radice.crt Presente
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <div className="text-slate-400 text-[11px]">Bundle .PFX / Chiave Privata:</div>
                <div className={`font-bold mt-1 flex items-center gap-1.5 ${mtlsStatus?.pfxPresent || mtlsStatus?.privateKeyPresent ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {mtlsStatus?.pfxPresent || mtlsStatus?.privateKeyPresent ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> 
                      <span>{mtlsStatus?.loadedCertName || 'Certificato & Chiave Attivi'}</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5" /> In attesa di caricamento
                    </>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <div className="text-slate-400 text-[11px]">Versione Protocollo TLS:</div>
                <div className="text-white font-bold mt-1">
                  TLSv1.3 Strict (RFC 8446)
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
                <div className="text-slate-400 text-[11px]">Curva Crittografica:</div>
                <div className="text-white font-bold mt-1">
                  ECDSA prime256v1 (P-256)
                </div>
              </div>
            </div>
          </div>

          {/* Form di Caricamento File .PFX */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
              <div className="border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <UploadCloud className="w-4 h-4 text-amber-400" />
                  Carica File .PFX (PKCS#12) dal tuo Computer
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Seleziona il file .pfx che hai sul Desktop ed inserisci la password di protezione stabilita in OpenSSL.
                </p>
              </div>

              {pfxUploadFeedback && (
                <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
                  pfxUploadFeedback.success 
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' 
                    : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                }`}>
                  {pfxUploadFeedback.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <div className="font-bold">{pfxUploadFeedback.message}</div>
                    {pfxUploadFeedback.fingerprint && (
                      <div className="text-[11px] text-slate-300 font-mono">
                        Impronta SHA-256 Bundle: <span className="text-cyan-300">{pfxUploadFeedback.fingerprint}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <form onSubmit={handleUploadPfx} className="space-y-4 text-xs">
                {/* 1. Selezione File .PFX */}
                <div className="space-y-1.5">
                  <label className="text-slate-300 font-bold flex items-center gap-1.5">
                    <FileCode className="w-4 h-4 text-cyan-400" />
                    1. File Certificato Unificato (.pfx o .p12) *
                  </label>
                  
                  <div className="p-4 rounded-xl bg-slate-950 border-2 border-dashed border-slate-800 hover:border-cyan-500/60 transition-colors text-center">
                    <input
                      type="file"
                      id="pfx-file-input"
                      accept=".pfx,.p12"
                      onChange={e => {
                        const f = e.target.files?.[0] || null;
                        setPfxFile(f);
                        setPfxUploadFeedback(null);
                      }}
                      className="hidden"
                    />
                    <label 
                      htmlFor="pfx-file-input"
                      className="cursor-pointer flex flex-col items-center justify-center gap-2"
                    >
                      <UploadCloud className="w-7 h-7 text-cyan-400" />
                      <div className="text-slate-300 font-bold">
                        {pfxFile ? pfxFile.name : 'Clicca per selezionare il file .pfx dal tuo Desktop'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {pfxFile ? `${(pfxFile.size / 1024).toFixed(1)} KB pronto per la validazione` : 'Supporta file binari PKCS#12 (.pfx / .p12)'}
                      </div>
                    </label>
                  </div>
                </div>

                {/* 2. Password del PFX */}
                <div className="space-y-1.5">
                  <label className="text-slate-300 font-bold flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-amber-400" />
                    2. Password di Protezione del File .PFX *
                  </label>
                  <div className="relative">
                    <input
                      type={showPfxPassword ? 'text' : 'password'}
                      required
                      placeholder="Inserisci la password definita durante l'export OpenSSL..."
                      value={pfxPassword}
                      onChange={e => setPfxPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-950 border border-slate-800 focus:border-amber-500 focus:outline-none text-slate-100 placeholder:text-slate-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPfxPassword(!showPfxPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                    >
                      {showPfxPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Questa password viene utilizzata dal server Google esclusivamente per sbloccare la chiave in memoria e stabilire l'handshake mTLS.
                  </p>
                </div>

                {/* 3. Pulsante di Sblocco e Installazione */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={!pfxFile || isUploadingPfx}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-600 via-amber-500 to-cyan-600 hover:from-amber-500 hover:to-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                  >
                    {isUploadingPfx ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Decifratura e verifica in corso sui server Google...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Verifica Password & Installa Bundle sul Server</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Pannello Informativo & Guida ai Percorsi */}
            <div className="lg:col-span-5 space-y-4 text-xs">
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-3">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-purple-400" />
                  Mappa Percorsi sul Server Google Cloud
                </h4>
                <div className="space-y-2 text-slate-300 leading-relaxed text-[11px]">
                  <p>
                    Quando carichi il file dal form qui a fianco, il server effettua automaticamente:
                  </p>
                  <ul className="space-y-1.5 pl-2 list-disc list-inside text-slate-400">
                    <li><strong className="text-slate-200">Verifica decifratura:</strong> convalida che la password corrisponda al blocco PKCS#12.</li>
                    <li><strong className="text-slate-200">Archiviazione protetta:</strong> salva il file in <code className="text-amber-300">/certs/client_active.pfx</code> con permessi POSIX <code className="text-cyan-300">0600</code>.</li>
                    <li><strong className="text-slate-200">Inizializzazione TLS 1.3:</strong> configura l'agente di rete HTTPS in <code className="text-slate-200">server/mtlsClient.ts</code> per la connessione al tuo IP locale.</li>
                  </ul>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-3">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <Key className="w-4 h-4 text-cyan-400" />
                  Alternativa da Riga di Comando (OpenSSL PEM)
                </h4>
                <div className="text-[11px] text-slate-400 space-y-2 leading-relaxed">
                  <p>
                    Se preferisci estrarre manualmente i file in formato testo PEM dal tuo terminale:
                  </p>
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[10px] text-emerald-400 overflow-x-auto select-all">
                    # 1. Estrai il certificato pubblico:<br />
                    openssl pkcs12 -in certificato.pfx -clcerts -nokeys -out programma_google.crt<br /><br />
                    # 2. Estrai la chiave privata decifrata:<br />
                    openssl pkcs12 -in certificato.pfx -nocerts -nodes -out chiave_privata.key
                  </div>
                  <p className="text-slate-500 text-[10px]">
                    Puoi incollare il contenuto di <code className="text-slate-300">chiave_privata.key</code> direttamente nella variabile segreta <code className="text-amber-300">MTLS_PRIVATE_KEY</code>.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* SEZIONE COLLAUDO: RICEVITORE E SIMULATORE TELEMETRIA SM.I.LE80 (E80 GROUP) */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <Radio className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    Ricevitore Live Telemetria Macchinario E80 (SM.I.LE80)
                    <span className="px-2.5 py-0.5 text-xs rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      IN ASCOLTO SU /api/telemetry/push
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Invia dati dal tuo computer locale verso questo server: l'applicazione li elabora e li proietta a schermo in tempo reale.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300">
                  Pacchetti Ricevuti: <strong className="text-cyan-400">{telemetryHistory.length}</strong>
                </div>
              </div>
            </div>

            {simTelemetrySuccess && (
              <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/40 text-emerald-300 text-xs font-mono flex items-center justify-between">
                <span>{simTelemetrySuccess}</span>
                <button
                  type="button"
                  onClick={() => setSimTelemetrySuccess(null)}
                  className="text-slate-500 hover:text-slate-300 text-xs ml-2 cursor-pointer"
                >
                  Chiudi
                </button>
              </div>
            )}

            {/* Banner Spiegazione Cookie Check & Soluzione Immediata */}
            <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/40 text-xs font-mono space-y-2">
              <div className="flex items-center gap-2 text-amber-300 font-bold">
                <HelpCircle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Perché compare l'errore "Cookie check - Action required to load your app" dal terminale del PC?</span>
              </div>
              <p className="text-slate-300 leading-relaxed text-[11px]">
                L'applicazione è protetta dal proxy di sicurezza perimetrale di <strong>Google Cloud (Identity-Aware Proxy)</strong>. 
                Quando lanci un comando <code className="text-amber-300">curl</code> o <code className="text-amber-300">PowerShell</code> anonimo dal prompt del tuo PC, la richiesta non contiene i cookie di autenticazione Google del browser e viene intercettata dal firewall prima ancora di raggiungere il server di JOKER 80.
              </p>
              <div className="p-3 rounded-lg bg-slate-950/80 border border-amber-500/20 text-[11px] space-y-1 text-slate-300">
                <strong className="text-emerald-400 block mb-1">💡 2 Modi Immediati per Trasmettere Dati dal tuo Computer:</strong>
                <div>
                  <strong>Modo A (Dal prompt comandi del tuo PC):</strong> Nel browser premi <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">F12</kbd> &rarr; vai su <strong>Rete (Network)</strong> &rarr; clicca il pulsante <em>"Bema Silkworm"</em> qui sotto &rarr; fai tasto destro sulla riga <code className="text-cyan-300">push</code> &rarr; <em>Copia</em> &rarr; <strong>Copia come cURL (bash o PowerShell)</strong>. Incollalo nel terminale del tuo PC: conterrà il cookie di sessione autorizzato e passerà all'istante con HTTP 200 verde!
                </div>
                <div className="mt-1">
                  <strong>Modo B (Simulatore Streaming Marcia Verde / Editor JSON):</strong> Usa i controlli qui sotto nel browser (già autenticato): puoi avviare lo streaming continuo automatico della macchina in marcia verde o incollare il tuo file JSON personalizzato!
                </div>
              </div>
            </div>

            {/* Simulatore Streaming Continuo Marcia Verde */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    Simulatore PLC Smile 80 in Marcia Verde Continua
                  </span>
                  {isStreamingActive && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      STREAMING ATTIVO (Ciclo #{streamingCycle})
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  Simula la trasmissione ciclica in tempo reale del PLC BEMA Silkworm e delle navette LGV al server mTLS (1 pacchetto ogni 2.2s).
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsStreamingActive(!isStreamingActive)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-lg shrink-0 ${
                  isStreamingActive
                    ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/30'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/30'
                }`}
              >
                {isStreamingActive ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Ferma Streaming Marcia Verde</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Avvia Streaming Marcia Verde (PLC Live)</span>
                  </>
                )}
              </button>
            </div>

            {/* Griglia Opzioni di Invio Dati */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Colonna Sinistra: Editor JSON Personalizzato */}
              <div className="lg:col-span-6 p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <FileCode className="w-4 h-4 text-cyan-400" />
                    Inietta Telemetria JSON Personalizzata
                  </span>
                  <button
                    type="button"
                    disabled={isSendingCustom}
                    onClick={handleSendCustomPayload}
                    className="px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSendingCustom ? 'Invio in corso...' : 'Invia Dati nel Tunnel'}</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-400">
                  Modifica i parametri o incolla il payload JSON della tua macchina locale:
                </p>

                <textarea
                  value={customJsonPayload}
                  onChange={(e) => setCustomJsonPayload(e.target.value)}
                  rows={9}
                  className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-cyan-300 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              {/* Colonna Destra: Iniezione Rapida 1-Click e Copia Comando */}
              <div className="lg:col-span-6 p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-400" />
                    Preset Immediati 1-Click (Simulazione Singolo Pacchetto)
                  </span>
                </div>

                <p className="text-xs text-slate-400">
                  Spara un singolo pacchetto per testare l'elaborazione del server e l'aggiornamento del log:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={isSendingSimTelemetry}
                    onClick={() => handleSendSimulatedPacket('bema')}
                    className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/30 text-left transition-all cursor-pointer group"
                  >
                    <div className="text-[11px] font-bold text-cyan-300 group-hover:text-cyan-200">
                      Bema Silkworm
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      34.2 RPM • 82 p/h • Marcia Verde
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isSendingSimTelemetry}
                    onClick={() => handleSendSimulatedPacket('lgv')}
                    className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-purple-500/30 text-left transition-all cursor-pointer group"
                  >
                    <div className="text-[11px] font-bold text-purple-300 group-hover:text-purple-200">
                      Flotta LGV & Baia
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      LGV-02 • 1.65 m/s • Baia 2
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isSendingSimTelemetry}
                    onClick={() => handleSendSimulatedPacket('allarme')}
                    className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-rose-500/30 text-left transition-all cursor-pointer group"
                  >
                    <div className="text-[11px] font-bold text-rose-300 group-hover:text-rose-200">
                      Allarme Critico
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Rottura Film • 68.4°C
                    </div>
                  </button>
                </div>

                <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 text-[10px] text-slate-400 space-y-1.5">
                  <div className="flex items-center justify-between text-slate-300 font-bold">
                    <span>Comando cURL per Terminale Locale:</span>
                    <button
                      type="button"
                      onClick={() => {
                        const curlCmd = `curl -X POST "${window.location.origin}/api/telemetry/push" -H "Content-Type: application/json" -d "{\\"macchinarioId\\":\\"bema-silkworm-01\\",\\"nome\\":\\"Fasciatore Robotico BEMA Silkworm\\",\\"tipo\\":\\"BEMA_FASCIATORE\\",\\"stato\\":\\"IN_MARCIA\\",\\"parametri\\":{\\"velocitaRotazioneRpm\\":34.2,\\"temperaturaInverterC\\":51.6,\\"palletOra\\":82},\\"lgv\\":{\\"id\\":\\"LGV-04\\",\\"batteriaSoC\\":88,\\"velocitaMs\\":1.75}}"`;
                        navigator.clipboard.writeText(curlCmd);
                        setCopiedCurl(true);
                        setTimeout(() => setCopiedCurl(false), 2000);
                      }}
                      className="text-cyan-300 hover:text-cyan-200 font-mono text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedCurl ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedCurl ? 'Copiato!' : 'Copia'}</span>
                    </button>
                  </div>
                  <div className="font-mono text-[9px] text-slate-500 overflow-x-auto whitespace-nowrap">
                    curl -X POST "{typeof window !== 'undefined' ? window.location.origin : ''}/api/telemetry/push" ...
                  </div>
                  <p className="text-[10px] text-amber-400/90">
                    * Ricorda: dal prompt del PC aggiungi l'header del cookie copiato da DevTools (F12) per superare il check perimetrale di Google.
                  </p>
                </div>
              </div>
            </div>

            {/* Kit Script M2M per PC Industriale di Stabilimento */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-emerald-400" />
                    Kit Automazione M2M per PC / IPC di Fabbrica (Headless / Senza Browser)
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Script pronti all'uso per inviare ciclicamente la telemetria PLC da nodi non presidiati (Beckhoff, Siemens, Ubuntu OT, Windows IPC).
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href="/api/daemon/download/python"
                    download="smile80_daemon.py"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Scarica smile80_daemon.py</span>
                  </a>
                  <a
                    href={`/api/daemon/download/windows-bat?origin=${encodeURIComponent(typeof window !== 'undefined' ? window.location.origin : '')}&gatewayKey=${encodeURIComponent(activeTenant?.wmsApiKey || `JOKER80-NIS2-${(activeTenant?.id || 'PEDRIGNANO').toUpperCase()}-GW-2026`)}&plantName=${encodeURIComponent(activeTenant?.nome || 'Stabilimento')}&plantId=${encodeURIComponent(activeTenant?.id || 'plant')}`}
                    download="start_daemon_windows.bat"
                    className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Scarica start_daemon_windows.bat</span>
                  </a>
                  <a
                    href="/send_telemetry_m2m.sh"
                    download="send_telemetry_m2m.sh"
                    className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Scarica send_telemetry_m2m.sh</span>
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] font-mono">
                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-slate-500 text-[10px] block">Chiave Gateway M2M</span>
                  <code className="text-cyan-300 text-xs break-all">
                    X-Industrial-Gateway-Key: {activeTenant?.wmsApiKey || `JOKER80-NIS2-${(activeTenant?.id || 'PEDRIGNANO').toUpperCase()}-GW-2026`}
                  </code>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-slate-500 text-[10px] block">Modalità Produzione mTLS (Opzione 2)</span>
                  <code className="text-emerald-300 text-xs">--cert-type P12 --cert client.pfx:PASS</code>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-slate-500 text-[10px] block">Collaudo Cloud (Opzione 1)</span>
                  <code className="text-amber-300 text-xs">Authorization: Bearer $(gcloud auth token)</code>
                </div>
              </div>
            </div>

            {/* Tabella Live dei Pacchetti Ricevuti */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400 font-bold px-1">
                <span>Feed Live degli Ultimi Pacchetti Ricevuti ({telemetryHistory.length})</span>
                <span className="text-[10px] text-slate-500 font-mono">Aggiornamento automatico ogni 2.5s</span>
              </div>

              {telemetryHistory.length === 0 ? (
                <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
                  <Activity className="w-8 h-8 text-slate-600 mx-auto animate-pulse" />
                  <div className="text-xs font-bold text-slate-300 font-mono">Nessun pacchetto ancora ricevuto</div>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Lancia il comando cURL dal tuo computer o clicca su uno dei tre pulsanti sopra per inviare il primo test.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {telemetryHistory.map((pkt, pIdx) => {
                    const isAlarm = pkt.stato === 'ALLARME' || pkt.parametri?.allarmeAttivo;
                    return (
                      <div
                        key={`${pkt.id}-${pIdx}`}
                        className={`p-3.5 rounded-xl border text-xs font-mono transition-all ${
                          isAlarm
                            ? 'bg-rose-950/20 border-rose-500/40 text-rose-200'
                            : 'bg-slate-950 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/60 pb-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${isAlarm ? 'bg-rose-500 animate-ping' : 'bg-emerald-400'}`} />
                            <strong className="text-white">{pkt.nomeMacchinario || 'Macchinario E80'}</strong>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isAlarm ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            }`}>
                              {pkt.packetType || pkt.stato || 'ONLINE'}
                            </span>
                            {pkt.signatureVerified && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                ✓ HMAC Verificata
                              </span>
                            )}
                            {pkt.isPhysicalPC ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                💻 PC FISICO
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-300 border border-blue-500/30">
                                🧪 SIMULAZIONE
                              </span>
                            )}
                          </div>

                          <div className="text-[11px] text-slate-500 flex items-center gap-2">
                            <span>Sorgente IP: <code className="text-cyan-400">{pkt.clientIp}</code></span>
                            <span>•</span>
                            <span>{new Date(pkt.receivedAt).toLocaleTimeString()}</span>
                          </div>
                        </div>

                        <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                          {pkt.parametri?.velocitaRotazioneRpm !== undefined && (
                            <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                              <span className="text-slate-500 text-[10px] block">Velocità Rpm:</span>
                              <strong className="text-cyan-300">{pkt.parametri.velocitaRotazioneRpm} RPM</strong>
                            </div>
                          )}

                          {pkt.parametri?.temperaturaInverterC !== undefined && (
                            <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                              <span className="text-slate-500 text-[10px] block">Temp. Inverter:</span>
                              <strong className={pkt.parametri.temperaturaInverterC > 60 ? 'text-rose-400' : 'text-emerald-300'}>
                                {pkt.parametri.temperaturaInverterC} °C
                              </strong>
                            </div>
                          )}

                          {pkt.parametri?.palletOra !== undefined && (
                            <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                              <span className="text-slate-500 text-[10px] block">Produzione:</span>
                              <strong className="text-amber-300">{pkt.parametri.palletOra} pallet/h</strong>
                            </div>
                          )}

                          {pkt.lgv && (
                            <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                              <span className="text-slate-500 text-[10px] block">Navetta {pkt.lgv.id}:</span>
                              <strong className="text-purple-300">{pkt.lgv.batteriaSoC}% SoC ({pkt.lgv.velocitaMs || 0} m/s)</strong>
                            </div>
                          )}
                        </div>

                        {pkt.parametri?.allarmeAttivo && (
                          <div className="mt-2 p-2 rounded bg-rose-950/40 border border-rose-500/30 text-rose-300 text-[11px] flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            <span>Allarme Rilevato: <strong>{pkt.parametri.allarmeAttivo}</strong></span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: FREQUENZA TELEMETRIA & DEMONI MULTI-PIATTAFORMA (LINUX, MAC, WINDOWS, DOCKER) */}
      {activeTab === 'daemon_frequency' && (
        <DaemonFrequencyPanel
          activeTenant={activeTenant}
          currentUser={currentUser}
          telemetryHistory={telemetryHistory}
          availableTenants={isResponsabile ? scopedTenants : tenants}
          onSelectTenant={onSelectTenant}
          onRefreshTelemetry={() => {
            fetch('/api/telemetry/latest')
              .then(r => r.json())
              .then(d => {
                if (d?.recentPackets) setTelemetryHistory(d.recentPackets);
              })
              .catch(() => {});
          }}
        />
      )}

      {/* MODAL GESTIONE OPERATORI DELLO STABILIMENTO SELEZIONATO */}
      {plantForOperatorsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-cyan-500/50 rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-3 gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-600/20 text-cyan-400 border border-cyan-500/40 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold font-mono text-white flex items-center gap-2">
                    Operatori dello Stabilimento: {plantForOperatorsModal.nome}
                    <span className="px-2 py-0.5 text-xs rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                      #{plantForOperatorsModal.numeroStabilimento}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Società: <span className="text-slate-200">{plantForOperatorsModal.azienda}</span> | Sito: <span className="text-slate-200">{plantForOperatorsModal.sito}</span> | GW: <code className="text-cyan-400">{plantForOperatorsModal.endpoint}</code>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPlantForOperatorsModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Operatori Assegnati a Questo Stabilimento */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-300">
                <span className="flex items-center gap-1.5 text-cyan-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Operatori Attualmente Abilitati ({(plantForOperatorsModal.operatoriAssegnati || []).length}):
                </span>
                <span className="text-[11px] text-slate-500 font-normal">
                  Gli operatori abilitati possono effettuare il login in questo stabilimento
                </span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {(plantForOperatorsModal.operatoriAssegnati || []).length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-center text-xs font-mono text-slate-500">
                    Nessun operatore ancora assegnato a questo stabilimento. Aggiungine uno qui sotto.
                  </div>
                ) : (
                  (plantForOperatorsModal.operatoriAssegnati || []).map((opUsernameOrId) => {
                    const op = users.find(u => u.username === opUsernameOrId || u.id === opUsernameOrId);
                    return (
                      <div
                        key={opUsernameOrId}
                        className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3 text-xs font-mono"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-cyan-950 text-cyan-300 border border-cyan-800 flex items-center justify-center font-bold text-[11px]">
                            {(op?.nomeCompleto || opUsernameOrId).substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-white font-bold">{op?.nomeCompleto || opUsernameOrId}</div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-2">
                              <span>Username: <code className="text-cyan-400">@{op?.username || opUsernameOrId}</code></span>
                              {op?.lineaAssegnata && (
                                <>
                                  <span>•</span>
                                  <span>{op.lineaAssegnata}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleOperatorForTenant(plantForOperatorsModal, op?.username || opUsernameOrId)}
                          className="px-2.5 py-1 rounded-lg text-rose-300 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-[11px] font-mono transition-all cursor-pointer"
                        >
                          Disabilita
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Assegna Altri Operatori Esistenti */}
            {(() => {
              const currentOps = plantForOperatorsModal.operatoriAssegnati || [];
              const targetCompany = plantForOperatorsModal.azienda || userAzienda;
              const availableOtherOps = users.filter(u => {
                if (u.ruolo === 'Amministratore') return false;
                if (currentOps.includes(u.username) || currentOps.includes(u.id)) return false;
                return isUserInCompany(u, targetCompany);
              });
              if (availableOtherOps.length === 0) return null;

              return (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <span className="text-xs font-mono font-bold text-slate-400 flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-emerald-400" />
                    Assegna Altri Operatori Registrati ({availableOtherOps.length}):
                  </span>
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                    {availableOtherOps.map(op => (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => handleToggleOperatorForTenant(plantForOperatorsModal, op.username)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 text-slate-300 hover:text-white text-xs font-mono flex items-center gap-2 transition-all cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-emerald-400" />
                        <span>{op.nomeCompleto} (@{op.username})</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Creazione Rapida Operatore per Questo Stabilimento */}
            <div className="p-4 rounded-xl bg-slate-950/90 border border-cyan-500/30 space-y-3 pt-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" />
                  Crea Nuovo Operatore per {plantForOperatorsModal.nome}
                </span>
                <span className="text-[10px] text-slate-500">Credenziali immediate</span>
              </div>

              {quickOpFeedback && (
                <div className="p-2 rounded-lg bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-mono">
                  {quickOpFeedback}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Nome e Cognome</label>
                  <input
                    type="text"
                    placeholder="es. Mario Rossi"
                    value={quickOpNome}
                    onChange={e => setQuickOpNome(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Username Login</label>
                  <input
                    type="text"
                    placeholder="es. mario.rossi"
                    value={quickOpUsername}
                    onChange={e => setQuickOpUsername(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Password</label>
                  <input
                    type="text"
                    placeholder="Password di linea"
                    value={quickOpPassword}
                    onChange={e => setQuickOpPassword(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Linea / Postazione</label>
                  <input
                    type="text"
                    placeholder={`Linea 1 - ${plantForOperatorsModal.nome}`}
                    value={quickOpLinea}
                    onChange={e => setQuickOpLinea(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCreateQuickOperatorForPlant(plantForOperatorsModal)}
                disabled={!quickOpNome.trim() || !quickOpUsername.trim() || !quickOpPassword.trim()}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-mono text-xs font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-md"
              >
                + Salva & Abilita Operatore su {plantForOperatorsModal.nome}
              </button>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between border-t border-slate-800 pt-3 gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setNewOpTenantId(plantForOperatorsModal.id);
                  setOperatorFilterTenant(plantForOperatorsModal.id);
                  setActiveTab('operators');
                  setPlantForOperatorsModal(null);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
              >
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                <span>Apri Gestione Globale Operatori</span>
              </button>

              <button
                type="button"
                onClick={() => setPlantForOperatorsModal(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 hover:text-white text-slate-300 text-xs font-mono transition-colors cursor-pointer"
              >
                Chiudi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODALE DI CONFIGURAZIONE ABILITAZIONI OPERATORE (Azienda, Sedi, Macchine)  */}
      {/* ========================================================================= */}
      {editingPermissionsUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-slate-900 border border-cyan-500/50 rounded-2xl shadow-2xl p-5 sm:p-6 space-y-4 font-mono text-xs animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    Configura Abilitazioni Operatore: {editingPermissionsUser.nomeCompleto}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Definisci l'azienda, lo stabilimento di lavoro e i singoli macchinari/nodi a cui l'operatore può accedere.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingPermissionsUser(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              {/* 0. Ruolo Utente */}
              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>Ruolo Profilo</span>
                </label>
                <select
                  value={permRuolo}
                  onChange={e => setPermRuolo(e.target.value as UserRole)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="Operatore di Linea">Operatore di Linea (Operazioni specifiche di macchina)</option>
                  <option value="Responsabile di Stabilimento">Responsabile di Stabilimento (Supervisione nodi & selezione stabilimenti)</option>
                </select>
              </div>

              {/* 1. Azienda / Società */}
              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-purple-400" />
                  <span>Azienda / Società di Appartenenza</span>
                </label>
                <select
                  value={permAzienda}
                  disabled={isResponsabile}
                  onChange={e => {
                    const newAz = e.target.value;
                    setPermAzienda(newAz);
                    // Select first plant of that company
                    const firstOfCo = (isResponsabile ? scopedTenants : tenants).find(t => (t.azienda || '').toLowerCase() === newAz.toLowerCase());
                    if (firstOfCo) {
                      setPermTenantId(firstOfCo.id);
                      setPermAllowedTenantIds([firstOfCo.id]);
                    }
                  }}
                  className={`w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-purple-500 cursor-pointer ${
                    isResponsabile ? 'opacity-85 bg-slate-900/90 cursor-not-allowed border-amber-500/30' : ''
                  }`}
                >
                  {(isResponsabile ? [userAzienda] : Array.from(new Set(tenants.map(t => t.azienda).filter(Boolean)))).map(az => (
                    <option key={az} value={az}>{az}</option>
                  ))}
                </select>
              </div>

              {/* 2. Stabilimento Primario Assegnato */}
              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold flex items-center gap-1.5">
                  <Factory className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Stabilimento di Lavoro Primario</span>
                </label>
                <select
                  value={permTenantId}
                  onChange={e => {
                    setPermTenantId(e.target.value);
                    if (!permAllowedTenantIds.includes(e.target.value)) {
                      setPermAllowedTenantIds(prev => [...prev, e.target.value]);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  {(isResponsabile ? scopedTenants : tenants).map(t => (
                    <option key={t.id} value={t.id}>{t.nome} ({t.azienda || 'Azienda'})</option>
                  ))}
                </select>
              </div>

              {/* 2b. Stabilimenti Abilitati della Stessa Società (Multi-Sito per Responsabile e Operatore) */}
              <div className="space-y-2 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <label className="text-slate-300 font-bold flex items-center gap-1.5 text-xs">
                  <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Stabilimenti della stessa Società abilitati ({permAllowedTenantIds.length}):</span>
                </label>
                <p className="text-[10px] text-slate-400">
                  L'utente vedrà in alto lo stabilimento attivo e potrà selezionare tra questi stabilimenti appartenenti alla società <strong>{permAzienda}</strong>.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {(isResponsabile ? scopedTenants : tenants)
                    .filter(t => !permAzienda || (t.azienda || '').toLowerCase() === permAzienda.toLowerCase())
                    .map(t => {
                      const isAllowed = permAllowedTenantIds.includes(t.id) || t.id === permTenantId;
                      return (
                        <label
                          key={t.id}
                          className={`p-2 rounded-lg border flex items-center gap-2 cursor-pointer text-xs ${
                            isAllowed 
                              ? 'bg-cyan-950/40 border-cyan-500/50 text-white' 
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isAllowed}
                            disabled={t.id === permTenantId}
                            onChange={e => {
                              if (e.target.checked) {
                                setPermAllowedTenantIds(prev => [...prev, t.id]);
                              } else {
                                setPermAllowedTenantIds(prev => prev.filter(id => id !== t.id));
                              }
                            }}
                            className="rounded text-cyan-500 focus:ring-0 cursor-pointer"
                          />
                          <div className="min-w-0">
                            <span className="font-bold block truncate">{t.nome}</span>
                            <span className="text-[10px] text-slate-400 block truncate">{t.sito}</span>
                          </div>
                        </label>
                      );
                    })}
                </div>
              </div>

              {/* 3. Singoli Macchinari e Nodi di Impianto Abilitati */}
              <div className="space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="text-slate-300 font-bold flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Singoli Macchinari & Nodi Abilitati ({permAllowedMachines.length}/{PLANT_MACHINERY_NODES.length})</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPermAllowedMachines(PLANT_MACHINERY_NODES.map(m => m.key))}
                      className="text-[10px] text-cyan-400 hover:underline cursor-pointer"
                    >
                      Seleziona Tutti
                    </button>
                    <span className="text-slate-600">|</span>
                    <button
                      type="button"
                      onClick={() => setPermAllowedMachines([])}
                      className="text-[10px] text-slate-400 hover:underline cursor-pointer"
                    >
                      Deseleziona
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  L'operatore vedrà nel Catalogo <strong>esclusivamente i calcoli relativi ai nodi selezionati</strong>. I risultati diagnostici saranno precalcolati in tempo reale dai dati del gateway.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                  {PLANT_MACHINERY_NODES.map(node => {
                    const isChecked = permAllowedMachines.includes(node.key);
                    return (
                      <label
                        key={node.key}
                        className={`p-2.5 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-cyan-950/40 border-cyan-500/50 text-white shadow-xs'
                            : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={e => {
                            if (e.target.checked) {
                              setPermAllowedMachines(prev => [...prev, node.key]);
                            } else {
                              setPermAllowedMachines(prev => prev.filter(k => k !== node.key));
                            }
                          }}
                          className="mt-0.5 rounded text-cyan-500 focus:ring-0 cursor-pointer"
                        />
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-bold text-xs block text-slate-100 truncate">
                            {node.label.split('(')[0].trim()}
                          </span>
                          <span className="text-[10px] text-slate-400 block leading-tight">
                            {node.desc}
                          </span>
                          <span className="text-[9px] text-cyan-400 block font-bold">
                            Calcoli associati: {node.calcIds.map(id => `[${id}]`).join(', ')}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-3 flex items-center justify-between gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setEditingPermissionsUser(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                Annulla
              </button>

              <div className="flex items-center gap-2">
                {onSwitchToOperator && (!isResponsabile || isUserInCompany(editingPermissionsUser, userAzienda)) && (
                  <button
                    type="button"
                    onClick={() => {
                      const finalAzienda = isResponsabile ? userAzienda : permAzienda;
                      const finalAllowedTenants = isResponsabile
                        ? permAllowedTenantIds.filter(tid => scopedTenants.some(st => st.id === tid))
                        : permAllowedTenantIds;
                      const finalPrimaryTenant = isResponsabile && !scopedTenants.some(st => st.id === permTenantId)
                        ? (scopedTenants[0]?.id || permTenantId)
                        : permTenantId;

                      handleSavePermissions();
                      const updated: UserAccount = {
                        ...editingPermissionsUser,
                        ruolo: permRuolo,
                        azienda: finalAzienda,
                        tenantId: finalPrimaryTenant,
                        allowedTenantIds: finalAllowedTenants.length > 0 ? finalAllowedTenants : [finalPrimaryTenant],
                        allowedMachineIds: permAllowedMachines
                      };
                      onSwitchToOperator(updated);
                    }}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Salva e Accedi Subito</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSavePermissions}
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-cyan-600/30"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Salva Abilitazioni</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODALE: SELEZIONE GUIDATA A 4 STEP MACCHINARIO / NODO (ENCICLOPEDIA G1-G4) */}
      {/* ========================================================================= */}
      <GuidedMachinerySelectorModal
        isOpen={isAddMachineModalOpen}
        onClose={() => setIsAddMachineModalOpen(false)}
        targetMode={addMachineTarget}
        activePlantLabel={addMachineTarget === 'form' ? (plantNome || 'Nuovo Stabilimento') : activeTenant.nome}
        activeCompanyName={addMachineTarget === 'form' ? plantAzienda : activeTenant.azienda}
        activeTenantId={activeTenant.id}
        companyPlants={(() => {
          const targetCompany = (addMachineTarget === 'form' ? plantAzienda : activeTenant.azienda || '').toLowerCase().trim();
          const pool = isResponsabile ? scopedTenants : tenants;
          const matching = pool.filter(t => (t.azienda || '').toLowerCase().trim() === targetCompany);
          return matching.length > 0 ? matching : [activeTenant];
        })()}
        onConfirmAdd={handleConfirmGuidedMachine}
      />

      {/* Modal di Conferma Sicuro (Sostituto di window.confirm per compatibilità iFrame) */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-slate-900 border border-rose-500/50 rounded-2xl shadow-2xl p-5 space-y-4 font-mono">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-bold text-white">{confirmDialog.title}</h3>
                <p className="text-xs text-slate-300 font-sans leading-relaxed">{confirmDialog.message}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  fn();
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                {confirmDialog.confirmLabel || 'Conferma'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
