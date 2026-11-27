"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Download, Check, Share, PlusSquare, ExternalLink, X, Smartphone } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const [deferredPrompt, setDeferredPrompt] = React.useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = React.useState(false);
  const [isIOS, setIsIOS] = React.useState(false);
  const [isInIframe, setIsInIframe] = React.useState(false);
  const [showModal, setShowModal] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    const ios =
      /iphone|ipad|ipod/.test(ua) ||
      (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
    setIsIOS(ios);

    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      setShowModal(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  React.useEffect(() => {
    if (!showModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showModal]);

  if (isStandalone) {
    return (
      <span
        title="TheSwiftTools is installed as an app"
        className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-xs font-bold whitespace-nowrap"
      >
        <Check className="h-3.5 w-3.5" />
        <span>App Installed</span>
      </span>
    );
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        title="Install TheSwiftTools App for 1-click desktop & mobile access"
        className={
          compact
            ? "w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 hover:border-red-300 dark:hover:border-red-900/60 hover:text-red-600 transition-colors cursor-pointer"
            : "hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 hover:border-red-400 dark:hover:border-red-800 text-zinc-800 dark:text-zinc-200 hover:text-red-600 dark:hover:text-red-400 text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
        }
      >
        <Download className="h-3.5 w-3.5 text-red-600 dark:text-red-400 shrink-0" />
        <span>Install App</span>
      </button>

      {showModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install TheSwiftTools App"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-950/65 backdrop-blur-xs p-4 sm:p-6"
            onClick={() => setShowModal(false)}
          >
            <div
              className="card-premium relative w-full max-w-md rounded-2xl sm:rounded-3xl p-6 sm:p-7 space-y-5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/60 border border-red-200/70 dark:border-red-900/60 text-red-600 dark:text-red-400">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="type-card-title text-zinc-950 dark:text-zinc-50">
                      Install TheSwiftTools App
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Launch 65+ tools directly from your home screen or dock
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  aria-label="Close install dialog"
                  className="p-1.5 rounded-xl text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isIOS ? (
                <div className="space-y-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800 p-4 text-sm text-zinc-700 dark:text-zinc-300">
                  <div className="flex items-center gap-2.5 font-semibold">
                    <Share className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                    <span>1. Tap the Share button in Safari&apos;s toolbar</span>
                  </div>
                  <div className="flex items-center gap-2.5 font-semibold">
                    <PlusSquare className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                    <span>2. Select &ldquo;Add to Home Screen&rdquo;</span>
                  </div>
                </div>
              ) : isInIframe ? (
                <div className="space-y-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800 p-4 text-sm text-zinc-700 dark:text-zinc-300">
                  <p className="leading-relaxed">
                    Browser security requires installing web apps from a top-level tab rather than an embedded preview frame.
                  </p>
                  <a
                    href={typeof window !== "undefined" ? window.location.href : "/"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-brand-primary w-full py-2.5 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2"
                  >
                    <span>Open in New Tab to Install</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              ) : (
                <div className="space-y-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800 p-4 text-sm text-zinc-700 dark:text-zinc-300">
                  <p className="leading-relaxed">
                    Click the <strong>Install</strong> icon in your browser&apos;s address bar (or open the browser menu and choose <strong>Install TheSwiftTools</strong>) to add this workspace to your desktop or phone.
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
