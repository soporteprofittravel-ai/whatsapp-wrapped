import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Shield,
  Lock,
  Check,
  X,
  MessageCircle,
  Gift,
  Settings,
  RefreshCw,
  ArrowLeft,
  Loader2,
  Copy,
  CheckCircle2,
  Clock,
  XCircle,
  Save,
  Radio,
  AlertCircle,
} from 'lucide-react';
import type { AppConfig, OrderStatus, UnlockOrder } from '../types/supabase';
import type { BcvRateResult } from '../lib/bcvRate';
import { fetchLiveBcvRate, formatBolivares } from '../lib/bcvRate';
import {
  createManualApprovedOrder,
  DEFAULT_APP_CONFIG,
  fetchAllOrders,
  fetchAppConfig,
  isSupabaseConfigured,
  updateAppConfig,
  updateOrderStatus,
} from '../lib/supabase';

interface AdminPanelProps {
  onBackToApp: () => void;
  onConfigUpdated: (next: AppConfig) => void;
  onLiveRateUpdated: (next: BcvRateResult) => void;
}

interface ConfigFormState {
  price_usd: string;
  bcv_rate: string;
  pago_movil_holder: string;
  pago_movil_bank: string;
  pago_movil_phone: string;
  pago_movil_ci: string;
  support_whatsapp: string;
}

const ADMIN_PIN = (import.meta.env.VITE_ADMIN_PIN || '2026').trim();
const ADMIN_AUTH_SESSION_KEY = 'chatwrapped_admin_authed';

const METHOD_LABELS: Record<string, string> = {
  pago_movil: 'Pago Móvil',
  manual: 'Regalo / Manual',
};

function toConfigFormState(cfg: AppConfig): ConfigFormState {
  return {
    price_usd: String(cfg.price_usd),
    bcv_rate: String(cfg.bcv_rate),
    pago_movil_holder: cfg.pago_movil_holder,
    pago_movil_bank: cfg.pago_movil_bank,
    pago_movil_phone: cfg.pago_movil_phone,
    pago_movil_ci: cfg.pago_movil_ci,
    support_whatsapp: cfg.support_whatsapp,
  };
}

function normalizeWhatsappNumber(raw: string | null): string {
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = `58${digits.slice(1)}`;
  }
  return digits;
}

