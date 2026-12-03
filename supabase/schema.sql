-- =========================================================
-- ChatWrapped — Supabase Schema (app_config & unlock_orders)
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase
-- =========================================================

-- 1. Tabla de configuración global (precio, tasa BCV y datos de pago)
CREATE TABLE IF NOT EXISTS public.app_config (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  price_usd NUMERIC(10, 2) NOT NULL DEFAULT 3.00,
  bcv_rate NUMERIC(12, 2) NOT NULL DEFAULT 64.50,
  pago_movil_bank TEXT NOT NULL DEFAULT 'Banesco (0134)',
  pago_movil_phone TEXT NOT NULL DEFAULT '0414-1234567',
  pago_movil_ci TEXT NOT NULL DEFAULT 'V-25000000',
  zelle_email TEXT NOT NULL DEFAULT 'pagos@chatwrapped.app',
  zelle_holder TEXT NOT NULL DEFAULT 'ChatWrapped Studio',
  binance_id TEXT NOT NULL DEFAULT '529481024',
  binance_email TEXT NOT NULL DEFAULT 'pagos@chatwrapped.app',
  support_whatsapp TEXT NOT NULL DEFAULT '584141234567',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insertar configuración inicial si no existe
INSERT INTO public.app_config (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- 2. Tabla de órdenes de desbloqueo y códigos PRO
CREATE TABLE IF NOT EXISTS public.unlock_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  whatsapp TEXT,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('pago_movil', 'zelle', 'binance', 'manual')),
  reference_digits TEXT NOT NULL,
  amount_usd NUMERIC(10, 2) NOT NULL DEFAULT 3.00,
  amount_bs NUMERIC(14, 2),
  bcv_rate NUMERIC(12, 2),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_unlock_orders_code ON public.unlock_orders (code);
CREATE INDEX IF NOT EXISTS idx_unlock_orders_status ON public.unlock_orders (status);
CREATE INDEX IF NOT EXISTS idx_unlock_orders_created_at ON public.unlock_orders (created_at DESC);

-- 3. Row Level Security (RLS)
-- Nota: El panel /admin opera con la anon key protegido por PIN en frontend.
-- Para mayor seguridad en producción, puedes añadir Supabase Auth o Edge Functions.
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unlock_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read app_config" ON public.app_config;
CREATE POLICY "Public read app_config"
  ON public.app_config
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admin update app_config" ON public.app_config;
CREATE POLICY "Admin update app_config"
  ON public.app_config
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin insert app_config" ON public.app_config;
CREATE POLICY "Admin insert app_config"
  ON public.app_config
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public insert unlock_orders" ON public.unlock_orders;
CREATE POLICY "Public insert unlock_orders"
  ON public.unlock_orders
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public select unlock_orders" ON public.unlock_orders;
CREATE POLICY "Public select unlock_orders"
  ON public.unlock_orders
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admin update unlock_orders" ON public.unlock_orders;
CREATE POLICY "Admin update unlock_orders"
  ON public.unlock_orders
  FOR UPDATE
  USING (true)
  WITH CHECK (true);
