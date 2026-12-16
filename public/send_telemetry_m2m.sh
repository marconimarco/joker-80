#!/usr/bin/env bash
# JOKER 80 - Invio Telemetria M2M Firmato HMAC-SHA256 (Linux / macOS)
set -e

TARGET_URL="${JOKER80_URL:-http://localhost:3000}"
GATEWAY_KEY="${INDUSTRIAL_GATEWAY_KEY:-JOKER80-NIS2-PEDRIGNANO-GW-2026}"
PLANT_ID="${PLANT_ID:-barilla}"
PLANT_NAME="${PLANT_NAME:-Barilla - Stabilimento Pedrignano}"

TS_MS="$(($(date +%s) * 1000))"
PAYLOAD="{\"clientType\":\"PHYSICAL_PC_DAEMON\",\"isPhysicalPC\":true,\"packetType\":\"SUMMARY_20M\",\"plantId\":\"${PLANT_ID}\",\"plantName\":\"${PLANT_NAME}\",\"macchinarioId\":\"bema-silkworm-01\",\"nome\":\"Fasciatore Robotico BEMA Silkworm\",\"tipo\":\"BEMA_FASCIATORE\",\"stato\":\"IN_MARCIA\",\"parametri\":{\"velocitaRotazioneRpm\":34.2,\"temperaturaInverterC\":51.6,\"palletOra\":82,\"vibrazioneCuscinettiG\":0.36,\"potenzaKw\":84.0},\"summaryStats\":{\"windowMinutes\":20,\"sampleCount\":240}}"

SIG=$(printf '%s.%s' "$TS_MS" "$PAYLOAD" | openssl dgst -sha256 -hmac "$GATEWAY_KEY" | awk '{print $NF}')

echo "Invio Riepilogo Firmato HMAC-SHA256 a $TARGET_URL/api/telemetry/push..."
curl -fsS -X POST "$TARGET_URL/api/telemetry/push" \
  -H "Content-Type: application/json" \
  -H "X-Industrial-Gateway-Key: $GATEWAY_KEY" \
  -H "X-Payload-Timestamp: $TS_MS" \
  -H "X-Payload-Signature: $SIG" \
  -H "X-Packet-Type: SUMMARY_20M" \
  -d "$PAYLOAD"
echo ""
