import JSZip from 'jszip';
import type { ChatMessage } from '../types/chat';

interface RawEntry {
  part1: number;
  part2: number;
  year: number;
  hour: number;
  minute: number;
  second: number;
  period: 'am' | 'pm' | null;
  sender: string;
  content: string;
}

// Expresión para detectar líneas con formato iOS: [12/5/24, 9:45:12 p. m.] Nombre: Mensaje
const IOS_LINE_REGEX =
  /^\[(\d{1,2})[./-](\d{1,2})[./-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([ap]\.?\s*m\.?))?\]\s+([^:]+):\s*(.*)$/i;

// Expresión para detectar líneas con formato Android: 12/5/24, 9:45 p. m. - Nombre: Mensaje
const ANDROID_LINE_REGEX =
  /^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([ap]\.?\s*m\.?))?\s+-\s+([^:]+):\s*(.*)$/i;

// Detecta líneas de sistema (sin "Nombre:") para cortar mensajes multilínea correctamente
const SYSTEM_HEADER_REGEX =
  /^(?:\[?\d{1,2}[./-]\d{1,2}[./-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]\.?\s*m\.?)?\]?\s*(?:-\s*)?)/i;

const IGNORED_CONTENT_PATTERNS: RegExp[] = [
  /cifrados de extremo a extremo/i,
  /end-to-end encrypted/i,
  /^<?multimedia omitido>?$/i,
  /^<?media omitted>?$/i,
  /^imagen omitida$/i,
  /^image omitted$/i,
  /^video omitido$/i,
  /^video omitted$/i,
  /^audio omitido$/i,
  /^audio omitted$/i,
  /^sticker omitido$/i,
  /^sticker omitted$/i,
  /^gif omitido$/i,
  /^gif omitted$/i,
  /^documento omitido$/i,
  /^document omitted$/i,
  /^tarjeta de contacto omitida$/i,
  /^contact card omitted$/i,
  /^eliminaste este mensaje\.?$/i,
  /^se eliminó este mensaje\.?$/i,
  /^you deleted this message\.?$/i,
  /^this message was deleted\.?$/i,
  /^esperando este mensaje/i,
  /^waiting for this message/i,
  /^llamada perdida/i,
  /^videollamada perdida/i,
  /^missed voice call/i,
  /^missed video call/i,
  /^null$/i,
  /^\(archivo adjunto\)$/i,
  /\(archivo adjunto\)$/i,
  /\(file attached\)$/i,
  /^ubicaci[oó]n:/i,
  /^location:/i,
];

function cleanLine(line: string): string {
  return line
    .replace(/^\uFEFF/, '')
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[\u00A0\u202F]/g, ' ')
    .trimEnd();
}

function normalizePeriod(raw?: string): 'am' | 'pm' | null {
  if (!raw) return null;
  const cleaned = raw.toLowerCase().replace(/[^ap]/g, '');
  if (cleaned === 'a') return 'am';
  if (cleaned === 'p') return 'pm';
  return null;
}

