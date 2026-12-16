#!/usr/bin/env python3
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

SERVER_URL = os.environ.get("JOKER80_URL", "http://localhost:3000").rstrip("/")
GATEWAY_KEY = os.environ.get("INDUSTRIAL_GATEWAY_KEY", "JOKER80-NIS2-PEDRIGNANO-GW-2026")
PLANT_NAME = os.environ.get("PLANT_NAME", "Barilla - Stabilimento Pedrignano")
PLANT_ID = os.environ.get("PLANT_ID", "barilla")

LOCAL_CHECK_INTERVAL_SEC = 5.0
MIN_SUMMARY_MINUTES = 20

DEFAULT_POLICY_B64 = os.environ.get("JOKER80_POLICY_B64", "")
if DEFAULT_POLICY_B64:
    try:
        POLICY_CONFIG = json.loads(base64.b64decode(DEFAULT_POLICY_B64).decode("utf-8"))
    except Exception:
        POLICY_CONFIG = {}
else:
    POLICY_CONFIG = {}

if not POLICY_CONFIG:
    POLICY_CONFIG = {
        "localCheckIntervalSec": 5,
        "normalSummaryIntervalMinutes": max(MIN_SUMMARY_MINUTES, int(os.environ.get("NORMAL_SUMMARY_INTERVAL_MIN", "20"))),
        "antiNoiseConsecutiveReadings": max(1, int(os.environ.get("ANTI_NOISE_READINGS", "2"))),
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
    int(os.environ.get("NORMAL_SUMMARY_INTERVAL_MIN", POLICY_CONFIG.get("normalSummaryIntervalMinutes", 20)))
)
ANTI_NOISE_READINGS = max(
    1,
    int(os.environ.get("ANTI_NOISE_READINGS", POLICY_CONFIG.get("antiNoiseConsecutiveReadings", 2)))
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
    "C:\\JOKER80\\spool" if platform.system() == "Windows"
    else os.path.expanduser("~/smile80-daemon/spool") if platform.system() == "Darwin"
    else "/opt/smile80-daemon/spool"
)
os.makedirs(SPOOL_DIR, exist_ok=True)

NETWORK_SHARE_DIR = os.environ.get("NETWORK_SHARE_DIR") or (
    r"\\server-stabilimento\e80_export" if platform.system() == "Windows"
    else "/Volumes/e80_export" if platform.system() == "Darwin"
    else "/mnt/server-stabilimento/e80_export"
)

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
ROLLING_WINDOWS = {}
CONSECUTIVE_BREACHES = {}
LAST_ALERT_SENT_AT = {}
ACCUMULATOR = {}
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

    custom_map = {}
    for item in (rules.get("customParams") or []):
        if isinstance(item, dict) and item.get("key") and item.get("enabled"):
            custom_map[item["key"]] = item

    alerted_params = {}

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
                        "lettureConsecutive": CONSECUTIVE_BREACHES["__plc_state__"]
                    }
                    LAST_ALERT_SENT_AT["__plc_state__"] = now_sec
        else:
            CONSECUTIVE_BREACHES["__plc_state__"] = 0

    for key, val in sensors.items():
        if not isinstance(val, (int, float)):
            continue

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
            print(f"[{t_str}] [{packet_type} 200 OK] Inviato in {durata_ms}ms | ID: {pkt_id}")
        else:
            print(f"[{t_str}] [{packet_type} HTTP {res.status_code}] {res.text[:120]}")
    except Exception as e:
        print(f"[{t_str}] [ERRORE TRASMISSIONE {packet_type}] {e}")

def main_loop():
    global LAST_SUMMARY_SENT_AT, ACCUMULATOR
    print("[1/2] Invio handshake iniziale certificato...")
    invia_handshake()
    sync_remote_policy()

    print(f"[2/2] Ciclo fisso ogni {int(LOCAL_CHECK_INTERVAL_SEC)}s avviato. Invio selettivo su allerta; riepilogo normale ogni {SUMMARY_INTERVAL_MIN} min.\n")
    ciclo = 1
    try:
        while True:
            t_str = time.strftime("%H:%M:%S")
            if ciclo % 12 == 0:
                sync_remote_policy()

            snapshot = read_local_machine_snapshot(ciclo)
            alerted = evaluate_rules_and_update(snapshot)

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
        print("\n[ARRESTO] Demone interrotto dall'utente.")
        sys.exit(0)

if __name__ == "__main__":
    main_loop()
