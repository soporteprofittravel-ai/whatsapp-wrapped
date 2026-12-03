import QRCode from 'qrcode';

export const CHATWRAPPED_SHARE_URL = 'https://whatsapp-wrapped-uzwv.vercel.app/';

const qrCache = new Map<number, Promise<string>>();

/**
 * Genera el código QR localmente como Data URL (base64 PNG) usando `qrcode`.
 * Evita cualquier petición externa o problema de CORS al exportar el Canvas a PNG.
 */
export function getShareQrDataUrl(width = 320): Promise<string> {
  const cached = qrCache.get(width);
  if (cached) return cached;

  const promise = QRCode.toDataURL(CHATWRAPPED_SHARE_URL, {
    width,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#09090B',
      light: '#FFFFFF',
    },
  });

  qrCache.set(width, promise);
  return promise;
}
