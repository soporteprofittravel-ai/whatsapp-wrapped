import { useState } from 'react';
import { X, Smartphone, Apple, FileArchive, ShieldCheck } from 'lucide-react';

interface ExportGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function ExportGuideModal({ open, onClose }: ExportGuideModalProps) {
  const [platform, setPlatform] = useState<'ios' | 'android'>('ios');

  if (!open) return null;

  const iosSteps = [
    {
      step: '1',
      title: 'Abre el chat en WhatsApp',
      desc: 'Toca el nombre de la persona o grupo arriba del todo para ver su perfil.',
    },
    {
      step: '2',
      title: 'Baja y toca "Exportar chat"',
      desc: 'Elige la opción "Sin archivos multimedia" (es mucho más rápido y ligero).',
    },
    {
      step: '3',
      title: 'Guarda el .zip y súbelo aquí',
      desc: 'Toca "Guardar en Archivos" en tu iPhone y luego selecciona ese .zip en ChatWrapped.',
    },
  ];

  const androidSteps = [
    {
      step: '1',
      title: 'Abre el chat y toca los 3 puntos (⋮)',
      desc: 'En la esquina superior derecha del chat, toca "Más" → "Exportar chat".',
    },
    {
      step: '2',
      title: 'Selecciona "Sin archivos multimedia"',
      desc: 'Así solo exporta el texto en segundos y pesa apenas unos kilobytes.',
    },
    {
      step: '3',
      title: 'Guárdalo y súbelo aquí',
      desc: 'Guarda el archivo (.txt o .zip) en tu teléfono o Drive y súbelo en ChatWrapped.',
    },
  ];

  const steps = platform === 'ios' ? iosSteps : androidSteps;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-3 animate-story-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[410px] rounded-3xl bg-[#111115] border border-white/15 p-5 shadow-2xl relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute -top-20 -right-20 h-44 w-44 rounded-full bg-[#8B5CF6]/25 blur-3xl" />

        <div className="flex items-center justify-between mb-4 relative">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#22C55E]">
              Guía rápida (30 seg)
            </p>
            <h2 className="font-display text-xl font-bold text-white">
              ¿Cómo exportar mi chat?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía"
            className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-white/80 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selector iOS / Android */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white/5 border border-white/10 mb-4 relative">
          <button
            type="button"
            onClick={() => setPlatform('ios')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              platform === 'ios'
                ? 'bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-white shadow-lg'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Apple className="w-4 h-4" />
            iPhone (iOS)
          </button>
          <button
            type="button"
            onClick={() => setPlatform('android')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
              platform === 'android'
                ? 'bg-gradient-to-r from-[#22C55E] to-[#3B82F6] text-white shadow-lg'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            Android
          </button>
        </div>

        {/* 3 Pasos */}
        <div className="space-y-3 relative">
          {steps.map((item) => (
            <div
              key={item.step}
              className="flex items-start gap-3.5 rounded-2xl bg-white/[0.04] border border-white/10 p-3.5"
            >
              <div className="flex-shrink-0 h-8 w-8 rounded-xl bg-gradient-to-br from-[#22C55E] to-[#3B82F6] flex items-center justify-center font-display font-bold text-sm text-black">
                {item.step}
              </div>
              <div>
                <h3 className="text-sm font-bold text-white leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-white/65 mt-0.5 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-[#22C55E]/10 border border-[#22C55E]/25 px-3.5 py-2.5">
          <FileArchive className="w-4 h-4 text-[#22C55E] flex-shrink-0" />
          <p className="text-[11px] text-white/80 leading-snug">
            Aceptamos tanto <strong className="text-white">.zip</strong> como{' '}
            <strong className="text-white">.txt</strong>. Extraemos el chat automáticamente en tu dispositivo.
          </p>
        </div>

        <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-white/50">
          <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
          <span>Ningún mensaje sale de tu teléfono</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full py-3.5 rounded-2xl bg-white text-black font-display font-bold text-sm hover:bg-white/90 active:scale-[0.98] transition cursor-pointer"
        >
          ¡Entendido, subir mi chat!
        </button>
      </div>
    </div>
  );
}