function isIgnoredMessage(content: string): boolean {
  const trimmed = content.trim();
  if (!trimmed) return true;
  return IGNORED_CONTENT_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function isSystemSender(sender: string): boolean {
  const lower = sender.trim().toLowerCase();
  return (
    !lower ||
    lower === 'whatsapp' ||
    lower.includes('cifrados de extremo a extremo') ||
    lower.includes('end-to-end encrypted')
  );
}

function detectDateOrder(entries: RawEntry[]): 'DMY' | 'MDY' {
  let dmyVotes = 0;
  let mdyVotes = 0;

  for (const entry of entries) {
    if (entry.part1 > 12 && entry.part2 <= 12) {
      dmyVotes += 5;
    } else if (entry.part2 > 12 && entry.part1 <= 12) {
      mdyVotes += 5;
    }
  }

  if (dmyVotes > mdyVotes) return 'DMY';
  if (mdyVotes > dmyVotes) return 'MDY';

  // Heurística secundaria: detectar cuál componente cambia más frecuentemente (el día cambia más que el mes)
  let part1Changes = 0;
  let part2Changes = 0;
  for (let i = 1; i < Math.min(entries.length, 400); i++) {
    if (entries[i].part1 !== entries[i - 1].part1) part1Changes++;
    if (entries[i].part2 !== entries[i - 1].part2) part2Changes++;
  }

  if (part2Changes > part1Changes * 1.4) return 'MDY';
  return 'DMY';
}

function buildDate(entry: RawEntry, order: 'DMY' | 'MDY'): Date | null {
  const day = order === 'DMY' ? entry.part1 : entry.part2;
  const month = order === 'DMY' ? entry.part2 : entry.part1;
  const fullYear = entry.year < 100 ? 2000 + entry.year : entry.year;

  let hour24 = entry.hour;
  if (entry.period === 'pm' && hour24 < 12) {
    hour24 += 12;
  } else if (entry.period === 'am' && hour24 === 12) {
    hour24 = 0;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour24 > 23 || entry.minute > 59) {
    return null;
  }

  const date = new Date(fullYear, month - 1, day, hour24, entry.minute, entry.second);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseWhatsAppText(rawText: string): ChatMessage[] {
  const lines = rawText.split(/\r?\n/);
  const rawEntries: RawEntry[] = [];
  let currentEntry: RawEntry | null = null;

  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (!line.trim()) continue;

    const match = IOS_LINE_REGEX.exec(line) || ANDROID_LINE_REGEX.exec(line);
    if (match) {
      if (currentEntry) {
        rawEntries.push(currentEntry);
      }

      const [, p1, p2, yr, hr, min, sec, period, sender, content] = match;
      currentEntry = {
        part1: Number(p1),
        part2: Number(p2),
        year: Number(yr),
        hour: Number(hr),
        minute: Number(min),
        second: sec ? Number(sec) : 0,
        period: normalizePeriod(period),
        sender: sender.trim(),
        content: content.trim(),
      };
      continue;
    }

    // Si es una línea de sistema de WhatsApp (ej. cifrado, creó grupo, etc.), cerramos el mensaje actual y la ignoramos
    if (SYSTEM_HEADER_REGEX.test(line)) {
      if (currentEntry) {
        rawEntries.push(currentEntry);
        currentEntry = null;
      }
      continue;
    }

    // Continuación multilínea del mensaje anterior
    if (currentEntry) {
      currentEntry.content += `\n${line}`;
    }
  }

  if (currentEntry) {
    rawEntries.push(currentEntry);
  }

  if (rawEntries.length === 0) {
    return [];
  }

  const dateOrder = detectDateOrder(rawEntries);
  const messages: ChatMessage[] = [];

  for (const entry of rawEntries) {
    if (isSystemSender(entry.sender)) continue;
    if (isIgnoredMessage(entry.content)) continue;

    const timestamp = buildDate(entry, dateOrder);
    if (!timestamp) continue;

    messages.push({
      timestamp,
      sender: entry.sender,
      content: entry.content.trim(),
      isMedia: false,
    });
  }

  messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  return messages;
}

export async function extractTextFromFile(
  file: File
): Promise<{ text: string; fileName: string }> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file);
    const txtFiles = Object.values(zip.files).filter(
      (entry) =>
        !entry.dir &&
        !entry.name.startsWith('__MACOSX/') &&
        entry.name.toLowerCase().endsWith('.txt')
    );

    if (txtFiles.length === 0) {
      throw new Error(
        'No encontramos ningún archivo .txt dentro de ese .zip. Asegúrate de exportar el chat de WhatsApp sin archivos multimedia.'
      );
    }

    // Priorizar _chat.txt o archivos con "chat" en el nombre
    txtFiles.sort((a, b) => {
      const aScore = a.name.toLowerCase().includes('chat') ? 0 : 1;
      const bScore = b.name.toLowerCase().includes('chat') ? 0 : 1;
      return aScore - bScore;
    });

    const chosen = txtFiles[0];
    const text = await chosen.async('string');
    return { text, fileName: chosen.name };
  }

  if (lowerName.endsWith('.txt')) {
    const text = await file.text();
    return { text, fileName: file.name };
  }

  throw new Error('Formato no soportado. Sube un archivo .txt o .zip exportado desde WhatsApp.');
}

export function inferChatTitle(fileName: string, participants: string[]): string {
  const cleaned = fileName
    .replace(/^.*\//, '')
    .replace(/\.txt$/i, '')
    .replace(/\.zip$/i, '')
    .replace(/^Chat de WhatsApp con\s+/i, '')
    .replace(/^WhatsApp Chat with\s+/i, '')
    .replace(/^_chat$/i, '')
    .trim();

  if (cleaned && cleaned.length >= 2) {
    return cleaned;
  }

  if (participants.length === 2) {
    return `${participants[0]} & ${participants[1]}`;
  }

  if (participants.length > 2) {
    return `${participants[0]}, ${participants[1]} y +${participants.length - 2}`;
  }

  return 'Tu Chat de WhatsApp';
}
