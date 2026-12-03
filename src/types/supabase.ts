export type PaymentMethod = 'pago_movil' | 'zelle' | 'binance' | 'manual';
export type OrderStatus = 'pending' | 'approved' | 'rejected';

export interface AppConfig {
  id: number;
  price_usd: number;
  bcv_rate: number;
  pago_movil_bank: string;
  pago_movil_phone: string;
  pago_movil_ci: string;
  zelle_email: string;
  zelle_holder: string;
  binance_id: string;
  binance_email: string;
  support_whatsapp: string;
  updated_at?: string;
}

export interface UnlockOrder {
  id: string;
  code: string;
  customer_name: string;
  whatsapp: string | null;
  payment_method: PaymentMethod;
  reference_digits: string;
  amount_usd: number;
  amount_bs: number | null;
  bcv_rate: number | null;
  status: OrderStatus;
  created_at: string;
  approved_at: string | null;
}

export interface CreateOrderInput {
  customer_name: string;
  whatsapp?: string;
  payment_method: PaymentMethod;
  reference_digits: string;
  amount_usd: number;
  amount_bs: number;
  bcv_rate: number;
}
