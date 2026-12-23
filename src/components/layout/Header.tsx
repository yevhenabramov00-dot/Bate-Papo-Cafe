import { Mic, MicOff, Square } from "lucide-react";
import type { AppTab, LiveConnectionState } from "../../types/cafe";

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  connectionState: LiveConnectionState;
  onToggleVoice: () => void;
  phraseCount: number;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: "cafe", label: "Cafe" },
  { id: "topics", label: "Topics" },
  { id: "phrasebook", label: "Phrasebook" },
  { id: "progress", label: "Progress" },
];

export function Header({
  activeTab,
  onSelectTab,
  connectionState,
  onToggleVoice,
  phraseCount,
}: HeaderProps) {
  const isActive = connectionState === "listening" || connectionState === "speaking";
  const isConnecting = connectionState === "connecting";

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab("cafe")}
          className="font-display text-xl font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer hover:text-verde transition-colors"
        >
          Bate-Papo Café
        </button>

        {/* Zone 2: Clean single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active ? "text-ink font-semibold" : "text-ink-muted hover:text-ink"
                }`}
              >
                {item.id === "phrasebook" && phraseCount > 0
                  ? `${item.label} (${phraseCount})`
                  : item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-verde"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <button
          type="button"
          onClick={onToggleVoice}
          className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            isActive
              ? "bg-ink text-white hover:bg-ink/90"
              : isConnecting
                ? "bg-verde-soft text-verde hover:bg-verde-soft/80"
                : "bg-verde text-white hover:bg-verde-hover"
          }`}
        >
          {isActive ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" />
              End Session
            </>
          ) : isConnecting ? (
            <>
              <MicOff className="h-4 w-4" />
              Connecting...
            </>
          ) : (
            <>
              <Mic className="h-4 w-4" />
              Start Voice
            </>
          )}
        </button>
      </div>

      {/* Compact mobile tab strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-between border-t border-line px-2 py-1 text-xs font-medium"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[40px] flex-1 rounded-md px-2 py-1.5 whitespace-nowrap transition-colors ${
                active ? "bg-surface text-verde font-semibold" : "text-ink-muted"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
