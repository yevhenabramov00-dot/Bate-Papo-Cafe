import { useEffect, useState } from "react";
import { Bookmark, Check, Ear, Loader2, Square, Volume2 } from "lucide-react";
import type {
  CafeLevel,
  EnglishMix,
  SavedPhraseKind,
  TurnCoachingNote,
  VoiceOptionId,
} from "../../types/cafe";
import { ENGLISH_MIX_OPTIONS, LEVEL_OPTIONS, VOICE_OPTIONS } from "../../data/presets";
import type { SpeechRequest } from "../../hooks/useSpeechPlayback";

interface CoachingDeckProps {
  level: CafeLevel;
  englishMix: EnglishMix;
  voiceName: VoiceOptionId;
  isLive: boolean;
  notes: TurnCoachingNote[];
  loading: boolean;
  speechLoadingKey: string | null;
  speechPlayingKey: string | null;
  onChangeLevel: (level: CafeLevel) => void;
  onChangeEnglishMix: (mix: EnglishMix) => void;
  onChangeVoice: (voice: VoiceOptionId) => void;
  onPlaySpeech: (req: SpeechRequest) => void;
  onSavePhrase: (payload: {
    kind: SavedPhraseKind;
    pt: string;
    en: string;
    guide: string;
    note: string;
  }) => void;
}

