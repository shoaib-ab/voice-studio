"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface SuiteNavItem {
  id: string;
  label: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface SuiteExtraLink {
  label: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: "amber" | "red";
}

interface SuiteScrollNavProps {
  children: React.ReactNode;
  ariaLabel?: string;
  variant?: "default" | "dark";
  className?: string;
}

export function SuiteScrollNav({
  children,
  ariaLabel = "Suite Tools Navigation",
  className = "",
}: SuiteScrollNavProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(true);

  const updateScrollState = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    // Auto-center the active pill if it exists inside the strip
    const activeEl = el.querySelector<HTMLElement>('[data-active="true"]');
    if (activeEl) {
      const targetLeft =
        activeEl.offsetLeft - el.clientWidth / 2 + activeEl.offsetWidth / 2;
      el.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    }

    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState, { passive: true });

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => updateScrollState())
        : null;
    ro?.observe(el);

    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
      ro?.disconnect();
    };
  }, [children, updateScrollState]);

  const scrollByOffset = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(240, Math.round(el.clientWidth * 0.55));
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  return (
    <div
      className={`relative flex items-center gap-1.5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 p-1.5 shadow-sm ${className}`}
    >
      {/* Left Edge Chevron Button */}
      <button
        type="button"
        onClick={() => scrollByOffset("left")}
        disabled={!canScrollLeft}
        aria-label="Scroll tools left"
        title="Scroll left"
        className={`group relative z-20 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 ${
          canScrollLeft
            ? "border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/90 text-zinc-800 dark:text-zinc-100 hover:border-red-600 dark:hover:border-red-500 hover:bg-red-600 hover:text-white shadow-xs cursor-pointer"
            : "border-zinc-200/50 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-zinc-900/40 text-zinc-300 dark:text-zinc-600 opacity-50 cursor-not-allowed"
        }`}
      >
        <ChevronLeft className="h-4 w-4 stroke-[2.5] transition-transform group-hover:-translate-x-0.5" />
      </button>

      {/* Scrollable Track with Edge Fade Masks & Hidden Native Scrollbar */}
      <div className="relative flex-1 min-w-0 overflow-hidden">
        {/* Left Fade Mask */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-white dark:from-zinc-900 via-white/80 dark:via-zinc-900/80 to-transparent transition-opacity duration-200 ${
            canScrollLeft ? "opacity-100" : "opacity-0"
          }`}
        />

        <nav
          ref={scrollRef}
          aria-label={ariaLabel}
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto scroll-smooth py-0.5 px-1"
        >
          {children}
        </nav>

        {/* Right Fade Mask */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-white dark:from-zinc-900 via-white/80 dark:via-zinc-900/80 to-transparent transition-opacity duration-200 ${
            canScrollRight ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      {/* Right Edge Chevron Button */}
      <button
        type="button"
        onClick={() => scrollByOffset("right")}
        disabled={!canScrollRight}
        aria-label="Scroll tools right"
        title="Scroll right"
        className={`group relative z-20 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 ${
          canScrollRight
            ? "border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/90 text-zinc-800 dark:text-zinc-100 hover:border-red-600 dark:hover:border-red-500 hover:bg-red-600 hover:text-white shadow-xs cursor-pointer"
            : "border-zinc-200/50 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-zinc-900/40 text-zinc-300 dark:text-zinc-600 opacity-50 cursor-not-allowed"
        }`}
      >
        <ChevronRight className="h-4 w-4 stroke-[2.5] transition-transform group-hover:translate-x-0.5" />
      </button>
    </div>
  );
}

interface SuiteHeaderBlockProps {
  ariaLabel: string;
  items: SuiteNavItem[];
  activeId: string;
  onSelectItem?: (id: string) => void;
  extraLinks?: SuiteExtraLink[];
  suiteLabel: string;
  engineLabel: string;
  title: React.ReactNode;
  subtitle: string;
  statusBadge?: React.ReactNode;
  announcement?: React.ReactNode;
}

export function SuiteHeaderBlock({
  ariaLabel,
  items,
  activeId,
  onSelectItem,
  extraLinks,
  suiteLabel,
  engineLabel,
  title,
  subtitle,
  statusBadge,
  announcement,
}: SuiteHeaderBlockProps) {
  return (
    <div className="flex flex-col gap-6 sm:gap-8 max-w-7xl mx-auto w-full">
      {/* Top Suite Navigation Bar with Left/Right Edge Chevrons */}
      <SuiteScrollNav ariaLabel={ariaLabel}>
        {items.map((item) => {
          const active = item.id === activeId;
          const IconComp = item.icon;
          return (
            <Link
              key={item.id}
              href={item.href}
              data-active={active ? "true" : undefined}
              onClick={onSelectItem ? () => onSelectItem(item.id) : undefined}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-all flex items-center gap-1.5 ${
                active
                  ? "bg-red-600 text-white shadow-sm"
                  : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              {IconComp && <IconComp className="h-3.5 w-3.5 shrink-0" />}
              <span>{item.label}</span>
            </Link>
          );
        })}

        {extraLinks && extraLinks.length > 0 && (
          <>
            <div className="h-5 w-px bg-zinc-200 dark:bg-zinc-800 mx-1 shrink-0" />
            {extraLinks.map((ext) => {
              const ExtIcon = ext.icon;
              const toneClass =
                ext.tone === "amber"
                  ? "text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                  : "text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40";
              return (
                <Link
                  key={ext.href}
                  href={ext.href}
                  className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors ${toneClass}`}
                >
                  {ExtIcon && <ExtIcon className="h-3.5 w-3.5 shrink-0" />}
                  <span>{ext.label}</span>
                </Link>
              );
            })}
          </>
        )}
      </SuiteScrollNav>

      {/* Centered Suite Hero Header (Matches Trim Video Page) */}
      <div className="section-header">
        {announcement && <div className="mb-0.5 flex justify-center">{announcement}</div>}
        <div className="tag-cluster justify-center text-xs font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
          <span>{suiteLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{engineLabel}</span>
        </div>
        <h1 className="type-tool-title text-zinc-950 dark:text-zinc-50 text-balance">
          {title}
        </h1>
        <p className="type-lead text-zinc-600 dark:text-zinc-300">
          {subtitle}
        </p>
        {statusBadge && <div className="pt-1 flex justify-center">{statusBadge}</div>}
      </div>
    </div>
  );
}
