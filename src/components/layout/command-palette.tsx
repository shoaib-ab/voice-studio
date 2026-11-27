"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, X, Clock, Star, Sparkles } from "lucide-react";
import { TOOLS, CATEGORIES, ToolItem } from "@/config/tools";
import { ToolIcon } from "@/components/ui/tool-icon";

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeCategory, setActiveCategory] = React.useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [recentHrefs, setRecentHrefs] = React.useState<string[]>([]);
  const [pinnedHrefs, setPinnedHrefs] = React.useState<string[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  const loadStorage = React.useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const rec = JSON.parse(window.localStorage.getItem("tst_recent_tools") || "[]");
      const pin = JSON.parse(window.localStorage.getItem("tst_pinned_tools") || "[]");
      if (Array.isArray(rec)) setRecentHrefs(rec);
      if (Array.isArray(pin)) setPinnedHrefs(pin);
    } catch {}
  }, []);

  React.useEffect(() => {
    loadStorage();
    window.addEventListener("tst-recent-updated", loadStorage);
    return () => window.removeEventListener("tst-recent-updated", loadStorage);
  }, [loadStorage]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => {
          const next = !prev;
          if (next) loadStorage();
          return next;
        });
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, loadStorage]);

  React.useEffect(() => {
    if (open) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      setTimeout(() => inputRef.current?.focus(), 20);
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    } else {
      setQuery("");
      setActiveCategory(null);
      setSelectedIndex(0);
    }
  }, [open]);

  const filteredTools = React.useMemo(() => {
    const q = query.toLowerCase().trim();
    const list = TOOLS.filter((t) => {
      const matchesCat =
        !activeCategory ||
        t.category === activeCategory ||
        (activeCategory === "pdf" && t.category === "documents");
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.badge && t.badge.toLowerCase().includes(q))
      );
    });

    if (!q && !activeCategory && (pinnedHrefs.length > 0 || recentHrefs.length > 0)) {
      const prioritySet = new Set([...pinnedHrefs, ...recentHrefs]);
      const priorityTools = [...pinnedHrefs, ...recentHrefs.filter((h) => !pinnedHrefs.includes(h))]
        .map((h) => TOOLS.find((t) => t.href === h))
        .filter(Boolean) as ToolItem[];
      const rest = list.filter((t) => !prioritySet.has(t.href));
      return [...priorityTools, ...rest].slice(0, 24);
    }

    return list.slice(0, 24);
  }, [query, activeCategory, pinnedHrefs, recentHrefs]);

  React.useEffect(() => {
    setSelectedIndex(0);
  }, [query, activeCategory]);

  const handleSelectTool = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filteredTools.length > 0 ? (prev + 1) % filteredTools.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filteredTools.length > 0
          ? (prev - 1 + filteredTools.length) % filteredTools.length
          : 0
      );
    } else if (e.key === "Enter" && filteredTools[selectedIndex]) {
      e.preventDefault();
      handleSelectTool(filteredTools[selectedIndex].href);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          loadStorage();
          setOpen(true);
        }}
        aria-label="Quick search 65+ tools (Ctrl+K or Command+K)"
        title="Quick Search Tools (⌘K / Ctrl+K)"
        className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 hover:border-red-400 dark:hover:border-red-800 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white text-xs font-bold transition-all cursor-pointer shrink-0"
      >
        <Search className="h-3.5 w-3.5 text-red-600 dark:text-red-400 shrink-0" />
        <span className="hidden md:inline text-zinc-500 dark:text-zinc-400 font-semibold">
          Quick Find
        </span>
        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-bold text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded border border-zinc-200 dark:border-zinc-700">
          ⌘K
        </kbd>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Quick Tool Switcher"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-950/65 backdrop-blur-xs p-4 sm:p-6"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-2xl rounded-2xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Search Input Bar */}
              <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
                <Search className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Jump to any tool (voice clone, babar azam, trim video, video to gif, pdf)..."
                  className="flex-1 bg-transparent text-sm sm:text-base font-medium text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="text-xs font-bold text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 px-2 py-1 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close command palette"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Category Quick Filter Pills */}
              <div className="flex items-center gap-1.5 px-4 sm:px-5 py-2.5 border-b border-zinc-100 dark:border-zinc-900 overflow-x-auto no-scrollbar bg-zinc-50/70 dark:bg-zinc-900/50">
                <button
                  type="button"
                  onClick={() => setActiveCategory(null)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    activeCategory === null
                      ? "bg-red-600 text-white"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                  }`}
                >
                  All ({TOOLS.length})
                </button>
                {CATEGORIES.filter((c) => c.id !== "documents").map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setActiveCategory(activeCategory === cat.id ? null : cat.id)
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      activeCategory === cat.id
                        ? "bg-red-600 text-white"
                        : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Results List */}
              <div ref={listRef} className="flex-1 overflow-y-auto p-2.5 sm:p-3 space-y-1">
                {filteredTools.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                      No tools matching &ldquo;{query}&rdquo;
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Try searching for voice, video, gif, pdf, compress, or calculator.
                    </p>
                  </div>
                ) : (
                  filteredTools.map((tool, index) => {
                    const isSelected = index === selectedIndex;
                    const isPinned = pinnedHrefs.includes(tool.href);
                    const isRecent = !isPinned && recentHrefs.includes(tool.href);

                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(index)}
                        onClick={() => handleSelectTool(tool.href)}
                        className={`w-full flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl text-left transition-all cursor-pointer ${
                          isSelected
                            ? "bg-red-50/90 dark:bg-red-950/40 border border-red-200/80 dark:border-red-900/60"
                            : "border border-transparent hover:bg-zinc-100/70 dark:hover:bg-zinc-900/70"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ToolIcon toolId={tool.id} category={tool.category} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-zinc-950 dark:text-zinc-50 truncate">
                                {tool.name}
                              </span>
                              {isPinned && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-[10px] font-bold text-amber-700 dark:text-amber-300 shrink-0">
                                  <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                                  Pinned
                                </span>
                              )}
                              {isRecent && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] font-bold text-zinc-600 dark:text-zinc-400 shrink-0">
                                  <Clock className="h-2.5 w-2.5" />
                                  Recent
                                </span>
                              )}
                              {tool.badge && (
                                <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-50 dark:bg-red-950/60 text-[10px] font-mono font-bold text-red-600 dark:text-red-400 shrink-0">
                                  <Sparkles className="h-2.5 w-2.5" />
                                  {tool.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                              {tool.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="hidden sm:inline text-[11px] font-mono uppercase text-zinc-400">
                            {tool.category}
                          </span>
                          <ArrowRight
                            className={`h-4 w-4 transition-transform ${
                              isSelected
                                ? "text-red-600 dark:text-red-400 translate-x-0.5"
                                : "text-zinc-400"
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Footer Keyboard Hints */}
              <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 text-[11px] text-zinc-500 dark:text-zinc-400">
                <div className="flex items-center gap-3">
                  <span>
                    <kbd className="px-1.5 py-0.5 font-mono bg-white dark:bg-zinc-800 rounded border border-zinc-200 dark:border-zinc-700 mr-1">
                      ↑↓
                    </kbd>
                    Navigate
                  </span>
                  <span>
                    <kbd className="px-1.5 py-0.5 font-mono bg-white dark:bg-zinc-800 rounded border border-zinc-200 dark:border-zinc-700 mr-1">
                      ↵
                    </kbd>
                    Open Tool
                  </span>
                  <span>
                    <kbd className="px-1.5 py-0.5 font-mono bg-white dark:bg-zinc-800 rounded border border-zinc-200 dark:border-zinc-700 mr-1">
                      Esc
                    </kbd>
                    Close
                  </span>
                </div>
                <span className="font-semibold text-zinc-600 dark:text-zinc-300">
                  65+ Browser Tools
                </span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
