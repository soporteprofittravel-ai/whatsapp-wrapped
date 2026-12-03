export interface BcvRateResult {
  rate: number;
  source: 'live' | 'fallback';
  fetchedAt: string | null;
}

const BCV_API_URL = 'https://ve.dolarapi.com/v1/dolares/oficial';

/**
 * Consulta la tasa oficial del BCV en vivo desde ve.dolarapi.com.
 * Si la API falla o no responde, usa automáticamente la tasa de respaldo (app_config.bcv_rate).
 */
export async function fetchLiveBcvRate(fallbackRate: number): Promise<BcvRateResult> {
  const safeFallback =
    Number.isFinite(fallbackRate) && fallbackRate > 0 ? fallbackRate : 64.5;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6500);

  try {
    const response = await fetch(BCV_API_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      promedio?: number | string;
      fechaActualizacion?: string;
    };

    const parsed = Number(data?.promedio);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      throw new Error('Campo promedio inválido');
    }

    return {
      rate: Math.round(parsed * 100) / 100,
      source: 'live',
      fetchedAt: data.fechaActualizacion ?? new Date().toISOString(),
    };
  } catch (err) {
    console.warn('No se pudo obtener la tasa BCV en vivo, usando respaldo manual:', err);
    return {
      rate: Math.round(safeFallback * 100) / 100,
      source: 'fallback',
      fetchedAt: null,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function formatBolivares(amount: number): string {
  return new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
