import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { QuantumCatalog } from './components/QuantumCatalog';
import { NotificationsView } from './components/NotificationsView';
import { CompanyPlantSelectorModal } from './components/CompanyPlantSelectorModal';
import { CircuitVisualizerModal } from './components/CircuitVisualizerModal';
import { PreAccessGate } from './components/PreAccessGate';
import { AdminControlPanel } from './components/AdminControlPanel';
import { PlantCsvUploadModal } from './components/PlantCsvUploadModal';
import { QuantumPythonCodeModal } from './components/QuantumPythonCodeModal';
import { TrialDisclaimerModal } from './components/TrialDisclaimerModal';
import { FactoryTenant, QuantumCalculationMeta, UserAccount } from './types/quantum';
import { AuthStorage } from './services/authStorage';
import { PlantTelemetryScanner, AutoScanSummary } from './services/plantTelemetryScanner';
import { PlantTelemetryHistoryService, TelemetryDataSource } from './services/plantTelemetryHistory';
import { auth, isAuthorizedGoogleEmail, signOutFirebase } from './firebase';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  clearPlantOverrideInSql,
  fetchPlantOverrideFromSql,
  fetchTelemetryRecordsFromSql,
  pruneOldTelemetryInSql,
  syncPlantOverrideToSql,
  syncUserProfileToSql,
} from './services/cloudSqlSyncService';
import {
  countActiveMachineAlerts,
  extractMachineAlertsFromDaemonPacket,
  upsertMachineAlerts,
} from './services/machineAlertStore';
import { LayoutGrid, Bell, Sliders } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => AuthStorage.getCurrentUser());
  const [tenants, setTenants] = useState<FactoryTenant[]>(() => AuthStorage.getTenants());
  const [activeTenant, setActiveTenant] = useState<FactoryTenant>(() => {
    const all = AuthStorage.getTenants();
    const storedUser = AuthStorage.getCurrentUser();
    if (storedUser?.tenantId) {
      const found = all.find(t => t.id === storedUser.tenantId);
      if (found) return found;
    }
    return all[0];
  });

  const [activeView, setActiveView] = useState<'catalog' | 'notifications' | 'admin'>('catalog');
  const [machineAlertsCount, setMachineAlertsCount] = useState<number>(() =>
    countActiveMachineAlerts(activeTenant.id)
  );
  const [isPreAccessGranted, setIsPreAccessGranted] = useState<boolean>(() => {
    try {
      return (
        sessionStorage.getItem('joker80_preaccess_unlocked') === 'true' &&
        sessionStorage.getItem('joker80_legal_accepted') === 'true'
      );
    } catch {
      return false;
    }
  });
  const [isTrialAccepted, setIsTrialAccepted] = useState<boolean>(() => {
    try {
      const user = AuthStorage.getCurrentUser();
      if (!user) return false;
      if (user.ruolo === 'Amministratore') return true;
      return (
        localStorage.getItem(`joker80_trial_accepted_${user.id}`) === 'true' ||
        sessionStorage.getItem(`joker80_trial_accepted_${user.id}`) === 'true'
      );
    } catch {
      return false;
    }
  });
  const [isCompanyPlantSelectorOpen, setIsCompanyPlantSelectorOpen] = useState<boolean>(false);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState<boolean>(false);
  const [importedCsvInputs, setImportedCsvInputs] = useState<Record<string, any>>({});

  // Automatic plant telemetry scan state
  const activeTenantIdRef = React.useRef<string>(activeTenant?.id);
  activeTenantIdRef.current = activeTenant?.id;

  const [scanSummary, setScanSummary] = useState<AutoScanSummary | null>(() => {
    return PlantTelemetryScanner.getStoredSummary(activeTenant?.id);
  });
  const [isScanning, setIsScanning] = useState<boolean>(false);

  // Circuit modal state
  const [selectedCircuitCalc, setSelectedCircuitCalc] = useState<QuantumCalculationMeta | null>(null);
  const [selectedCircuitState, setSelectedCircuitState] = useState<string | undefined>(undefined);
  const [selectedPythonCalc, setSelectedPythonCalc] = useState<QuantumCalculationMeta | null>(null);

  const [targetInspectCalcId, setTargetInspectCalcId] = useState<number | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isFirebaseAuthReady, setIsFirebaseAuthReady] = useState<boolean>(false);
  const hasPrunedRetentionRef = useRef<boolean>(false);

  // Track Firebase Auth readiness state (restricted to authorized Google admin account)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, user => {
      if (user && (!user.emailVerified || !isAuthorizedGoogleEmail(user.email))) {
        void signOutFirebase().catch(() => {});
        setFirebaseUser(null);
        setIsFirebaseAuthReady(true);
        return;
      }
      setFirebaseUser(user);
      setIsFirebaseAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Attach Cloud SQL synchronization when Firebase Auth is ready and verified
  useEffect(() => {
    if (
      !isFirebaseAuthReady ||
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      !isAuthorizedGoogleEmail(firebaseUser.email)
    ) {
      return;
    }
    syncUserProfileToSql(firebaseUser, activeTenant.id, activeTenant.azienda || 'Azienda').catch(() => {});
    PlantTelemetryHistoryService.syncFromServer().catch(() => {});
    if (!hasPrunedRetentionRef.current) {
      hasPrunedRetentionRef.current = true;
      pruneOldTelemetryInSql(366).catch(() => {});
    }

    // Hydrate saved plant overrides from Cloud SQL if local browser storage has none (e.g. new browser/device)
    let hasLocalOverride = false;
    try {
      hasLocalOverride = Boolean(localStorage.getItem(`joker_custom_telemetry_${activeTenant.id}`));
    } catch {}
    if (!hasLocalOverride) {
      fetchPlantOverrideFromSql(activeTenant.id)
        .then(async cloudOverride => {
          if (!cloudOverride || activeTenantIdRef.current !== activeTenant.id) return;
          try {
            localStorage.setItem(
              `joker_custom_telemetry_${activeTenant.id}`,
              JSON.stringify(cloudOverride.inputsMap)
            );
            if (cloudOverride.machineOverrides && Object.keys(cloudOverride.machineOverrides).length > 0) {
              localStorage.setItem(
                `joker_machine_telemetry_${activeTenant.id}`,
                JSON.stringify(cloudOverride.machineOverrides)
              );
            }
            if (cloudOverride.fileNames.length > 0) {
              const restoredMeta = cloudOverride.fileNames.map(fn => ({
                fileName: fn,
                formatType: 'multi_node',
                rowCount: 0,
                paramCount: Object.keys(cloudOverride.inputsMap).length,
                paramKeys: Object.keys(cloudOverride.inputsMap),
                uploadedAt: 'Sincronizzato dal Cloud',
                uploadedAtIso: new Date().toISOString(),
              }));
              localStorage.setItem(`joker_custom_telemetry_meta_${activeTenant.id}`, JSON.stringify(restoredMeta));
            }
            window.dispatchEvent(new CustomEvent('csv-telemetry-updated', { detail: { tenantId: activeTenant.id } }));
          } catch {}
          const summary = await PlantTelemetryScanner.scanPlantAndRun21Calculations(activeTenant, 'GATEWAY_AUTOSCAN');
          if (activeTenantIdRef.current === activeTenant.id) {
            setScanSummary(summary);
          }
        })
        .catch(() => {});
    }

    const syncDaemonAndSql = async () => {
      await PlantTelemetryHistoryService.syncFromServer().catch(() => {});
      try {
        const sqlRecords = await fetchTelemetryRecordsFromSql();
        if (sqlRecords.length > 0) {
          PlantTelemetryHistoryService.mergeRemoteRecords(sqlRecords);
        }
      } catch {}
      try {
        const res = await fetch(`/api/telemetry/latest?stabilimentoId=${encodeURIComponent(activeTenant.id)}`);
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const d = await res.json();
          const machineOv =
            d?.plantLatestMachineOverrides &&
            typeof d.plantLatestMachineOverrides === 'object' &&
            Object.keys(d.plantLatestMachineOverrides).length > 0
              ? d.plantLatestMachineOverrides
              : undefined;
          if (machineOv) {
            try {
              localStorage.setItem(
                `joker_machine_telemetry_${activeTenant.id}`,
                JSON.stringify(machineOv)
              );
            } catch {}
          }
          if ((d?.plantLatestDaemonInputs && Object.keys(d.plantLatestDaemonInputs).length > 0) || machineOv) {
            await syncPlantOverrideToSql(
              activeTenant.id,
              d.plantDataSourceLabel || 'Demone Locale PC',
              [],
              d.plantLatestDaemonInputs || {},
              machineOv
            );
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const interval = setInterval(() => {
      void syncDaemonAndSql();
    }, 20000);

    return () => {
      clearInterval(interval);
    };
  }, [isFirebaseAuthReady, firebaseUser, activeTenant.id, activeTenant.azienda]);

  // Function to execute the auto-upload of plant data and run all 27 quantum calculations
  const runAutoTelemetryScan = useCallback(async (tenant: FactoryTenant, source: TelemetryDataSource = 'DAEMON_PYTHON_MTLS') => {
    setIsScanning(true);
    try {
      const result = await PlantTelemetryScanner.scanPlantAndRun21Calculations(tenant, source);
      if (activeTenantIdRef.current === tenant.id) {
        setScanSummary(result);
      }
    } catch (e) {
      console.error('Error scanning plant telemetry', e);
    } finally {
      if (activeTenantIdRef.current === tenant.id) {
        setIsScanning(false);
      }
    }
  }, []);

  // Live listener & fast check for selective 5s daemon alerts across all auth modes
  const lastDaemonPacketEpochRef = useRef<number>(0);
  useEffect(() => {
    if (!currentUser || !activeTenant?.id) return;

    const checkLiveAlerts = async (forceScan = false) => {
      try {
        const res = await fetch(`/api/telemetry/latest?stabilimentoId=${encodeURIComponent(activeTenant.id)}`);
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) return;
        const d = await res.json();
        const epoch = Number(d?.plantLatestPacketEpoch || 0);
        const isNewPacket = epoch > 0 && epoch !== lastDaemonPacketEpochRef.current;
        if (isNewPacket || forceScan) {
          if (epoch > 0) lastDaemonPacketEpochRef.current = epoch;
          if (d?.plantLatestDaemonInputs && Object.keys(d.plantLatestDaemonInputs).length > 0) {
            try {
              localStorage.setItem(
                `joker_custom_telemetry_${activeTenant.id}`,
                JSON.stringify(d.plantLatestDaemonInputs)
              );
            } catch {}
          }
          const machOv =
            d?.plantLatestMachineOverrides && Object.keys(d.plantLatestMachineOverrides).length > 0
              ? d.plantLatestMachineOverrides
              : null;
          if (machOv) {
            try {
              localStorage.setItem(
                `joker_machine_telemetry_${activeTenant.id}`,
                JSON.stringify(machOv)
              );
            } catch {}
          }
          try {
            const incoming = extractMachineAlertsFromDaemonPacket(
              d?.plantLatestPacket,
              activeTenant,
              machOv
            );
            if (incoming.length > 0) {
              upsertMachineAlerts(activeTenant.id, incoming);
            }
          } catch {}
          await PlantTelemetryHistoryService.syncFromServer().catch(() => {});
          if (d?.plantLatestPacket?.packetType === 'ALERT_5S' || forceScan) {
            void runAutoTelemetryScan(activeTenant, 'DAEMON_PYTHON_MTLS');
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const handleAlertEvent = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail?.tenantId || detail.tenantId === activeTenant.id) {
        void checkLiveAlerts(true);
      }
    };

    const handleMachineAlertsUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail?.tenantId || detail.tenantId === activeTenant.id) {
        setMachineAlertsCount(countActiveMachineAlerts(activeTenant.id));
      }
    };

    setMachineAlertsCount(countActiveMachineAlerts(activeTenant.id));
    window.addEventListener('telemetry-alert-received', handleAlertEvent);
    window.addEventListener('machine-alerts-updated', handleMachineAlertsUpdated);
    const interval = setInterval(() => {
      void checkLiveAlerts(false);
    }, 5000);

    return () => {
      window.removeEventListener('telemetry-alert-received', handleAlertEvent);
      window.removeEventListener('machine-alerts-updated', handleMachineAlertsUpdated);
      clearInterval(interval);
    };
  }, [currentUser, activeTenant, runAutoTelemetryScan]);

  // Safe handler to select tenant, clear obsolete summaries immediately and trigger scan
  const handleSelectTenant = useCallback((tenant: FactoryTenant) => {
    activeTenantIdRef.current = tenant.id;
    setActiveTenant(tenant);
    setImportedCsvInputs({});
    setIsCompanyPlantSelectorOpen(false);
    const cached = PlantTelemetryScanner.getStoredSummary(tenant.id);
    if (cached && cached.stabilimentoId === tenant.id) {
      setScanSummary(cached);
    } else {
      setScanSummary(null);
    }
    runAutoTelemetryScan(tenant);
  }, [runAutoTelemetryScan]);

  // Trigger automatic download and 27 calculations when activeTenant changes
  useEffect(() => {
    // Immediately load cached summary for this specific tenant if available
    const cached = PlantTelemetryScanner.getStoredSummary(activeTenant.id);
    if (cached && cached.stabilimentoId === activeTenant.id) {
      setScanSummary(cached);
    } else {
      setScanSummary(null);
    }
    runAutoTelemetryScan(activeTenant);
  }, [activeTenant.id, runAutoTelemetryScan]);

  // Sync active tenant if user changes or tenants list updates
  useEffect(() => {
    const currentTenants = AuthStorage.getTenants();
    setTenants(currentTenants);

    if (currentUser && currentUser.ruolo !== 'Amministratore') {
      const userAzienda = (currentUser.azienda || '').toLowerCase().trim();
      const isCurrentActiveValid = activeTenant && (
        (currentUser.allowedTenantIds && currentUser.allowedTenantIds.includes(activeTenant.id)) ||
        ((activeTenant.azienda || '').toLowerCase().trim() === userAzienda)
      );
      if (!isCurrentActiveValid) {
        const fallbackTenant = currentTenants.find(t => 
          (currentUser.allowedTenantIds && currentUser.allowedTenantIds.includes(t.id)) ||
          ((t.azienda || '').toLowerCase().trim() === userAzienda)
        );
        if (fallbackTenant) {
          setActiveTenant(fallbackTenant);
        }
      }
    } else if (currentUser?.tenantId) {
      const match = currentTenants.find(t => t.id === currentUser.tenantId);
      if (match) setActiveTenant(match);
    }

    // Responsabile di Stabilimento can access admin view for their company operators and node permissions
    if (currentUser && currentUser.ruolo !== 'Amministratore') {
      if (activeView === 'admin' && currentUser.ruolo !== 'Responsabile di Stabilimento') {
        setActiveView('catalog');
      }
    }
  }, [currentUser, activeView, activeTenant]);

  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUser(user);
    const allTenants = AuthStorage.getTenants();
    setTenants(allTenants);

    if (user.ruolo !== 'Amministratore') {
      const userAzienda = (user.azienda || '').toLowerCase().trim();
      const permittedTenant = allTenants.find(t => 
        (user.allowedTenantIds && user.allowedTenantIds.includes(t.id)) ||
        (user.tenantId && t.id === user.tenantId) ||
        ((t.azienda || '').toLowerCase().trim() === userAzienda)
      ) || allTenants[0];
      setActiveTenant(permittedTenant);
      runAutoTelemetryScan(permittedTenant);
    } else if (user.tenantId) {
      const match = allTenants.find(t => t.id === user.tenantId);
      if (match) {
        setActiveTenant(match);
        runAutoTelemetryScan(match);
      }
    } else {
      setActiveTenant(allTenants[0]);
      runAutoTelemetryScan(allTenants[0]);
    }
    
    // Tutti i ruoli accedono direttamente al Catalogo con i calcoli del proprio stabilimento
    setActiveView('catalog');
    if (user.ruolo !== 'Amministratore') {
      const accepted = (
        localStorage.getItem(`joker80_trial_accepted_${user.id}`) === 'true' ||
        sessionStorage.getItem(`joker80_trial_accepted_${user.id}`) === 'true'
      );
      setIsTrialAccepted(accepted);
    } else {
      setIsTrialAccepted(true);
    }
  };

  const handleTrialAccept = () => {
    if (currentUser) {
      try {
        localStorage.setItem(`joker80_trial_accepted_${currentUser.id}`, 'true');
        sessionStorage.setItem(`joker80_trial_accepted_${currentUser.id}`, 'true');
      } catch (e) {
        console.error(e);
      }
    }
    setIsTrialAccepted(true);
  };

  const handleLogout = () => {
    AuthStorage.logout();
    setCurrentUser(null);
    setIsTrialAccepted(false);
    try {
      sessionStorage.removeItem('joker80_preaccess_unlocked');
    } catch (e) {
      console.error(e);
    }
    setIsPreAccessGranted(false);
    setActiveView('catalog');
  };

  const handleOpenCircuit = (calc: QuantumCalculationMeta, state?: string) => {
    setSelectedCircuitCalc(calc);
    setSelectedCircuitState(state);
  };

  const handleCloseCircuit = () => {
    setSelectedCircuitCalc(null);
    setSelectedCircuitState(undefined);
  };

  const handleCloseAllModals = () => {
    setSelectedCircuitCalc(null);
    setSelectedCircuitState(undefined);
    setIsCompanyPlantSelectorOpen(false);
    setTargetInspectCalcId(null);
  };

  // Step 1: Pre-Access Gate with Password Verification & Immediate Access Role Selection (Responsabile / Operatore)
  if (!isPreAccessGranted || !currentUser) {
    return (
      <div className="h-[100dvh] min-h-[100dvh] w-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-3 sm:p-4 overflow-y-auto selection:bg-cyan-500/30 selection:text-cyan-200">
        <PreAccessGate 
          onUnlock={() => setIsPreAccessGranted(true)}
          onLoginWithUser={(user) => {
            setIsPreAccessGranted(true);
            handleLoginSuccess(user);
          }}
        />
      </div>
    );
  }

  // Step 2: Pop-up modale di blocco "Trial / Beta Test Disclaimer" (subito dopo il login, prima di mostrare la schermata principale)
  // Se l'utente è un amministratore, può essere esentato; per gli utenti standard è bloccante finché non viene accettato.
  if (!isTrialAccepted && currentUser.ruolo !== 'Amministratore') {
    return (
      <div className="h-[100dvh] min-h-[100dvh] w-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-3 sm:p-4 overflow-y-auto selection:bg-cyan-500/30 selection:text-cyan-200">
        <TrialDisclaimerModal 
          isOpen={true}
          onAccept={handleTrialAccept}
          userName={currentUser.nomeCompleto || currentUser.username}
        />
      </div>
    );
  }

  const isAdmin = currentUser.ruolo === 'Amministratore';
  const isResponsabile = currentUser.ruolo === 'Responsabile di Stabilimento';

  return (
    <div className="h-full min-h-full w-full bg-slate-950 text-slate-100 flex flex-col overflow-hidden selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Top Application Header */}
      <Header
        tenants={tenants}
        activeTenant={activeTenant}
        onSelectTenant={handleSelectTenant}
        currentUser={currentUser}
        onLogout={handleLogout}
        activeView={activeView}
        onChangeView={setActiveView}
        anomaliesCount={scanSummary && scanSummary.stabilimentoId === activeTenant.id ? scanSummary.anomalieTrovate : 0}
        machineAlertsCount={machineAlertsCount}
        calcAnomaliesCount={scanSummary && scanSummary.stabilimentoId === activeTenant.id ? scanSummary.anomalieTrovate : 0}
        isScanning={isScanning}
        onOpenCompanyPlantSelector={() => setIsCompanyPlantSelectorOpen(true)}
      />

      {/* Main Content View */}
      <main className="flex-1 min-h-0 w-full max-w-[1600px] mx-auto px-2 sm:px-4 py-1.5 sm:py-2 flex flex-col overflow-hidden">
        {activeView === 'catalog' && (
          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
            <QuantumCatalog
              onOpenCircuit={handleOpenCircuit}
              allowPlcWrite={false}
              targetInspectCalcId={targetInspectCalcId}
              onClearInspectTarget={() => setTargetInspectCalcId(null)}
              activeTenant={activeTenant}
              onOpenCsvUpload={() => setIsCsvModalOpen(true)}
              importedInputs={importedCsvInputs}
              onResetCsvTelemetry={() => {
                try {
                  localStorage.removeItem(`joker_custom_telemetry_${activeTenant.id}`);
                  localStorage.removeItem(`joker_custom_telemetry_meta_${activeTenant.id}`);
                  window.dispatchEvent(new CustomEvent('csv-telemetry-updated', { detail: { tenantId: activeTenant.id } }));
                } catch {}
                clearPlantOverrideInSql(activeTenant.id).catch(() => {});
                setImportedCsvInputs({});
                runAutoTelemetryScan(activeTenant);
              }}
              currentUser={currentUser}
              tenants={tenants}
              onSelectTenant={handleSelectTenant}
              scanSummary={scanSummary && scanSummary.stabilimentoId === activeTenant.id ? scanSummary : null}
            />
          </div>
        )}

        {activeView === 'notifications' && (
          <NotificationsView
            summary={scanSummary && scanSummary.stabilimentoId === activeTenant.id ? scanSummary : null}
            isScanning={isScanning}
            onRefreshScan={() => runAutoTelemetryScan(activeTenant)}
            activeTenant={activeTenant}
            tenants={tenants}
            onSelectTenant={handleSelectTenant}
            onOpenCircuit={handleOpenCircuit}
          />
        )}

        {activeView === 'admin' && (isAdmin || isResponsabile) && (
          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
            <AdminControlPanel
              tenants={tenants}
              onUpdateTenants={(updated) => setTenants(updated)}
              activeTenant={activeTenant}
              onSelectTenant={handleSelectTenant}
              currentUser={currentUser}
              onOpenCsvModalForPlant={(t) => {
                setActiveTenant(t);
                setIsCsvModalOpen(true);
              }}
              onSwitchToOperator={(opUser) => {
                setCurrentUser(opUser);
                AuthStorage.setCurrentUser(opUser);
                if (opUser.tenantId) {
                  const t = tenants.find(item => item.id === opUser.tenantId);
                  if (t) setActiveTenant(t);
                }
                setActiveView('catalog');
              }}
            />
          </div>
        )}
      </main>

      {/* Dedicated Company & Multi-Plant Selector Modal */}
      <CompanyPlantSelectorModal
        isOpen={isCompanyPlantSelectorOpen}
        onClose={() => setIsCompanyPlantSelectorOpen(false)}
        tenants={tenants}
        activeTenant={activeTenant}
        onSelectTenant={handleSelectTenant}
        currentUser={currentUser}
      />

      {/* Manual CSV Plant Telemetry Upload Modal */}
      <PlantCsvUploadModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        activeTenant={activeTenant}
        onTenantUpdated={(updated) => {
          setActiveTenant(updated);
          setTenants(AuthStorage.getTenants());
        }}
        onApplyInputsToCatalog={(inputsMap, source) => {
          setImportedCsvInputs(inputsMap);
          try {
            localStorage.setItem(`joker_custom_telemetry_${activeTenant.id}`, JSON.stringify(inputsMap));
            const rawMeta = localStorage.getItem(`joker_custom_telemetry_meta_${activeTenant.id}`);
            const parsedMeta = rawMeta ? JSON.parse(rawMeta) : null;
            const fileNames = Array.isArray(parsedMeta)
              ? parsedMeta.map((m: any) => m?.fileName).filter(Boolean)
              : Array.isArray(parsedMeta?.files)
                ? parsedMeta.files
                : [];
            const sourceLabel = source === 'UPLOAD_CSV_TELEMETRIA' ? 'CSV Tipologia 2' : 'CSV Tipologia 1';
            const rawMachOv = localStorage.getItem(`joker_machine_telemetry_${activeTenant.id}`);
            const machOv = rawMachOv ? JSON.parse(rawMachOv) : undefined;
            syncPlantOverrideToSql(activeTenant.id, sourceLabel, fileNames, inputsMap, machOv).catch(() => {});
          } catch {}
          runAutoTelemetryScan(activeTenant, source || 'UPLOAD_CSV_EVENTI');
        }}
      />

      {/* Mobile Bottom Navigation Bar (Visible only on smartphones < 640px) */}
      <nav aria-label="Navigazione Mobile" className="sm:hidden border-t border-slate-800 bg-slate-950/95 backdrop-blur-md px-1 py-1 flex items-center justify-around shrink-0 pb-safe z-30 shadow-lg">
        <button
          type="button"
          onClick={() => setActiveView('catalog')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-lg text-[10px] font-mono transition-all cursor-pointer min-h-[44px] ${
            activeView === 'catalog'
              ? 'text-cyan-400 font-bold bg-cyan-500/10'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <LayoutGrid className="w-4 h-4 mb-0.5" />
          <span>Catalogo</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('notifications')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-lg text-[10px] font-mono transition-all cursor-pointer min-h-[44px] relative ${
            activeView === 'notifications'
              ? 'text-amber-400 font-bold bg-amber-500/10'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            <Bell className={`w-4 h-4 mb-0.5 ${isScanning ? 'animate-spin text-amber-400' : ''}`} />
            {(machineAlertsCount > 0 || (scanSummary?.anomalieTrovate || 0) > 0) && (
              <span className={`absolute -top-1 -right-2.5 px-1 py-0.2 rounded-full text-[8px] font-bold text-white animate-pulse ${machineAlertsCount > 0 ? 'bg-rose-500' : 'bg-amber-500'}`}>
                {machineAlertsCount + (scanSummary?.anomalieTrovate || 0)}
              </span>
            )}
          </div>
          <span>Notifiche</span>
        </button>

        {(isAdmin || isResponsabile) && (
          <button
            type="button"
            onClick={() => setActiveView('admin')}
            className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-lg text-[10px] font-mono transition-all cursor-pointer min-h-[44px] ${
              activeView === 'admin'
                ? isResponsabile
                  ? 'text-amber-300 font-bold bg-amber-500/15'
                  : 'text-purple-300 font-bold bg-purple-500/15'
                : isResponsabile
                ? 'text-amber-400/80 hover:text-amber-300'
                : 'text-purple-400/80 hover:text-purple-300'
            }`}
          >
            <Sliders className="w-4 h-4 mb-0.5" />
            <span>{isResponsabile ? 'Gestione Nodi' : 'Admin'}</span>
          </button>
        )}
      </nav>

      {/* Modal for CUDA-Q Circuit Diagram */}
      <CircuitVisualizerModal
        calculation={selectedCircuitCalc}
        lastState={selectedCircuitState}
        onClose={handleCloseCircuit}
        isAdmin={isAdmin}
        activeTenant={activeTenant}
        onOpenPythonCode={(calc) => {
          handleCloseCircuit();
          setSelectedPythonCalc(calc);
        }}
      />

      {/* Modal for Python CUDA-Q Code & Results (Reserved for Administrator and Plant Manager) */}
      <QuantumPythonCodeModal
        isOpen={Boolean(selectedPythonCalc)}
        onClose={() => setSelectedPythonCalc(null)}
        calculation={selectedPythonCalc}
        canView={isAdmin || isResponsabile}
        activeTenant={activeTenant}
        result={
          selectedPythonCalc && scanSummary?.stabilimentoId === activeTenant.id
            ? scanSummary.notifiche.find(n => n.calcoloId === selectedPythonCalc.id)?.risultatoPayload
            : undefined
        }
        inputs={
          selectedPythonCalc && scanSummary?.stabilimentoId === activeTenant.id
            ? scanSummary.notifiche.find(n => n.calcoloId === selectedPythonCalc.id)?.inputsUtilizzati
            : undefined
        }
        userRole={currentUser.ruolo}
        userName={currentUser.nomeCompleto || currentUser.username}
      />

      {/* Desktop Footer status strip */}
      <footer className="hidden sm:flex border-t border-slate-800/80 bg-slate-950 text-slate-500 text-[11px] py-1.5 px-4 font-mono flex-wrap items-center justify-between gap-1.5 shrink-0 overflow-hidden">
        <div className="flex items-center gap-2.5 truncate">
          <span className="truncate">SM.I.LE80 Quantum Middleware v2026.2</span>
          <span className="text-slate-700">|</span>
          <span className="text-slate-400 hidden sm:inline">27 Moduli CUDA-Q Sincronizzati</span>
          <span className="text-slate-700 hidden sm:inline">|</span>
          <span className="text-cyan-400 font-medium truncate">{activeTenant.nome}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>Stato: <strong className="text-emerald-400">ONLINE</strong></span>
        </div>
      </footer>
    </div>
  );
}
