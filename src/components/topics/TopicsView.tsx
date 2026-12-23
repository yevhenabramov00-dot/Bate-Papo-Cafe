import { useState } from "react";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import type { CafeTopic } from "../../types/cafe";

interface TopicsViewProps {
  topics: CafeTopic[];
  activeTopicId: string;
  onSelectTopic: (topic: CafeTopic) => void;
  onCreateCustomTopic: (topic: CafeTopic) => void;
  onDeleteCustomTopic: (id: string) => void;
}

export function TopicsView({
  topics,
  activeTopicId,
  onSelectTopic,
  onCreateCustomTopic,
  onDeleteCustomTopic,
}: TopicsViewProps) {
  const [title, setTitle] = useState("");
  const [context, setContext] = useState("");
  const [wordsInput, setWordsInput] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const words = wordsInput
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean)
      .slice(0, 6);

    const newTopic: CafeTopic = {
      id: `custom-${Date.now()}`,
      title: cleanTitle,
      subtitle: "Custom conversation topic",
      category: "Custom",
      levelHint: "Adapts to your level",
      prompt:
        context.trim() ||
        `Have a lively, natural Brazilian Portuguese conversation about "${cleanTitle}", weaving in helpful English words when useful.`,
      starterWords: words.length > 0 ? words : ["na verdade", "por exemplo", "eu acho que"],
      isCustom: true,
    };

    onCreateCustomTopic(newTopic);
    setTitle("");
    setContext("");
    setWordsInput("");
    setFormOpen(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="max-w-xl">
          <p className="text-xs font-medium text-ink-subtle">
            Conversation menu · Switch anytime mid-chat
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold text-ink sm:text-4xl">
            Pick a table topic
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
            Start warm with everyday life and hobbies, or jump into travel, work, and your own
            custom scenarios with English words woven naturally in.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-verde px-4 py-2 text-sm font-medium text-white hover:bg-verde-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          {formOpen ? "Close form" : "Custom topic"}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(25,30,27,0.03)]"
        >
          <h2 className="font-display text-xl font-semibold text-ink">
            Create a custom conversation
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Describe what you’d like to talk about — travel plans, a job interview, soccer,
            or tech work — and optional English or Portuguese words to weave in.
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="custom-topic-title" className="block text-xs font-medium text-ink-muted">
                Topic title
              </label>
              <input
                id="custom-topic-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Planning a trip to Florianópolis"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-verde focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="custom-topic-words" className="block text-xs font-medium text-ink-muted">
                Optional words to include (comma separated)
              </label>
              <input
                id="custom-topic-words"
                type="text"
                value={wordsInput}
                onChange={(e) => setWordsInput(e.target.value)}
                placeholder="e.g., praia, remote work, hostel, dar um passeio"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-verde focus:outline-none"
              />
            </div>
          </div>
          <div className="mt-4">
            <label htmlFor="custom-topic-context" className="block text-xs font-medium text-ink-muted">
              Brief scene or goal
            </label>
            <textarea
              id="custom-topic-context"
              rows={2}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="What do you want to practice expressing? E.g., asking for directions and recommending favorite cafés."
              className="mt-1.5 w-full rounded-lg border border-line bg-canvas px-3.5 py-2 text-sm text-ink focus:border-verde focus:outline-none"
            />
          </div>
          <div className="mt-5 flex items-center gap-3">
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-verde px-5 py-2 text-sm font-medium text-white hover:bg-verde-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              Start this topic
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[42px] rounded-lg px-4 py-2 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Editorial Topic Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {topics.map((topic) => {
          const isActive = topic.id === activeTopicId;
          return (
            <article
              key={topic.id}
              className={`flex flex-col overflow-hidden rounded-2xl border bg-surface transition-shadow hover:shadow-[0_4px_14px_rgba(25,30,27,0.06)] ${
                isActive ? "border-verde" : "border-line"
              }`}
            >
              {topic.image ? (
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface-muted">
                  <img
                    src={topic.image}
                    alt={topic.subtitle}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col justify-between bg-surface-muted p-6">
                  <span className="text-xs font-medium text-ink-subtle">
                    {topic.category}
                  </span>
                  <p className="font-display text-2xl font-semibold leading-snug text-ink">
                    “{topic.starterWords[0] || topic.title}”
                  </p>
                </div>
              )}

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-2 text-xs text-ink-subtle">
                  <span>{topic.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{topic.levelHint}</span>
                  {isActive && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-verde">Current</span>
                    </>
                  )}
                </div>

                <h2 className="mt-2 font-display text-xl font-semibold leading-tight text-ink">
                  {topic.title}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">{topic.subtitle}</p>

                <p className="mt-3 text-xs leading-relaxed text-ink-subtle">
                  Try: {topic.starterWords.join(" · ")}
                </p>

                <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                  <button
                    type="button"
                    onClick={() => onSelectTopic(topic)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "bg-verde-soft text-verde hover:bg-verde-soft/80"
                        : "bg-verde text-white hover:bg-verde-hover"
                    }`}
                  >
                    {isActive ? "Return to chat" : "Open topic"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  {topic.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomTopic(topic.id)}
                      aria-label={`Delete custom topic ${topic.title}`}
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-ink-subtle hover:bg-surface-muted hover:text-ink transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
