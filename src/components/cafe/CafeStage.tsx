import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  Loader2,
  MessageSquarePlus,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Square,
  Volume2,
} from "lucide-react";
import type {
  CafeLevel,
  CafeTopic,
  ChatMessage,
  EnglishMix,
  LiveConnectionState,
  SavedPhraseKind,
} from "../../types/cafe";
import { CAFE_HOST_AVATAR, ENGLISH_MIX_OPTIONS, LEVEL_OPTIONS } from "../../data/presets";
import { splitIntoExpressions } from "../../utils/sentences";
import type { SpeechRequest } from "../../hooks/useSpeechPlayback";

interface CafeStageProps {
  topic: CafeTopic;
  level: CafeLevel;
  englishMix: EnglishMix;
  hostLabel: string;
  connectionState: LiveConnectionState;
  isMuted: boolean;
  elapsedSec: number;
  activeAudioLevel: number;
  messages: ChatMessage[];
  errorMessage: string | null;
  textReplyLoading: boolean;
  speechLoadingKey: string | null;
  speechPlayingKey: string | null;
  onDismissError: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onToggleMute: () => void;
  onSendText: (text: string) => void;
  onPlaySpeech: (req: SpeechRequest) => void;
  onCheckLatestTurn: () => void;
  onResetConversation: () => void;
  onOpenTopics: () => void;
  onQuickSave: (payload: {
    kind: SavedPhraseKind;
    pt: string;
    en: string;
    guide: string;
    note: string;
  }) => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function CafeStage({
  topic,
  level,
  englishMix,
  hostLabel,
  connectionState,
  isMuted,
  elapsedSec,
  activeAudioLevel,
  messages,
  errorMessage,
  textReplyLoading,
  speechLoadingKey,
  speechPlayingKey,
  onDismissError,
  onConnect,
  onDisconnect,
  onToggleMute,
  onSendText,
  onPlaySpeech,
  onCheckLatestTurn,
  onResetConversation,
  onOpenTopics,
  onQuickSave,
}: CafeStageProps) {
  const [draft, setDraft] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const isLive = connectionState === "listening" || connectionState === "speaking";
  const isConnecting = connectionState === "connecting";
  const levelMeta = LEVEL_OPTIONS.find((l) => l.id === level) || LEVEL_OPTIONS[1];
  const mixMeta = ENGLISH_MIX_OPTIONS.find((m) => m.id === englishMix) || ENGLISH_MIX_OPTIONS[1];
  const hostName = hostLabel.split("·")[0].trim();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, textReplyLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setDraft("");
    onSendText(trimmed);
  };

  const handleStarterPrompt = (word: string) => {
    onSendText(`Quero praticar a expressão "${word}". Pode me perguntar algo usando ela?`);
  };

