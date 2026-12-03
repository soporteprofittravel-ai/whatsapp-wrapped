import { useEffect, useState } from 'react';
import {
  X,
  Copy,
  Check,
  Crown,
  KeyRound,
  RefreshCw,
  MessageCircle,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
} from 'lucide-react';
import type { AppConfig, PaymentMethod } from '../types/supabase';
import {
  checkOrderByCode,
  createUnlockOrder,
  isSupabaseConfigured,
} from '../lib/supabase';
import {
  clearStoredPendingCode,
  getStoredPendingCode,
  setStoredPendingCode,
  setStoredUnlockedCode,
} from '../lib/unlockStorage';

interface PaymentModalProps {
  open: boolean;
  initialTab: 'pay' | 'code';
  config: AppConfig;
  onClose: () => void;
  onUnlocked: (code: string) => void;
}

function CopyRow({
  label,
  value,
  copiedKey,
  onCopy,
}: {
  label: string;
  value: string;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
}) {
  const isCopied = copiedKey === label;
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-black/40 border border-white/10 px-3 py-2">
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-white/50">
          {label}
        </p>
        <p className="text-xs font-bold text-white truncate">{value}</p>
      </div>
      <button
        type="button"
        onClick={() => onCopy(value, label)}
        className="flex-shrink-0 inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-[11px] font-bold text-white transition cursor-pointer"
      >
        {isCopied ? (
          <>
            <Check className="w-3.5 h-3.5 text-[#22C55E]" />
            <span className="text-[#22C55E]">Copiado</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5" />
            <span>Copiar</span>
          </>
        )}
      </button>
    </div>
  );
}