function buildApprovalWhatsappUrl(order: UnlockOrder): string {
  const appUrl = window.location.origin;
  const text = `¡Hola ${order.customer_name}! Tu pago fue aprobado ✅ Tu código de acceso ilimitado es: ${order.code}. Entra aquí para ver tu Wrapped completo: ${appUrl}`;
  const phone = normalizeWhatsappNumber(order.whatsapp);
  const encoded = encodeURIComponent(text);
  return phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function AdminPanel({
  onBackToApp,
  onConfigUpdated,
  onLiveRateUpdated,
}: AdminPanelProps) {
  const [authed, setAuthed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_AUTH_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const [orders, setOrders] = useState<UnlockOrder[]>([]);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('pending');
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Tasa BCV en vivo
  const [bcvRateInfo, setBcvRateInfo] = useState<BcvRateResult | null>(null);

  // Generador de código manual
  const [giftName, setGiftName] = useState('');
  const [giftWhatsapp, setGiftWhatsapp] = useState('');
  const [creatingGift, setCreatingGift] = useState(false);
  const [lastGiftOrder, setLastGiftOrder] = useState<UnlockOrder | null>(null);

  // Estado del formulario de configuración: inicializado UNA sola vez al cargar
  const [configForm, setConfigForm] = useState<ConfigFormState>(() =>
    toConfigFormState(DEFAULT_APP_CONFIG)
  );
  const [savingConfig, setSavingConfig] = useState(false);
  const [configFeedback, setConfigFeedback] = useState<string | null>(null);

  // Refs estables para evitar re-ejecución de useEffect y sobreescritura al escribir
  const hasHydratedConfigRef = useRef(false);
  const onLiveRateUpdatedRef = useRef(onLiveRateUpdated);
  onLiveRateUpdatedRef.current = onLiveRateUpdated;

  const loadAdminData = useCallback(async (forceHydrateConfig = false) => {
    setLoadingOrders(true);
    setOrdersError(null);

    try {
      const [ordersRes, cfg] = await Promise.all([fetchAllOrders(), fetchAppConfig()]);

      if (ordersRes.error) {
        setOrdersError(ordersRes.error);
      } else {
        setOrders(ordersRes.data);
      }

      // Cargar valores iniciales en el formulario UNA sola vez para no pisar lo que escribe el usuario
      if (!hasHydratedConfigRef.current || forceHydrateConfig) {
        setConfigForm(toConfigFormState(cfg));
        hasHydratedConfigRef.current = true;
      }

      // Consultar tasa BCV en vivo sin bloquear el estado de órdenes si falla
      const liveRate = await fetchLiveBcvRate(cfg.bcv_rate);
      setBcvRateInfo(liveRate);
      onLiveRateUpdatedRef.current(liveRate);
    } catch (err) {
      setOrdersError(
        err instanceof Error
          ? err.message
          : 'Error inesperado al cargar los datos del panel.'
      );
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  // Carga inicial única al autenticarse
  useEffect(() => {
    if (!authed) return;
    void loadAdminData(false);
  }, [authed, loadAdminData]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setAuthed(true);
      setPinError(false);
      try {
        sessionStorage.setItem(ADMIN_AUTH_SESSION_KEY, 'true');
      } catch {
        // ignore
      }
    } else {
      setPinError(true);
    }
  };

  const handleOrderAction = async (id: string, status: OrderStatus) => {
    setUpdatingOrderId(id);
    try {
      const { data } = await updateOrderStatus(id, status);
      if (data) {
        setOrders((prev) => prev.map((o) => (o.id === id ? data : o)));
      }
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleCreateManualCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingGift(true);
    try {
      const { data } = await createManualApprovedOrder(
        giftName.trim() || 'Regalo VIP',
        giftWhatsapp.trim() || undefined
      );
      if (data) {
        setOrders((prev) => [data, ...prev]);
        setLastGiftOrder(data);
        setGiftName('');
        setGiftWhatsapp('');
      }
    } finally {
      setCreatingGift(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setConfigFeedback(null);

    try {
      const parsedPrice = parseFloat(configForm.price_usd.replace(',', '.'));
      const parsedBcv = parseFloat(configForm.bcv_rate.replace(',', '.'));

      const { data, error } = await updateAppConfig({
        price_usd: Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 3,
        bcv_rate: Number.isFinite(parsedBcv) && parsedBcv > 0 ? parsedBcv : 64.5,
        pago_movil_holder: configForm.pago_movil_holder,
        pago_movil_bank: configForm.pago_movil_bank,
        pago_movil_phone: configForm.pago_movil_phone,
        pago_movil_ci: configForm.pago_movil_ci,
        support_whatsapp: configForm.support_whatsapp,
      });

      if (error || !data) {
        setConfigFeedback(`Error al guardar: ${error || 'Desconocido'}`);
        return;
      }

      setConfigForm(toConfigFormState(data));
      onConfigUpdated(data);

      if (bcvRateInfo?.source === 'fallback') {
        const updatedFallback: BcvRateResult = {
          rate: data.bcv_rate,
          source: 'fallback',
          fetchedAt: null,
        };
        setBcvRateInfo(updatedFallback);
        onLiveRateUpdatedRef.current(updatedFallback);
      }

      setConfigFeedback('Configuración guardada y sincronizada en Supabase ✅');
      setTimeout(() => setConfigFeedback(null), 3500);
    } catch (err) {
      setConfigFeedback(
        err instanceof Error ? `Error al guardar: ${err.message}` : 'Error al guardar.'
      );
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1600);
  };

  // Pantalla de bloqueo por PIN
  if (!authed) {
    return (
      <div className="min-h-[100dvh] bg-[#09090B] flex items-center justify-center px-5">
        <div className="w-full max-w-[380px] rounded-3xl bg-[#111116] border border-white/15 p-6 shadow-2xl">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#EC4899] flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-display font-bold text-lg text-white">
                  ChatWrapped Admin
                </h1>
                <p className="text-[11px] text-white/50">Acceso protegido por PIN</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToApp}
              className="text-xs text-white/60 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              App
            </button>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-white/70 mb-1.5">
                PIN de Administrador
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError(false);
                  }}
                  placeholder="••••"
                  className="w-full rounded-2xl bg-black/60 border border-white/15 focus:border-[#22C55E] focus:outline-none pl-10 pr-4 py-3 text-center font-display text-2xl tracking-[0.4em] text-white"
                />
              </div>
              {pinError && (
                <p className="text-xs text-red-400 mt-1.5 text-center">
                  PIN incorrecto. Verifica `VITE_ADMIN_PIN`.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#3B82F6] text-black font-display font-bold text-sm cursor-pointer active:scale-[0.98] transition"
            >
              Entrar al Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const approvedCount = orders.filter((o) => o.status === 'approved').length;
  const filteredOrders =
    statusFilter === 'all'
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  const parsedFormBcv = parseFloat(configForm.bcv_rate.replace(',', '.'));
  const parsedFormPrice = parseFloat(configForm.price_usd.replace(',', '.'));
  const activeRate =
    bcvRateInfo?.rate ?? (Number.isFinite(parsedFormBcv) && parsedFormBcv > 0 ? parsedFormBcv : 64.5);
  const previewPriceUsd =
    Number.isFinite(parsedFormPrice) && parsedFormPrice >= 0 ? parsedFormPrice : 0;
  const previewBs = Math.round(previewPriceUsd * activeRate * 100) / 100;

  return (
    <div className="min-h-[100dvh] bg-[#09090B] text-white px-4 py-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-[#111116] border border-white/12 p-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToApp}
              className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center text-white/80 transition cursor-pointer"
              title="Volver a la app"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="font-display text-xl font-bold text-white flex flex-wrap items-center gap-2">
                Panel Administrativo
                <span className="rounded-full bg-[#22C55E]/15 border border-[#22C55E]/35 px-2.5 py-0.5 text-[10px] font-bold text-[#22C55E]">
                  {isSupabaseConfigured ? 'SUPABASE LIVE' : 'MODO LOCAL'}
                </span>
                {bcvRateInfo && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                      bcvRateInfo.source === 'live'
                        ? 'bg-[#3B82F6]/15 border-[#3B82F6]/35 text-blue-300'
                        : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                    }`}
                  >
                    <Radio className="w-3 h-3" />
                    {bcvRateInfo.source === 'live'
                      ? `Tasa BCV en vivo: Bs. ${formatBolivares(bcvRateInfo.rate)}`
                      : `Tasa BCV respaldo: Bs. ${formatBolivares(bcvRateInfo.rate)}`}
                  </span>
                )}
              </h1>
              <p className="text-xs text-white/55 mt-0.5">
                Aprueba pagos de Pago Móvil en 1 clic, genera códigos VIP y administra tus datos.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadAdminData(false)}
            disabled={loadingOrders}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </header>

        {/* Layout principal: Órdenes (izq) + Código Manual & Config (der) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* COLUMNA IZQUIERDA: ÓRDENES */}
          <section className="lg:col-span-7 space-y-4">
            <div className="rounded-3xl bg-[#111116] border border-white/12 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-bold text-lg">
                  Órdenes de Pago Móvil
                </h2>
                <div className="flex items-center gap-1.5 bg-black/50 p-1 rounded-xl border border-white/10">
                  {(
                    [
                      { id: 'pending', label: `Pendientes (${pendingCount})` },
                      { id: 'approved', label: `Aprobadas (${approvedCount})` },
                      { id: 'all', label: `Todas (${orders.length})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        statusFilter === tab.id
                          ? 'bg-white text-black'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {ordersError && (
                <div className="flex items-start gap-2 rounded-xl bg-red-500/15 border border-red-500/35 px-3.5 py-2.5 text-xs text-red-200">
                  <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <span>{ordersError}</span>
                </div>
              )}

              {loadingOrders && orders.length === 0 ? (
                <div className="py-12 flex items-center justify-center gap-2 text-sm text-white/50">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Cargando órdenes...
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="py-12 text-center rounded-2xl bg-white/[0.02] border border-dashed border-white/10">
                  <p className="text-sm font-semibold text-white/60">
                    No hay órdenes en esta vista.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
                  {filteredOrders.map((order) => {
                    const isUpdating = updatingOrderId === order.id;
                    const createdLabel = new Date(order.created_at).toLocaleString(
                      'es-VE',
                      {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      }
                    );

                    return (
                      <div
                        key={order.id}
                        className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-display font-bold text-base text-white">
                                {order.customer_name}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopyCode(order.code)}
                                className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2 py-0.5 font-mono text-xs font-bold text-[#22C55E] cursor-pointer"
                                title="Copiar código"
                              >
                                {order.code}
                                {copiedCode === order.code ? (
                                  <Check className="w-3 h-3" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                            <p className="text-[11px] text-white/50 mt-0.5">
                              {createdLabel}
                              {order.whatsapp ? ` • 📱 ${order.whatsapp}` : ''}
                            </p>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                              order.status === 'approved'
                                ? 'bg-[#22C55E]/20 text-[#22C55E]'
                                : order.status === 'rejected'
                                ? 'bg-red-500/20 text-red-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {order.status === 'approved' && (
                              <CheckCircle2 className="w-3 h-3" />
                            )}
                            {order.status === 'pending' && <Clock className="w-3 h-3" />}
                            {order.status === 'rejected' && (
                              <XCircle className="w-3 h-3" />
                            )}
                            {order.status === 'approved'
                              ? 'Aprobada'
                              : order.status === 'rejected'
                              ? 'Rechazada'
                              : 'Pendiente'}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 rounded-xl bg-black/40 border border-white/8 p-2.5 text-xs">
                          <div>
                            <p className="text-[10px] text-white/45 uppercase">Método</p>
                            <p className="font-bold text-white">
                              {METHOD_LABELS[order.payment_method] || 'Pago Móvil'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-white/45 uppercase">Referencia</p>
                            <p className="font-mono font-bold text-[#3B82F6]">
                              #{order.reference_digits}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-white/45 uppercase">Monto</p>
                            <p className="font-bold text-[#22C55E]">
                              {order.amount_bs && Number(order.amount_bs) > 0
                                ? `Bs. ${formatBolivares(Number(order.amount_bs))}`
                                : Number(order.amount_usd) > 0
                                ? `Bs. ${formatBolivares(Number(order.amount_usd) * activeRate)}`
                                : 'Gratis'}
                            </p>
                            {Number(order.amount_usd) > 0 && (
                              <p className="text-[10px] text-white/50">
                                (${Number(order.amount_usd).toFixed(2)})
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Acciones por orden */}
                        <div className="flex flex-wrap items-center gap-2">
                          {order.status !== 'approved' && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => void handleOrderAction(order.id, 'approved')}
                              className="flex-1 min-w-[120px] py-2.5 px-3 rounded-xl bg-[#22C55E] hover:bg-[#1eb054] text-black font-display font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                            >
                              {isUpdating ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                              Aprobar
                            </button>
                          )}

                          {order.status === 'pending' && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => void handleOrderAction(order.id, 'rejected')}
                              className="py-2.5 px-3.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-300 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              Rechazar
                            </button>
                          )}

                          {order.status === 'approved' && (
                            <a
                              href={buildApprovalWhatsappUrl(order)}
                              target="_blank"
                              rel="noreferrer"
                              className="flex-1 py-2.5 px-3.5 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#25D366] font-bold text-xs flex items-center justify-center gap-1.5 transition"
                            >
                              <MessageCircle className="w-4 h-4" />
                              Enviar código por WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* COLUMNA DERECHA: CÓDIGO MANUAL + APP_CONFIG (SOLO PAGO MÓVIL) */}
          <section className="lg:col-span-5 space-y-5">
            {/* Generar Código Manual */}
            <div className="rounded-3xl bg-[#111116] border border-white/12 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-[#EC4899]/20 flex items-center justify-center">
                  <Gift className="w-4 h-4 text-[#EC4899]" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base">
                    Generar Código Manual
                  </h2>
                  <p className="text-[11px] text-white/55">
                    Crea un código aprobado al instante para influencers o amigos.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateManualCode} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={giftName}
                    onChange={(e) => setGiftName(e.target.value)}
                    placeholder="Nombre (opcional)"
                    className="rounded-xl bg-black/50 border border-white/15 focus:border-[#EC4899] focus:outline-none px-3 py-2 text-xs text-white placeholder:text-white/35"
                  />
                  <input
                    type="tel"
                    value={giftWhatsapp}
                    onChange={(e) => setGiftWhatsapp(e.target.value)}
                    placeholder="WhatsApp (opcional)"
                    className="rounded-xl bg-black/50 border border-white/15 focus:border-[#EC4899] focus:outline-none px-3 py-2 text-xs text-white placeholder:text-white/35"
                  />
                </div>
                <button
                  type="submit"
                  disabled={creatingGift}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-white font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition"
                >
                  {creatingGift ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Gift className="w-4 h-4" />
                  )}
                  Generar Código Manual (Aprobado)
                </button>
              </form>

              {lastGiftOrder && (
                <div className="rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/35 p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] text-[#22C55E] font-bold uppercase">
                      Código VIP creado
                    </p>
                    <p className="font-display text-lg font-bold text-white">
                      {lastGiftOrder.code}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyCode(lastGiftOrder.code)}
                      className="rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-2 text-xs font-bold cursor-pointer"
                    >
                      {copiedCode === lastGiftOrder.code ? 'Copiado' : 'Copiar'}
                    </button>
                    <a
                      href={buildApprovalWhatsappUrl(lastGiftOrder)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-[#25D366]/20 hover:bg-[#25D366]/30 p-2 text-[#25D366]"
                      title="Enviar por WhatsApp"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Configuración de Precio, Tasa BCV (Respaldo) y Pago Móvil */}
            <div className="rounded-3xl bg-[#111116] border border-white/12 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-[#3B82F6]/20 flex items-center justify-center">
                  <Settings className="w-4 h-4 text-[#3B82F6]" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base">
                    Pago Móvil y Tasa BCV
                  </h2>
                  <p className="text-[11px] text-white/55">
                    Cobro actual al usuario:{' '}
                    <strong className="text-[#22C55E]">
                      Bs. {formatBolivares(previewBs)}
                    </strong>{' '}
                    (${previewPriceUsd.toFixed(2)})
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveConfig} className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-white/55 mb-1">
                      Precio (USD)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={configForm.price_usd}
                      onChange={(e) =>
                        setConfigForm((prev) => ({
                          ...prev,
                          price_usd: e.target.value,
                        }))
                      }
                      placeholder="3.00"
                      className="w-full rounded-xl bg-black/50 border border-white/15 focus:border-[#22C55E] focus:outline-none px-3 py-2 text-sm font-bold text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-white/55 mb-1">
                      Tasa BCV (Respaldo)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={configForm.bcv_rate}
                      onChange={(e) =>
                        setConfigForm((prev) => ({
                          ...prev,
                          bcv_rate: e.target.value,
                        }))
                      }
                      placeholder="64.50"
                      className="w-full rounded-xl bg-black/50 border border-white/15 focus:border-[#22C55E] focus:outline-none px-3 py-2 text-sm font-bold text-[#22C55E]"
                    />
                  </div>
                </div>
                <p className="text-[10.5px] text-white/45 leading-snug">
                  La tasa se toma automáticamente de la API BCV en vivo. El valor de respaldo solo se usa si la API externa no responde.
                </p>

                <div className="rounded-xl bg-white/[0.03] border border-white/8 p-3 space-y-2">
                  <p className="text-[10px] font-bold uppercase text-[#22C55E]">
                    Datos de Pago Móvil
                  </p>
                  <div>
                    <label className="block text-[10px] text-white/50 mb-1">
                      Titular / Nombre comercial
                    </label>
                    <input
                      type="text"
                      value={configForm.pago_movil_holder}
                      onChange={(e) =>
                        setConfigForm((prev) => ({
                          ...prev,
                          pago_movil_holder: e.target.value,
                        }))
                      }
                      placeholder="Ej. ChatWrapped VE / Tu Nombre"
                      className="w-full rounded-lg bg-black/50 border border-white/12 focus:border-[#22C55E] focus:outline-none px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-white/50 mb-1">
                      Banco
                    </label>
                    <input
                      type="text"
                      value={configForm.pago_movil_bank}
                      onChange={(e) =>
                        setConfigForm((prev) => ({
                          ...prev,
                          pago_movil_bank: e.target.value,
                        }))
                      }
                      placeholder="Ej. Banesco (0134)"
                      className="w-full rounded-lg bg-black/50 border border-white/12 focus:border-[#22C55E] focus:outline-none px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-white/50 mb-1">
                        Teléfono
                      </label>
                      <input
                        type="text"
                        value={configForm.pago_movil_phone}
                        onChange={(e) =>
                          setConfigForm((prev) => ({
                            ...prev,
                            pago_movil_phone: e.target.value,
                          }))
                        }
                        placeholder="0414-1234567"
                        className="w-full rounded-lg bg-black/50 border border-white/12 focus:border-[#22C55E] focus:outline-none px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-white/50 mb-1">
                        Cédula / RIF
                      </label>
                      <input
                        type="text"
                        value={configForm.pago_movil_ci}
                        onChange={(e) =>
                          setConfigForm((prev) => ({
                            ...prev,
                            pago_movil_ci: e.target.value,
                          }))
                        }
                        placeholder="V-25000000"
                        className="w-full rounded-lg bg-black/50 border border-white/12 focus:border-[#22C55E] focus:outline-none px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-white/[0.03] border border-white/8 p-3 space-y-2">
                  <p className="text-[10px] font-bold uppercase text-[#25D366]">
                    WhatsApp de Soporte
                  </p>
                  <input
                    type="text"
                    value={configForm.support_whatsapp}
                    onChange={(e) =>
                      setConfigForm((prev) => ({
                        ...prev,
                        support_whatsapp: e.target.value,
                      }))
                    }
                    placeholder="Ej. 584141234567"
                    className="w-full rounded-lg bg-black/50 border border-white/12 focus:border-[#22C55E] focus:outline-none px-3 py-2 text-xs text-white"
                  />
                </div>

                {configFeedback && (
                  <p className="text-xs font-semibold text-[#22C55E] text-center">
                    {configFeedback}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingConfig}
                  className="w-full py-3 rounded-2xl bg-white hover:bg-white/90 text-black font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition"
                >
                  {savingConfig ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Guardar configuración
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
