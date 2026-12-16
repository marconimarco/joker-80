export async function signTelemetryPayloadBrowser(
  payload: Record<string, unknown>,
  gatewayKey: string
): Promise<{ rawBody: string; timestamp: string; signature: string }> {
  const rawBody = JSON.stringify(payload);
  const timestamp = String(Math.floor(Date.now()));
  const message = `${timestamp}.${rawBody}`;

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(gatewayKey),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(message));
    const signature = Array.from(new Uint8Array(sigBuf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    return { rawBody, timestamp, signature };
  }

  return { rawBody, timestamp, signature: '' };
}
