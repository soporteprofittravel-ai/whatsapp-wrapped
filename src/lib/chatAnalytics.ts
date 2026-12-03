import type {
  ChatAnalytics,
  ChatMessage,
  EmojiFrequency,
  ParticipantStats,
  RelationshipDiagnosis,
  WordFrequency,
} from '../types/chat';
import { inferChatTitle } from './chatParser';

const SPANISH_AND_ENGLISH_STOPWORDS = new Set([
  // Español común y conectores
  'de', 'la', 'que', 'el', 'en', 'y', 'a', 'los', 'del', 'se', 'las', 'por', 'un',
  'para', 'con', 'no', 'una', 'su', 'al', 'lo', 'como', 'mas', 'más', 'pero', 'sus',
  'le', 'ya', 'o', 'este', 'si', 'sí', 'porque', 'esta', 'está', 'entre', 'cuando',
  'muy', 'sin', 'sobre', 'tambien', 'también', 'me', 'hasta', 'hay', 'donde', 'dónde',
  'quien', 'quién', 'desde', 'todo', 'nos', 'durante', 'todos', 'uno', 'les', 'ni',
  'contra', 'otros', 'ese', 'eso', 'ante', 'ellos', 'e', 'esto', 'mi', 'mí', 'antes',
  'algunos', 'unos', 'yo', 'otro', 'otras', 'otra', 'tu', 'tú', 'te', 'ti', 'tus',
  'ellas', 'nosotras', 'nosotros', 'vosotros', 'os', 'mio', 'mío', 'mia', 'mía',
  'tuyo', 'tuya', 'suyo', 'suya', 'nuestro', 'nuestra', 'era', 'eres', 'es', 'soy',
  'somos', 'son', 'fue', 'fui', 'fueron', 'ser', 'esta', 'estaba', 'estan', 'están',
  'estoy', 'estas', 'estás', 'estamos', 'estar', 'tengo', 'tiene', 'tienen', 'tener',
  'hacer', 'hace', 'hago', 'voy', 'vas', 'va', 'vamos', 'van', 'iba', 'ver', 'veo',
  'puede', 'puedo', 'puedes', 'poder', 'dijo', 'digo', 'dice', 'asi', 'así', 'bien',
  'mal', 'aqui', 'aquí', 'ahi', 'ahí', 'alla', 'allá', 'entonces', 'pues', 'igual',
  'solo', 'sólo', 'ahora', 'hoy', 'ayer', 'mañana', 'siempre', 'nunca', 'nada', 'algo',
  'mucho', 'mucha', 'muchos', 'poco', 'poca', 'tan', 'tanto', 'toda', 'todas', 'cada',
  'cual', 'cuál', 'que', 'qué', 'como', 'cómo', 'casi', 'creo', 'sabes', 'sabe', 'osea',
  'sea', 'son', 'han', 'has', 'he', 'habia', 'había', 'hubo', 'sido', 'mis', 'eso',
  'esa', 'esas', 'esos', 'esto', 'estas', 'estos', 'uno', 'dos', 'tres', 'vez', 'veces',
  'mas', 'menos', 'mejor', 'peor', 'bueno', 'buena', 'dale', 'claro', 'listo', 'okey',
  'okay', 'aja', 'ajá', 'sip', 'nop', 'q', 'k', 'x', 'xq', 'pq', 'd', 'pa', 'pal',
  // Inglés común
  'the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'are', 'was', 'were',
  'have', 'has', 'had', 'not', 'but', 'what', 'all', 'can', 'her', 'his', 'out', 'about',
  'who', 'get', 'just', 'like', 'one', 'from', 'they', 'will', 'would', 'there', 'their',
  'been', 'its', 'more', 'when', 'some', 'them', 'than', 'then', 'now', 'only', 'into',
  'could', 'our', 'him', 'how', 'too', 'yes', 'yeah', 'dont', 'cant', 'im', 'its',
  // Tokens basura de URLs o WhatsApp
  'http', 'https', 'www', 'com', 'net', 'org', 'omitido', 'omitida', 'multimedia',
  'mensaje', 'eliminado', 'editado', 'editaste', 'se', 'editó',
]);

