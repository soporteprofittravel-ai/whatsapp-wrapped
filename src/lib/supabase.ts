import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AppConfig,
  CreateOrderInput,
  OrderStatus,
  UnlockOrder,
} from '../types/supabase';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-anon-public-key')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

export const DEFAULT_APP_CONFIG: AppConfig = {
  id: 1,
  price_usd: 3,
  bcv_rate: 64.5,
  pago_movil_bank: 'Banesco (0134)',
  pago_movil_phone: '0414-1234567',
  pago_movil_ci: 'V-25000000',
  zelle_email: 'pagos@chatwrapped.app',
  zelle_holder: 'ChatWrapped Studio',
  binance_id: '529481024',
  binance_email: 'pagos@chatwrapped.app',
  support_whatsapp: '584141234567',
};

const LOCAL_CONFIG_KEY = 'chatwrapped_local_app_config';
const LOCAL_ORDERS_KEY = 'chatwrapped_local_unlock_orders';

function readLocalConfig(): AppConfig {
  try {
    const raw = localStorage.getItem(LOCAL_CONFIG_KEY);
    if (!raw) return DEFAULT_APP_CONFIG;
    return { ...DEFAULT_APP_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_APP_CONFIG;
  }
}

function writeLocalConfig(config: AppConfig): void {
  try {
    localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

function readLocalOrders(): UnlockOrder[] {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as UnlockOrder[];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders: UnlockOrder[]): void {
  try {
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // ignore storage errors
  }
}

export function generateUnlockCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `WRP-${num}`;
}

export async function fetchAppConfig(): Promise<AppConfig> {
  if (!supabase) {
    return readLocalConfig();
  }

  const { data, error } = await supabase
    .from('app_config')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error || !data) {
    console.warn('Error fetching app_config from Supabase, using defaults:', error?.message);
    return DEFAULT_APP_CONFIG;
  }

  return {
    ...DEFAULT_APP_CONFIG,
    ...data,
    price_usd: Number(data.price_usd),
    bcv_rate: Number(data.bcv_rate),
  };
}

export async function updateAppConfig(
  updates: Omit<AppConfig, 'id' | 'updated_at'>
): Promise<{ data: AppConfig | null; error: string | null }> {
  const payload: AppConfig = {
    id: 1,
    ...updates,
    price_usd: Number(updates.price_usd),
    bcv_rate: Number(updates.bcv_rate),
    updated_at: new Date().toISOString(),
  };

  if (!supabase) {
    writeLocalConfig(payload);
    return { data: payload, error: null };
  }

  const { data, error } = await supabase
    .from('app_config')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return {
    data: {
      ...DEFAULT_APP_CONFIG,
      ...data,
      price_usd: Number(data.price_usd),
      bcv_rate: Number(data.bcv_rate),
    },
    error: null,
  };
}

export async function createUnlockOrder(
  input: CreateOrderInput
): Promise<{ data: UnlockOrder | null; error: string | null }> {
  const code = generateUnlockCode();

  if (!supabase) {
    const newOrder: UnlockOrder = {
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      code,
      customer_name: input.customer_name.trim(),
      whatsapp: input.whatsapp?.trim() || null,
      payment_method: input.payment_method,
      reference_digits: input.reference_digits.trim(),
      amount_usd: input.amount_usd,
      amount_bs: input.amount_bs,
      bcv_rate: input.bcv_rate,
      status: 'pending',
      created_at: new Date().toISOString(),
      approved_at: null,
    };
    const existing = readLocalOrders();
    writeLocalOrders([newOrder, ...existing]);
    return { data: newOrder, error: null };
  }

  // Retry once on rare code collision
  for (let attempt = 0; attempt < 3; attempt++) {
    const candidateCode = attempt === 0 ? code : generateUnlockCode();
    const { data, error } = await supabase
      .from('unlock_orders')
      .insert({
        code: candidateCode,
        customer_name: input.customer_name.trim(),
        whatsapp: input.whatsapp?.trim() || null,
        payment_method: input.payment_method,
        reference_digits: input.reference_digits.trim(),
        amount_usd: input.amount_usd,
        amount_bs: input.amount_bs,
        bcv_rate: input.bcv_rate,
        status: 'pending',
      })
      .select()
      .single();

    if (!error && data) {
      return { data: data as UnlockOrder, error: null };
    }

    if (error && !error.message.toLowerCase().includes('duplicate')) {
      return { data: null, error: error.message };
    }
  }

  return { data: null, error: 'No se pudo generar un código único. Intenta de nuevo.' };
}

export async function checkOrderByCode(
  rawCode: string
): Promise<{ data: UnlockOrder | null; error: string | null }> {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { data: null, error: 'Ingresa un código válido.' };
  }

  if (!supabase) {
    const orders = readLocalOrders();
    const found = orders.find((o) => o.code.toUpperCase() === normalized) || null;
    return { data: found, error: null };
  }

  const { data, error } = await supabase
    .from('unlock_orders')
    .select('*')
    .eq('code', normalized)
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: (data as UnlockOrder) || null, error: null };
}

export async function fetchAllOrders(): Promise<{
  data: UnlockOrder[];
  error: string | null;
}> {
  if (!supabase) {
    return { data: readLocalOrders(), error: null };
  }

  const { data, error } = await supabase
    .from('unlock_orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data as UnlockOrder[]) || [], error: null };
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<{ data: UnlockOrder | null; error: string | null }> {
  const approvedAt = status === 'approved' ? new Date().toISOString() : null;

  if (!supabase) {
    const orders = readLocalOrders();
    let updated: UnlockOrder | null = null;
    const next = orders.map((order) => {
      if (order.id === id) {
        updated = { ...order, status, approved_at: approvedAt };
        return updated;
      }
      return order;
    });
    writeLocalOrders(next);
    return { data: updated, error: null };
  }

  const { data, error } = await supabase
    .from('unlock_orders')
    .update({ status, approved_at: approvedAt })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as UnlockOrder, error: null };
}

export async function createManualApprovedOrder(
  customerName: string,
  whatsapp?: string
): Promise<{ data: UnlockOrder | null; error: string | null }> {
  const code = generateUnlockCode();
  const now = new Date().toISOString();

  if (!supabase) {
    const newOrder: UnlockOrder = {
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      code,
      customer_name: customerName.trim() || 'Regalo / VIP',
      whatsapp: whatsapp?.trim() || null,
      payment_method: 'manual',
      reference_digits: 'GIFT',
      amount_usd: 0,
      amount_bs: 0,
      bcv_rate: 0,
      status: 'approved',
      created_at: now,
      approved_at: now,
    };
    const existing = readLocalOrders();
    writeLocalOrders([newOrder, ...existing]);
    return { data: newOrder, error: null };
  }

  const { data, error } = await supabase
    .from('unlock_orders')
    .insert({
      code,
      customer_name: customerName.trim() || 'Regalo / VIP',
      whatsapp: whatsapp?.trim() || null,
      payment_method: 'manual',
      reference_digits: 'GIFT',
      amount_usd: 0,
      amount_bs: 0,
      bcv_rate: 0,
      status: 'approved',
      approved_at: now,
    })
    .select()
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as UnlockOrder, error: null };
}
