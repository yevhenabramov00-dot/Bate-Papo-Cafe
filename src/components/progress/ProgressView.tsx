import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import type { PracticeSessionRecord, SavedPhrase } from "../../types/cafe";
import { LEVEL_OPTIONS } from "../../data/presets";

interface ProgressViewProps {
  sessions: PracticeSessionRecord[];
  phrases: SavedPhrase[];
  activeTurnsCount: number;
  onStartSpeaking: () => void;
}

function formatDate(ts: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ts));
}

function formatMinutes(totalSec: number): string {
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.round(totalSec / 60);
  return `${mins} min`;
}

export function ProgressView({
  sessions,
  phrases,
  activeTurnsCount,
  onStartSpeaking,
}: ProgressViewProps) {
  const stats = useMemo(() => {
    const totalTurns = sessions.reduce((acc, s) => acc + s.turns, 0) + activeTurnsCount;
    const totalSec = sessions.reduce((acc, s) => acc + s.durationSec, 0);
    const focusMap = new Map<string, number>();
    sessions.forEach((s) => {
      s.focusTags.forEach((tag) => {
        focusMap.set(tag, (focusMap.get(tag) || 0) + 1);
      });
    });
    const topFocus = Array.from(focusMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    return {
      totalTurns,
      totalSec,
      sessionCount: sessions.length,
      phraseCount: phrases.length,
      topFocus,
    };
  }, [sessions, phrases, activeTurnsCount]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="max-w-xl">
          <p className="text-xs font-medium text-ink-subtle">
            Practice journal · Factual session totals
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold text-ink sm:text-4xl">
            Your progress to B1
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
            Every completed voice session and pronunciation check is saved locally so you can
            track how consistently you’re speaking out loud.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartSpeaking}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-verde px-4 py-2 text-sm font-medium text-white hover:bg-verde-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Back to Cafe
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Honest Factual KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-xs text-ink-subtle">Spoken turns</p>
          <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-ink">
            {stats.totalTurns}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-xs text-ink-subtle">Voice sessions</p>
          <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-ink">
            {stats.sessionCount}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-xs text-ink-subtle">Time speaking</p>
          <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-ink">
            {formatMinutes(stats.totalSec)}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-xs text-ink-subtle">Saved phrases</p>
          <p className="mt-2 font-mono text-3xl font-medium tabular-nums text-ink">
            {stats.phraseCount}
          </p>
        </div>
      </div>

      {/* Pronunciation focus areas */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-line bg-surface p-6 lg:col-span-1">
          <h2 className="font-display text-xl font-semibold text-ink">
            Recent sound themes
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            Pronunciation themes spotted across your completed voice sessions.
          </p>
          {stats.topFocus.length === 0 ? (
            <p className="mt-5 text-sm text-ink-subtle">
              Complete a voice session to see which Brazilian Portuguese sounds come up most.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {stats.topFocus.map(([tag, count]) => (
                <li key={tag} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="text-ink">{tag}</span>
                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                    {count} {count === 1 ? "turn" : "turns"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 lg:col-span-2">
          <h2 className="font-display text-xl font-semibold text-ink">
            Session log
          </h2>
          {sessions.length === 0 ? (
            <div className="mt-5 rounded-xl border border-line bg-canvas p-6 text-sm text-ink-muted">
              No completed voice sessions yet. Start a café conversation in the Cafe tab,
              speak a few turns, and tap <strong className="font-medium text-ink">End Session</strong> to save it here.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-line">
              {sessions.map((session) => {
                const levelLabel =
                  LEVEL_OPTIONS.find((l) => l.id === session.level)?.label || session.level;
                return (
                  <div key={session.id} className="py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-ink">
                        {session.topicTitle}
                      </h3>
                      <span className="font-mono text-xs tabular-nums text-ink-subtle">
                        {formatDate(session.date)}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <span>{levelLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {session.turns} {session.turns === 1 ? "turn" : "turns"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatMinutes(session.durationSec)}</span>
                    </div>
                    {session.focusTags.length > 0 && (
                      <p className="mt-1.5 text-xs text-ink-subtle">
                        Focused on: {Array.from(new Set(session.focusTags)).join(", ")}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
