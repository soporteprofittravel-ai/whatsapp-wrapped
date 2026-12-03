import { useEffect, useRef, useState } from 'react';
import {
  X,
  Lock,
  Sparkles,
  Crown,
  Clock,
  Ghost,
  Moon,
  Flame,
  Heart,
  Share2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Calendar,
  Zap,
  RotateCcw,
} from 'lucide-react';
import type { ChatAnalytics } from '../types/chat';
import {
  formatDateSpanish,
  formatDurationMinutes,
  formatHour12,
  formatNumber,
} from '../lib/chatAnalytics';
import { generateStoryPngDataUrl } from '../lib/storyCanvas';
import { getShareQrDataUrl } from '../lib/qrCode';
import { StoryShareModal } from './StoryShareModal';

interface StoriesViewerProps {
  analytics: ChatAnalytics;
  isPro: boolean;
  isDemo: boolean;
  priceUsd: number;
  onExit: () => void;
  onOpenUnlockModal: (initialTab?: 'pay' | 'code') => void;
}

const TOTAL_SLIDES = 7;

const SLIDE_GRADIENTS = [
  'from-[#09090B] via-[#0B1F16] to-[#09090B]', // 1: Verde neón
  'from-[#09090B] via-[#1C1030] to-[#09090B]', // 2: Morado / Fucsia
  'from-[#09090B] via-[#0E1A35] to-[#09090B]', // 3: Azul eléctrico
  'from-[#09090B] via-[#2B0E24] to-[#09090B]', // 4: Fucsia
  'from-[#09090B] via-[#1A1038] to-[#09090B]', // 5: Nocturno
  'from-[#09090B] via-[#280D2B] to-[#09090B]', // 6: Diagnóstico
  'from-[#09090B] via-[#0B1F1A] to-[#1A0D2A]', // 7: Resumen 9:16
];

