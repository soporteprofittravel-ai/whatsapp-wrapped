import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AppConfig,
  CreateOrderInput,
  OrderStatus,
  PaymentMethod,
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
  pago_movil_holder: 'ChatWrapped VE',
  pago_movil_bank: 'Banesco (0134)',
  pago_movil_phone: '0414-0000000',
  pago_movil_ci: 'V-00000000',
  support_whatsapp: '584140000000',
};

const LOCAL_CONFIG_KEY = 'chatwrapped_local_app_config';
const LOCAL_ORDERS_KEY = 'chatwrapped_local_unlock_orders';
const LOCAL_SUPPORT_WA_KEY = 'chatwrapped_support_whatsapp';
const LOCAL_HOLDER_KEY = 'chatwrapped_pago_movil_holder';

let dbHasSupportWhatsappColumn: boolean | null = null;
let dbHasHolderColumn: boolean | null = null;

interface RawAppConfigRow {
  id?: number;
  price_usd?: number | string;
  bcv_rate?: number | string;
  pago_movil_holder?: string;
  pago_movil_bank?: string;
  pago_movil_phone?: string;
  pago_movil_id?: string;
  pago_movil_ci?: string;
  support_whatsapp?: string;
  updated_at?: string;
}

interface RawUnlockOrderRow {
  id: string;
  unlock_code?: string;
  code?: string;
  customer_name: string;
  customer_whatsapp?: string | null;
  whatsapp?: string | null;
  payment_method: string;
  reference_number?: string | null;
  reference_digits?: string | null;
  amount_usd: number | string;
  amount_bs?: number | string | null;
  bcv_rate?: number | string | null;
  status: string;
  created_at: string;
  approved_at?: string | null;
}

function readLocalSupportWhatsapp(): string | null {
  try {
    return localStorage.getItem(LOCAL_SUPPORT_WA_KEY);
  } catch {
    return null;
  }
}

function writeLocalSupportWhatsapp(value: string): void {
  try {
    localStorage.setItem(LOCAL_SUPPORT_WA_KEY, value);
  } catch {
    // ignore
  }
}

function readLocalHolder(): string | null {
  try {
    return localStorage.getItem(LOCAL_HOLDER_KEY);
  } catch {
    return null;
  }
}

function writeLocalHolder(value: string): void {
  try {
    localStorage.setItem(LOCAL_HOLDER_KEY, value);
  } catch {
    // ignore
  }
}

function normalizeConfigRow(row: RawAppConfigRow | null | undefined): AppConfig {
  const localSupport = readLocalSupportWhatsapp();
  const localHolder = readLocalHolder();
  const phoneFallback = row?.pago_movil_phone || DEFAULT_APP_CONFIG.pago_movil_phone;
  return {
    id: 1,
    price_usd: Number(row?.price_usd ?? DEFAULT_APP_CONFIG.price_usd),
    bcv_rate: Number(row?.bcv_rate ?? DEFAULT_APP_CONFIG.bcv_rate),
    pago_movil_holder:
      row?.pago_movil_holder ?? localHolder ?? DEFAULT_APP_CONFIG.pago_movil_holder,
    pago_movil_bank: row?.pago_movil_bank ?? DEFAULT_APP_CONFIG.pago_movil_bank,
    pago_movil_phone: phoneFallback,
    pago_movil_ci:
      row?.pago_movil_id ?? row?.pago_movil_ci ?? DEFAULT_APP_CONFIG.pago_movil_ci,
    support_whatsapp:
      row?.support_whatsapp ??
      localSupport ??
      phoneFallback.replace(/\D/g, '').replace(/^0/, '58'),
    updated_at: row?.updated_at,
  };
}

function normalizeOrderRow(row: RawUnlockOrderRow): UnlockOrder {
  const method: PaymentMethod =
    row.payment_method === 'manual' ? 'manual' : 'pago_movil';
  const status: OrderStatus =
    row.status === 'approved' || row.status === 'rejected' ? row.status : 'pending';

  return {
    id: row.id,
    code: row.unlock_code ?? row.code ?? '',
    customer_name: row.customer_name,
    whatsapp: row.customer_whatsapp ?? row.whatsapp ?? null,
    payment_method: method,
    reference_digits: row.reference_number ?? row.reference_digits ?? '',
    amount_usd: Number(row.amount_usd ?? 0),
    amount_bs: row.amount_bs !== undefined && row.amount_bs !== null ? Number(row.amount_bs) : null,
    bcv_rate: row.bcv_rate !== undefined && row.bcv_rate !== null ? Number(row.bcv_rate) : null,
    status,
    created_at: row.created_at,
    approved_at: row.approved_at ?? null,
  };
}

function readLocalConfig(): AppConfig {
  try {
    const raw = localStorage.getItem(LOCAL_CONFIG_KEY);
    if (!raw) return DEFAULT_APP_CONFIG;
    return normalizeConfigRow(JSON.parse(raw) as RawAppConfigRow);
  } catch {
    return DEFAULT_APP_CONFIG;
  }
}

