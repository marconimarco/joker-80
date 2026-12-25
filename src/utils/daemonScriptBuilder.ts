import {
  createDefaultTelemetryPolicyConfig,
  LOCAL_CHECK_INTERVAL_SEC,
  MIN_NORMAL_SUMMARY_MINUTES,
  type TelemetryDaemonPolicyConfig,
} from '../types/telemetryPolicy.ts';
import type { FactoryTenant } from '../types/quantum.ts';
import {
  UNIVERSAL_CSV_TEMPLATE_LIST,
  resolveUniversalTemplateCode,
  type UniversalCsvTemplateCode,
} from '../data/universalCsvTemplates.ts';
import {
  OEM_CSV_PRESETS,
  resolveOemCsvPresetForMachine,
} from '../data/oemCsvPresets.ts';

export interface PlantMachineManifestEntry {
  machineInstanceId: string;
  encyclopediaId: string | null;
  templateCode: UniversalCsvTemplateCode;
  nome: string;
  reparto: string;
  plcTag: string;
  tipo: string;
  associatedNodeKey: string;
  oemPresetId: string;
  oemPresetLabel: string;
  exportProtocol: string;
  expectedDelimiter: ';' | ',';
  decimalSeparator: ',' | '.';
  nativeColumns: string[];
}

export interface PlantMachinesManifest {
  version: string;
  generatedAtIso: string;
  plantId: string;
  plantName: string;
  azienda: string;
  machines: PlantMachineManifestEntry[];
}

export interface DaemonBundleParams {
  serverOrigin: string;
  gatewayKey: string;
  plantId: string;
  plantName: string;
  azienda?: string;
  endpoint?: string;
  policy?: TelemetryDaemonPolicyConfig;
  manifestJson?: string;
}

function resolveAssociatedNodeKey(tipo?: string, nome?: string, encId?: string | null): string {
  const hay = `${tipo || ''} ${nome || ''} ${encId || ''}`.toUpperCase();
  if (hay.includes('BEMA') || hay.includes('SILKWORM') || hay.includes('-FAS-')) return 'BEMA_FASCIATORE';
  if (hay.includes('LGV') || hay.includes('AGV') || hay.includes('AMR') || hay.includes('-LGV-') || hay.includes('-AMR-')) return 'FLOTTA_LGV';
  if (hay.includes('SMARTSTORE') || hay.includes('WMS') || hay.includes('-ASR-')) return 'SMARTSTORE';
  if (hay.includes('BAIA') || hay.includes('INBOUND') || hay.includes('OUTBOUND') || hay.includes('-BAI-')) return 'BAIE_INBOUND_OUTBOUND';
  if (hay.includes('WOODPECKER') || hay.includes('-ISP-')) return 'WOODPECKER';
  if (hay.includes('RAPTOR') || hay.includes('-ETI-')) return 'RAPTOR';
  if (hay.includes('ROBOT') || hay.includes('PALLET') || hay.includes('-PAL-') || hay.includes('-ROB-')) return 'ISOLA_ROBOT';
  return 'ALTRO';
}

export function buildPlantMachinesManifest(tenant: Partial<FactoryTenant>): PlantMachinesManifest {
  const machines: PlantMachineManifestEntry[] = [];
  const seenIds = new Set<string>();
  const topo = tenant?.plantTopology;

  if (topo?.macchinari && Array.isArray(topo.macchinari)) {
    for (const m of topo.macchinari) {
      const id = String(m.id || '').trim();
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);
      const encyclopediaId = m.encyclopediaId ? String(m.encyclopediaId) : null;
      const templateCode = resolveUniversalTemplateCode(
        m.templateCsv || encyclopediaId || undefined,
        `${m.tipo || ''} ${m.nome || ''}`,
        m.nodeType
      );
      const oemPreset = resolveOemCsvPresetForMachine({
        encyclopediaId,
        manufacturer: m.manufacturer,
        nome: m.nome,
        tipo: m.tipo,
        templateCsv: templateCode,
      });
      machines.push({
        machineInstanceId: id,
        encyclopediaId,
        templateCode,
        nome: m.nome || id,
        reparto: m.reparto || 'Produzione',
        plcTag: m.plcTag || '',
        tipo: m.tipo || 'ALTRO',
        associatedNodeKey: resolveAssociatedNodeKey(m.tipo, m.nome, encyclopediaId),
        oemPresetId: oemPreset.id,
        oemPresetLabel: oemPreset.label,
        exportProtocol: oemPreset.exportProtocol,
        expectedDelimiter: oemPreset.delimiter,
        decimalSeparator: oemPreset.decimalSeparator,
        nativeColumns: oemPreset.nativeColumns,
      });
    }
  }

  if (topo?.flottaAgv && Array.isArray(topo.flottaAgv)) {
    for (const a of topo.flottaAgv) {
      const id = String(a.id || '').trim();
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);
      const agvEncId = a.encyclopediaId || 'G3-E80-LGV-01';
      const agvTpl = resolveUniversalTemplateCode(a.templateCsv || agvEncId, 'LGV AGV', 'FLOTTA_LGV');
      const oemPreset = resolveOemCsvPresetForMachine({
        encyclopediaId: agvEncId,
        manufacturer: a.manufacturer,
        nome: a.modello,
        tipo: 'FLOTTA_LGV',
        templateCsv: agvTpl,
      });
      machines.push({
        machineInstanceId: id,
        encyclopediaId: agvEncId,
        templateCode: agvTpl,
        nome: `Navetta ${id} (${a.modello || 'LGV E80'})`,
        reparto: 'Intralogistica LGV',
        plcTag: `LGV_${id}`,
        tipo: 'FLOTTA_LGV',
        associatedNodeKey: 'FLOTTA_LGV',
        oemPresetId: oemPreset.id,
        oemPresetLabel: oemPreset.label,
        exportProtocol: oemPreset.exportProtocol,
        expectedDelimiter: oemPreset.delimiter,
        decimalSeparator: oemPreset.decimalSeparator,
        nativeColumns: oemPreset.nativeColumns,
      });
    }
  }

  if (topo?.baie && Array.isArray(topo.baie)) {
    for (const b of topo.baie) {
      const id = String(b.id || '').trim();
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);
      const baiaPreset = resolveOemCsvPresetForMachine({
        nome: b.nome,
        tipo: b.tipo || 'BAIE_INBOUND_OUTBOUND',
        templateCsv: 'TPL_03_INTRALOGISTICA',
      });
      machines.push({
        machineInstanceId: id,
        encyclopediaId: null,
        templateCode: 'TPL_03_INTRALOGISTICA',
        nome: `${b.nome || id} (${b.tipo || 'BAIA'})`,
        reparto: 'Banchine Logistica',
        plcTag: `DOCK_${id}`,
        tipo: 'BAIE_INBOUND_OUTBOUND',
        associatedNodeKey: 'BAIE_INBOUND_OUTBOUND',
        oemPresetId: baiaPreset.id,
        oemPresetLabel: baiaPreset.label,
        exportProtocol: baiaPreset.exportProtocol,
        expectedDelimiter: baiaPreset.delimiter,
        decimalSeparator: baiaPreset.decimalSeparator,
        nativeColumns: baiaPreset.nativeColumns,
      });
    }
  }

  return {
    version: '2.0',
    generatedAtIso: new Date().toISOString(),
    plantId: String(tenant?.id || 'barilla'),
    plantName: String(tenant?.nome || 'Stabilimento JOKER 80'),
    azienda: String(tenant?.azienda || 'Azienda'),
    machines,
  };
}

export function buildPlantMachinesManifestJson(tenant: Partial<FactoryTenant>): string {
  return JSON.stringify(buildPlantMachinesManifest(tenant), null, 2);
}

function encodeBase64Utf8(str: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf-8').toString('base64');
  }
  const utf8Bytes = encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) =>
    String.fromCharCode(parseInt(p1, 16))
  );
  return btoa(utf8Bytes);
}

