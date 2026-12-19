import type {
  CafePreferences,
  CafeTopic,
  PracticeSessionRecord,
  SavedPhrase,
} from "../types/cafe";
import { STARTER_PHRASES } from "../data/presets";

const KEYS = {
  prefs: "batepapo_prefs_v1",
  phrases: "batepapo_phrases_v1",
  sessions: "batepapo_sessions_v1",
  customTopics: "batepapo_custom_topics_v1",
};

const DEFAULT_PREFS: CafePreferences = {
  level: "bridge",
  englishMix: "balanced",
  voiceName: "Zephyr",
  activeTopicId: "routines",
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function loadPreferences(): CafePreferences {
  const stored = safeRead<Partial<CafePreferences>>(KEYS.prefs, {});
  return { ...DEFAULT_PREFS, ...stored };
}

export function savePreferences(prefs: CafePreferences): void {
  safeWrite(KEYS.prefs, prefs);
}

export function loadSavedPhrases(): SavedPhrase[] {
  return safeRead<SavedPhrase[]>(KEYS.phrases, STARTER_PHRASES);
}

export function savePhrases(phrases: SavedPhrase[]): void {
  safeWrite(KEYS.phrases, phrases);
}

export function loadSessions(): PracticeSessionRecord[] {
  return safeRead<PracticeSessionRecord[]>(KEYS.sessions, []);
}

export function saveSessions(sessions: PracticeSessionRecord[]): void {
  safeWrite(KEYS.sessions, sessions.slice(0, 60));
}

export function loadCustomTopics(): CafeTopic[] {
  return safeRead<CafeTopic[]>(KEYS.customTopics, []);
}

export function saveCustomTopics(topics: CafeTopic[]): void {
  safeWrite(KEYS.customTopics, topics);
}
