import { useRef, useState } from 'react';
import {
  Upload,
  ShieldCheck,
  Sparkles,
  HelpCircle,
  Play,
  Crown,
  KeyRound,
  AlertCircle,
  Loader2,
  MessageCircleHeart,
} from 'lucide-react';

interface LandingViewProps {
  onFileSelected: (file: File) => Promise<void>;
  onTryDemo: () => void;
  onOpenExportGuide: () => void;
  onOpenUnlockModal: (initialTab?: 'pay' | 'code') => void;
  isPro: boolean;
  unlockedCode: string | null;
  isLoading: boolean;
  error: string | null;
}

export function LandingView({
  onFileSelected,
  onTryDemo,
  onOpenExportGuide,
  onOpenUnlockModal,
  isPro,
  unlockedCode,
  isLoading,
  error,
}: LandingViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    await onFileSelected(files[0]);
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col justify-between px-5 pt-6 pb-8 overflow-hidden">
      {/* Orbes de fondo vibrantes */}
      <div className="pointer-events-none absolute -top-24 -left-20 h-64 w-64 rounded-full bg-[#8B5CF6]/30 blur-[90px] animate-float-slow" />
      <div className="pointer-events-none absolute top-40 -right-24 h-64 w-64 rounded-full bg-[#EC4899]/25 blur-[95px]" />
      <div className="pointer-events-none absolute bottom-10 -left-16 h-56 w-56 rounded-full bg-[#22C55E]/20 blur-[90px]" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#22C55E] via-[#3B82F6] to-[#8B5CF6] flex items-center justify-center shadow-lg shadow-[#22C55E]/25">
            <MessageCircleHeart className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-white">
            Chat<span className="text-[#22C55E]">Wrapped</span>
          </span>
        </div>

        {isPro ? (
          <div className="flex items-center gap-1.5 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/40 px-3 py-1 text-[11px] font-bold text-[#22C55E]">
            <Crown className="w-3.5 h-3.5" />
            <span>PRO ACTIVO</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onOpenUnlockModal('code')}
            className="flex items-center gap-1.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-white/85 transition cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#8B5CF6]" />
            <span>Tengo código</span>
          </button>
        )}
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 flex flex-col justify-center py-6">
        <div className="inline-flex items-center gap-1.5 self-start rounded-full bg-white/[0.07] border border-white/12 px-3 py-1 text-[11px] font-semibold text-white/80 mb-4 animate-story-in">
          <Sparkles className="w-3.5 h-3.5 text-[#EC4899]" />
          <span>Estilo Spotify Wrapped para WhatsApp</span>
        </div>

        <h1 className="font-display text-[38px] leading-[1.03] font-bold tracking-tight text-white animate-story-in-delay-1">
          Descubre la{' '}
          <span className="bg-gradient-to-r from-[#22C55E] via-[#3B82F6] to-[#EC4899] bg-clip-text text-transparent">
            verdad oculta
          </span>{' '}
          de tus chats.
        </h1>

        <p className="mt-3 text-sm text-white/65 leading-relaxed animate-story-in-delay-1">
          ¿Quién habla más? ¿Quién hace ghosting? ¿Cuáles son sus palabras, emojis y horarios tóxicos? Genera tus Stories en segundos.
        </p>

        {/* Tarjeta de carga de archivo (.txt / .zip) */}
        <div className="mt-6 animate-story-in-delay-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.zip,text/plain,application/zip,application/x-zip-compressed"
            className="hidden"
            onChange={(e) => {
              void handleFiles(e.target.files);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            disabled={isLoading}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void handleFiles(e.dataTransfer.files);
            }}
            className={`group relative w-full rounded-3xl p-[1.5px] transition active:scale-[0.985] cursor-pointer ${
              isDragging
                ? 'bg-gradient-to-r from-[#22C55E] via-[#3B82F6] to-[#EC4899] scale-[1.01]'
                : 'bg-gradient-to-br from-[#22C55E] via-[#8B5CF6] to-[#EC4899]'
            }`}
          >
            <div className="rounded-[22.5px] bg-[#101014]/95 group-hover:bg-[#13131A]/90 transition px-5 py-6 flex flex-col items-center text-center">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#22C55E] to-[#3B82F6] flex items-center justify-center shadow-lg shadow-[#22C55E]/25 mb-3 group-hover:scale-105 transition">
                {isLoading ? (
                  <Loader2 className="w-7 h-7 text-black animate-spin" />
                ) : (
                  <Upload className="w-7 h-7 text-black" />
                )}
              </div>

              <span className="font-display font-bold text-lg text-white">
                {isLoading ? 'Analizando tu chat...' : 'Subir chat de WhatsApp'}
              </span>
              <span className="text-xs text-white/60 mt-1">
                Soporta <strong className="text-white/90">.zip</strong> (iPhone/Android) y{' '}
                <strong className="text-white/90">.txt</strong>
              </span>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white text-black font-display font-bold text-xs px-5 py-2.5 shadow-md">
                <span>Seleccionar archivo</span>
              </div>
            </div>
          </button>

          {error && (
            <div className="mt-3 flex items-start gap-2.5 rounded-2xl bg-red-500/15 border border-red-500/35 px-3.5 py-3 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Botones secundarios: Guía + Probar ejemplo */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5 animate-story-in-delay-3">
          <button
            type="button"
            onClick={onOpenExportGuide}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 px-3 py-3 text-xs font-bold text-white/90 active:scale-[0.98] transition cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#3B82F6] flex-shrink-0" />
            <span>¿Cómo exportar mi chat?</span>
          </button>

          <button
            type="button"
            onClick={onTryDemo}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 px-3 py-3 text-xs font-bold text-white/90 active:scale-[0.98] transition cursor-pointer"
          >
            <Play className="w-4 h-4 text-[#22C55E] flex-shrink-0 fill-[#22C55E]" />
            <span>Probar con chat de ejemplo</span>
          </button>
        </div>

        {/* Chips de adelanto de slides */}
        <div className="mt-5 flex flex-wrap gap-1.5 animate-story-in-delay-3">
          {[
            '📊 Mensajes totales',
            '🗣️ Quién habla más',
            '👻 Nivel de Ghosting',
            '🌙 Horario Tóxico',
            '❤️ Diagnóstico + Story 9:16',
          ].map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-white/[0.04] border border-white/10 px-2.5 py-1 text-[11px] text-white/65 font-medium"
            >
              {tag}
            </span>
          ))}
        </div>
      </main>

      {/* Sello visible de privacidad */}
      <footer className="relative z-10 space-y-2.5">
        <div className="rounded-2xl bg-[#22C55E]/[0.09] border border-[#22C55E]/30 px-4 py-3 flex items-start gap-3">
          <div className="h-8 w-8 rounded-xl bg-[#22C55E]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
            <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
          </div>
          <p className="text-[11.5px] leading-relaxed text-white/85">
            <strong className="text-[#22C55E]">100% Privado:</strong> Tu chat se analiza directamente en tu teléfono y nunca se sube a ningún servidor.
          </p>
        </div>

        {isPro && unlockedCode && (
          <p className="text-center text-[11px] text-white/45">
            Acceso ilimitado activo • Código <span className="font-mono text-[#22C55E]">{unlockedCode}</span>
          </p>
        )}
      </footer>
    </div>
  );
}