export function buildPythonDaemonSource(params: DaemonBundleParams): string {
  const policy = params.policy || createDefaultTelemetryPolicyConfig();
  const summaryMinutes = Math.max(
    MIN_NORMAL_SUMMARY_MINUTES,
    Math.floor(policy.normalSummaryIntervalMinutes || MIN_NORMAL_SUMMARY_MINUTES)
  );
  const antiNoise = Math.max(1, Math.floor(policy.antiNoiseConsecutiveReadings || 2));
  const policyJson = JSON.stringify({
    localCheckIntervalSec: LOCAL_CHECK_INTERVAL_SEC,
    normalSummaryIntervalMinutes: summaryMinutes,
    antiNoiseConsecutiveReadings: antiNoise,
    alertRules: policy.alertRules,
  });

  const universalSpecsCompact = UNIVERSAL_CSV_TEMPLATE_LIST.map(t => ({
    code: t.code,
    productionColumns: t.productionColumns,
    alarmColumns: t.alarmColumns,
    columnAliases: t.columnAliases,
    canonicalProjection: t.canonicalProjection,
    signatureKeywords: t.signatureKeywords,
    categoryCodes: t.categoryCodes,
  }));

  const oemPresetsCompact = OEM_CSV_PRESETS.map(p => ({
    id: p.id,
    label: p.label,
    templateCode: p.templateCode,
    delimiter: p.delimiter,
    decimalSeparator: p.decimalSeparator,
    fileFormat: p.fileFormat,
    signatureColumns: p.signatureColumns,
    alarmSignatureColumns: p.alarmSignatureColumns || [],
    nativeAliases: p.nativeAliases,
  }));

  const defaultManifestJson =
    params.manifestJson ||
    JSON.stringify(
      {
        version: '2.0',
        generatedAtIso: new Date().toISOString(),
        plantId: params.plantId || 'barilla',
        plantName: params.plantName || 'Stabilimento JOKER 80',
        azienda: params.azienda || 'Azienda',
        machines: [],
      },
      null,
      2
    );

  const safeOrigin = params.serverOrigin || 'http://localhost:3000';
  const safeKey = params.gatewayKey || 'JOKER80-NIS2-PEDRIGNANO-GW-2026';
  const safePlantName = (params.plantName || 'Stabilimento JOKER 80').replace(/"/g, '\\"');
  const safePlantId = (params.plantId || 'barilla').replace(/"/g, '\\"');
  const safePolicyB64 = encodeBase64Utf8(policyJson);
  const safeUniversalB64 = encodeBase64Utf8(JSON.stringify(universalSpecsCompact));
  const safeOemPresetsB64 = encodeBase64Utf8(JSON.stringify(oemPresetsCompact));
  const safeManifestB64 = encodeBase64Utf8(defaultManifestJson);

  return `#!/usr/bin/env python3
"""
JOKER 80 - SM.I.LE80 Industrial Gateway Telemetry Daemon
Modulo M2M per PC Fisico / IPC di Stabilimento
- Controllo locale fisso a 5s (non modificabile)
- Supporto completo 10 Template CSV Universali (G1-G4 & Elettric80) + Manifest Impianto
- Invio selettivo immediato su anomalia (con filtro anti-rumore) + Riepilogo >= 20m
"""
import os
import sys
import time
import socket
import platform
import json
import uuid
import hmac
import hashlib
import base64
import csv
import io
import re
from collections import deque
import requests

print("==============================================================================")
print("  JOKER 80 - SM.I.LE80 Industrial Gateway Telemetry Daemon (M2M)")
print("  Controllo locale fisso: 5s | 10 Template CSV Universali | Riepilogo >= 20m")
print("==============================================================================")

SERVER_URL = os.environ.get("JOKER80_URL", "${safeOrigin}").rstrip("/")
GATEWAY_KEY = os.environ.get("INDUSTRIAL_GATEWAY_KEY", "${safeKey}")
PLANT_NAME = os.environ.get("PLANT_NAME", "${safePlantName}")
PLANT_ID = os.environ.get("PLANT_ID", "${safePlantId}")

# REGOLA ARCHITETTURALE: Controllo locale fisso e NON modificabile a 5 secondi
LOCAL_CHECK_INTERVAL_SEC = 5.0
MIN_SUMMARY_MINUTES = 20

DEFAULT_POLICY_B64 = os.environ.get("JOKER80_POLICY_B64", "${safePolicyB64}")
UNIVERSAL_SPEC_B64 = "${safeUniversalB64}"
OEM_PRESETS_B64 = "${safeOemPresetsB64}"
EMBEDDED_MANIFEST_B64 = os.environ.get("JOKER80_MANIFEST_B64", "${safeManifestB64}")

try:
    POLICY_CONFIG = json.loads(base64.b64decode(DEFAULT_POLICY_B64).decode("utf-8"))
except Exception:
    POLICY_CONFIG = {
        "localCheckIntervalSec": 5,
        "normalSummaryIntervalMinutes": max(MIN_SUMMARY_MINUTES, int(os.environ.get("NORMAL_SUMMARY_INTERVAL_MIN", "${summaryMinutes}"))),
        "antiNoiseConsecutiveReadings": max(1, int(os.environ.get("ANTI_NOISE_READINGS", "${antiNoise}"))),
        "alertRules": {
            "vibrations": {"enabled": True, "deltaPct": 20, "maxAbsoluteG": 0.50},
            "temperatures": {"enabled": True, "deltaPct": 15, "maxAbsoluteC": 65.0},
            "powerCurrent": {"enabled": True, "deltaPct": 25, "maxAbsoluteKw": 120.0, "maxAbsoluteA": 48.0},
            "plcErrors": {"enabled": True, "immediateBypassAntiNoise": True},
            "customParams": []
        }
    }

try:
    UNIVERSAL_TEMPLATES = json.loads(base64.b64decode(UNIVERSAL_SPEC_B64).decode("utf-8"))
except Exception:
    UNIVERSAL_TEMPLATES = []

try:
    OEM_CSV_PRESETS = json.loads(base64.b64decode(OEM_PRESETS_B64).decode("utf-8"))
except Exception:
    OEM_CSV_PRESETS = []

SUMMARY_INTERVAL_MIN = max(
    MIN_SUMMARY_MINUTES,
    int(os.environ.get("NORMAL_SUMMARY_INTERVAL_MIN", POLICY_CONFIG.get("normalSummaryIntervalMinutes", ${summaryMinutes})))
)
ANTI_NOISE_READINGS = max(
    1,
    int(os.environ.get("ANTI_NOISE_READINGS", POLICY_CONFIG.get("antiNoiseConsecutiveReadings", ${antiNoise})))
)

PUSH_ENDPOINT = f"{SERVER_URL}/api/telemetry/push"
HANDSHAKE_ENDPOINT = f"{SERVER_URL}/api/telemetry/handshake"
CONFIG_ENDPOINT = f"{SERVER_URL}/api/telemetry/config"
MANIFEST_ENDPOINT = f"{SERVER_URL}/api/daemon/manifest?plantId={PLANT_ID}"

REAL_HOST = os.environ.get("REAL_HOSTNAME") or socket.gethostname()
REAL_OS = os.environ.get("REAL_OS") or f"{platform.system()} {platform.release()}"
REAL_ARCH = platform.machine() or "x64"
PY_VER = f"Python {platform.python_version()}"

def ottieni_mac_address():
    try:
        node = uuid.getnode()
        mac_hex = '{:012x}'.format(node)
        return ':'.join(mac_hex[i:i+2] for i in range(0, 12, 2)).upper()
    except Exception:
        return '00:00:00:00:00:00'

REAL_MAC = ottieni_mac_address()

SPOOL_DIR = os.environ.get("SPOOL_DIR") or (
    "C:\\\\JOKER80\\\\spool" if platform.system() == "Windows"
    else os.path.expanduser("~/smile80-daemon/spool") if platform.system() == "Darwin"
    else "/opt/smile80-daemon/spool"
)
os.makedirs(SPOOL_DIR, exist_ok=True)

NETWORK_SHARE_DIR = os.environ.get("NETWORK_SHARE_DIR") or (
    r"\\\\server-stabilimento\\e80_export" if platform.system() == "Windows"
    else "/Volumes/e80_export" if platform.system() == "Darwin"
    else "/mnt/server-stabilimento/e80_export"
)

MANIFEST_CACHE = {"machines": [], "by_instance": {}, "by_enc": {}, "by_name": {}, "by_plc": {}, "routing_rules": []}

def index_manifest(manifest_obj: dict):
    global MANIFEST_CACHE
    machines = manifest_obj.get("machines") if isinstance(manifest_obj, dict) else []
    if not isinstance(machines, list):
        machines = []
    routing_rules = manifest_obj.get("sourceRoutingRules") if isinstance(manifest_obj, dict) else []
    if not isinstance(routing_rules, list):
        routing_rules = []
    by_inst = {}
    by_enc = {}
    by_name = {}
    by_plc = {}
    for m in machines:
        if not isinstance(m, dict):
            continue
        inst = str(m.get("machineInstanceId") or "").strip().lower()
        enc = str(m.get("encyclopediaId") or "").strip().lower()
        name = str(m.get("nome") or "").strip().lower()
        plc = str(m.get("plcTag") or "").strip().lower()
        if inst:
            by_inst[inst] = m
        if enc and enc not in by_enc:
            by_enc[enc] = m
        if name:
            by_name[name] = m
        if plc and plc not in by_plc:
            by_plc[plc] = m
    MANIFEST_CACHE = {
        "machines": machines,
        "by_instance": by_inst,
        "by_enc": by_enc,
        "by_name": by_name,
        "by_plc": by_plc,
        "routing_rules": [r for r in routing_rules if isinstance(r, dict)],
    }

def load_local_manifest():
    candidates = [
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "plant_machines_manifest.json"),
        os.path.join(SPOOL_DIR, "plant_machines_manifest.json"),
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                with open(path, "r", encoding="utf-8") as fm:
                    loaded = json.load(fm)
                    if isinstance(loaded, dict):
                        index_manifest(loaded)
                        return
            except Exception:
                pass
    try:
        raw_manifest = base64.b64decode(EMBEDDED_MANIFEST_B64).decode("utf-8")
        loaded = json.loads(raw_manifest)
        if isinstance(loaded, dict):
            index_manifest(loaded)
            with open(os.path.join(SPOOL_DIR, "plant_machines_manifest.json"), "w", encoding="utf-8") as f_out:
                f_out.write(raw_manifest)
    except Exception:
        pass

load_local_manifest()

SAMPLE_FILE = os.path.join(SPOOL_DIR, "esempio_dati_macchine.json")
if not os.path.exists(SAMPLE_FILE):
    try:
        sample_payload = {
            "note": "Inserisci o aggiorna qui i dati estratti da SM.I.LE80 o dai PLC. Il demone controlla ogni 5s e invia solo anomalie o riepiloghi >=20m.",
            "stabilimento": PLANT_NAME,
            "stabilimentoId": PLANT_ID,
            "macchinarioId": "bema-silkworm-01",
            "nomeMacchinario": "Fasciatore Robotico BEMA Silkworm (Linea 1)",
            "tipoMacchina": "BEMA_FASCIATORE",
            "stato": "IN_MARCIA",
            "plcErrorCode": 0,
            "parametri": {
                "velocitaRotazioneRpm": 34.5,
                "temperaturaInverterC": 51.8,
                "palletOra": 85,
                "vibrazioneCuscinettiG": 0.36,
                "pressioneAriaBar": 6.2,
                "tensioneFilmPreStiroPct": 295,
                "potenzaKw": 84.0,
                "correnteInverterA": 22.5
            },
            "lgv": {
                "id": "LGV-04",
                "modello": "E80 CB60 Fast-Drop",
                "batteriaSoC": 90,
                "velocitaMs": 1.75
            }
        }
        with open(SAMPLE_FILE, "w", encoding="utf-8") as f_samp:
            json.dump(sample_payload, f_samp, indent=2)
    except Exception:
        pass

print(f"  Stabilimento:        {PLANT_NAME} ({PLANT_ID})")
print(f"  Macchine Manifest:   {len(MANIFEST_CACHE['machines'])} nodi registrati")
print(f"  PC Hostname:         {REAL_HOST} | MAC: {REAL_MAC}")
print(f"  Sistema:             {REAL_OS} ({REAL_ARCH}) | {PY_VER}")
print(f"  Spool Locale:        {SPOOL_DIR}")
print(f"  Rete Export:         {NETWORK_SHARE_DIR}")
print(f"  Controllo Locale:    {int(LOCAL_CHECK_INTERVAL_SEC)}s (FISSO NON MODIFICABILE)")
print(f"  Riepilogo Normale:   {SUMMARY_INTERVAL_MIN} minuti (Minimo 20 min)")
print(f"  Filtro Anti-Rumore:  {ANTI_NOISE_READINGS} letture consecutive fuori soglia")
print("==============================================================================\\n")

def sign_and_prepare_headers(raw_body: str, packet_type: str):
    ts_ms = str(int(time.time() * 1000))
    msg = f"{ts_ms}.{raw_body}".encode("utf-8")
    sig = hmac.new(GATEWAY_KEY.encode("utf-8"), msg, hashlib.sha256).hexdigest()
    return {
        "Content-Type": "application/json",
        "X-Industrial-Gateway-Key": GATEWAY_KEY,
        "X-Payload-Timestamp": ts_ms,
        "X-Payload-Signature": sig,
        "X-Packet-Type": packet_type,
        "User-Agent": "E80-Plant-Gateway/2.0",
        "Origin": SERVER_URL,
        "Referer": f"{SERVER_URL}/",
        "Accept": "application/json"
    }

def sync_remote_policy():
    global POLICY_CONFIG, SUMMARY_INTERVAL_MIN, ANTI_NOISE_READINGS
    try:
        res = requests.get(f"{CONFIG_ENDPOINT}?plantId={PLANT_ID}", headers={"X-Industrial-Gateway-Key": GATEWAY_KEY}, timeout=6)
        if res.status_code == 200:
            data = res.json()
            cfg = data.get("config") if isinstance(data, dict) else None
            if isinstance(cfg, dict):
                POLICY_CONFIG = cfg
                SUMMARY_INTERVAL_MIN = max(MIN_SUMMARY_MINUTES, int(cfg.get("normalSummaryIntervalMinutes", SUMMARY_INTERVAL_MIN)))
                ANTI_NOISE_READINGS = max(1, int(cfg.get("antiNoiseConsecutiveReadings", ANTI_NOISE_READINGS)))
            if isinstance(data, dict) and (data.get("handshakeKnown") is False or data.get("needsHeartbeat") is True):
                invia_handshake()
    except Exception:
        pass
    try:
        mres = requests.get(MANIFEST_ENDPOINT, headers={"X-Industrial-Gateway-Key": GATEWAY_KEY}, timeout=6)
        if mres.status_code == 200:
            mdata = mres.json()
            manifest_obj = None
            if isinstance(mdata, dict):
                if isinstance(mdata.get("manifest"), dict):
                    manifest_obj = mdata.get("manifest")
                elif isinstance(mdata.get("machines"), list):
                    manifest_obj = mdata
            if isinstance(manifest_obj, dict) and isinstance(manifest_obj.get("machines"), list):
                index_manifest(manifest_obj)
                with open(os.path.join(SPOOL_DIR, "plant_machines_manifest.json"), "w", encoding="utf-8") as fm:
                    json.dump(manifest_obj, fm, indent=2, ensure_ascii=False)
    except Exception:
        pass

def invia_handshake():
    payload = {
        "clientType": "PHYSICAL_PC_DAEMON",
        "isPhysicalPC": True,
        "hostname": REAL_HOST,
        "macAddress": REAL_MAC,
        "os": REAL_OS,
        "plantId": PLANT_ID,
        "plantName": PLANT_NAME,
        "spoolPath": SPOOL_DIR,
        "networkSharePath": NETWORK_SHARE_DIR,
        "localCheckIntervalSec": int(LOCAL_CHECK_INTERVAL_SEC),
        "normalSummaryIntervalMinutes": SUMMARY_INTERVAL_MIN,
        "nodeMetadata": {
            "hostname": REAL_HOST,
            "macAddress": REAL_MAC,
            "os": f"Windows IPC ({REAL_OS})" if "Windows" in REAL_OS else REAL_OS,
            "arch": REAL_ARCH,
            "pythonVersion": PY_VER,
            "clientType": "PHYSICAL_PC_DAEMON",
            "plantId": PLANT_ID,
            "plantName": PLANT_NAME,
            "spoolPath": SPOOL_DIR,
            "networkSharePath": NETWORK_SHARE_DIR
        }
    }
    raw_body = json.dumps(payload, ensure_ascii=False)
    headers = sign_and_prepare_headers(raw_body, "HANDSHAKE")
    try:
        res = requests.post(HANDSHAKE_ENDPOINT, data=raw_body.encode("utf-8"), headers=headers, timeout=10)
        t_str = time.strftime("%H:%M:%S")
        if res.status_code == 200:
            try:
                j = res.json()
                if isinstance(j, dict) and j.get("success") is True:
                    print(f"[{t_str}] [HANDSHAKE OK] PC '{REAL_HOST}' (MAC: {REAL_MAC}) certificato al cloud JOKER 80.")
                    return
            except Exception:
                pass
            print(f"[{t_str}] [HANDSHAKE ANOMALO] Risposta 200 non JSON valida dal server.")
        else:
            print(f"[{t_str}] [HANDSHAKE HTTP {res.status_code}] {res.text[:100]}")
    except Exception as e:
        print(f"[AVVISO] Handshake iniziale non riuscito: {e}")

LAST_CSV_MTIMES = {}
ROLLING_WINDOWS = {}       # param_key -> deque(maxlen=12)
CONSECUTIVE_BREACHES = {}  # param_key -> int
LAST_ALERT_SENT_AT = {}    # param_key -> epoch_sec
ACCUMULATOR = {}           # param_key -> {"sum": float, "min": float, "max": float, "count": int}
LAST_SUMMARY_SENT_AT = time.time()

VIBRATION_KEYS = {
    "vibrazioneCuscinettiG", "vibrazione_cuscinetti_g", "accelerazione_g",
    "vibrazione_g", "vibrazione_polso_g", "vibrazione_mandrino_g",
    "vibrazioni_g", "vibrazioni_rms_g"
}
TEMPERATURE_KEYS = {
    "temperaturaInverterC", "temperatura_inverter_c", "temperaturaBatterieC",
    "temperatura_batterie_c", "tempTestinaTermicaC", "temp_testina_termica_c",
    "temp_giunti_c", "temperatura_motore_c", "temperatura_processo_c",
    "temperatura_fluido_c", "temperatura_media_c", "temp_stazione_c", "temperatura_c"
}
POWER_KEYS = {
    "potenzaKw", "potenza_erogata_totale_kw", "correnteInverterA",
    "corrente_inverter_a", "corrente_assi_a", "assorbimento_kw",
    "assorbimento_assi_kw", "potenza_motore_kw", "assorbimento_linee_kw"
}
PLC_ALERT_WORDS = ("ALLARME", "BLOCCO", "FERMO", "EMERGENZA", "FAULT", "ERRORE", "STOP", "CRITICAL")
UNIVERSAL_HEADER_KEYS = {
    "timestamp", "timestamp_iso", "timestamp_ms", "timestring", "dateandtime", "datetime",
    "time_ms", "millitm", "validity", "marker", "data", "ora",
    "machine_instance_id", "encyclopedia_id", "operational_state",
    "alarm_code", "template_code", "macchina_o_nodo", "stato_operativo", "evento_o_allarme",
    "serialnumber", "cameraid", "robotid", "controllername", "machineid", "tag_strumento", "msgnr"
}

def _parse_float_safe(val, decimal_sep="."):
    if val is None or isinstance(val, bool):
        return None
    s = str(val).strip()
    if not s or s.upper() in ("OK", "NONE", "N/D", "NA", "-"):
        return None
    if decimal_sep == "," or ("," in s and "." not in s and re.match(r"^-?\\d+,\\d+$", s)):
        s = s.replace(",", ".")
    else:
        s = s.replace(",", ".")
    try:
        return float(s)
    except Exception:
        m = re.match(r"^(-?\\d+(?:\\.\\d+)?)", s)
        if m:
            try:
                return float(m.group(1))
            except Exception:
                return None
        return None

def _detect_oem_preset(header_cols: list, manifest_entry: dict = None):
    norm_cols = {c.strip().lower().replace("-", "_").replace(" ", "_") for c in header_cols}
    if "msgnr" in norm_cols and "text1" in norm_cols:
        for p in OEM_CSV_PRESETS:
            if p.get("id") == "OEM_SIEMENS_WINCC":
                return p
    best_preset = None
    best_score = 0
    for p in OEM_CSV_PRESETS:
        kpi_score = sum(1 for sig in (p.get("signatureColumns") or []) if sig.lower() in norm_cols)
        alarm_score = sum(1 for sig in (p.get("alarmSignatureColumns") or []) if sig.lower() in norm_cols)
        score = max(kpi_score, alarm_score)
        if score >= 2 and score > best_score:
            best_score = score
            best_preset = p
    if best_preset:
        return best_preset
    if manifest_entry and manifest_entry.get("oemPresetId"):
        pid = manifest_entry["oemPresetId"]
        for p in OEM_CSV_PRESETS:
            if p.get("id") == pid:
                return p
    return None

def _match_manifest_from_path_hint(rel_path: str):
    if not rel_path:
        return None
    norm_rel = rel_path.replace("\\\\", "/").strip("/")
    norm_rel_lc = norm_rel.lower()
    parts = [pt.strip() for pt in norm_rel.split("/") if pt.strip()]
    folder_candidates = [pt.lower() for pt in parts[:-1]]
    fname_lc = parts[-1].lower() if parts else ""
    fname_stem = os.path.splitext(parts[-1])[0].lower() if parts else ""
    tokens = [tok for tok in re.split(r"__|[_\\s\\.]+", fname_stem) if tok]

    # 0. Explicit saved sourceRoutingRules from cloud UI (highest priority!)
    for rule in MANIFEST_CACHE.get("routing_rules", []):
        pat = str(rule.get("pattern") or "").strip().replace("\\\\", "/").lower()
        target_id = str(rule.get("machineInstanceId") or "").strip()
        if not pat or not target_id:
            continue
        pat_clean = pat.strip("/")
        is_match = False
        if pat.endswith("/") and (norm_rel_lc.startswith(pat_clean + "/") or pat_clean in folder_candidates):
            is_match = True
        elif pat_clean == norm_rel_lc or pat_clean == fname_lc or pat_clean == fname_stem:
            is_match = True
        elif pat_clean in folder_candidates:
            is_match = True
        elif len(pat_clean) >= 3 and (norm_rel_lc.startswith(pat_clean) or fname_lc.startswith(pat_clean) or pat_clean in norm_rel_lc):
            is_match = True
        if is_match:
            hit = MANIFEST_CACHE.get("by_instance", {}).get(target_id.lower())
            if hit:
                return hit
            return {
                "machineInstanceId": target_id,
                "nome": rule.get("machineName") or target_id,
                "encyclopediaId": rule.get("encyclopediaId"),
                "tipo": "ALTRO",
            }

    # 1. Exact subfolder match (es. spool/UR10E-PAL-02/export.csv)
    for cand in folder_candidates:
        for idx_map in ("by_instance", "by_plc", "by_enc", "by_name"):
            hit = MANIFEST_CACHE.get(idx_map, {}).get(cand)
            if hit:
                return hit
    # 2. Exact token / prefix match in filename (es. UR10E-PAL-02__rtde.csv)
    for m in MANIFEST_CACHE.get("machines", []):
        if not isinstance(m, dict):
            continue
        inst = str(m.get("machineInstanceId") or "").strip().lower()
        plc = str(m.get("plcTag") or "").strip().lower()
        enc = str(m.get("encyclopediaId") or "").strip().lower()
        if inst and (inst in fname_stem or inst in tokens):
            return m
        if plc and (plc in fname_stem or plc in tokens):
            return m
        if enc and enc in fname_stem:
            return m
    return None

def _resolve_template_for_csv(header_cols: list, rows: list, manifest_entry: dict = None, fname: str = "", oem_preset: dict = None):
    norm_cols = [c.strip().lower().replace("-", "_").replace(" ", "_") for c in header_cols]
    for r in rows[:3]:
        tval = (r.get("template_code") or r.get("TEMPLATE_CODE") or "").strip().upper()
        if tval.startswith("TPL_"):
            return tval
        enc_val = (r.get("encyclopedia_id") or r.get("ENCYCLOPEDIA_ID") or "").strip().upper()
        if enc_val and "-" in enc_val:
            parts = enc_val.split("-")
            cat = parts[2] if len(parts) >= 3 else ""
            for tpl in UNIVERSAL_TEMPLATES:
                if cat in (tpl.get("categoryCodes") or []):
                    return tpl["code"]
    if oem_preset and oem_preset.get("templateCode"):
        return oem_preset["templateCode"]
    if manifest_entry and manifest_entry.get("templateCode"):
        return manifest_entry["templateCode"]

    haystack = " ".join(norm_cols) + " " + fname.lower()
    best_code = "TPL_10_CONTROLLO_SW"
    best_score = 0
    for tpl in UNIVERSAL_TEMPLATES:
        score = 0
        for c in (tpl.get("productionColumns") or []):
            if c in norm_cols:
                score += 5
        for c in (tpl.get("alarmColumns") or []):
            if c in norm_cols:
                score += 3
        for std_col, aliases in (tpl.get("columnAliases") or {}).items():
            if std_col in norm_cols:
                score += 4
            for al in aliases:
                if al in norm_cols:
                    score += 3
        for kw in (tpl.get("signatureKeywords") or []):
            if kw in haystack:
                score += 2
        if score > best_score:
            best_score = score
            best_code = tpl["code"]
    return best_code

def parse_csv_telemetry_file(csv_text: str, fname: str, rel_path: str = ""):
    csv_text = (csv_text or "").lstrip("\\ufeff")
    lines = [ln for ln in csv_text.splitlines() if ln.strip()]
    if len(lines) < 2:
        return None
    header_probe = lines[0].lstrip("\\ufeff")
    sep = ";" if ";" in header_probe else ","
    probe_headers = [h.strip().strip('"').lstrip("\\ufeff") for h in header_probe.split(sep)]
    header_oem_preset = _detect_oem_preset(probe_headers)
    if header_oem_preset and header_oem_preset.get("delimiter") in (";", ","):
        candidate_sep = header_oem_preset["delimiter"]
        if candidate_sep in header_probe:
            sep = candidate_sep

    reader = csv.DictReader(io.StringIO("\\n".join(lines)), delimiter=sep)
    headers = [h.strip().lstrip("\\ufeff") for h in (reader.fieldnames or []) if h]
    header_lower_map = {h.lower().strip().replace("-", "_").replace(" ", "_"): h for h in headers}
    rows = []
    for row in reader:
        cleaned = {str(k).strip(): str(v).strip() for k, v in row.items() if k is not None}
        if cleaned:
            rows.append(cleaned)
    if not rows:
        return None

    path_manifest_entry = _match_manifest_from_path_hint(rel_path or fname)

    # Rilevamento formato verticale nativo (Siemens WinCC VarName/VarValue, Rockwell FTView TagIndex/Val)
    param_col = next((header_lower_map[k] for k in ("varname", "tagindex", "parametro", "tag", "chiave", "variabile") if k in header_lower_map), None)
    val_col = next((header_lower_map[k] for k in ("varvalue", "val", "valore", "value", "lettura", "misura") if k in header_lower_map), None)
    is_vertical = bool(param_col and val_col)

    extracted_by_machine = {}
    flat_sensors = {}
    primary_meta = {}

    GENERIC_KEY_FALLBACKS = {
        "temperatura_c": "temperatura_inverter_c",
        "temp_c": "temperatura_inverter_c",
        "vibrazione_g": "vibrazione_cuscinetti_g",
        "vibrazioni_g": "vibrazione_cuscinetti_g",
    }

    for row in rows:
        def _pick(*keys):
            for k in keys:
                h = header_lower_map.get(k)
                if h and row.get(h):
                    return row.get(h).strip()
            return ""

        inst_id = _pick("machine_instance_id", "serialnumber", "robotid", "controllername", "machineid", "cameraid", "tag_strumento", "macchina_o_nodo", "macchina")
        enc_id = _pick("encyclopedia_id")
        op_state = _pick("operational_state", "stato_operativo", "packmlstate", "opstate", "robot_mode") or "IN_MARCIA"
        alarm_code = _pick("alarm_code", "evento_o_allarme", "alarmcode", "msgnr", "errortype", "eventcode", "faultcode") or "OK"

        m_entry = None
        if inst_id and inst_id.lower() in MANIFEST_CACHE["by_instance"]:
            m_entry = MANIFEST_CACHE["by_instance"][inst_id.lower()]
        elif inst_id and inst_id.lower() in MANIFEST_CACHE.get("by_plc", {}):
            m_entry = MANIFEST_CACHE["by_plc"][inst_id.lower()]
        elif enc_id and enc_id.lower() in MANIFEST_CACHE["by_enc"]:
            m_entry = MANIFEST_CACHE["by_enc"][enc_id.lower()]
        elif inst_id and inst_id.lower() in MANIFEST_CACHE["by_name"]:
            m_entry = MANIFEST_CACHE["by_name"][inst_id.lower()]
        elif path_manifest_entry:
            m_entry = path_manifest_entry

        oem_preset = header_oem_preset or _detect_oem_preset(headers, m_entry)
        dec_sep = (oem_preset or {}).get("decimalSeparator") or "."
        oem_aliases = (oem_preset or {}).get("nativeAliases") or {}

        tpl_code = _resolve_template_for_csv(headers, [row], m_entry, fname, oem_preset)
        tpl_spec = next((t for t in UNIVERSAL_TEMPLATES if t["code"] == tpl_code), None)
        proj = (tpl_spec or {}).get("canonicalProjection") or {}

        bucket_key = inst_id or (m_entry["machineInstanceId"] if m_entry else None) or enc_id or "PLANT_GLOBAL"
        resolved_enc = enc_id or (m_entry.get("encyclopediaId") if m_entry else None)

        bucket = extracted_by_machine.setdefault(bucket_key, {
            "machineInstanceId": bucket_key,
            "encyclopediaId": resolved_enc,
            "templateCode": tpl_code,
            "oemPresetId": oem_preset.get("id") if oem_preset else None,
            "operationalState": op_state,
            "alarmCode": alarm_code,
            "sourceFile": rel_path or fname,
            "metrics": {},
        })
        bucket["operationalState"] = op_state
        bucket["alarmCode"] = alarm_code
        if resolved_enc:
            bucket["encyclopediaId"] = resolved_enc
        if oem_preset and not bucket.get("oemPresetId"):
            bucket["oemPresetId"] = oem_preset.get("id")

        if is_vertical:
            p_key = (row.get(param_col) or "").strip()
            v_raw = (row.get(val_col) or "").strip()
            if p_key and v_raw != "":
                p_lc = p_key.lower().replace("-", "_").replace(" ", "_")
                mapped = oem_aliases.get(p_lc) or proj.get(p_lc) or GENERIC_KEY_FALLBACKS.get(p_lc)
                num_val = _parse_float_safe(v_raw, dec_sep)
                val_to_store = num_val if num_val is not None else v_raw
                bucket["metrics"][p_lc] = val_to_store
                if num_val is not None:
                    flat_sensors[p_lc] = num_val
                    if mapped and mapped not in ("parametro", "valore", "timestamp_iso"):
                        flat_sensors[mapped] = num_val
                        bucket["metrics"][mapped] = num_val
        else:
            for col_name, raw_val in row.items():
                lc = col_name.lower().strip().replace("-", "_").replace(" ", "_")
                if lc in UNIVERSAL_HEADER_KEYS or raw_val == "":
                    continue
                mapped = oem_aliases.get(lc) or proj.get(lc) or GENERIC_KEY_FALLBACKS.get(lc)
                if mapped in ("parametro", "valore", "timestamp_iso", "machine_instance_id", "operational_state", "alarm_code", "alarm_description"):
                    mapped = None
                num_val = _parse_float_safe(raw_val, dec_sep)
                val_to_store = num_val if num_val is not None else raw_val
                bucket["metrics"][lc] = val_to_store
                if num_val is not None:
                    flat_sensors[lc] = num_val
                    if mapped:
                        flat_sensors[mapped] = num_val
                        bucket["metrics"][mapped] = num_val

        if not primary_meta:
            primary_meta = {
                "macchinario_id": bucket_key,
                "nome_macchinario": (m_entry.get("nome") if m_entry else None) or bucket_key,
                "tipo_macchina": (m_entry.get("tipo") if m_entry else None) or tpl_code,
                "encyclopedia_id": resolved_enc,
                "template_code": tpl_code,
                "oem_preset_id": oem_preset.get("id") if oem_preset else None,
                "stato": op_state or "IN_MARCIA",
                "plc_error_code": 0 if alarm_code.upper() in ("", "OK", "NONE", "0") else alarm_code,
            }

    return {
        "primary_meta": primary_meta,
        "extracted_by_machine": extracted_by_machine,
        "flat_sensors": flat_sensors,
    }

def read_local_machine_snapshot(ciclo_num: int):
    fonte_dati = "Diagnostica Hardware"
    custom_data = None
    file_signatures = []
    csv_files_payload = []

    candidati_json = ["dati_macchine.json", "plant_telemetry.json", "bema_status.json", "e80_export.json"]
    for dir_path in [SPOOL_DIR, NETWORK_SHARE_DIR]:
        if not os.path.exists(dir_path):
            continue
        for nome_f in candidati_json:
            p = os.path.join(dir_path, nome_f)
            if os.path.exists(p):
                try:
                    mtime = os.path.getmtime(p)
                    with open(p, "r", encoding="utf-8") as f_in:
                        loaded = json.load(f_in)
                        if isinstance(loaded, dict):
                            custom_data = loaded
                            fonte_dati = f"{nome_f} [{dir_path}]"
                            file_signatures.append(f"{nome_f}:{int(mtime)}")
                            break
                except Exception:
                    pass
        if custom_data:
            break

    csv_found = []
    for dir_path in [SPOOL_DIR, NETWORK_SHARE_DIR]:
        if not os.path.exists(dir_path):
            continue
        try:
            for root_dir, _subdirs, files in os.walk(dir_path):
                for fname in files:
                    if fname.lower().endswith(".csv") and not fname.lower().startswith("esempio_"):
                        fpath = os.path.join(root_dir, fname)
                        if os.path.isfile(fpath):
                            rel_p = os.path.relpath(fpath, dir_path)
                            csv_found.append((os.path.getmtime(fpath), fname, fpath, dir_path, rel_p))
        except Exception:
            pass

    parsed_csv_bundle = None
    if csv_found:
        csv_found.sort(key=lambda x: x[0])
        merged_by_machine = {}
        merged_flat_sensors = {}
        merged_primary_meta = None
        for mtime, fname, fpath, dir_path, rel_p in csv_found[-50:]:
            file_signatures.append(f"{rel_p}:{int(mtime)}")
            try:
                with open(fpath, "r", encoding="utf-8-sig", errors="replace") as f_csv:
                    csv_text = f_csv.read(524288)
                    if csv_text.strip():
                        parsed_csv = parse_csv_telemetry_file(csv_text, fname, rel_p)
                        if parsed_csv:
                            for m_key, m_bucket in (parsed_csv.get("extracted_by_machine") or {}).items():
                                existing = merged_by_machine.get(m_key)
                                if existing:
                                    existing_metrics = existing.get("metrics") or {}
                                    existing_metrics.update(m_bucket.get("metrics") or {})
                                    existing.update({k: v for k, v in m_bucket.items() if k != "metrics" and v is not None})
                                    existing["metrics"] = existing_metrics
                                else:
                                    merged_by_machine[m_key] = dict(m_bucket, metrics=dict(m_bucket.get("metrics") or {}))
                            merged_flat_sensors.update(parsed_csv.get("flat_sensors") or {})
                            pm_cand = parsed_csv.get("primary_meta") or {}
                            if pm_cand and (not merged_primary_meta or pm_cand.get("macchinario_id") != "PLANT_GLOBAL"):
                                merged_primary_meta = pm_cand
                        if LAST_CSV_MTIMES.get(fpath) != mtime:
                            csv_files_payload.append({
                                "filename": fname,
                                "name": fname,
                                "relativePath": rel_p,
                                "mtime": mtime,
                                "content": csv_text,
                            })
                            LAST_CSV_MTIMES[fpath] = mtime
            except Exception:
                pass
        if merged_primary_meta or merged_by_machine or merged_flat_sensors:
            parsed_csv_bundle = {
                "primary_meta": merged_primary_meta or {},
                "extracted_by_machine": merged_by_machine,
                "flat_sensors": merged_flat_sensors,
            }
        if not custom_data:
            newest = csv_found[-1]
            fonte_dati = f"CSV {len(csv_found)} file (ultimo: {newest[4]}) [{newest[3]}]"

    use_sim_defaults = (custom_data is None) and (len(csv_found) == 0)
    macchinario_id = "bema-silkworm-01"
    nome_macchinario = f"Fasciatore BEMA Silkworm ({PLANT_NAME})"
    tipo_macchina = "BEMA_FASCIATORE"
    encyclopedia_id = None
    template_code = None
    stato_macchina = "IN_MARCIA"
    plc_error_code = 0
    extracted_by_machine = {}
    universal_metrics = {}

    sensors = {}
    if use_sim_defaults:
        sensors = {
            "velocitaRotazioneRpm": round(34.5 + ((ciclo_num % 4) * 0.15), 2),
            "temperaturaInverterC": round(51.5 + ((ciclo_num % 3) * 0.2), 2),
            "palletOra": 84,
            "vibrazioneCuscinettiG": 0.36,
            "pressioneAriaBar": 6.2,
            "tensioneFilmPreStiroPct": 295.0,
            "potenzaKw": 84.0,
            "correnteInverterA": 22.5,
            "batteriaSoC": 90.0
        }

    if parsed_csv_bundle:
        pm = parsed_csv_bundle.get("primary_meta") or {}
        macchinario_id = pm.get("macchinario_id") or macchinario_id
        nome_macchinario = pm.get("nome_macchinario") or nome_macchinario
        tipo_macchina = pm.get("tipo_macchina") or tipo_macchina
        encyclopedia_id = pm.get("encyclopedia_id")
        template_code = pm.get("template_code")
        stato_macchina = pm.get("stato") or stato_macchina
        plc_error_code = pm.get("plc_error_code", 0)
        extracted_by_machine = parsed_csv_bundle.get("extracted_by_machine") or {}
        sensors.update(parsed_csv_bundle.get("flat_sensors") or {})
        if extracted_by_machine:
            first_bucket = next(iter(extracted_by_machine.values()))
            universal_metrics = {**(first_bucket.get("metrics") or {}), "machines": extracted_by_machine}

    if custom_data:
        macchinario_id = custom_data.get("macchinarioId", macchinario_id)
        nome_macchinario = custom_data.get("nomeMacchinario", nome_macchinario)
        tipo_macchina = custom_data.get("tipoMacchina", tipo_macchina)
        encyclopedia_id = custom_data.get("encyclopediaId", encyclopedia_id)
        template_code = custom_data.get("templateCode", template_code)
        stato_macchina = str(custom_data.get("stato", stato_macchina))
        plc_error_code = custom_data.get("plcErrorCode", plc_error_code)
        if isinstance(custom_data.get("parametri"), dict):
            for k, v in custom_data["parametri"].items():
                try:
                    sensors[k] = float(v)
                except (TypeError, ValueError):
                    pass
        if isinstance(custom_data.get("lgv"), dict) and "batteriaSoC" in custom_data["lgv"]:
            try:
                sensors["batteriaSoC"] = float(custom_data["lgv"]["batteriaSoC"])
            except (TypeError, ValueError):
                pass

    return {
        "fonte_dati": fonte_dati,
        "file_signatures": file_signatures,
        "csv_files_payload": csv_files_payload,
        "has_local_csv": len(csv_found) > 0,
        "macchinario_id": macchinario_id,
        "nome_macchinario": nome_macchinario,
        "tipo_macchina": tipo_macchina,
        "encyclopedia_id": encyclopedia_id,
        "template_code": template_code,
        "machine_instance_id": macchinario_id,
        "stato": stato_macchina,
        "plc_error_code": plc_error_code,
        "sensors": sensors,
        "extracted_by_machine": extracted_by_machine,
        "universal_metrics": universal_metrics,
    }

def _evaluate_numeric_sensor(key: str, val: float, tracking_key: str, rules: dict, custom_map: dict, alerted_params: dict, now_sec: float):
    acc = ACCUMULATOR.setdefault(tracking_key, {"sum": 0.0, "min": val, "max": val, "count": 0})
    acc["sum"] += val
    acc["min"] = min(acc["min"], val)
    acc["max"] = max(acc["max"], val)
    acc["count"] += 1

    win = ROLLING_WINDOWS.setdefault(tracking_key, deque(maxlen=12))
    baseline = (sum(win) / len(win)) if len(win) >= 2 else None
    delta_pct = ((abs(val - baseline) / abs(baseline)) * 100.0) if (baseline is not None and abs(baseline) > 1e-6) else 0.0

    triggered_rule = None
    reason = None

    if key in VIBRATION_KEYS and rules.get("vibrations", {}).get("enabled", True):
        r = rules["vibrations"]
        max_abs = float(r.get("maxAbsoluteG", 0.50))
        max_delta = float(r.get("deltaPct", 20))
        if val > max_abs or (baseline is not None and delta_pct > max_delta):
            triggered_rule = "VIBRAZIONI_MECCANICHE"
            reason = f"Valore {val}g (Media recente: {round(baseline, 3) if baseline else val}g | Variazione: {round(delta_pct, 1)}%)"

    elif key in TEMPERATURE_KEYS and rules.get("temperatures", {}).get("enabled", True):
        r = rules["temperatures"]
        max_abs = float(r.get("maxAbsoluteC", 65.0))
        max_delta = float(r.get("deltaPct", 15))
        if val > max_abs or (baseline is not None and delta_pct > max_delta):
            triggered_rule = "TEMPERATURE_MOTORI"
            reason = f"Valore {val}°C (Media recente: {round(baseline, 1) if baseline else val}°C | Variazione: {round(delta_pct, 1)}%)"

    elif key in POWER_KEYS and rules.get("powerCurrent", {}).get("enabled", True):
        r = rules["powerCurrent"]
        max_abs = float(r.get("maxAbsoluteA", 48.0) if "corrente" in key.lower() else r.get("maxAbsoluteKw", 120.0))
        max_delta = float(r.get("deltaPct", 25))
        if val > max_abs or (baseline is not None and delta_pct > max_delta):
            triggered_rule = "ASSORBIMENTI_ELETTRICI"
            reason = f"Valore {val} (Media recente: {round(baseline, 2) if baseline else val} | Variazione: {round(delta_pct, 1)}%)"

    elif key in custom_map:
        r = custom_map[key]
        max_delta = float(r.get("deltaPct", 20))
        max_abs = r.get("maxAbsolute")
        abs_breach = False
        if max_abs is not None:
            if "soc" in key.lower():
                abs_breach = val < float(max_abs)
            else:
                abs_breach = val > float(max_abs)
        if abs_breach or (baseline is not None and delta_pct > max_delta):
            triggered_rule = f"CUSTOM_{key.upper()}"
            reason = f"Valore {val} (Media recente: {round(baseline, 2) if baseline else val} | Variazione: {round(delta_pct, 1)}%)"

    if triggered_rule:
        hits = CONSECUTIVE_BREACHES.get(tracking_key, 0) + 1
        CONSECUTIVE_BREACHES[tracking_key] = hits
        if hits >= ANTI_NOISE_READINGS:
            last_sent = LAST_ALERT_SENT_AT.get(tracking_key, 0)
            if hits == ANTI_NOISE_READINGS or (now_sec - last_sent >= 30):
                alerted_params[tracking_key] = {
                    "categoria": triggered_rule,
                    "parametro": key,
                    "valoreAttuale": val,
                    "mediaRecente": round(baseline, 3) if baseline is not None else val,
                    "variazionePct": round(delta_pct, 2),
                    "lettureConsecutive": hits,
                    "motivo": reason
                }
                LAST_ALERT_SENT_AT[tracking_key] = now_sec
    else:
        CONSECUTIVE_BREACHES[tracking_key] = 0
        win.append(val)

def evaluate_rules_and_update(snapshot: dict):
    rules = POLICY_CONFIG.get("alertRules", {})
    sensors = snapshot["sensors"]
    now_sec = time.time()

    custom_map = {}
    for item in (rules.get("customParams") or []):
        if isinstance(item, dict) and item.get("key") and item.get("enabled"):
            custom_map[item["key"]] = item

    alerted_params = {}

    # 1. Check PLC operational state & error code
    plc_rule = rules.get("plcErrors", {"enabled": True, "immediateBypassAntiNoise": True})
    if plc_rule.get("enabled", True):
        stato_up = str(snapshot["stato"] or "").upper()
        err_code = snapshot.get("plc_error_code", 0)
        is_plc_fault = (
            any(w in stato_up for w in PLC_ALERT_WORDS)
            or (isinstance(err_code, (int, float)) and err_code != 0)
            or (isinstance(err_code, str) and err_code.strip() not in ("", "0", "NONE", "OK"))
        )
        if is_plc_fault:
            CONSECUTIVE_BREACHES["__plc_state__"] = CONSECUTIVE_BREACHES.get("__plc_state__", 0) + 1
            req = 1 if plc_rule.get("immediateBypassAntiNoise", True) else ANTI_NOISE_READINGS
            if CONSECUTIVE_BREACHES["__plc_state__"] >= req:
                last_sent = LAST_ALERT_SENT_AT.get("__plc_state__", 0)
                if CONSECUTIVE_BREACHES["__plc_state__"] == req or (now_sec - last_sent >= 30):
                    alerted_params["plcStatoOperativo"] = {
                        "stato": snapshot["stato"],
                        "plcErrorCode": err_code,
                        "motivo": "Blocco / Fermo anomalo / Errore PLC rilevato",
                        "letureConsecutive": CONSECUTIVE_BREACHES["__plc_state__"]
                    }
                    LAST_ALERT_SENT_AT["__plc_state__"] = now_sec
        else:
            CONSECUTIVE_BREACHES["__plc_state__"] = 0

    # 2. Check flat/primary numeric sensors
    for key, val in sensors.items():
        if isinstance(val, (int, float)):
            _evaluate_numeric_sensor(key, float(val), key, rules, custom_map, alerted_params, now_sec)

    # 3. Check isolated per-machine CSV telemetry (G1-G4 & E80)
    for m_id, m_bucket in (snapshot.get("extracted_by_machine") or {}).items():
        if not isinstance(m_bucket, dict):
            continue
        if plc_rule.get("enabled", True):
            m_state = str(m_bucket.get("operationalState") or "").upper()
            m_alarm = str(m_bucket.get("alarmCode") or "").strip()
            if any(w in m_state for w in PLC_ALERT_WORDS) or (m_alarm and m_alarm.upper() not in ("0", "NONE", "OK")):
                b_key = f"{m_id}::plcStato"
                CONSECUTIVE_BREACHES[b_key] = CONSECUTIVE_BREACHES.get(b_key, 0) + 1
                req = 1 if plc_rule.get("immediateBypassAntiNoise", True) else ANTI_NOISE_READINGS
                if CONSECUTIVE_BREACHES[b_key] >= req:
                    last_sent = LAST_ALERT_SENT_AT.get(b_key, 0)
                    if CONSECUTIVE_BREACHES[b_key] == req or (now_sec - last_sent >= 30):
                        alerted_params[b_key] = {
                            "machineInstanceId": m_id,
                            "encyclopediaId": m_bucket.get("encyclopediaId"),
                            "templateCode": m_bucket.get("templateCode"),
                            "stato": m_state,
                            "plcErrorCode": m_alarm,
                            "motivo": f"Anomalia macchina {m_id}: {m_state} / {m_alarm}",
                            "letureConsecutive": CONSECUTIVE_BREACHES[b_key],
                        }
                        LAST_ALERT_SENT_AT[b_key] = now_sec
            else:
                CONSECUTIVE_BREACHES[f"{m_id}::plcStato"] = 0

        for m_k, m_v in (m_bucket.get("metrics") or {}).items():
            if isinstance(m_v, (int, float)):
                _evaluate_numeric_sensor(m_k, float(m_v), f"{m_id}::{m_k}", rules, custom_map, alerted_params, now_sec)

    return alerted_params

def post_signed_packet(packet_type: str, snapshot: dict, selective_params: dict, alerted_params=None, summary_stats=None):
    t_str = time.strftime("%H:%M:%S")
    payload = {
        "clientType": "PHYSICAL_PC_DAEMON",
        "isPhysicalPC": True,
        "packetType": packet_type,
        "gateway_key": GATEWAY_KEY,
        "macAddress": REAL_MAC,
        "plantId": PLANT_ID,
        "plantName": PLANT_NAME,
        "spoolPath": SPOOL_DIR,
        "networkSharePath": NETWORK_SHARE_DIR,
        "hasLocalCsv": snapshot["has_local_csv"],
        "fileSignature": "|".join(snapshot["file_signatures"]) if snapshot["file_signatures"] else None,
        "csvFiles": snapshot["csv_files_payload"] if snapshot["csv_files_payload"] else None,
        "macchinarioId": snapshot["macchinario_id"],
        "machineInstanceId": snapshot.get("machine_instance_id") or snapshot["macchinario_id"],
        "encyclopediaId": snapshot.get("encyclopedia_id"),
        "templateCode": snapshot.get("template_code"),
        "nomeMacchinario": snapshot["nome_macchinario"],
        "tipoMacchina": snapshot["tipo_macchina"],
        "stato": "ALLARME" if packet_type == "ALERT_5S" else snapshot["stato"],
        "timestamp": time.time(),
        "info": f"PC: {REAL_HOST} [MAC: {REAL_MAC}] - {REAL_OS} [{packet_type}]",
        "nodeMetadata": {
            "hostname": REAL_HOST,
            "macAddress": REAL_MAC,
            "os": f"Windows IPC ({REAL_OS})" if "Windows" in REAL_OS else REAL_OS,
            "system": platform.system(),
            "arch": REAL_ARCH,
            "pythonVersion": PY_VER,
            "fonteDati": snapshot["fonte_dati"],
            "plantId": PLANT_ID,
            "plantName": PLANT_NAME
        },
        "parametri": {
            **selective_params,
            "cadenzaControlloLocaleSec": int(LOCAL_CHECK_INTERVAL_SEC),
            "cadenzaRiepilogoMin": SUMMARY_INTERVAL_MIN,
            "pcHostSorgente": REAL_HOST,
            "macAddress": REAL_MAC
        }
    }
    if snapshot.get("universal_metrics"):
        payload["universalMetrics"] = snapshot["universal_metrics"]
    if snapshot.get("extracted_by_machine"):
        payload["extractedByMachine"] = snapshot["extracted_by_machine"]
    if alerted_params:
        payload["alertedParams"] = alerted_params
    if summary_stats:
        payload["summaryStats"] = summary_stats

    raw_body = json.dumps(payload, ensure_ascii=False)
    headers = sign_and_prepare_headers(raw_body, packet_type)

    try:
        t_start = time.time()
        res = requests.post(PUSH_ENDPOINT, data=raw_body.encode("utf-8"), headers=headers, timeout=12)
        durata_ms = int((time.time() - t_start) * 1000)
        if res.status_code == 200:
            pkt_id = "ok"
            try:
                resp_data = res.json()
                pkt_id = resp_data.get("packetId", pkt_id)
            except Exception:
                pass
            print(f"[{t_str}] [{packet_type} 200 OK] Inviato in {durata_ms}ms | ID: {pkt_id} | Campi: {list(selective_params.keys())}")
        else:
            print(f"[{t_str}] [{packet_type} HTTP {res.status_code}] {res.text[:120]}")
    except Exception as e:
        print(f"[{t_str}] [ERRORE TRASMISSIONE {packet_type}] {e}")

def main_loop():
    global LAST_SUMMARY_SENT_AT, ACCUMULATOR
    print("[1/2] Invio handshake iniziale certificato...")
    invia_handshake()
    sync_remote_policy()

    print(f"[2/2] Ciclo fisso ogni {int(LOCAL_CHECK_INTERVAL_SEC)}s avviato. Invio selettivo su allerta; riepilogo normale ogni {SUMMARY_INTERVAL_MIN} min.\\n")
    ciclo = 1
    try:
        while True:
            t_str = time.strftime("%H:%M:%S")
            if ciclo % 12 == 0:
                sync_remote_policy()

            snapshot = read_local_machine_snapshot(ciclo)
            alerted = evaluate_rules_and_update(snapshot)

            # A) Selettivo 5s: invia SOLO i parametri che hanno generato allerta
            if alerted:
                selective_fields = {}
                for k, info in alerted.items():
                    if k == "plcStatoOperativo" or k.endswith("::plcStato"):
                        selective_fields["plcErrorCode"] = info.get("plcErrorCode")
                        selective_fields["allarmeAttivo"] = info.get("motivo")
                    else:
                        param_name = info.get("parametro") or k
                        selective_fields[param_name] = info.get("valoreAttuale")
                print(f"[{t_str}] [ALLERTA SELETTIVA 5s] Anomalia confermata su: {list(alerted.keys())} -> invio immediato selettivo.")
                post_signed_packet("ALERT_5S", snapshot, selective_fields, alerted_params=alerted)

            # B) Riepilogo normale >= 20 min (medie e picchi del periodo)
            elapsed_since_summary = time.time() - LAST_SUMMARY_SENT_AT
            summary_interval_sec = max(MIN_SUMMARY_MINUTES, SUMMARY_INTERVAL_MIN) * 60.0
            if elapsed_since_summary >= summary_interval_sec or snapshot["csv_files_payload"]:
                averages = {}
                peaks = {}
                sample_count = 0
                for k, stats in ACCUMULATOR.items():
                    if "::" in k:
                        continue
                    cnt = max(1, stats["count"])
                    sample_count = max(sample_count, cnt)
                    averages[k] = round(stats["sum"] / cnt, 3)
                    peaks[k] = {"min": round(stats["min"], 3), "max": round(stats["max"], 3)}

                summary_stats = {
                    "windowMinutes": round(elapsed_since_summary / 60.0, 1),
                    "sampleCount": sample_count,
                    "averages": averages,
                    "peaks": peaks
                }
                post_signed_packet("SUMMARY_20M", snapshot, averages or snapshot["sensors"], summary_stats=summary_stats)
                ACCUMULATOR = {}
                LAST_SUMMARY_SENT_AT = time.time()
            elif not alerted:
                rem_min = max(0, int((summary_interval_sec - elapsed_since_summary) // 60))
                print(f"[{t_str}] [CONTROLLO 5s NORMALE] Nessun invio cloud (prossimo riepilogo tra ~{rem_min}m).")

            ciclo += 1
            time.sleep(LOCAL_CHECK_INTERVAL_SEC)
    except KeyboardInterrupt:
        print("\\n[ARRESTO] Demone interrotto dall'utente.")
        sys.exit(0)

if __name__ == "__main__":
    main_loop()
`;
}

export function buildLinuxServiceContent(params: DaemonBundleParams): string {
  const policy = params.policy || createDefaultTelemetryPolicyConfig();
  const summaryMinutes = Math.max(MIN_NORMAL_SUMMARY_MINUTES, Math.floor(policy.normalSummaryIntervalMinutes || 20));
  const antiNoise = Math.max(1, Math.floor(policy.antiNoiseConsecutiveReadings || 2));
  return `[Unit]
Description=JOKER 80 SM.I.LE80 Industrial Telemetry Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=root
WorkingDirectory=/opt/smile80-daemon
ExecStart=/opt/smile80-daemon/venv/bin/python3 /opt/smile80-daemon/smile80_daemon.py
Restart=always
RestartSec=5
Environment=JOKER80_URL=${params.serverOrigin}
Environment=INDUSTRIAL_GATEWAY_KEY=${params.gatewayKey}
Environment=PLANT_NAME=${params.plantName}
Environment=PLANT_ID=${params.plantId}
Environment=NORMAL_SUMMARY_INTERVAL_MIN=${summaryMinutes}
Environment=ANTI_NOISE_READINGS=${antiNoise}
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target`;
}

export function buildMacPlistContent(params: DaemonBundleParams): string {
  const policy = params.policy || createDefaultTelemetryPolicyConfig();
  const summaryMinutes = Math.max(MIN_NORMAL_SUMMARY_MINUTES, Math.floor(policy.normalSummaryIntervalMinutes || 20));
  const antiNoise = Math.max(1, Math.floor(policy.antiNoiseConsecutiveReadings || 2));
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.smile80.joker80.daemon</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/bin/python3</string>
        <string>/Users/Shared/smile80-daemon/smile80_daemon.py</string>
    </array>
    <key>EnvironmentVariables</key>
    <dict>
        <key>JOKER80_URL</key>
        <string>${params.serverOrigin}</string>
        <key>INDUSTRIAL_GATEWAY_KEY</key>
        <string>${params.gatewayKey}</string>
        <key>PLANT_NAME</key>
        <string>${params.plantName}</string>
        <key>PLANT_ID</key>
        <string>${params.plantId}</string>
        <key>NORMAL_SUMMARY_INTERVAL_MIN</key>
        <string>${summaryMinutes}</string>
        <key>ANTI_NOISE_READINGS</key>
        <string>${antiNoise}</string>
    </dict>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/tmp/smile80_daemon.log</string>
    <key>StandardErrorPath</key>
    <string>/tmp/smile80_daemon.err</string>
</dict>
</plist>`;
}

export function buildLinuxInstallContent(params: DaemonBundleParams): string {
  const py = buildPythonDaemonSource(params);
  const svc = buildLinuxServiceContent(params);
  return `#!/usr/bin/env bash
set -e
echo "[1/4] Creazione directory /opt/smile80-daemon e spool..."
sudo mkdir -p /opt/smile80-daemon/spool
if ls *.pfx* 1> /dev/null 2>&1; then
    sudo cp *.pfx* /opt/smile80-daemon/ 2>/dev/null || true
    echo "[OK] Certificato NIS2 rilevato e posizionato in /opt/smile80-daemon/"
fi
cd /opt/smile80-daemon
python3 -m venv venv || virtualenv venv
./venv/bin/pip install requests
cat << 'EOF' > smile80_daemon.py
${py}
EOF
chmod +x smile80_daemon.py
cat << 'EOF' > /etc/systemd/system/smile80-daemon.service
${svc}
EOF
systemctl daemon-reload
systemctl enable smile80-daemon.service
systemctl restart smile80-daemon.service
echo "[OK] Demone SM.I.LE80 installato (Controllo fisso 5s, Riepilogo >=20m) con firma HMAC + NIS2!"
`;
}

export function buildMacInstallContent(params: DaemonBundleParams): string {
  const py = buildPythonDaemonSource(params);
  const plist = buildMacPlistContent(params);
  return `#!/usr/bin/env bash
set -e
INSTALL_DIR="$HOME/smile80-daemon"
PLIST_NAME="com.smile80.joker80.daemon.plist"
LAUNCH_AGENTS_DIR="$HOME/Library/LaunchAgents"

mkdir -p "$INSTALL_DIR/spool"
mkdir -p "$LAUNCH_AGENTS_DIR"

if ls *.pfx* 1> /dev/null 2>&1; then
    cp *.pfx* "$INSTALL_DIR/" 2>/dev/null || true
    echo "[OK] Certificato NIS2 rilevato e posizionato in $INSTALL_DIR/"
fi

pip3 install --user requests || python3 -m pip install requests
cat << 'EOF' > "$INSTALL_DIR/smile80_daemon.py"
${py}
EOF
chmod +x "$INSTALL_DIR/smile80_daemon.py"

cat << 'EOF' > "$LAUNCH_AGENTS_DIR/$PLIST_NAME"
${plist}
EOF

launchctl unload "$LAUNCH_AGENTS_DIR/$PLIST_NAME" 2>/dev/null || true
launchctl load "$LAUNCH_AGENTS_DIR/$PLIST_NAME"
echo "[OK] Demone SM.I.LE80 installato su Mac Apple (Controllo fisso 5s, Riepilogo >=20m)!"
`;
}

export function buildWindowsBatContent(params: DaemonBundleParams): string {
  const policy = params.policy || createDefaultTelemetryPolicyConfig();
  const summaryMinutes = Math.max(MIN_NORMAL_SUMMARY_MINUTES, Math.floor(policy.normalSummaryIntervalMinutes || 20));
  const antiNoise = Math.max(1, Math.floor(policy.antiNoiseConsecutiveReadings || 2));
  const py = buildPythonDaemonSource(params);
  const b64 = encodeBase64Utf8(py);
  const b64Lines = (b64.match(/.{1,64}/g) || [b64]).join('\r\n');

  const raw = `@echo off
setlocal

if not "%~1"=="--no-relaunch" (
    cmd.exe /k ""%~f0" --no-relaunch %*"
    exit /b
)
set "SELF_BAT=%~f0"
shift /1

title JOKER 80 Industrial Gateway Telemetry Daemon
color 0A

if not exist "C:\\JOKER80" mkdir "C:\\JOKER80" >nul 2>nul
if not exist "C:\\JOKER80\\spool" mkdir "C:\\JOKER80\\spool" >nul 2>nul

if exist "%~dp0*.pfx" copy /y "%~dp0*.pfx" "C:\\JOKER80\\" >nul 2>nul
if exist "%~dp0*.pfx.txt" copy /y "%~dp0*.pfx.txt" "C:\\JOKER80\\" >nul 2>nul
if exist "%~dp0certificato_nis2*.txt" copy /y "%~dp0certificato_nis2*.txt" "C:\\JOKER80\\" >nul 2>nul

cd /d "C:\\JOKER80"

echo ==============================================================================
echo JOKER 80 - SM.I.LE80 Industrial Telemetry Daemon (Windows IPC)
echo Controllo locale fisso: 5s - Invio selettivo anomalie - Riepilogo ${summaryMinutes}m
echo Cartella di lavoro: %CD%
echo ==============================================================================
echo.

set "JOKER80_URL=${params.serverOrigin}"
set "INDUSTRIAL_GATEWAY_KEY=${params.gatewayKey}"
set "NORMAL_SUMMARY_INTERVAL_MIN=${summaryMinutes}"
set "ANTI_NOISE_READINGS=${antiNoise}"
set "PYTHONUNBUFFERED=1"
set "REAL_HOSTNAME=%COMPUTERNAME%"
set "REAL_OS=%OS%"

echo [1/3] Rilevamento runtime Python...
set "PYTHON_CMD="

py -3 -c "import sys; print(sys.version)" >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    set "PYTHON_CMD=py -3"
    goto PYTHON_TROVATO
)

python -c "import sys; print(sys.version)" >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    set "PYTHON_CMD=python"
    goto PYTHON_TROVATO
)

if exist "%LOCALAPPDATA%\\Programs\\Python\\Python313\\python.exe" set "PYTHON_CMD=%LOCALAPPDATA%\\Programs\\Python\\Python313\\python.exe" & goto PYTHON_TROVATO
if exist "%LOCALAPPDATA%\\Programs\\Python\\Python312\\python.exe" set "PYTHON_CMD=%LOCALAPPDATA%\\Programs\\Python\\Python312\\python.exe" & goto PYTHON_TROVATO
if exist "%LOCALAPPDATA%\\Programs\\Python\\Python311\\python.exe" set "PYTHON_CMD=%LOCALAPPDATA%\\Programs\\Python\\Python311\\python.exe" & goto PYTHON_TROVATO

echo [ERRORE] Python non installato o non presente nel PATH. Scaricalo da https://www.python.org/downloads/
pause
goto :EOF

:PYTHON_TROVATO
echo [OK] Runtime Python identificato: %PYTHON_CMD%

echo [2/3] Verifica libreria 'requests'...
%PYTHON_CMD% -c "import requests" >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    call %PYTHON_CMD% -m pip install --quiet requests
)