const WEEKDAY_NAMES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

// Regex compatible con emojis modernos (incluyendo secuencias ZWJ y variation selectors)
const EMOJI_REGEX =
  /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/gu;

function extractWords(text: string): string[] {
  const withoutUrls = text.replace(/https?:\/\/\S+|www\.\S+/gi, ' ');
  const matches = withoutUrls.toLowerCase().match(/[a-záéíóúüñ]{3,}/gi);
  if (!matches) return [];
  return matches.filter((w) => !SPANISH_AND_ENGLISH_STOPWORDS.has(w));
}

function extractEmojis(text: string): string[] {
  const matches = text.match(EMOJI_REGEX);
  if (!matches) return [];
  return matches.filter((e) => e.trim().length > 0);
}

function computeDiagnosis(params: {
  totalMessages: number;
  activeDays: number;
  avgPerDay: number;
  topPercentage: number;
  lateNightPercentage: number;
  fastestMinutes: number;
  slowestMinutes: number;
  totalEmojis: number;
}): RelationshipDiagnosis {
  const {
    totalMessages,
    avgPerDay,
    topPercentage,
    lateNightPercentage,
    fastestMinutes,
    slowestMinutes,
    totalEmojis,
  } = params;

  const balanceScore = Math.max(0, 100 - Math.abs(topPercentage - 50) * 1.9);
  const activityScore = Math.min(100, avgPerDay * 2.2 + Math.log10(Math.max(10, totalMessages)) * 14);
  const speedScore = Math.max(35, 100 - (fastestMinutes + slowestMinutes) * 0.45);
  const emojiRatio = totalMessages > 0 ? totalEmojis / totalMessages : 0;
  const warmthScore = Math.min(100, 62 + emojiRatio * 65);

  const rawCompat =
    balanceScore * 0.34 + activityScore * 0.28 + speedScore * 0.22 + warmthScore * 0.16;
  const compatibility = Math.max(58, Math.min(99, Math.round(rawCompat)));

  if (lateNightPercentage >= 18) {
    return {
      title: 'Almas Gemelas Nocturnas',
      subtitle: 'Cuando el mundo duerme, ustedes recién están entrando en calor 🌙🔥',
      compatibility: Math.max(compatibility, 84),
      badge: 'MODO VAMPIRO 2AM',
      accentFrom: '#8B5CF6',
      accentTo: '#EC4899',
    };
  }

  if (topPercentage >= 66) {
    return {
      title: 'Uno rema y el otro mira',
      subtitle: 'Hay alguien cargando esta conversación en la espalda con honor 💀🛶',
      compatibility: Math.min(compatibility, 76),
      badge: 'DESBALANCE DETECTADO',
      accentFrom: '#EC4899',
      accentTo: '#F97316',
    };
  }

  if (slowestMinutes >= 65 && fastestMinutes <= 18) {
    return {
      title: 'Ghosting Intermitente',
      subtitle: 'Una mezcla peligrosa entre respuesta instantánea y "perdón, no vi el cel" 👻',
      compatibility: Math.min(compatibility, 79),
      badge: 'ALERTA DE SUSPENSE',
      accentFrom: '#3B82F6',
      accentTo: '#8B5CF6',
    };
  }

  if (avgPerDay >= 45 || totalMessages >= 4000) {
    return {
      title: 'Intensidad Nivel Dios',
      subtitle: 'Si WhatsApp cobrara por mensaje, ya estarían en bancarrota total ⚡🔥',
      compatibility: Math.max(compatibility, 91),
      badge: 'CONEXIÓN ELÉCTRICA',
      accentFrom: '#22C55E',
      accentTo: '#3B82F6',
    };
  }

  if (avgPerDay >= 20 && balanceScore >= 72) {
    return {
      title: 'Puro Chisme 24/7',
      subtitle: 'No se guardan absolutamente nada y se responden antes de respirar ☕️💬',
      compatibility: Math.max(compatibility, 87),
      badge: 'DUO INSEPARABLE',
      accentFrom: '#EC4899',
      accentTo: '#22C55E',
    };
  }

  return {
    title: 'Química en Tiempo Real',
    subtitle: 'Conversaciones con ritmo propio, buena vibra y cero aburrimiento ✨💜',
    compatibility: Math.max(compatibility, 82),
    badge: 'VIBRA COMPATIBLE',
    accentFrom: '#3B82F6',
    accentTo: '#22C55E',
  };
}

