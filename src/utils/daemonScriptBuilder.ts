import {
  createDefaultTelemetryPolicyConfig,
  LOCAL_CHECK_INTERVAL_SEC,
  MIN_NORMAL_SUMMARY_MINUTES,
  type TelemetryDaemonPolicyConfig,
} from '../types/telemetryPolicy.ts';

export interface DaemonBundleParams {
  serverOrigin: string;
  gatewayKey: string;
  plantId: string;
  plantName: string;
  azienda?: string;
  endpoint?: string;
  policy?: TelemetryDaemonPolicyConfig;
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

  const safeOrigin = params.serverOrigin || 'http://localhost:3000';
  const safeKey = params.gatewayKey || 'JOKER80-NIS2-PEDRIGNANO-GW-2026';
  const safePlantName = (params.plantName || 'Stabilimento JOKER 80').replace(/"/g, '\\"');
  const safePlantId = (params.plantId || 'barilla').replace(/"/g, '\\"');
  const safePolicyB64 = encodeBase64Utf8(policyJson);

  return `#!/usr/bin/env python3
"""
JOKER 80 - SM.I.LE80 Industrial Gateway Telemetry Daemon
Modulo M2M per PC Fisico / IPC di Stabilimento (Controllo Fisso 5s + Invio Selettivo Allerta + Riepilogo >= 20m)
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
from collections import deque
import requests

print("==============================================================================")
print("  JOKER 80 - SM.I.LE80 Industrial Gateway Telemetry Daemon (M2M)")
print("  Controllo locale fisso: 5s | Invio selettivo anomalie | Riepilogo >= 20m")
print("==============================================================================")

SERVER_URL = os.environ.get("JOKER80_URL", "${safeOrigin}").rstrip("/")
GATEWAY_KEY = os.environ.get("INDUSTRIAL_GATEWAY_KEY", "${safeKey}")
PLANT_NAME = os.environ.get("PLANT_NAME", "${safePlantName}")
PLANT_ID = os.environ.get("PLANT_ID", "${safePlantId}")

# REGOLA ARCHITETTURALE: Controllo locale fisso e NON modificabile a 5 secondi
LOCAL_CHECK_INTERVAL_SEC = 5.0
MIN_SUMMARY_MINUTES = 20

DEFAULT_POLICY_B64 = os.environ.get("JOKER80_POLICY_B64", "${safePolicyB64}")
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
        res = requests.get(CONFIG_ENDPOINT, headers={"X-Industrial-Gateway-Key": GATEWAY_KEY}, timeout=6)
        if res.status_code == 200:
            data = res.json()
            cfg = data.get("config") if isinstance(data, dict) else None
            if isinstance(cfg, dict):
                POLICY_CONFIG = cfg
                SUMMARY_INTERVAL_MIN = max(MIN_SUMMARY_MINUTES, int(cfg.get("normalSummaryIntervalMinutes", SUMMARY_INTERVAL_MIN)))
                ANTI_NOISE_READINGS = max(1, int(cfg.get("antiNoiseConsecutiveReadings", ANTI_NOISE_READINGS)))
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
            print(f"[{t_str}] [HANDSHAKE OK] PC '{REAL_HOST}' (MAC: {REAL_MAC}) certificato al cloud JOKER 80.")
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

VIBRATION_KEYS = {"vibrazioneCuscinettiG", "vibrazione_cuscinetti_g", "accelerazione_g", "vibrazione_g"}
TEMPERATURE_KEYS = {"temperaturaInverterC", "temperatura_inverter_c", "temperaturaBatterieC", "temperatura_batterie_c", "tempTestinaTermicaC", "temp_testina_termica_c"}
POWER_KEYS = {"potenzaKw", "potenza_erogata_totale_kw", "correnteInverterA", "corrente_inverter_a"}
PLC_ALERT_WORDS = ("ALLARME", "BLOCCO", "FERMO", "EMERGENZA", "FAULT", "ERRORE", "STOP", "CRITICAL")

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
            for fname in os.listdir(dir_path):
                if fname.lower().endswith(".csv") and not fname.lower().startswith("esempio_"):
                    fpath = os.path.join(dir_path, fname)
                    if os.path.isfile(fpath):
                        csv_found.append((os.path.getmtime(fpath), fname, fpath, dir_path))
        except Exception:
            pass

    if csv_found:
        csv_found.sort(key=lambda x: x[0])
        for mtime, fname, fpath, dir_path in csv_found[-4:]:
            file_signatures.append(f"{fname}:{int(mtime)}")
            if LAST_CSV_MTIMES.get(fpath) != mtime:
                try:
                    with open(fpath, "r", encoding="utf-8", errors="replace") as f_csv:
                        csv_text = f_csv.read(524288)
                        if csv_text.strip():
                            csv_files_payload.append({"filename": fname, "mtime": mtime, "content": csv_text})
                            LAST_CSV_MTIMES[fpath] = mtime
                except Exception:
                    pass
        if not custom_data:
            newest = csv_found[-1]
            fonte_dati = f"CSV {newest[1]} [{newest[3]}]"

    use_sim_defaults = (custom_data is None) and (len(csv_found) == 0)
    macchinario_id = "bema-silkworm-01"
    nome_macchinario = f"Fasciatore BEMA Silkworm ({PLANT_NAME})"
    tipo_macchina = "BEMA_FASCIATORE"
    stato_macchina = "IN_MARCIA"
    plc_error_code = 0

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

    if custom_data:
        macchinario_id = custom_data.get("macchinarioId", macchinario_id)
        nome_macchinario = custom_data.get("nomeMacchinario", nome_macchinario)
        tipo_macchina = custom_data.get("tipoMacchina", tipo_macchina)
        stato_macchina = str(custom_data.get("stato", stato_macchina))
        plc_error_code = custom_data.get("plcErrorCode", 0)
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
        "stato": stato_macchina,
        "plc_error_code": plc_error_code,
        "sensors": sensors
    }

def evaluate_rules_and_update(snapshot: dict):
    rules = POLICY_CONFIG.get("alertRules", {})
    sensors = snapshot["sensors"]
    now_sec = time.time()

    # Build lookup map for configured custom params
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

    # 2. Check numeric sensors against enabled category rules + custom rules + anti-noise
    for key, val in sensors.items():
        if not isinstance(val, (int, float)):
            continue

        # Accumulate stats for normal >= 20m summary
        acc = ACCUMULATOR.setdefault(key, {"sum": 0.0, "min": val, "max": val, "count": 0})
        acc["sum"] += val
        acc["min"] = min(acc["min"], val)
        acc["max"] = max(acc["max"], val)
        acc["count"] += 1

        win = ROLLING_WINDOWS.setdefault(key, deque(maxlen=12))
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
            hits = CONSECUTIVE_BREACHES.get(key, 0) + 1
            CONSECUTIVE_BREACHES[key] = hits
            if hits >= ANTI_NOISE_READINGS:
                last_sent = LAST_ALERT_SENT_AT.get(key, 0)
                if hits == ANTI_NOISE_READINGS or (now_sec - last_sent >= 30):
                    alerted_params[key] = {
                        "categoria": triggered_rule,
                        "valoreAttuale": val,
                        "mediaRecente": round(baseline, 3) if baseline is not None else val,
                        "variazionePct": round(delta_pct, 2),
                        "lettureConsecutive": hits,
                        "motivo": reason
                    }
                    LAST_ALERT_SENT_AT[key] = now_sec
        else:
            CONSECUTIVE_BREACHES[key] = 0
            # Append normal reading to rolling baseline so anomalies don't pollute baseline
            win.append(val)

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
                    if k == "plcStatoOperativo":
                        selective_fields["plcErrorCode"] = info.get("plcErrorCode")
                        selective_fields["allarmeAttivo"] = info.get("motivo")
                    else:
                        selective_fields[k] = info.get("valoreAttuale")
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
  const b64Lines = (b64.match(/.{1,64}/g) || [b64]).map(l => `echo ${l}`).join('\r\n');

  const raw = `@echo off
setlocal

if not "%~1"=="--no-relaunch" (
    cmd.exe /k ""%~f0" --no-relaunch %*"
    exit /b
)
shift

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
echo Controllo locale fisso: 5s | Invio selettivo anomalie | Riepilogo ${summaryMinutes}m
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
(
echo -----BEGIN CERTIFICATE-----
${b64Lines}
echo -----END CERTIFICATE-----
) > smile80_daemon.b64
certutil -decode smile80_daemon.b64 smile80_daemon.py >nul 2>nul
del /f /q smile80_daemon.b64 >nul 2>nul

if not exist "smile80_daemon.py" (
    powershell -NoProfile -ExecutionPolicy Bypass -Command "[System.IO.File]::WriteAllBytes('smile80_daemon.py', [System.Convert]::FromBase64String('${b64}'))" >nul 2>nul
)

:LOOP_RUN
echo.
echo Avvio demone: controllo locale ogni 5s, riepilogo normale ogni ${summaryMinutes} min...
%PYTHON_CMD% smile80_daemon.py
echo.
echo Premi un tasto per riavviare o chiudi la finestra.
pause
goto LOOP_RUN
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
