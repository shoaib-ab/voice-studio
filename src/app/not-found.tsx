"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, ArrowRight, Sparkles } from "lucide-react";
import { TOOLS, CATEGORIES } from "@/config/tools";
import { ToolIcon } from "@/components/ui/tool-icon";

export default function NotFound() {
  const pathname = usePathname() || "";
  const [query, setQuery] = React.useState("");

  const suggestedTools = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return TOOLS.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      ).slice(0, 6);
    }

    const slugTokens = pathname
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter((w) => w.length > 2 && w !== "tools" && w !== "tool");

    if (slugTokens.length > 0) {
      const matched = TOOLS.filter((t) =>
        slugTokens.some(
          (tok) =>
            t.name.toLowerCase().includes(tok) ||
            t.href.toLowerCase().includes(tok) ||
            t.category.toLowerCase().includes(tok)
        )
      ).slice(0, 6);
      if (matched.length > 0) return matched;
    }

    return [
      TOOLS.find((t) => t.href === "/tools/babar-azam-voice-generator"),
      TOOLS.find((t) => t.href === "/tools/voice-cloning"),
      TOOLS.find((t) => t.href === "/tools/trim-video"),
      TOOLS.find((t) => t.href === "/tools/video-to-gif"),
      TOOLS.find((t) => t.href === "/tools/compress-image"),
      TOOLS.find((t) => t.href === "/tools/merge-pdf"),
    ].filter(Boolean) as typeof TOOLS;
  }, [pathname, query]);

  return (
    <main className="mx-auto max-w-7xl w-full px-4 py-12 sm:py-16 sm:px-6 lg:px-8 space-y-10">
      <section className="card-premium rounded-2xl sm:rounded-3xl p-6 sm:p-10 lg:p-12 text-center space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-red-200/80 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/40 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-red-600 dark:text-red-400">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>Error 404 • Page or Tool Not Found</span>
        </div>

        <h1 className="font-heading text-3xl sm:text-5xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
          We couldn&apos;t find that <span className="heading-highlight">exact URL</span>
        </h1>

        <p className="type-lead text-zinc-600 dark:text-zinc-300 max-w-2xl mx-auto">
          The link may have moved or been mistyped. Search our 65+ free AI Voice, Video, GIF, Image, PDF, and Calculator utilities below or jump straight back to the main workspace.
        </p>

        {/* Instant Tool Search Bar */}
        <div className="max-w-xl mx-auto pt-1">
          <div className="relative flex items-center rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/80 focus-within:bg-white dark:focus-within:bg-zinc-900 focus-within:border-red-600 dark:focus-within:border-red-500 shadow-xs transition-all">
            <Search className="h-5 w-5 text-zinc-400 ml-4 shrink-0 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 65+ tools (voice clone, babar azam, trim video, gif, pdf)..."
              className="w-full h-12 pl-3 pr-4 text-sm sm:text-base font-medium bg-transparent text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="btn-brand-primary px-6 py-3 rounded-xl text-sm sm:text-base font-bold inline-flex items-center gap-2"
          >
            <Home className="h-4 w-4" />
            <span>Back to Home Directory</span>
          </Link>
          <Link
            href="/about"
            className="px-5 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-red-400 text-sm font-bold text-zinc-800 dark:text-zinc-200 transition-colors"
          >
            Watch Platform Tour
          </Link>
          <Link
            href="/contact"
            className="px-5 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-red-400 text-sm font-bold text-zinc-800 dark:text-zinc-200 transition-colors"
          >
            Report Broken Link
          </Link>
        </div>
      </section>

      {/* Suggested / Matching Tools Grid */}
      <section className="card-premium rounded-2xl sm:rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div>
            <span className="type-label font-mono text-red-600 dark:text-red-400">
              Recommended Utilities
            </span>
            <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-zinc-950 dark:text-zinc-50 mt-0.5">
              {query.trim() ? "Matching Tools" : "Popular Creative & Utility Suites"}
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.filter((c) => c.id !== "documents").map((cat) => (
              <Link
                key={cat.id}
                href={`/?cat=${cat.id}#explore`}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-red-50 dark:hover:bg-red-950/50 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {suggestedTools.map((tool) => (
            <Link
              key={tool.id}
              href={tool.href}
              className="group rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/60 hover:bg-white dark:hover:bg-zinc-900 hover:border-red-500/40 p-5 flex flex-col justify-between gap-4 transition-all hover:-translate-y-0.5 shadow-sm hover:shadow-md"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <ToolIcon toolId={tool.id} category={tool.category} size="md" />
                  {tool.badge && (
                    <span className="type-badge font-mono text-zinc-500 dark:text-zinc-400">
                      {tool.badge}
                    </span>
                  )}
                </div>
                <h3 className="type-card-title text-zinc-950 dark:text-zinc-50 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                  {tool.name}
                </h3>
                <p className="type-card-desc text-zinc-600 dark:text-zinc-400 line-clamp-3">
                  {tool.description}
                </p>
              </div>
              <div className="flex items-center justify-end text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-red-600 dark:group-hover:text-red-400 pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
                <span>Open Tool</span>
                <ArrowRight className="h-4 w-4 ml-1 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