export function analyzeChatMessages(
  messages: ChatMessage[],
  fileName = ''
): ChatAnalytics {
  if (messages.length === 0) {
    throw new Error(
      'No pudimos detectar mensajes válidos en este archivo. Verifica que sea un chat exportado de WhatsApp (.txt o .zip).'
    );
  }

  const totalMessages = messages.length;
  const firstMessageDate = messages[0].timestamp;
  const lastMessageDate = messages[messages.length - 1].timestamp;

  const activeDaySet = new Set<string>();
  const hourlyDistribution = new Array<number>(24).fill(0);
  const weekdayDistribution = new Array<number>(7).fill(0);
  const wordCounts = new Map<string, number>();
  const emojiCounts = new Map<string, number>();

  interface MutableParticipant {
    name: string;
    messageCount: number;
    responseMinutesSum: number;
    responseCount: number;
    conversationsStarted: number;
    lateNightCount: number;
    wordCount: number;
    emojiCount: number;
  }

  const participantMap = new Map<string, MutableParticipant>();

  const getOrCreateParticipant = (name: string): MutableParticipant => {
    let p = participantMap.get(name);
    if (!p) {
      p = {
        name,
        messageCount: 0,
        responseMinutesSum: 0,
        responseCount: 0,
        conversationsStarted: 0,
        lateNightCount: 0,
        wordCount: 0,
        emojiCount: 0,
      };
      participantMap.set(name, p);
    }
    return p;
  };

  let lateNightMessages = 0;
  let totalEmojis = 0;

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const p = getOrCreateParticipant(msg.sender);
    p.messageCount += 1;

    // Días activos
    const dayKey = `${msg.timestamp.getFullYear()}-${msg.timestamp.getMonth() + 1}-${msg.timestamp.getDate()}`;
    activeDaySet.add(dayKey);

    // Horas y días de semana
    const hour = msg.timestamp.getHours();
    const weekday = msg.timestamp.getDay();
    hourlyDistribution[hour] += 1;
    weekdayDistribution[weekday] += 1;

    if (hour >= 0 && hour < 5) {
      lateNightMessages += 1;
      p.lateNightCount += 1;
    }

    // Palabras
    const words = extractWords(msg.content);
    p.wordCount += words.length;
    for (const word of words) {
      wordCounts.set(word, (wordCounts.get(word) ?? 0) + 1);
    }

    // Emojis
    const emojis = extractEmojis(msg.content);
    p.emojiCount += emojis.length;
    totalEmojis += emojis.length;
    for (const emoji of emojis) {
      emojiCounts.set(emoji, (emojiCounts.get(emoji) ?? 0) + 1);
    }

    // Inicio de conversación y tiempos de respuesta
    if (i === 0) {
      p.conversationsStarted += 1;
    } else {
      const prev = messages[i - 1];
      const diffMinutes =
        (msg.timestamp.getTime() - prev.timestamp.getTime()) / 60000;

      // Nueva conversación tras >= 6 horas de silencio
      if (diffMinutes >= 360) {
        p.conversationsStarted += 1;
      }

      // Tiempo de respuesta cuando cambia el emisor dentro de un margen razonable (<= 12h)
      if (msg.sender !== prev.sender && diffMinutes >= 0 && diffMinutes <= 720) {
        p.responseMinutesSum += diffMinutes;
        p.responseCount += 1;
      }
    }
  }

  const participants: ParticipantStats[] = Array.from(participantMap.values())
    .map((p) => ({
      name: p.name,
      messageCount: p.messageCount,
      percentage: Math.round((p.messageCount / totalMessages) * 1000) / 10,
      avgResponseMinutes:
        p.responseCount > 0 ? p.responseMinutesSum / p.responseCount : 0,
      responseCount: p.responseCount,
      conversationsStarted: p.conversationsStarted,
      lateNightCount: p.lateNightCount,
      wordCount: p.wordCount,
      emojiCount: p.emojiCount,
    }))
    .sort((a, b) => b.messageCount - a.messageCount);

  const topTalker = participants[0];
  const otherParticipant = participants.length > 1 ? participants[1] : null;
  const isGroupChat = participants.length > 2;

  // Participantes principales para métricas de respuesta (top 2 en chats normales, o con respuestas válidas)
  const responders = participants.filter((p) => p.responseCount > 0);
  const responderPool = responders.length > 0 ? responders : participants;

  const slowestResponder = [...responderPool].sort(
    (a, b) => b.avgResponseMinutes - a.avgResponseMinutes
  )[0];
  const fastestResponder = [...responderPool].sort(
    (a, b) => a.avgResponseMinutes - b.avgResponseMinutes
  )[0];
  const topInitiator = [...participants].sort(
    (a, b) => b.conversationsStarted - a.conversationsStarted
  )[0];
  const lateNightLeader = [...participants].sort(
    (a, b) => b.lateNightCount - a.lateNightCount
  )[0];

  const topWords: WordFrequency[] = Array.from(wordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word, count]) => ({ word, count }));

  const topEmojis: EmojiFrequency[] = Array.from(emojiCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([emoji, count]) => ({ emoji, count }));

  let peakHour = 0;
  let peakHourCount = -1;
  for (let h = 0; h < 24; h++) {
    if (hourlyDistribution[h] > peakHourCount) {
      peakHourCount = hourlyDistribution[h];
      peakHour = h;
    }
  }

  let mostActiveWeekdayIndex = 0;
  let mostActiveWeekdayCount = -1;
  for (let d = 0; d < 7; d++) {
    if (weekdayDistribution[d] > mostActiveWeekdayCount) {
      mostActiveWeekdayCount = weekdayDistribution[d];
      mostActiveWeekdayIndex = d;
    }
  }

  const activeDays = Math.max(1, activeDaySet.size);
  const totalSpanDays = Math.max(
    1,
    Math.ceil(
      (lastMessageDate.getTime() - firstMessageDate.getTime()) / (1000 * 60 * 60 * 24)
    ) + 1
  );
  const avgMessagesPerActiveDay = Math.round(totalMessages / activeDays);
  const lateNightPercentage =
    Math.round((lateNightMessages / totalMessages) * 1000) / 10;

  const diagnosis = computeDiagnosis({
    totalMessages,
    activeDays,
    avgPerDay: avgMessagesPerActiveDay,
    topPercentage: topTalker.percentage,
    lateNightPercentage,
    fastestMinutes: fastestResponder.avgResponseMinutes,
    slowestMinutes: slowestResponder.avgResponseMinutes,
    totalEmojis,
  });

  const chatTitle = inferChatTitle(
    fileName,
    participants.map((p) => p.name)
  );

  return {
    chatTitle,
    totalMessages,
    activeDays,
    totalSpanDays,
    firstMessageDate,
    lastMessageDate,
    avgMessagesPerActiveDay,
    participants,
    topTalker,
    otherParticipant,
    isGroupChat,
    slowestResponder,
    fastestResponder,
    topInitiator,
    topWords,
    topEmojis,
    peakHour,
    peakHourCount,
    hourlyDistribution,
    mostActiveWeekday: WEEKDAY_NAMES[mostActiveWeekdayIndex],
    mostActiveWeekdayIndex,
    weekdayDistribution,
    lateNightMessages,
    lateNightPercentage,
    lateNightLeader,
    diagnosis,
  };
}

export function formatHour12(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  if (normalized === 0) return '12:00 AM';
  if (normalized < 12) return `${normalized}:00 AM`;
  if (normalized === 12) return '12:00 PM';
  return `${normalized - 12}:00 PM`;
}

export function formatDurationMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '< 1 min';
  if (minutes < 1) return `${Math.max(10, Math.round(minutes * 60))} seg`;
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function formatDateSpanish(date: Date): string {
  return date.toLocaleDateString('es-VE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('es-VE').format(num);
}