echo [3/3] Scrittura script smile80_daemon.py...
if exist "C:\\JOKER80\\smile80_daemon.py" del /f /q "C:\\JOKER80\\smile80_daemon.py" >nul 2>nul
if exist "C:\\JOKER80\\smile80_daemon.b64" del /f /q "C:\\JOKER80\\smile80_daemon.b64" >nul 2>nul
certutil -f -decode "%SELF_BAT%" "C:\\JOKER80\\smile80_daemon.py" >nul 2>nul
if exist "C:\\JOKER80\\smile80_daemon.py" goto LOOP_RUN
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:SELF_BAT); $s=$t.IndexOf('-----BEGIN '+'CERTIFICATE-----'); $e=$t.IndexOf('-----END '+'CERTIFICATE-----'); if($s -ge 0 -and $e -gt $s){$m=$t.Substring($s+27,$e-$s-27) -replace '\\s',''; [IO.File]::WriteAllBytes('C:\\JOKER80\\smile80_daemon.py',[Convert]::FromBase64String($m))}" >nul 2>nul
if exist "C:\\JOKER80\\smile80_daemon.py" goto LOOP_RUN
echo [ERRORE] Impossibile estrarre smile80_daemon.py dal file .bat.
pause
exit /b 1

:LOOP_RUN
echo.
echo Avvio demone: controllo locale ogni 5s, riepilogo normale ogni ${summaryMinutes} min...
%PYTHON_CMD% smile80_daemon.py
echo.
echo Premi un tasto per riavviare o chiudi la finestra.
pause
goto LOOP_RUN

