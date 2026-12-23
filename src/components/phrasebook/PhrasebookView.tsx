import { useMemo, useState } from "react";
import { Loader2, Plus, Search, Square, Trash2, Volume2 } from "lucide-react";
import type { SavedPhrase, SavedPhraseKind } from "../../types/cafe";
import type { SpeechRequest } from "../../hooks/useSpeechPlayback";

interface PhrasebookViewProps {
  phrases: SavedPhrase[];
  speechLoadingKey: string | null;
  speechPlayingKey: string | null;
  onPlaySpeech: (req: SpeechRequest) => void;
  onAddPhrase: (payload: {
    kind: SavedPhraseKind;
    pt: string;
    en: string;
    guide: string;
    note: string;
  }) => void;
  onDeletePhrase: (id: string) => void;
  onPracticePhrase: (phrase: SavedPhrase) => void;
}

type FilterKind = "all" | SavedPhraseKind;

const FILTERS: Array<{ id: FilterKind; label: string }> = [
  { id: "all", label: "All" },
  { id: "pronunciation", label: "Pronunciation" },
  { id: "upgrade", label: "B1 Upgrades" },
  { id: "vocab", label: "Vocabulary" },
];

export function PhrasebookView({
  phrases,
  speechLoadingKey,
  speechPlayingKey,
  onPlaySpeech,
  onAddPhrase,
  onDeletePhrase,
  onPracticePhrase,
}: PhrasebookViewProps) {
  const [filter, setFilter] = useState<FilterKind>("all");
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [pt, setPt] = useState("");
  const [en, setEn] = useState("");
  const [guide, setGuide] = useState("");
  const [note, setNote] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return phrases.filter((item) => {
      if (filter !== "all" && item.kind !== filter) return false;
      if (!q) return true;
      return (
        item.pt.toLowerCase().includes(q) ||
        item.en.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q)
      );
    });
  }, [phrases, filter, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pt.trim()) return;
    onAddPhrase({
      kind: "vocab",
      pt: pt.trim(),
      en: en.trim() || "Personal note",
      guide: guide.trim() || "Say naturally at café pace",
      note: note.trim() || "Added to your phrasebook.",
    });
    setPt("");
    setEn("");
    setGuide("");
    setNote("");
    setFormOpen(false);
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="max-w-xl">
          <p className="text-xs font-medium text-ink-subtle tabular-nums">
            {phrases.length} saved expressions · Stored in your browser
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold text-ink sm:text-4xl">
            Your phrasebook
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
            Every pronunciation tip, B1 phrasing upgrade, and handy word you save during café
            chats stays ready for review or live speaking practice.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((p) => !p)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-verde px-4 py-2 text-sm font-medium text-white hover:bg-verde-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          {formOpen ? "Close" : "Add phrase"}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-line bg-surface p-6"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="pb-pt" className="block text-xs font-medium text-ink-muted">
                Portuguese phrase
              </label>
              <input
                id="pb-pt"
                required
                value={pt}
                onChange={(e) => setPt(e.target.value)}
                placeholder="e.g., Dá pra repetir mais devagar?"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-verde focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pb-en" className="block text-xs font-medium text-ink-muted">
                English meaning
              </label>
              <input
                id="pb-en"
                value={en}
                onChange={(e) => setEn(e.target.value)}
                placeholder="e.g., Could you repeat more slowly?"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-verde focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pb-guide" className="block text-xs font-medium text-ink-muted">
                Sound guide (optional)
              </label>
              <input
                id="pb-guide"
                value={guide}
                onChange={(e) => setGuide(e.target.value)}
                placeholder="e.g., dah prah heh-peh-TEER"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm font-mono text-ink focus:border-verde focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pb-note" className="block text-xs font-medium text-ink-muted">
                Personal reminder (optional)
              </label>
              <input
                id="pb-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="When do you want to use it?"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-verde focus:outline-none"
              />
            </div>
          </div>
          <div className="mt-4 flex gap-3">
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-verde px-4 py-2 text-sm font-medium text-white hover:bg-verde-hover cursor-pointer"
            >
              Save phrase
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg bg-surface-muted p-1">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-surface text-ink shadow-[0_1px_2px_rgba(25,30,27,0.06)] font-semibold"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved phrases..."
            className="min-h-[40px] w-full rounded-lg border border-line bg-surface pl-9 pr-3 py-2 text-sm text-ink focus:border-verde focus:outline-none"
          />
        </div>
      </div>

      {/* Phrases Table/List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface px-6 py-14 text-center">
          <p className="font-display text-lg font-semibold text-ink">
            No phrases match yet
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Save pronunciation notes from your café chat or add a phrase above.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-start justify-between gap-4 p-5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                  <span className="capitalize">{item.kind === "upgrade" ? "B1 upgrade" : item.kind}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.topicTitle}</span>
                </div>
                <p className="mt-1.5 font-display text-xl font-semibold text-ink">
                  {item.pt}
                </p>
                <p className="mt-0.5 text-sm font-medium text-verde">{item.en}</p>
                <p className="mt-2 font-mono text-xs text-amber-ink">{item.guide}</p>
                {item.note && (
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{item.note}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(() => {
                  const playKey = `pb-${item.id}`;
                  const isLoading = speechLoadingKey === playKey;
                  const isPlaying = speechPlayingKey === playKey;
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        onPlaySpeech({ key: playKey, text: item.pt, slow: true })
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-verde hover:text-verde transition-colors whitespace-nowrap cursor-pointer"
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
                <button
                  type="button"
                  onClick={() => onPracticePhrase(item)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line-strong bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink hover:border-verde hover:text-verde transition-colors whitespace-nowrap cursor-pointer"
                >
                  Practice in Cafe
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePhrase(item.id)}
                  aria-label={`Remove ${item.pt}`}
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-ink-subtle hover:bg-surface-muted hover:text-ink transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