export function PaymentModal({
  open,
  initialTab,
  config,
  onClose,
  onUnlocked,
}: PaymentModalProps) {
  const [activeTab, setActiveTab] = useState<'pay' | 'code'>(initialTab);
  const [method, setMethod] = useState<Exclude<PaymentMethod, 'manual'>>('pago_movil');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Formulario de pago
  const [customerName, setCustomerName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [referenceDigits, setReferenceDigits] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Estado de validación pendiente
  const [pendingCode, setPendingCode] = useState<string | null>(() =>
    getStoredPendingCode()
  );
  const [checkingPending, setCheckingPending] = useState(false);
  const [pendingFeedback, setPendingFeedback] = useState<string | null>(null);

  // Pestaña "¿Ya tienes código?"
  const [manualCodeInput, setManualCodeInput] = useState('');
  const [verifyingManual, setVerifyingManual] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setFormError(null);
      setManualError(null);
      setPendingFeedback(null);
      setPendingCode(getStoredPendingCode());
    }
  }, [open, initialTab]);

  if (!open) return null;

  const amountUsd = Number(config.price_usd) || 3;
  const bcvRate = Number(config.bcv_rate) || 64.5;
  const amountBs = Math.round(amountUsd * bcvRate * 100) / 100;
  const formattedBs = new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountBs);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback para navegadores webview antiguos
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = customerName.trim();
    const cleanRef = referenceDigits.trim();

    if (trimmedName.length < 2) {
      setFormError('Escribe tu nombre para identificar tu pago.');
      return;
    }

    if (!/^[a-zA-Z0-9]{4,8}$/.test(cleanRef)) {
      setFormError('Ingresa los últimos 4 a 6 dígitos de tu referencia.');
      return;
    }

    setSubmitting(true);
    const { data, error } = await createUnlockOrder({
      customer_name: trimmedName,
      whatsapp: whatsapp.trim() || undefined,
      payment_method: method,
      reference_digits: cleanRef,
      amount_usd: amountUsd,
      amount_bs: amountBs,
      bcv_rate: bcvRate,
    });
    setSubmitting(false);

    if (error || !data) {
      setFormError(error || 'No se pudo registrar tu pago. Intenta de nuevo.');
      return;
    }

    setStoredPendingCode(data.code);
    setPendingCode(data.code);
    setPendingFeedback(null);
  };

  const handleCheckPendingStatus = async () => {
    if (!pendingCode) return;
    setCheckingPending(true);
    setPendingFeedback(null);

    const { data, error } = await checkOrderByCode(pendingCode);
    setCheckingPending(false);

    if (error) {
      setPendingFeedback(`Error al consultar: ${error}`);
      return;
    }

    if (!data) {
      setPendingFeedback('No encontramos esa orden. Contacta a soporte con tu código.');
      return;
    }

    if (data.status === 'approved') {
      setStoredUnlockedCode(data.code);
      onUnlocked(data.code);
      onClose();
      return;
    }

    if (data.status === 'rejected') {
      clearStoredPendingCode();
      setPendingCode(null);
      setFormError(
        'Tu orden anterior fue rechazada. Verifica los datos del pago e intenta nuevamente.'
      );
      return;
    }

    setPendingFeedback(
      'Tu pago aún está en revisión ⏳. Normalmente tardamos pocos minutos. ¡Vuelve a tocar en un momento!'
    );
  };

  const handleVerifyManualCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    const code = manualCodeInput.trim().toUpperCase();
    if (!code) {
      setManualError('Ingresa tu código (ej. WRP-8492).');
      return;
    }

    setVerifyingManual(true);
    const { data, error } = await checkOrderByCode(code);
    setVerifyingManual(false);

    if (error) {
      setManualError(`Error al validar el código: ${error}`);
      return;
    }

    if (!data) {
      setManualError('Código no encontrado. Verifica que esté bien escrito.');
      return;
    }

    if (data.status === 'pending') {
      setStoredPendingCode(data.code);
      setPendingCode(data.code);
      setActiveTab('pay');
      setPendingFeedback('Este código existe, pero el pago aún está pendiente de aprobación.');
      return;
    }

    if (data.status === 'rejected') {
      setManualError('Este código corresponde a un pago rechazado.');
      return;
    }

    setStoredUnlockedCode(data.code);
    onUnlocked(data.code);
    onClose();
  };

  const supportDigits = (config.support_whatsapp || '').replace(/\D/g, '');
  const supportMessage = encodeURIComponent(
    `Hola! Acabo de realizar el pago de ChatWrapped PRO. Mi código es ${pendingCode ?? ''} y mi referencia es ${referenceDigits || '(adjunto comprobante)'}. ¿Me ayudan a aprobarlo?`
  );
  const supportUrl = supportDigits
    ? `https://wa.me/${supportDigits}?text=${supportMessage}`
    : `https://wa.me/?text=${supportMessage}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md p-2.5 animate-story-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] max-h-[92dvh] overflow-y-auto rounded-3xl bg-[#111116] border border-white/15 p-5 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/35 px-2.5 py-0.5 text-[10px] font-bold text-[#22C55E] uppercase">
              <Crown className="w-3 h-3" />
              Acceso Ilimitado PRO
            </div>
            <h2 className="font-display text-xl font-bold text-white mt-1.5">
              Desbloquea ChatWrapped
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de pago"
            className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pestañas principales: Pagar / Ya tengo código */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white/[0.05] border border-white/10 mb-4">
          <button
            type="button"
            onClick={() => setActiveTab('pay')}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'pay'
                ? 'bg-gradient-to-r from-[#22C55E] to-[#3B82F6] text-black shadow'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            Pagar ${amountUsd} (Único)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'code'
                ? 'bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-white shadow'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            ¿Ya tienes código?
          </button>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-3 rounded-xl bg-amber-500/15 border border-amber-500/35 px-3 py-2 text-[11px] text-amber-200">
            Modo local activo (sin Supabase configurado). Puedes probar el flujo completo aprobando tu orden en <span className="font-mono font-bold">/admin</span>.
          </div>
        )}

        {/* TAB 1: PAGAR O VALIDAR ORDEN PENDIENTE */}
        {activeTab === 'pay' && (
          <>
            {pendingCode ? (
              <div className="space-y-4 py-2 text-center animate-pop">
                <div className="mx-auto h-14 w-14 rounded-2xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center">
                  <Clock className="w-7 h-7 text-[#8B5CF6]" />
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#22C55E]">
                    Orden registrada
                  </p>
                  <h3 className="font-display text-2xl font-bold text-white mt-1">
                    Validando tu pago...
                  </h3>
                  <p className="text-xs text-white/65 mt-1">
                    Guarda este código único. En cuanto aprobemos tu referencia, se desbloquearán todos los slides ilimitadamente.
                  </p>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-[#22C55E]/15 via-[#3B82F6]/15 to-[#8B5CF6]/20 border border-white/15 p-4">
                  <p className="text-[11px] text-white/60 font-semibold">
                    Tu código es
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-1">
                    <span className="font-display text-3xl font-bold tracking-wider text-white">
                      {pendingCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(pendingCode, 'pending-code')}
                      className="rounded-lg bg-white/10 hover:bg-white/20 p-2 text-white cursor-pointer"
                      aria-label="Copiar código"
                    >
                      {copiedKey === 'pending-code' ? (
                        <Check className="w-4 h-4 text-[#22C55E]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {pendingFeedback && (
                  <div className="rounded-xl bg-white/[0.06] border border-white/12 px-3.5 py-2.5 text-xs text-white/85">
                    {pendingFeedback}
                  </div>
                )}

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={checkingPending}
                    onClick={handleCheckPendingStatus}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#3B82F6] text-black font-display font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer"
                  >
                    {checkingPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Verificando estado...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-4 h-4" />
                        Verificar estado ahora
                      </>
                    )}
                  </button>

                  <a
                    href={supportUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-3 rounded-2xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/35 text-[#25D366] font-bold text-xs flex items-center justify-center gap-2 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Escribir a soporte por WhatsApp
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      clearStoredPendingCode();
                      setPendingCode(null);
                      setPendingFeedback(null);
                    }}
                    className="text-[11px] text-white/45 hover:text-white/75 underline pt-1 cursor-pointer"
                  >
                    Registrar otro pago diferente
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Tarjeta de precio USD + Bs (Tasa BCV) */}
                <div className="rounded-2xl bg-gradient-to-r from-[#22C55E]/15 via-[#3B82F6]/15 to-[#8B5CF6]/20 border border-white/15 p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                      Pago único • Uso ilimitado
                    </p>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="font-display text-3xl font-bold text-white">
                        ${amountUsd}
                      </span>
                      <span className="text-xs font-semibold text-[#22C55E]">
                        USD
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-semibold text-white/55">
                      Equivalente BCV ({bcvRate.toFixed(2)})
                    </p>
                    <p className="font-display text-lg font-bold text-[#22C55E]">
                      Bs. {formattedBs}
                    </p>
                  </div>
                </div>

                {/* Pestañas de método de pago */}
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/55 mb-2">
                    1. Elige el método y copia los datos
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'pago_movil', label: 'Pago Móvil' },
                        { id: 'zelle', label: 'Zelle' },
                        { id: 'binance', label: 'Binance' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setMethod(item.id)}
                        className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          method === item.id
                            ? 'bg-white text-black border-white shadow'
                            : 'bg-white/[0.04] text-white/70 border-white/10 hover:bg-white/[0.09]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Datos del método seleccionado */}
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3 space-y-2">
                  {method === 'pago_movil' && (
                    <>
                      <CopyRow
                        label="Banco"
                        value={config.pago_movil_bank}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                      />
                      <CopyRow
                        label="Teléfono"
                        value={config.pago_movil_phone}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                      />
                      <CopyRow
                        label="Cédula / RIF"
                        value={config.pago_movil_ci}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                      />
                      <CopyRow
                        label="Monto exacto en Bs."
                        value={amountBs.toFixed(2)}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                      />
                    </>
                  )}

                  {method === 'zelle' && (
                    <>
                      <CopyRow
                        label="Correo Zelle"
                        value={config.zelle_email}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                      />
                      <CopyRow
                        label="Titular"
                        value={config.zelle_holder}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                      />
                      <CopyRow
                        label="Monto USD"
                        value={`$${amountUsd}`}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                      />
                    </>
                  )}

                  {method === 'binance' && (
                    <>
                      <CopyRow
                        label="Binance Pay ID"
                        value={config.binance_id}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                      />
                      <CopyRow
                        label="Correo Binance"
                        value={config.binance_email}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                      />
                      <CopyRow
                        label="Monto USDT"
                        value={`${amountUsd} USDT`}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                      />
                    </>
                  )}
                </div>

                {/* Formulario rápido de confirmación */}
                <form onSubmit={handleSubmitOrder} className="space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/55">
                    2. Reporta tu pago para obtener tu código
                  </p>

                  <div>
                    <label className="block text-[11px] font-semibold text-white/70 mb-1">
                      Tu Nombre *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Ej. María Pérez"
                      className="w-full rounded-xl bg-black/50 border border-white/15 focus:border-[#22C55E] focus:outline-none px-3.5 py-2.5 text-sm text-white placeholder:text-white/30"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-white/70 mb-1">
                        WhatsApp (opcional)
                      </label>
                      <input
                        type="tel"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="0414-1234567"
                        className="w-full rounded-xl bg-black/50 border border-white/15 focus:border-[#22C55E] focus:outline-none px-3 py-2.5 text-sm text-white placeholder:text-white/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-white/70 mb-1">
                        Ref. (4–6 dígitos) *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={8}
                        value={referenceDigits}
                        onChange={(e) => setReferenceDigits(e.target.value)}
                        placeholder="Ej. 482910"
                        className="w-full rounded-xl bg-black/50 border border-white/15 focus:border-[#22C55E] focus:outline-none px-3 py-2.5 text-sm font-mono text-white placeholder:text-white/30"
                      />
                    </div>
                  </div>

                  {formError && (
                    <div className="flex items-start gap-2 rounded-xl bg-red-500/15 border border-red-500/35 px-3 py-2 text-xs text-red-200">
                      <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#22C55E] via-[#3B82F6] to-[#8B5CF6] text-white font-display font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#22C55E]/20 active:scale-[0.98] transition cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Enviando reporte...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Ya pagué — Generar mi código
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </>
        )}

        {/* TAB 2: ¿YA TIENES CÓDIGO? */}
        {activeTab === 'code' && (
          <form onSubmit={handleVerifyManualCode} className="space-y-4 py-2">
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 text-center">
              <KeyRound className="w-8 h-8 text-[#EC4899] mx-auto mb-2" />
              <h3 className="font-display font-bold text-base text-white">
                Activa tu acceso ilimitado
              </h3>
              <p className="text-xs text-white/60 mt-1">
                Ingresa tu código aprobado (ej. <span className="font-mono text-white">WRP-8492</span>) para desbloquear todos los chats en este dispositivo.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-white/70 mb-1.5">
                Código de acceso
              </label>
              <input
                type="text"
                value={manualCodeInput}
                onChange={(e) => setManualCodeInput(e.target.value.toUpperCase())}
                placeholder="WRP-8492"
                className="w-full rounded-2xl bg-black/60 border border-white/15 focus:border-[#8B5CF6] focus:outline-none px-4 py-3.5 text-center font-display text-xl font-bold tracking-widest uppercase text-white placeholder:text-white/25"
              />
            </div>

            {manualError && (
              <div className="flex items-start gap-2 rounded-xl bg-red-500/15 border border-red-500/35 px-3 py-2.5 text-xs text-red-200">
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <span>{manualError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={verifyingManual}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-white font-display font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition cursor-pointer"
            >
              {verifyingManual ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Validando código...
                </>
              ) : (
                <>
                  <Crown className="w-4 h-4" />
                  Desbloquear ahora
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
