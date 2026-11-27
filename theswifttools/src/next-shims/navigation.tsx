import * as React from "react";

type Listener = () => void;
const listeners = new Set<Listener>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    notifyListeners();
  });
}

export function navigateTo(href: string) {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(href, window.location.origin);
    const currentPath = window.location.pathname + window.location.search;
    const nextPath = url.pathname + url.search;
    if (currentPath !== nextPath || url.hash !== window.location.hash) {
      window.history.pushState({}, "", url.pathname + url.search + url.hash);
      notifyListeners();
    }
    if (url.hash) {
      const id = url.hash.slice(1);
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  } catch {
    window.location.hash = href;
  }
}

export function usePathname(): string {
  const [pathname, setPathname] = React.useState<string>(() =>
    typeof window !== "undefined" ? window.location.pathname || "/" : "/"
  );

  React.useEffect(() => {
    const update = () => setPathname(window.location.pathname || "/");
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  return pathname;
}

export function useSearchParams(): URLSearchParams {
  const [search, setSearch] = React.useState<string>(() =>
    typeof window !== "undefined" ? window.location.search : ""
  );

  React.useEffect(() => {
    const update = () => setSearch(window.location.search);
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  return React.useMemo(() => new URLSearchParams(search), [search]);
}

export function useRouter() {
  return React.useMemo(
    () => ({
      push: (href: string) => navigateTo(href),
      replace: (href: string) => navigateTo(href),
      back: () => window.history.back(),
      forward: () => window.history.forward(),
      refresh: () => notifyListeners(),
      prefetch: async () => {},
    }),
    []
  );
}

export function notFound(): never {
  throw new Error("NEXT_NOT_FOUND");
}