export function StoriesViewer({
  analytics,
  isPro,
  isDemo,
  priceUsd,
  onExit,
  onOpenUnlockModal,
}: StoriesViewerProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [generatingPng, setGeneratingPng] = useState(false);
  const [shareImage, setShareImage] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    void getShareQrDataUrl(240)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // ignore QR preview errors
      });
    return () => {
      active = false;
    };
  }, []);

  const isLockedSlide = !isPro && slideIndex >= 2;

  const goNext = () => {
    setSlideIndex((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1));
  };

  const goPrev = () => {
    setSlideIndex((prev) => Math.max(0, prev - 1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shareImage) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        setSlideIndex((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setSlideIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shareImage]);

  const handleGeneratePng = async () => {
    setShareError(null);
    setGeneratingPng(true);
    try {
      const dataUrl = await generateStoryPngDataUrl(analytics);
      setShareImage(dataUrl);
    } catch (err) {
      setShareError(
        err instanceof Error ? err.message : 'No pudimos generar la imagen PNG.'
      );
    } finally {
      setGeneratingPng(false);
    }
  };

  const handleSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // No navegar si el clic vino de un botón, input o enlace interactivo
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, [data-no-nav="true"]')) {
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX < rect.width * 0.34) {
      goPrev();
    } else {
      goNext();
    }
  };

  const topTwo = analytics.participants.slice(0, 2);
  const maxHourVal = Math.max(1, ...analytics.hourlyDistribution);

  return (
    <div
      className={`relative min-h-[100dvh] flex flex-col justify-between bg-gradient-to-b ${SLIDE_GRADIENTS[slideIndex]} select-none overflow-hidden transition-colors duration-500`}
      onClick={handleSurfaceClick}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const deltaX = e.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(deltaX) > 48) {
          if (deltaX < 0) goNext();
          else goPrev();
        }
      }}
    >
      {/* Luces ambientales según el slide */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#8B5CF6]/25 blur-[95px]" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-[#22C55E]/20 blur-[95px]" />

      {/* Top Chrome: Barra de progreso estilo Instagram Stories */}
      <div className="relative z-30 px-4 pt-4 pb-2">
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => {
            const lockedDot = !isPro && idx >= 2;
            return (
              <button
                key={idx}
                type="button"
                aria-label={`Ir al slide ${idx + 1}`}
                onClick={() => setSlideIndex(idx)}
                className="h-1.5 rounded-full bg-white/15 overflow-hidden cursor-pointer"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    idx < slideIndex
                      ? 'w-full bg-white'
                      : idx === slideIndex
                      ? lockedDot
                        ? 'w-full bg-gradient-to-r from-[#EC4899] to-[#8B5CF6]'
                        : 'w-full bg-gradient-to-r from-[#22C55E] to-[#3B82F6]'
                      : 'w-0'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#22C55E] via-[#3B82F6] to-[#EC4899] flex items-center justify-center font-display font-bold text-xs text-white flex-shrink-0">
              {analytics.chatTitle.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-white truncate">
                  {analytics.chatTitle}
                </p>
                {isDemo && (
                  <span className="rounded bg-[#8B5CF6]/30 border border-[#8B5CF6]/50 px-1.5 py-0.5 text-[9px] font-bold text-purple-200 uppercase">
                    Demo
                  </span>
                )}
              </div>
              <p className="text-[10px] text-white/55">
                Slide {slideIndex + 1} de {TOTAL_SLIDES} •{' '}
                {slideIndex < 2 ? 'GRATIS' : isPro ? 'PRO DESBLOQUEADO' : 'PRO'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!isPro && (
              <button
                type="button"
                onClick={() => onOpenUnlockModal('pay')}
                className="flex items-center gap-1 rounded-full bg-gradient-to-r from-[#22C55E] to-[#3B82F6] px-2.5 py-1.5 text-[11px] font-display font-bold text-black shadow-md cursor-pointer"
              >
                <Crown className="w-3 h-3" />
                <span>PRO ${priceUsd}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              aria-label="Volver al inicio"
              className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/85 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Contenido del Slide actual */}
      <div
        key={slideIndex}
        className="relative z-20 flex-1 flex flex-col justify-center px-5 py-3"
      >
        {/* Capa de contenido (difuminada en Slides 3-7 si no es PRO) */}
        <div
          className={`transition-all duration-300 ${
            isLockedSlide
              ? 'blur-[14px] opacity-55 pointer-events-none select-none scale-[0.98]'
              : ''
          }`}
        >
          {/* SLIDE 1 (GRATIS): Total mensajes, días activos y primer mensaje */}
          {slideIndex === 0 && (
            <div className="space-y-5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/35 px-3 py-1 text-[11px] font-bold text-[#22C55E] uppercase tracking-wider animate-story-in">
                <MessageSquare className="w-3.5 h-3.5" />
                Capítulo 1 • El Volumen
              </div>

              <div className="animate-story-in-delay-1">
                <p className="text-sm text-white/65 font-medium">
                  Entre los dos intercambiaron un total de
                </p>
                <div className="font-display text-[60px] leading-none font-bold tracking-tight bg-gradient-to-r from-[#22C55E] via-emerald-300 to-[#3B82F6] bg-clip-text text-transparent mt-2">
                  {formatNumber(analytics.totalMessages)}
                </div>
                <p className="font-display text-2xl font-bold text-white mt-1">
                  mensajes enviados 💬
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 animate-story-in-delay-2">
                <div className="rounded-3xl bg-white/[0.06] border border-white/12 p-4">
                  <div className="flex items-center gap-1.5 text-[#3B82F6] text-xs font-bold mb-1">
                    <Zap className="w-4 h-4" />
                    Días activos
                  </div>
                  <p className="font-display text-3xl font-bold text-white">
                    {formatNumber(analytics.activeDays)}
                  </p>
                  <p className="text-[11px] text-white/55 mt-0.5">
                    ~{formatNumber(analytics.avgMessagesPerActiveDay)} msgs/día
                  </p>
                </div>

                <div className="rounded-3xl bg-white/[0.06] border border-white/12 p-4">
                  <div className="flex items-center gap-1.5 text-[#EC4899] text-xs font-bold mb-1">
                    <Calendar className="w-4 h-4" />
                    Primer mensaje
                  </div>
                  <p className="font-display text-base font-bold text-white leading-snug mt-1">
                    {formatDateSpanish(analytics.firstMessageDate)}
                  </p>
                  <p className="text-[11px] text-white/55 mt-1">
                    El inicio de todo ✨
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-[#22C55E]/15 to-[#3B82F6]/15 border border-white/10 p-4 animate-story-in-delay-3">
                <p className="text-xs text-white/80 leading-relaxed">
                  Toca a la <strong className="text-white">derecha</strong> para descubrir quién domina la conversación 👀
                </p>
              </div>
            </div>
          )}

          {/* SLIDE 2 (GRATIS): ¿Quién habla más? */}
          {slideIndex === 1 && (
            <div className="space-y-5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EC4899]/15 border border-[#EC4899]/35 px-3 py-1 text-[11px] font-bold text-[#EC4899] uppercase tracking-wider animate-story-in">
                <Crown className="w-3.5 h-3.5" />
                Capítulo 2 • El Micrófono
              </div>

              <div className="animate-story-in-delay-1">
                <h2 className="font-display text-3xl font-bold text-white leading-tight">
                  ¿Quién habla más?
                </h2>
                <p className="text-sm text-white/65 mt-1">
                  El premio al que no suelta el teclado es para...
                </p>
              </div>

              {/* Ganador destacado */}
              <div className="rounded-3xl bg-gradient-to-br from-[#8B5CF6] via-[#EC4899] to-[#3B82F6] p-[1.5px] animate-pop">
                <div className="rounded-[22.5px] bg-[#101016]/90 p-5 text-center">
                  <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-[#22C55E] mb-2">
                    🏆 GANADOR/A DEL CHAT
                  </span>
                  <h3 className="font-display text-3xl font-bold text-white truncate">
                    {analytics.topTalker.name}
                  </h3>
                  <p className="font-display text-5xl font-bold bg-gradient-to-r from-[#22C55E] to-[#3B82F6] bg-clip-text text-transparent mt-1">
                    {analytics.topTalker.percentage}%
                  </p>
                  <p className="text-xs text-white/65 mt-1">
                    {formatNumber(analytics.topTalker.messageCount)} mensajes enviados
                  </p>
                </div>
              </div>

              {/* Barra comparativa */}
              <div className="space-y-3 animate-story-in-delay-2">
                {topTwo.length === 2 && !analytics.isGroupChat && (
                  <div className="h-4 w-full rounded-full overflow-hidden flex bg-white/10 p-0.5">
                    <div
                      className="h-full rounded-l-full bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] transition-all duration-700"
                      style={{ width: `${topTwo[0].percentage}%` }}
                    />
                    <div
                      className="h-full rounded-r-full bg-gradient-to-r from-[#3B82F6] to-[#22C55E] transition-all duration-700"
                      style={{ width: `${topTwo[1].percentage}%` }}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  {analytics.participants.slice(0, 4).map((p, idx) => (
                    <div
                      key={p.name}
                      className="flex items-center justify-between rounded-2xl bg-white/[0.05] border border-white/10 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${
                            idx === 0
                              ? 'bg-[#EC4899]'
                              : idx === 1
                              ? 'bg-[#22C55E]'
                              : idx === 2
                              ? 'bg-[#3B82F6]'
                              : 'bg-[#8B5CF6]'
                          }`}
                        />
                        <span className="text-sm font-bold text-white truncate">
                          {p.name}
                        </span>
                      </div>
                      <div className="text-right flex-shrink-0 ml-2">
                        <span className="font-display font-bold text-sm text-white">
                          {p.percentage}%
                        </span>
                        <span className="text-[11px] text-white/50 ml-1.5">
                          ({formatNumber(p.messageCount)})
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 3 (PRO): El que más tarda / Ghosting */}
          {slideIndex === 2 && (
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#3B82F6]/20 border border-[#3B82F6]/40 px-3 py-1 text-[11px] font-bold text-[#3B82F6] uppercase tracking-wider animate-story-in">
                <Ghost className="w-3.5 h-3.5" />
                Capítulo 3 • Ghosting Radar
              </div>

              <div className="animate-story-in-delay-1">
                <h2 className="font-display text-3xl font-bold text-white leading-tight">
                  El que más tarda en responder 👻
                </h2>
                <p className="text-xs text-white/65 mt-1">
                  Tiempo promedio de respuesta cuando cambia el turno de hablar
                </p>
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-[#3B82F6]/25 to-[#8B5CF6]/25 border border-[#3B82F6]/35 p-4 animate-pop">
                <p className="text-[11px] uppercase tracking-wider font-bold text-blue-300">
                  Rey / Reina del suspenso
                </p>
                <div className="flex items-end justify-between mt-1 gap-2">
                  <span className="font-display text-2xl font-bold text-white truncate">
                    {analytics.slowestResponder.name}
                  </span>
                  <span className="font-display text-3xl font-bold text-[#EC4899] flex-shrink-0">
                    {formatDurationMinutes(analytics.slowestResponder.avgResponseMinutes)}
                  </span>
                </div>
              </div>

              <div className="space-y-2 animate-story-in-delay-2">
                {analytics.participants.slice(0, 3).map((p) => (
                  <div
                    key={p.name}
                    className="flex items-center justify-between rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Clock className="w-4 h-4 text-[#3B82F6] flex-shrink-0" />
                      <span className="text-sm font-bold text-white truncate">
                        {p.name}
                      </span>
                    </div>
                    <span className="font-display font-bold text-sm text-white/90 flex-shrink-0 ml-2">
                      {formatDurationMinutes(p.avgResponseMinutes)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/30 p-4 animate-story-in-delay-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
                  ¿Quién rompe el hielo más veces?
                </p>
                <p className="font-display text-lg font-bold text-white mt-0.5">
                  {analytics.topInitiator.name} inició{' '}
                  <span className="text-[#22C55E]">
                    {formatNumber(analytics.topInitiator.conversationsStarted)}
                  </span>{' '}
                  conversaciones
                </p>
              </div>
            </div>
          )}

          {/* SLIDE 4 (PRO): Palabras y Emojis Top */}
          {slideIndex === 3 && (
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EC4899]/20 border border-[#EC4899]/40 px-3 py-1 text-[11px] font-bold text-[#EC4899] uppercase tracking-wider animate-story-in">
                <Sparkles className="w-3.5 h-3.5" />
                Capítulo 4 • Diccionario Secreto
              </div>

              <h2 className="font-display text-3xl font-bold text-white leading-tight animate-story-in-delay-1">
                Palabras y Emojis Top
              </h2>

              {/* Top 5 Emojis */}
              <div className="rounded-3xl bg-white/[0.06] border border-white/12 p-4 animate-story-in-delay-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/60 mb-3">
                  Top 5 Emojis más usados
                </p>
                {analytics.topEmojis.length > 0 ? (
                  <div className="grid grid-cols-5 gap-2">
                    {analytics.topEmojis.map((item, idx) => (
                      <div
                        key={item.emoji}
                        className={`rounded-2xl py-2.5 px-1 text-center border ${
                          idx === 0
                            ? 'bg-gradient-to-b from-[#EC4899]/30 to-[#8B5CF6]/20 border-[#EC4899]/50'
                            : 'bg-white/[0.04] border-white/10'
                        }`}
                      >
                        <div className="text-2xl leading-none">{item.emoji}</div>
                        <div className="text-[11px] font-display font-bold text-white/85 mt-1.5">
                          {formatNumber(item.count)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-white/55">
                    Casi no usan emojis en este chat 😐
                  </p>
                )}
              </div>

              {/* Top 5 Palabras */}
              <div className="rounded-3xl bg-white/[0.06] border border-white/12 p-4 space-y-2.5 animate-story-in-delay-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                  Top 5 Palabras repetidas
                </p>
                {analytics.topWords.length > 0 ? (
                  analytics.topWords.map((item, idx) => {
                    const maxCount = analytics.topWords[0].count || 1;
                    const widthPct = Math.max(18, Math.round((item.count / maxCount) * 100));
                    return (
                      <div key={item.word} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white capitalize">
                            #{idx + 1} {item.word}
                          </span>
                          <span className="font-display font-bold text-[#22C55E]">
                            {formatNumber(item.count)} veces
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#22C55E] via-[#3B82F6] to-[#EC4899]"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-white/55">
                    No hay suficientes palabras para el ranking.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* SLIDE 5 (PRO): Horario Tóxico / Nocturno */}
          {slideIndex === 4 && (
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#8B5CF6]/20 border border-[#8B5CF6]/45 px-3 py-1 text-[11px] font-bold text-purple-300 uppercase tracking-wider animate-story-in">
                <Moon className="w-3.5 h-3.5" />
                Capítulo 5 • Horario Tóxico
              </div>

              <div className="animate-story-in-delay-1">
                <h2 className="font-display text-3xl font-bold text-white leading-tight">
                  ¿A qué hora arde este chat? 🔥
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3 animate-story-in-delay-1">
                <div className="rounded-3xl bg-gradient-to-br from-[#8B5CF6]/30 to-[#EC4899]/20 border border-[#8B5CF6]/40 p-4">
                  <p className="text-[11px] font-bold uppercase text-purple-200">
                    Hora pico
                  </p>
                  <p className="font-display text-2xl font-bold text-white mt-1">
                    {formatHour12(analytics.peakHour)}
                  </p>
                  <p className="text-[11px] text-white/65 mt-0.5">
                    {formatNumber(analytics.peakHourCount)} mensajes
                  </p>
                </div>

                <div className="rounded-3xl bg-gradient-to-br from-[#3B82F6]/25 to-[#22C55E]/20 border border-[#3B82F6]/40 p-4">
                  <p className="text-[11px] font-bold uppercase text-blue-200">
                    Día más activo
                  </p>
                  <p className="font-display text-2xl font-bold text-white mt-1">
                    {analytics.mostActiveWeekday}
                  </p>
                  <p className="text-[11px] text-white/65 mt-0.5">
                    El día favorito 📅
                  </p>
                </div>
              </div>

              {/* Gráfica 24h */}
              <div className="rounded-3xl bg-white/[0.05] border border-white/10 p-4 animate-story-in-delay-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-white/65 uppercase">
                    Actividad por hora (0h – 23h)
                  </span>
                  <span className="text-[10px] text-[#EC4899] font-bold">
                    🌙 12AM–5AM
                  </span>
                </div>
                <div className="h-24 flex items-end gap-[3px]">
                  {analytics.hourlyDistribution.map((count, h) => {
                    const heightPct = Math.max(8, Math.round((count / maxHourVal) * 100));
                    const isLate = h >= 0 && h < 5;
                    const isPeak = h === analytics.peakHour;
                    return (
                      <div
                        key={h}
                        className="flex-1 h-full flex items-end"
                        title={`${formatHour12(h)}: ${count} mensajes`}
                      >
                        <div
                          className={`w-full rounded-t-sm transition-all ${
                            isPeak
                              ? 'bg-[#22C55E]'
                              : isLate
                              ? 'bg-gradient-to-t from-[#8B5CF6] to-[#EC4899]'
                              : 'bg-white/25'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[10px] text-white/45 mt-1.5 font-mono">
                  <span>12AM</span>
                  <span>6AM</span>
                  <span>12PM</span>
                  <span>6PM</span>
                  <span>11PM</span>
                </div>
              </div>

              {/* Mensajes de madrugada */}
              <div className="rounded-3xl bg-gradient-to-r from-[#8B5CF6]/20 via-[#EC4899]/20 to-[#3B82F6]/20 border border-[#EC4899]/35 p-4 flex items-center justify-between gap-3 animate-story-in-delay-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-[#EC4899]">
                    Madrugada (12:00 AM – 5:00 AM)
                  </p>
                  <p className="font-display text-2xl font-bold text-white mt-0.5">
                    {formatNumber(analytics.lateNightMessages)} mensajes 🌙
                  </p>
                  <p className="text-[11px] text-white/65">
                    {analytics.lateNightPercentage}% del chat • Más trasnochador:{' '}
                    <strong className="text-white">{analytics.lateNightLeader.name}</strong>
                  </p>
                </div>
                <Flame className="w-9 h-9 text-[#EC4899] flex-shrink-0" />
              </div>
            </div>
          )}

          {/* SLIDE 6 (PRO): Diagnóstico de la Relación */}
          {slideIndex === 5 && (
            <div className="space-y-5 text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EC4899]/20 border border-[#EC4899]/40 px-3 py-1 text-[11px] font-bold text-[#EC4899] uppercase tracking-wider animate-story-in">
                <Heart className="w-3.5 h-3.5 fill-[#EC4899]" />
                Capítulo 6 • Diagnóstico Final
              </div>

              <div
                className="rounded-[32px] p-6 relative overflow-hidden shadow-2xl animate-pop"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${analytics.diagnosis.accentFrom}, ${analytics.diagnosis.accentTo})`,
                }}
              >
                <div className="absolute inset-0 bg-black/25" />
                <div className="relative z-10">
                  <span className="inline-block rounded-full bg-black/35 border border-white/25 px-3 py-1 text-[10px] font-bold tracking-widest text-white uppercase">
                    {analytics.diagnosis.badge}
                  </span>

                  <h2 className="font-display text-3xl font-bold text-white mt-4 leading-tight">
                    “{analytics.diagnosis.title}”
                  </h2>

                  <p className="text-sm text-white/90 mt-3 leading-relaxed">
                    {analytics.diagnosis.subtitle}
                  </p>

                  <div className="mt-6 inline-flex flex-col items-center justify-center rounded-3xl bg-black/40 border border-white/25 px-8 py-4">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-white/75">
                      Compatibilidad
                    </span>
                    <span className="font-display text-6xl font-bold text-white leading-none mt-1">
                      {analytics.diagnosis.compatibility}%
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-white/60 animate-story-in-delay-2">
                Siguiente slide: tu tarjeta 9:16 lista para compartir en Instagram Stories ✨
              </p>
            </div>
          )}

          {/* SLIDE 7 (PRO): Resumen Final 9:16 para Instagram Stories */}
          {slideIndex === 6 && (
            <div className="space-y-3.5">
              {/* Tarjeta preview estilo 9:16 */}
              <div className="rounded-[28px] bg-[#0B0B10] border border-white/15 p-4 relative overflow-hidden shadow-2xl animate-pop">
                <div className="pointer-events-none absolute -top-12 -left-12 h-36 w-36 rounded-full bg-[#8B5CF6]/40 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-12 -right-12 h-36 w-36 rounded-full bg-[#22C55E]/35 blur-3xl" />

                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white">
                      <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                      CHATWRAPPED
                    </span>
                    <span className="text-[10px] font-bold text-white/55 truncate max-w-[160px]">
                      {analytics.chatTitle}
                    </span>
                  </div>

                  {/* Diagnóstico mini */}
                  <div
                    className="rounded-2xl p-3.5 flex items-center justify-between gap-3"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${analytics.diagnosis.accentFrom}, ${analytics.diagnosis.accentTo})`,
                    }}
                  >
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-white/85">
                        Diagnóstico
                      </p>
                      <p className="font-display text-lg font-bold text-white leading-tight truncate">
                        {analytics.diagnosis.title}
                      </p>
                    </div>
                    <div className="rounded-xl bg-black/40 px-3 py-1.5 text-center flex-shrink-0">
                      <p className="font-display text-xl font-bold text-white leading-none">
                        {analytics.diagnosis.compatibility}%
                      </p>
                      <p className="text-[8px] font-bold text-white/80 uppercase mt-0.5">
                        Match
                      </p>
                    </div>
                  </div>

                  {/* 4 datos más impactantes */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3">
                      <p className="text-[9px] font-bold uppercase text-white/55">
                        Mensajes totales
                      </p>
                      <p className="font-display text-xl font-bold text-white mt-0.5">
                        {formatNumber(analytics.totalMessages)}
                      </p>
                      <p className="text-[10px] text-[#22C55E] font-semibold">
                        {formatNumber(analytics.activeDays)} días activos
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3">
                      <p className="text-[9px] font-bold uppercase text-white/55">
                        Quién habla más
                      </p>
                      <p className="font-display text-lg font-bold text-white mt-0.5 truncate">
                        {analytics.topTalker.name}
                      </p>
                      <p className="text-[10px] text-[#EC4899] font-semibold">
                        {analytics.topTalker.percentage}% del chat
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3">
                      <p className="text-[9px] font-bold uppercase text-white/55">
                        Hora pico
                      </p>
                      <p className="font-display text-lg font-bold text-white mt-0.5">
                        {formatHour12(analytics.peakHour)}
                      </p>
                      <p className="text-[10px] text-[#8B5CF6] font-semibold">
                        {formatNumber(analytics.lateNightMessages)} madrugada
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3">
                      <p className="text-[9px] font-bold uppercase text-white/55">
                        Más tarda (Ghosting)
                      </p>
                      <p className="font-display text-lg font-bold text-white mt-0.5">
                        {formatDurationMinutes(analytics.slowestResponder.avgResponseMinutes)}
                      </p>
                      <p className="text-[10px] text-[#3B82F6] font-semibold truncate">
                        {analytics.slowestResponder.name}
                      </p>
                    </div>
                  </div>

                  {/* Pie de página horizontal con marca, CTA y QR local */}
                  <div className="mt-1 rounded-2xl bg-white/[0.05] border border-white/12 px-3 py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-bold text-[17px] leading-tight tracking-tight text-white">
                        Chat<span className="text-[#22C55E]">Wrapped</span>
                      </p>
                      <p className="text-[12px] font-semibold text-white leading-snug mt-0.5">
                        Escanea y haz el tuyo
                      </p>
                      <p className="text-[8.5px] font-bold tracking-wide text-white/60 uppercase leading-tight mt-1">
                        100% PRIVADO • ANALIZADO EN TU TELÉFONO
                      </p>
                    </div>

                    <div className="flex-shrink-0 rounded-2xl bg-white p-1.5 shadow-md">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="Escanea el QR de ChatWrapped"
                          width={76}
                          height={76}
                          className="w-[76px] h-[76px] block rounded-lg"
                        />
                      ) : (
                        <div className="w-[76px] h-[76px] rounded-lg bg-zinc-200 animate-pulse" />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {shareError && (
                <p className="text-center text-xs text-red-400">{shareError}</p>
              )}

              <button
                type="button"
                disabled={generatingPng}
                onClick={handleGeneratePng}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#22C55E] via-[#3B82F6] to-[#EC4899] text-white font-display font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#8B5CF6]/25 active:scale-[0.98] transition cursor-pointer"
              >
                {generatingPng ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generando imagen HD 9:16...
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    Generar Imagen para Stories (PNG HD)
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onExit}
                className="w-full py-2.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-bold text-white/80 flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Analizar otro chat
              </button>
            </div>
          )}
        </div>

        {/* Overlay de Paywall para Slides 3 a 7 cuando no está desbloqueado */}
        {isLockedSlide && (
          <div
            data-no-nav="true"
            className="absolute inset-0 z-30 flex items-center justify-center px-5"
          >
            <div className="w-full rounded-3xl bg-[#111117]/95 border border-white/20 p-5 text-center shadow-2xl backdrop-blur-xl animate-pop">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-br from-[#EC4899] via-[#8B5CF6] to-[#3B82F6] flex items-center justify-center shadow-lg shadow-[#EC4899]/30 mb-3">
                <Lock className="w-6 h-6 text-white" />
              </div>

              <span className="inline-block rounded-full bg-[#22C55E]/15 border border-[#22C55E]/35 px-2.5 py-0.5 text-[10px] font-bold text-[#22C55E] uppercase tracking-wider">
                Slide PRO Bloqueado
              </span>

              <h3 className="font-display text-xl font-bold text-white mt-2 leading-snug">
                Descubre tu Wrapped completo
              </h3>
              <p className="text-xs text-white/65 mt-1.5 leading-relaxed">
                Desbloquea Ghosting, Palabras & Emojis Top, Horario Tóxico, Diagnóstico y tu tarjeta PNG 9:16 para todos los chats que quieras.
              </p>

              <button
                type="button"
                onClick={() => onOpenUnlockModal('pay')}
                className="mt-4 w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#22C55E] via-[#3B82F6] to-[#8B5CF6] text-white font-display font-bold text-sm shadow-lg shadow-[#22C55E]/25 active:scale-[0.98] transition cursor-pointer"
              >
                Desbloquear Wrapped Completo — ${priceUsd} Pago Único (Uso Ilimitado)
              </button>

              <button
                type="button"
                onClick={() => onOpenUnlockModal('code')}
                className="mt-2.5 w-full py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-white/80 transition cursor-pointer"
              >
                ¿Ya tienes código? Ingrésalo aquí
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer de navegación táctil */}
      <div className="relative z-30 px-5 pb-5 pt-2 flex items-center justify-between text-xs text-white/50">
        <button
          type="button"
          onClick={goPrev}
          disabled={slideIndex === 0}
          className="flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-30 px-3 py-2 font-semibold text-white/80 transition cursor-pointer disabled:cursor-default"
        >
          <ChevronLeft className="w-4 h-4" />
          Anterior
        </button>

        <span className="text-[10px] text-white/40">Toca izq / der para navegar</span>

        <button
          type="button"
          onClick={goNext}
          disabled={slideIndex === TOTAL_SLIDES - 1}
          className="flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-30 px-3 py-2 font-semibold text-white/80 transition cursor-pointer disabled:cursor-default"
        >
          Siguiente
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <StoryShareModal
        open={Boolean(shareImage)}
        imageDataUrl={shareImage}
        chatTitle={analytics.chatTitle}
        onClose={() => setShareImage(null)}
      />
    </div>
  );
}