exit /b 0

-----BEGIN CERTIFICATE-----
${b64Lines}
-----END CERTIFICATE-----
`;

  return raw.replace(/\r?\n/g, '\r\n');
}

export function buildDockerComposeContent(params: DaemonBundleParams): string {
  const policy = params.policy || createDefaultTelemetryPolicyConfig();
  const summaryMinutes = Math.max(MIN_NORMAL_SUMMARY_MINUTES, Math.floor(policy.normalSummaryIntervalMinutes || 20));
  const antiNoise = Math.max(1, Math.floor(policy.antiNoiseConsecutiveReadings || 2));
  return `version: '3.8'
services:
  smile80-telemetry-daemon:
    image: python:3.11-slim
    container_name: smile80_telemetry_daemon
    restart: always
    environment:
      - JOKER80_URL=${params.serverOrigin}
      - INDUSTRIAL_GATEWAY_KEY=${params.gatewayKey}
      - PLANT_NAME=${params.plantName}
      - PLANT_ID=${params.plantId}
      - NORMAL_SUMMARY_INTERVAL_MIN=${summaryMinutes}
      - ANTI_NOISE_READINGS=${antiNoise}
    command: >
      sh -c "pip install requests &&
             curl -fsSL '${params.serverOrigin}/api/daemon/download/python?gatewayKey=${encodeURIComponent(params.gatewayKey)}&plantId=${encodeURIComponent(params.plantId)}&plantName=${encodeURIComponent(params.plantName)}' -o /app/smile80_daemon.py &&
             python /app/smile80_daemon.py"
    working_dir: /app`;
}