  const handleSaveExpression = (key: string, expression: string) => {
    onQuickSave({
      kind: "vocab",
      pt: expression,
      en: "From café conversation",
      guide: "Tap Listen to practice natural rhythm",
      note: `Saved from ${hostName}'s reply during "${topic.title}".`,
    });
    setSavedIds((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  const hasUserMessages = messages.some((m) => m.role === "user");
  const statusLabel =
    connectionState === "speaking"
      ? `${hostName} is speaking`
      : connectionState === "listening"
        ? isMuted
          ? "Microphone muted"
          : "Listening for your voice"
        : connectionState === "connecting"
          ? "Opening café table..."
          : "Ready to speak";

  // 14 subtle vertical visualizer bars driven by live RMS amplitude
  const bars = [0.35, 0.55, 0.8, 1.0, 0.72, 0.9, 0.6, 0.95, 0.75, 0.85, 0.5, 0.65, 0.45, 0.3];

  return (
    <section
      aria-label="Conversation stage"
      className="flex min-h-[640px] lg:h-[calc(100vh-112px)] lg:max-h-[820px] flex-col rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(25,30,27,0.03)]"
    >
      {/* Partner & Topic Top Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-line bg-verde-soft">
            {!avatarFailed && hostName === "Sofia" ? (
              <img
                src={CAFE_HOST_AVATAR}
                alt={`${hostName}, your Brazilian Portuguese cafe partner`}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-display text-lg font-semibold text-verde">
                {hostName.charAt(0)}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-semibold leading-tight text-ink sm:text-xl">
              {topic.title}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span>{hostName}</span>
              <span aria-hidden="true">·</span>
              <span>{levelMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span>{mixMeta.label}</span>
              {isLive && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-verde font-medium">
                    {formatDuration(elapsedSec)}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenTopics}
            className="min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Switch topic
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onResetConversation}
              title="Clear conversation transcript"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              New chat
            </button>
          )}
        </div>
      </div>

      {/* Inline error notice */}
      {errorMessage && (
        <div
          role="alert"
          className="mx-5 mt-4 flex items-start justify-between gap-3 rounded-lg border border-amber-ink/25 bg-amber-soft px-4 py-3 text-sm text-ink sm:mx-6"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onDismissError}
            className="text-xs font-medium text-amber-ink hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Transcript / Welcome Area */}
      <div
        ref={scrollRef}
        className="cafe-scroll flex-1 overflow-y-auto px-5 py-6 sm:px-6"
      >
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-xl flex-col justify-center py-6">
            <p className="text-xs font-medium text-ink-subtle">
              Warm-up café table · Brazilian Portuguese
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              Oi! Pull up a chair and let’s practice out loud.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
              {hostName} speaks natural Brazilian Portuguese around{" "}
              <span className="font-medium text-ink">{levelMeta.label}</span>, weaving in
              helpful English words as you warm up on{" "}
              <span className="font-medium text-ink">{topic.subtitle.toLowerCase()}</span>.
              Longer replies are split into short bubbles so you can play or save any single expression.
            </p>

            {/* Primary CTA */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onConnect}
                disabled={isConnecting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-verde px-5 py-2.5 text-sm font-medium text-white hover:bg-verde-hover disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mic className="h-4 w-4" />
                {isConnecting ? "Connecting microphone..." : "Start voice conversation"}
              </button>
              <button
                type="button"
                onClick={() =>
                  onSendText(
                    `Oi ${hostName}! Tudo bem? Quero praticar um pouco sobre minha rotina e meus hobbies.`
                  )
                }
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface-muted transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Try a warm-up reply
              </button>
            </div>

            {/* Starter words to weave in */}
            <div className="mt-8 border-t border-line pt-5">
              <p className="text-xs font-medium text-ink-subtle">
                Expressions to try during this chat
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {topic.starterWords.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => handleStarterPrompt(word)}
                    className="rounded-md border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:border-verde/50 hover:text-verde transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {word}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              if (isUser) {
                return (
                  <div key={msg.id} className="flex flex-col items-end">
                    <div className="mb-1 flex items-center gap-2 px-1 text-xs text-ink-subtle">
                      <span>You</span>
                      {msg.streaming && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>speaking...</span>
                        </>
                      )}
                    </div>
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-verde px-4 py-3 text-[15px] leading-relaxed text-white">
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>
                  </div>
                );
              }

              // Split partner replies into bite-sized expression bubbles
              const segments = msg.streaming ? [msg.text] : splitIntoExpressions(msg.text);

              return (
                <div key={msg.id} className="flex flex-col items-start">
                  <div className="mb-1 flex items-center gap-2 px-1 text-xs text-ink-subtle">
                    <span>{hostName}</span>
                    {msg.streaming && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>speaking...</span>
                      </>
                    )}
                  </div>

                  <div className="flex w-full flex-col items-start gap-2.5">
                    {segments.map((segment, idx) => {
                      const segKey = `${msg.id}-seg-${idx}`;
                      const playKey = `${segKey}-play`;
                      const slowKey = `${segKey}-slow`;
                      const isPlayLoading = speechLoadingKey === playKey;
                      const isPlayActive = speechPlayingKey === playKey;
                      const isSlowLoading = speechLoadingKey === slowKey;
                      const isSlowActive = speechPlayingKey === slowKey;
                      const isSaved = savedIds.has(segKey);

                      return (
                        <div key={segKey} className="flex max-w-[85%] flex-col items-start">
                          <div className="rounded-2xl rounded-bl-sm border border-line bg-canvas px-4 py-2.5 text-[15px] leading-relaxed text-ink">
                            <p className="whitespace-pre-wrap">{segment}</p>
                          </div>

                          {!msg.streaming && (
                            <div className="mt-1 flex items-center gap-3.5 px-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onPlaySpeech({ key: playKey, text: segment, slow: false })
                                }
                                className={`inline-flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer ${
                                  isPlayActive
                                    ? "text-verde"
                                    : "text-ink-muted hover:text-verde"
                                }`}
                              >
                                {isPlayLoading ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    Loading...
                                  </>
                                ) : isPlayActive ? (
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

                              <button
                                type="button"
                                onClick={() =>
                                  onPlaySpeech({ key: slowKey, text: segment, slow: true })
                                }
                                className={`inline-flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer ${
                                  isSlowActive
                                    ? "text-amber-ink"
                                    : "text-ink-muted hover:text-verde"
                                }`}
                              >
                                {isSlowLoading ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    Loading...
                                  </>
                                ) : isSlowActive ? (
                                  <>
                                    <Square className="h-3 w-3 fill-current" />
                                    Stop
                                  </>
                                ) : (
                                  "Slow"
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleSaveExpression(segKey, segment)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-verde transition-colors cursor-pointer"
                              >
                                {isSaved ? (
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
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {textReplyLoading && (
              <div className="flex flex-col items-start">
                <div className="mb-1 px-1 text-xs text-ink-subtle">{hostName}</div>
                <div className="rounded-2xl rounded-bl-sm border border-line bg-canvas px-4 py-3 text-sm text-ink-muted">
                  Thinking of a warm reply...
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Waveform Strip + Controls + Composer */}
      <div className="rounded-b-2xl border-t border-line bg-canvas/55 px-4 py-3.5 sm:px-6">
        {/* Live Voice Status Row */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {isLive ? (
              <button
                type="button"
                onClick={onToggleMute}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isMuted
                    ? "border-amber-ink/40 bg-amber-soft text-amber-ink"
                    : "border-line-strong bg-surface text-ink hover:bg-surface-muted"
                }`}
              >
                {isMuted ? (
                  <MicOff className="h-3.5 w-3.5" />
                ) : (
                  <Mic className="h-3.5 w-3.5 text-verde" />
                )}
                {isMuted ? "Unmute mic" : "Mute mic"}
              </button>
            ) : (
              <button
                type="button"
                onClick={onConnect}
                disabled={isConnecting}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-verde px-3.5 py-1.5 text-xs font-medium text-white hover:bg-verde-hover disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mic className="h-3.5 w-3.5" />
                {isConnecting ? "Connecting..." : "Speak live"}
              </button>
            )}

            {/* Real amplitude waveform */}
            <div className="flex items-center gap-2.5" aria-live="polite">
              <div className="flex h-6 items-center gap-[3px]" aria-hidden="true">
                {bars.map((scale, i) => {
                  const activeAmp = isLive && !isMuted ? Math.max(0.18, activeAudioLevel) : 0.14;
                  const heightPx = Math.round(4 + activeAmp * scale * 18);
                  return (
                    <span
                      key={i}
                      style={{ height: `${heightPx}px` }}
                      className={`w-[2.5px] rounded-full transition-all duration-100 ${
                        isLive && !isMuted
                          ? connectionState === "speaking"
                            ? "bg-amber-ink"
                            : "bg-verde"
                          : "bg-line-strong"
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-xs font-medium text-ink-muted whitespace-nowrap">
                {statusLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasUserMessages && (
              <button
                type="button"
                onClick={onCheckLatestTurn}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-verde hover:bg-verde-soft transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                Pronunciation note
              </button>
            )}
            {isLive && (
              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex min-h-[36px] items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                End
              </button>
            )}
          </div>
        </div>

        {/* Text Input Composer (works live or text-only) */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type a reply in Portuguese (or mix in English words)..."
            aria-label={`Message ${hostName}`}
            className="min-h-[42px] flex-1 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-verde focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim() || textReplyLoading}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </section>
  );
}
