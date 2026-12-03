import type { ChatAnalytics } from '../types/chat';
import { formatDurationMinutes, formatHour12, formatNumber } from './chatAnalytics';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  lines.slice(0, maxLines).forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineHeight);
  });

  return lines.length * lineHeight;
}

/**
 * Genera una imagen PNG en alta resolución (1080x1920 — 9:16 Instagram Stories)
 * usando HTML5 Canvas nativo para compatibilidad 100% en iOS, Android, TikTok e IG WebView.
 */
export async function generateStoryPngDataUrl(
  analytics: ChatAnalytics
): Promise<string> {
  const W = 1080;
  const H = 1920;

  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continuar con fuentes disponibles
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el motor gráfico Canvas.');
  }

  // 1. Fondo oscuro base #09090B
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, W, H);

  // 2. Orbes de gradiente vibrantes estilo Spotify Wrapped
  const orb1 = ctx.createRadialGradient(180, 260, 20, 180, 260, 620);
  orb1.addColorStop(0, 'rgba(139, 92, 246, 0.55)');
  orb1.addColorStop(0.55, 'rgba(236, 72, 153, 0.22)');
  orb1.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, W, H);

  const orb2 = ctx.createRadialGradient(900, 1150, 20, 900, 1150, 640);
  orb2.addColorStop(0, 'rgba(34, 197, 94, 0.42)');
  orb2.addColorStop(0.5, 'rgba(59, 130, 246, 0.20)');
  orb2.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, W, H);

  const orb3 = ctx.createRadialGradient(240, 1650, 20, 240, 1650, 560);
  orb3.addColorStop(0, 'rgba(236, 72, 153, 0.36)');
  orb3.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = orb3;
  ctx.fillRect(0, 0, W, H);

  // 3. Cabecera / Badge superior
  ctx.save();
  roundRect(ctx, 84, 118, 370, 64, 32);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.arc(124, 150, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CHATWRAPPED 2026', 150, 160);
  ctx.restore();

  // Título del chat
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('NUESTRO RESUMEN DE WHATSAPP', 84, 260);

  const truncatedTitle =
    analytics.chatTitle.length > 26
      ? `${analytics.chatTitle.slice(0, 25)}…`
      : analytics.chatTitle;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 72px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(truncatedTitle, 84, 348);

  // 4. Tarjeta Hero de Diagnóstico + Compatibilidad
  const heroX = 84;
  const heroY = 410;
  const heroW = W - 168;
  const heroH = 340;

  const heroGrad = ctx.createLinearGradient(heroX, heroY, heroX + heroW, heroY + heroH);
  heroGrad.addColorStop(0, analytics.diagnosis.accentFrom);
  heroGrad.addColorStop(1, analytics.diagnosis.accentTo);

  ctx.save();
  roundRect(ctx, heroX, heroY, heroW, heroH, 44);
  ctx.fillStyle = heroGrad;
  ctx.fill();

  // Sutil overlay oscuro para legibilidad
  roundRect(ctx, heroX, heroY, heroW, heroH, 44);
  ctx.fillStyle = 'rgba(9, 9, 11, 0.22)';
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('DIAGNÓSTICO OFICIAL', heroX + 48, heroY + 72);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  drawWrappedText(ctx, analytics.diagnosis.title, heroX + 48, heroY + 148, heroW - 310, 68, 2);

  // Pill de compatibilidad a la derecha
  roundRect(ctx, heroX + heroW - 236, heroY + 74, 188, 188, 36);
  ctx.fillStyle = 'rgba(9, 9, 11, 0.45)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 74px "Space Grotesk", sans-serif';
  ctx.fillText(`${analytics.diagnosis.compatibility}%`, heroX + heroW - 142, heroY + 178);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MATCH', heroX + heroW - 142, heroY + 220);
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.font = '500 27px "Plus Jakarta Sans", sans-serif';
  drawWrappedText(ctx, analytics.diagnosis.subtitle, heroX + 48, heroY + 286, heroW - 96, 36, 1);
  ctx.restore();

  // 5. Grid 2x2 con los 4 datos más impactantes
  const cards = [
    {
      label: 'TOTAL DE MENSAJES',
      value: formatNumber(analytics.totalMessages),
      sub: `${formatNumber(analytics.activeDays)} días activos`,
      accent: '#22C55E',
    },
    {
      label: 'QUIÉN HABLA MÁS',
      value:
        analytics.topTalker.name.length > 12
          ? `${analytics.topTalker.name.slice(0, 11)}…`
          : analytics.topTalker.name,
      sub: `${analytics.topTalker.percentage}% del chat`,
      accent: '#EC4899',
    },
    {
      label: 'HORA PICO DEL CHAT',
      value: formatHour12(analytics.peakHour),
      sub: `${formatNumber(analytics.lateNightMessages)} msgs de madrugada`,
      accent: '#8B5CF6',
    },
    {
      label: 'MÁS TARDA EN RESPONDER',
      value: formatDurationMinutes(analytics.slowestResponder.avgResponseMinutes),
      sub:
        analytics.slowestResponder.name.length > 18
          ? `${analytics.slowestResponder.name.slice(0, 17)}…`
          : analytics.slowestResponder.name,
      accent: '#3B82F6',
    },
  ];

  const cardGap = 28;
  const cardW = (heroW - cardGap) / 2;
  const cardH = 300;
  const gridStartY = 790;

  cards.forEach((card, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = heroX + col * (cardW + cardGap);
    const y = gridStartY + row * (cardH + cardGap);

    ctx.save();
    roundRect(ctx, x, y, cardW, cardH, 38);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.065)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Barra de acento superior
    roundRect(ctx, x + 36, y + 36, 68, 10, 5);
    ctx.fillStyle = card.accent;
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = '700 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(card.label, x + 36, y + 96);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 58px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(card.value, x + 36, y + 188);

    ctx.fillStyle = card.accent;
    ctx.font = '600 27px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(card.sub, x + 36, y + 248);
    ctx.restore();
  });

  // 6. Franja inferior de Emojis Top & Palabra Top
  const stripY = gridStartY + cardH * 2 + cardGap + 28;
  const stripH = 210;

  ctx.save();
  roundRect(ctx, heroX, stripY, heroW, stripH, 38);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const topEmojiString =
    analytics.topEmojis.length > 0
      ? analytics.topEmojis
          .slice(0, 5)
          .map((e) => e.emoji)
          .join('  ')
      : '💬  ✨  🔥';

  const topWordText = analytics.topWords[0]?.word
    ? `"${analytics.topWords[0].word.toUpperCase()}"`
    : '"HOLA"';

  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('EMOJIS TOP', heroX + 42, stripY + 66);
  ctx.fillText('PALABRA #1', heroX + heroW - 320, stripY + 66);

  ctx.font = '700 56px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(topEmojiString, heroX + 42, stripY + 150);

  ctx.font = '800 48px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#22C55E';
  ctx.fillText(topWordText, heroX + heroW - 320, stripY + 148);
  ctx.restore();

  // 7. Marca sutil inferior ("Haz el tuyo en ChatWrapped")
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Haz el tuyo en ChatWrapped', W / 2, 1790);

  ctx.fillStyle = 'rgba(34, 197, 94, 0.85)';
  ctx.font = '700 24px "Space Grotesk", sans-serif';
  ctx.fillText('100% PRIVADO • ANALIZADO EN TU TELÉFONO', W / 2, 1838);
  ctx.restore();

  return canvas.toDataURL('image/png', 1.0);
}
