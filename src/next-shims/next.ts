export interface Metadata {
  title?: string | { default?: string; template?: string };
  description?: string;
  keywords?: string[];
  icons?: Record<string, unknown>;
  openGraph?: Record<string, unknown>;
  twitter?: Record<string, unknown>;
  robots?: string | Record<string, unknown>;
  alternates?: Record<string, unknown>;
}

export interface Viewport {
  width?: string;
  initialScale?: number;
  maximumScale?: number;
}

export namespace MetadataRoute {
  export type Robots = Record<string, unknown>;
  export type Sitemap = Array<Record<string, unknown>>;
}
