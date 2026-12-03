import { X, Download, Sparkles, Smartphone } from 'lucide-react';

interface StoryShareModalProps {
  open: boolean;
  imageDataUrl: string | null;
  chatTitle: string;
  onClose: () => void;
}

export function StoryShareModal({
  open,
  imageDataUrl,
  chatTitle,
  onClose,
}: StoryShareModalProps) {
  if (!open || !imageDataUrl) return null;

  const handleDownload = () => {
    const link = document.createElement('a');
    const safeName = chatTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
    link.download = `chatwrapped-${safeName || 'story'}.png`;
    link.href = imageDataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-lg p-3 animate-story-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] max-h-[94dvh] flex flex-col rounded-3xl bg-[#111115] border border-white/15 p-4 shadow-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#22C55E]" />
            <h3 className="font-display font-bold text-base text-white">
              Tu Story 9:16 lista
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar imagen"
            className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Etiqueta <img> directa para que usuarios de TikTok/Instagram puedan mantener presionado y guardar */}
        <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-black flex justify-center">
          <img
            src={imageDataUrl}
            alt="Resumen ChatWrapped para Instagram Stories"
            className="w-full max-h-[56dvh] object-contain select-auto"
          />
        </div>

        {/* Instrucción crítica para navegadores internos de TikTok e Instagram */}
        <div className="mt-3 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 px-3.5 py-2.5 flex items-start gap-2.5">
          <Smartphone className="w-4 h-4 text-[#EC4899] flex-shrink-0 mt-0.5" />
          <p className="text-xs text-white/90 leading-snug font-medium">
            ¿Abierto desde TikTok o Instagram? Mantén presionada la imagen para guardarla en tu galería
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="mt-3 w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#22C55E] via-[#3B82F6] to-[#8B5CF6] text-white font-display font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#22C55E]/20 active:scale-[0.98] transition cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Descargar PNG en HD
        </button>
      </div>
    </div>
  );
}