export function CoachingDeck({
  level,
  englishMix,
  voiceName,
  isLive,
  notes,
  loading,
  speechLoadingKey,
  speechPlayingKey,
  onChangeLevel,
  onChangeEnglishMix,
  onChangeVoice,
  onPlaySpeech,
  onSavePhrase,
}: CoachingDeckProps) {
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());

  const newestNoteId = notes[0]?.id ?? null;
  useEffect(() => {
    if (newestNoteId) {
      setSelectedNoteId(newestNoteId);
    }
  }, [newestNoteId]);

  const activeNote =
    notes.find((n) => n.id === selectedNoteId) || notes[0] || null;

  const markSaved = (
    key: string,
    payload: {
      kind: SavedPhraseKind;
      pt: string;
      en: string;
      guide: string;
      note: string;
    }
  ) => {
    onSavePhrase(payload);
    setSavedKeys((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  return (
    <aside
      aria-label="Live settings and pronunciation notes"
      className="flex flex-col gap-5 lg:h-[calc(100vh-112px)] lg:max-h-[820px]"
    >
      {/* Compact Session Controls */}
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(25,30,27,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-ink">
            Session tune
          </h2>
          {isLive && (
            <span className="text-xs text-ink-subtle">Updates live</span>
          )}
        </div>

        {/* Level selector */}
        <div className="mt-4">
          <span className="text-xs font-medium text-ink-muted">Level</span>
          <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-surface-muted p-1">
            {LEVEL_OPTIONS.map((opt) => {
              const active = level === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLevel(opt.id)}
                  className={`min-h-[34px] rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-surface text-verde shadow-[0_1px_2px_rgba(25,30,27,0.08)] font-semibold"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* English blend selector */}
        <div className="mt-3.5">
          <span className="text-xs font-medium text-ink-muted">English hints</span>
          <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-surface-muted p-1">
            {ENGLISH_MIX_OPTIONS.map((opt) => {
              const active = englishMix === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeEnglishMix(opt.id)}
                  className={`min-h-[34px] rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-surface text-verde shadow-[0_1px_2px_rgba(25,30,27,0.08)] font-semibold"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Partner voice */}
        <div className="mt-3.5">
          <label htmlFor="host-voice-select" className="text-xs font-medium text-ink-muted">
            Partner voice{isLive ? " (applies next session)" : ""}
          </label>
          <select
            id="host-voice-select"
            value={voiceName}
            disabled={isLive}
            onChange={(e) => onChangeVoice(e.target.value as VoiceOptionId)}
            className="mt-1.5 min-h-[38px] w-full rounded-lg border border-line bg-canvas px-3 py-1.5 text-sm text-ink disabled:opacity-60 focus:border-verde focus:outline-none"
          >
            {VOICE_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label} — {v.note}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Gentle Pronunciation Notes Panel */}
      <div className="flex min-h-[340px] flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(25,30,27,0.03)]">
        <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-semibold text-ink">
              Gentle notes
            </h2>
            <p className="text-xs text-ink-subtle">
              Pronunciation & natural B1 flow after each turn
            </p>
          </div>
          {loading && (
            <span className="text-xs font-medium text-verde whitespace-nowrap">
              Listening...
            </span>
          )}
        </div>

        {/* Turn switcher when multiple notes exist */}
        {notes.length > 1 && (
          <div className="flex items-center gap-1 overflow-x-auto border-b border-line bg-canvas/50 px-4 py-2">
            {notes.slice(0, 6).map((note) => {
              const selected = activeNote?.id === note.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setSelectedNoteId(note.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    selected
                      ? "bg-surface text-verde shadow-[0_1px_2px_rgba(25,30,27,0.06)] font-semibold"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Turn {note.turnNumber}
                </button>
              );
            })}
          </div>
        )}

        <div className="cafe-scroll flex-1 overflow-y-auto px-5 py-4">
          {!activeNote ? (
            <div className="flex h-full flex-col justify-center py-8 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted text-ink-subtle">
                <Ear className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-ink">
                Your coaching notes appear here
              </p>
              <p className="mx-auto mt-1 max-w-[260px] text-xs leading-relaxed text-ink-muted">
                Speak out loud or send a reply. After each turn you’ll get one warm highlight,
                simple syllable guides, and a natural B1 upgrade.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Highlight & meta */}
              <div>
                <div className="flex items-center gap-2 text-xs text-ink-subtle">
                  <span className="font-mono tabular-nums">Turn {activeNote.turnNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeNote.focusTag}</span>
                  {activeNote.usedAudio && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Audio analyzed</span>
                    </>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink">
                  {activeNote.praise}
                </p>
              </div>

              {/* Pronunciation tips */}
              {activeNote.pronunciationTips.length > 0 && (
                <div className="border-t border-line pt-4">
                  <h3 className="text-xs font-semibold text-ink-muted">
                    Sound polish
                  </h3>
                  <div className="mt-3 space-y-3">
                    {activeNote.pronunciationTips.map((tip, idx) => {
                      const key = `tip-${activeNote.id}-${idx}`;
                      const saved = savedKeys.has(key);
                      return (
                        <div
                          key={key}
                          className="rounded-xl border border-line bg-canvas p-3.5"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="font-display text-base font-semibold text-ink">
                              {tip.word}
                            </span>
                            <span className="rounded bg-amber-soft px-2 py-0.5 font-mono text-xs text-amber-ink">
                              {tip.guide}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                            {tip.tip}
                          </p>
                          <p className="mt-1.5 text-xs text-ink">
                            “{tip.example}”
                          </p>
                          <div className="mt-2.5 flex items-center gap-3">
                            {(() => {
                              const playKey = `tip-slow-${activeNote.id}-${idx}`;
                              const isLoading = speechLoadingKey === playKey;
                              const isPlaying = speechPlayingKey === playKey;
                              return (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onPlaySpeech({ key: playKey, text: tip.word, slow: true })
                                  }
                                  className="inline-flex items-center gap-1 text-xs font-medium text-verde hover:underline cursor-pointer"
                                >
                                  {isLoading ? (
                                    <>
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      Loading...
                                    </>
                                  ) : isPlaying ? (
                                    <>
                                      <Square className="h-3 w-3 fill-current" />
                                      Stop
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="h-3.5 w-3.5" />
                                      Hear slowly
                                    </>
                                  )}
                                </button>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() =>
                                markSaved(key, {
                                  kind: "pronunciation",
                                  pt: tip.word,
                                  en: tip.example,
                                  guide: tip.guide,
                                  note: tip.tip,
                                })
                              }
                              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-verde cursor-pointer"
                            >
                              {saved ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-verde" />
                                  Saved
                                </>
                              ) : (
                                <>
                                  <Bookmark className="h-3.5 w-3.5" />
                                  Save
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Natural B1 Upgrade */}
              {activeNote.b1Upgrade && (
                <div className="border-t border-line pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-ink-muted">
                      Natural B1 way to say it
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        markSaved(`upg-${activeNote.id}`, {
                          kind: "upgrade",
                          pt: activeNote.b1Upgrade!.natural,
                          en: activeNote.b1Upgrade!.englishMeaning,
                          guide: activeNote.b1Upgrade!.original
                            ? `Instead of: "${activeNote.b1Upgrade!.original}"`
                            : "Everyday Brazilian flow",
                          note: activeNote.b1Upgrade!.note,
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-verde cursor-pointer"
                    >
                      {savedKeys.has(`upg-${activeNote.id}`) ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-verde" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" />
                          Save
                        </>
                      )}
                    </button>
                  </div>
                  <div className="mt-2.5 rounded-xl border border-verde/20 bg-verde-soft/50 p-3.5">
                    <p className="font-display text-sm font-semibold text-ink">
                      “{activeNote.b1Upgrade.natural}”
                    </p>
                    <p className="mt-1 text-xs font-medium text-verde">
                      {activeNote.b1Upgrade.englishMeaning}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                      {activeNote.b1Upgrade.note}
                    </p>
                    {(() => {
                      const upgKey = `upg-play-${activeNote.id}`;
                      const isLoading = speechLoadingKey === upgKey;
                      const isPlaying = speechPlayingKey === upgKey;
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            onPlaySpeech({
                              key: upgKey,
                              text: activeNote.b1Upgrade!.natural,
                              slow: true,
                            })
                          }
                          className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-verde hover:underline cursor-pointer"
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Loading...
                            </>
                          ) : isPlaying ? (
                            <>
                              <Square className="h-3 w-3 fill-current" />
                              Stop
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3.5 w-3.5" />
                              Listen
                            </>
                          )}
                        </button>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* Vocabulary Bridge */}
              {activeNote.vocabulary.length > 0 && (
                <div className="border-t border-line pt-4">
                  <h3 className="text-xs font-semibold text-ink-muted">
                    Handy words from this turn
                  </h3>
                  <ul className="mt-2.5 divide-y divide-line">
                    {activeNote.vocabulary.map((item, idx) => {
                      const key = `voc-${activeNote.id}-${idx}`;
                      const saved = savedKeys.has(key);
                      return (
                        <li key={key} className="flex items-start justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink">
                              {item.pt}{" "}
                              <span className="font-normal text-ink-muted">
                                — {item.en}
                              </span>
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-amber-ink">
                              {item.guide}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              markSaved(key, {
                                kind: "vocab",
                                pt: item.pt,
                                en: item.en,
                                guide: item.guide,
                                note: item.context,
                              })
                            }
                            className="mt-0.5 shrink-0 text-xs font-medium text-ink-muted hover:text-verde cursor-pointer"
                          >
                            {saved ? "Saved" : "Save"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