function writeLocalConfig(config: AppConfig): void {
  try {
    localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore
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
    // ignore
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

  dbHasSupportWhatsappColumn = Object.prototype.hasOwnProperty.call(
    data,
    'support_whatsapp'
  );
  dbHasHolderColumn = Object.prototype.hasOwnProperty.call(
    data,
    'pago_movil_holder'
  );
  return normalizeConfigRow(data as RawAppConfigRow);
}

export async function updateAppConfig(
  updates: Omit<AppConfig, 'id' | 'updated_at'>
): Promise<{ data: AppConfig | null; error: string | null }> {
  const cleanSupport = updates.support_whatsapp.trim();
  const cleanHolder = updates.pago_movil_holder.trim();
  writeLocalSupportWhatsapp(cleanSupport);
  writeLocalHolder(cleanHolder);

  if (!supabase) {
    const localPayload: AppConfig = {
      id: 1,
      price_usd: Number(updates.price_usd),
      bcv_rate: Number(updates.bcv_rate),
      pago_movil_holder: cleanHolder,
      pago_movil_bank: updates.pago_movil_bank.trim(),
      pago_movil_phone: updates.pago_movil_phone.trim(),
      pago_movil_ci: updates.pago_movil_ci.trim(),
      support_whatsapp: cleanSupport,
      updated_at: new Date().toISOString(),
    };
    writeLocalConfig(localPayload);
    return { data: localPayload, error: null };
  }

  const dbPayload: Record<string, unknown> = {
    id: 1,
    price_usd: Number(updates.price_usd),
    bcv_rate: Number(updates.bcv_rate),
    pago_movil_bank: updates.pago_movil_bank.trim(),
    pago_movil_phone: updates.pago_movil_phone.trim(),
    pago_movil_id: updates.pago_movil_ci.trim(),
    updated_at: new Date().toISOString(),
  };

  if (dbHasSupportWhatsappColumn) {
    dbPayload.support_whatsapp = cleanSupport;
  }

  if (dbHasHolderColumn) {
    dbPayload.pago_movil_holder = cleanHolder;
  }

  const { data, error } = await supabase
    .from('app_config')
    .upsert(dbPayload, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  const normalized = normalizeConfigRow(data as RawAppConfigRow);
  return {
    data: {
      ...normalized,
      pago_movil_holder: normalized.pago_movil_holder || cleanHolder,
      support_whatsapp: normalized.support_whatsapp || cleanSupport,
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

  for (let attempt = 0; attempt < 3; attempt++) {
    const candidateCode = attempt === 0 ? code : generateUnlockCode();
    const { data, error } = await supabase
      .from('unlock_orders')
      .insert({
        unlock_code: candidateCode,
        customer_name: input.customer_name.trim(),
        customer_whatsapp: input.whatsapp?.trim() || null,
        payment_method: input.payment_method,
        reference_number: input.reference_digits.trim(),
        amount_usd: input.amount_usd,
        status: 'pending',
      })
      .select('*')
      .single();

    if (!error && data) {
      return {
        data: {
          ...normalizeOrderRow(data as RawUnlockOrderRow),
          amount_bs: input.amount_bs,
          bcv_rate: input.bcv_rate,
        },
        error: null,
      };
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
    .eq('unlock_code', normalized)
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  return {
    data: data ? normalizeOrderRow(data as RawUnlockOrderRow) : null,
    error: null,
  };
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

  const rows = ((data as RawUnlockOrderRow[]) || []).map(normalizeOrderRow);
  return { data: rows, error: null };
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<{ data: UnlockOrder | null; error: string | null }> {
  if (!supabase) {
    const orders = readLocalOrders();
    let updated: UnlockOrder | null = null;
    const next = orders.map((order) => {
      if (order.id === id) {
        updated = {
          ...order,
          status,
          approved_at: status === 'approved' ? new Date().toISOString() : null,
        };
        return updated;
      }
      return order;
    });
    writeLocalOrders(next);
    return { data: updated, error: null };
  }

  const { data, error } = await supabase
    .from('unlock_orders')
    .update({ status })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: normalizeOrderRow(data as RawUnlockOrderRow), error: null };
}

export async function createManualApprovedOrder(
  customerName: string,
  whatsapp?: string
): Promise<{ data: UnlockOrder | null; error: string | null }> {
  const code = generateUnlockCode();

  if (!supabase) {
    const now = new Date().toISOString();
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
      unlock_code: code,
      customer_name: customerName.trim() || 'Regalo / VIP',
      customer_whatsapp: whatsapp?.trim() || null,
      payment_method: 'manual',
      reference_number: 'GIFT',
      amount_usd: 0,
      status: 'approved',
    })
    .select('*')
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: normalizeOrderRow(data as RawUnlockOrderRow), error: null };
}
