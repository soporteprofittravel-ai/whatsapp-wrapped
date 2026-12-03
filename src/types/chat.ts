export interface ChatMessage {
  timestamp: Date;
  sender: string;
  content: string;
  isMedia: boolean;
}

export interface ParticipantStats {
  name: string;
  messageCount: number;
  percentage: number;
  avgResponseMinutes: number;
  responseCount: number;
  conversationsStarted: number;
  lateNightCount: number;
  wordCount: number;
  emojiCount: number;
}

export interface WordFrequency {
  word: string;
  count: number;
}

export interface EmojiFrequency {
  emoji: string;
  count: number;
}

export interface RelationshipDiagnosis {
  title: string;
  subtitle: string;
  compatibility: number;
  badge: string;
  accentFrom: string;
  accentTo: string;
}

export interface ChatAnalytics {
  chatTitle: string;
  totalMessages: number;
  activeDays: number;
  totalSpanDays: number;
  firstMessageDate: Date;
  lastMessageDate: Date;
  avgMessagesPerActiveDay: number;
  participants: ParticipantStats[];
  topTalker: ParticipantStats;
  otherParticipant: ParticipantStats | null;
  isGroupChat: boolean;
  // Slide 3: Ghosting / Response times
  slowestResponder: ParticipantStats;
  fastestResponder: ParticipantStats;
  topInitiator: ParticipantStats;
  // Slide 4: Top words & emojis
  topWords: WordFrequency[];
  topEmojis: EmojiFrequency[];
  // Slide 5: Horario tóxico / nocturno
  peakHour: number; // 0-23
  peakHourCount: number;
  hourlyDistribution: number[]; // length 24
  mostActiveWeekday: string;
  mostActiveWeekdayIndex: number; // 0=Dom ... 6=Sáb
  weekdayDistribution: number[]; // length 7
  lateNightMessages: number; // 00:00 - 04:59
  lateNightPercentage: number;
  lateNightLeader: ParticipantStats;
  // Slide 6: Diagnóstico
  diagnosis: RelationshipDiagnosis;
}
