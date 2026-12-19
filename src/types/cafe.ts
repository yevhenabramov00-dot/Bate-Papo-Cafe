export type AppTab = "cafe" | "topics" | "phrasebook" | "progress";

export type CafeLevel = "a2_plus" | "bridge" | "b1";

export type EnglishMix = "more_en" | "balanced" | "mostly_pt";

export type VoiceOptionId = "Zephyr" | "Kore" | "Puck" | "Charon";

export interface CafeTopic {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  prompt: string;
  starterWords: string[];
  levelHint: string;
  image?: string;
  isCustom?: boolean;
}

export interface PronunciationTip {
  word: string;
  guide: string;
  tip: string;
  example: string;
}

export interface B1Upgrade {
  original: string;
  natural: string;
  englishMeaning: string;
  note: string;
}

export interface VocabItem {
  pt: string;
  en: string;
  guide: string;
  context: string;
}

export interface TurnCoachingNote {
  id: string;
  turnNumber: number;
  createdAt: number;
  topicTitle: string;
  heardTranscript: string;
  praise: string;
  focusTag: string;
  pronunciationTips: PronunciationTip[];
  b1Upgrade: B1Upgrade | null;
  vocabulary: VocabItem[];
  usedAudio: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: number;
  streaming?: boolean;
  turnId?: string;
}

export type SavedPhraseKind = "pronunciation" | "upgrade" | "vocab";

export interface SavedPhrase {
  id: string;
  kind: SavedPhraseKind;
  pt: string;
  en: string;
  guide: string;
  note: string;
  topicTitle: string;
  savedAt: number;
}

export interface PracticeSessionRecord {
  id: string;
  date: number;
  topicTitle: string;
  level: CafeLevel;
  turns: number;
  durationSec: number;
  focusTags: string[];
  samplePhrase?: string;
}

export interface CafePreferences {
  level: CafeLevel;
  englishMix: EnglishMix;
  voiceName: VoiceOptionId;
  activeTopicId: string;
}

export type LiveConnectionState =
  | "idle"
  | "connecting"
  | "listening"
  | "speaking"
  | "error";
