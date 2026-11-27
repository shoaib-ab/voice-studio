import type { Metadata } from "next";
import { CompressImageTool } from "@/components/tools/compress-image";
import { TrustCtaCards } from "@/components/tools/trust-cta-cards";
import Link from "next/link";
import {
  Zap,
  Shield,
  ArrowRight,
  Target,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Compress Image Online Free — Reduce JPG, PNG & WebP Size | TheSwiftTools",
  description:
    "Compress image files (JPG, PNG, WebP) up to 90% smaller online for free. Auto-fit exact KB targets (20KB, 50KB, 100KB, 200KB) or use the live quality slider — 100% private in your browser.",
  keywords: [
    "compress image",
    "compress image online",
    "image compressor free",
    "reduce image file size",
    "compress jpg",
    "compress png",
    "compress webp",
    "compress image to 50kb",
    "compress image to 100kb",
    "compress image to 20kb",
    "photo size reducer",
  ],
  alternates: {
    canonical: "/tools/compress-image",
  },
  openGraph: {
    title: "Compress Image Online Free — Reduce JPG, PNG & WebP File Size",
    description:
      "Shrink photo size by up to 90% with live before/after comparison or auto-fit to 20KB, 50KB, 100KB, and 200KB limits. Runs 100% in your browser.",
    type: "website",
    url: "/tools/compress-image",
    siteName: "TheSwiftTools",
  },
  twitter: {
    card: "summary_large_image",
    title: "Compress Image Online Free — Exact KB & Quality Slider",
    description:
      "Reduce JPG, PNG, and WebP file size up to 90% in your browser with zero server uploads.",
  },
};

const COMPRESS_IMAGE_FAQS = [
  {
    q: "How do I compress an image without losing quality?",
    a: "Upload your JPG, PNG, or WebP photo above and select the 80% 'Recommended' quality preset (or choose WebP output). At 80% quality, high-frequency metadata and redundant chroma bits are stripped so file size drops by 55%–75% with zero visible difference to the human eye.",
  },
  {
    q: "Can I compress an image to an exact KB size like 20KB, 50KB, or 100KB?",
    a: "Yes! Click any of the Exact File Size Target buttons (20 KB, 50 KB, 100 KB, 200 KB, or 500 KB) inside the compressor, or visit our dedicated exact-target pages below. Our binary-search encoder automatically finds the highest clarity setting that stays strictly under your KB limit.",
  },
  {
    q: "Does compressing a PNG image also reduce its size?",
    a: "Yes. PNG files can be optimized directly or converted to JPG/WebP inside our canvas engine to strip unnecessary chunks and reduce file size by up to 85% while keeping text and edges crisp.",
  },
  {
    q: "Are my photos uploaded to external servers when I compress images?",
    a: "Never. All image compression runs locally inside your browser's RAM using HTML5 Canvas APIs. Your personal ID photos, signatures, and corporate graphics never leave your device.",
  },
  {
    q: "What is the best format to compress images for websites and SEO?",
    a: "Selecting 'WebP (Smallest)' in the Output Image Format bar typically yields 25%–35% smaller files than standard JPEG at equivalent visual sharpness, directly improving Google Core Web Vitals (LCP).",
  },
];

const COMPRESS_IMAGE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "Compress Image Online — TheSwiftTools Image Compressor",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any (Web Browser)",
      url: "https://theswifttools.com/tools/compress-image",
      description:
        "Free online image compressor to reduce JPG, PNG, and WebP file size up to 90% with live quality slider and exact KB target auto-fit (20KB, 50KB, 100KB, 200KB).",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Compress JPG, PNG, and WebP images up to 90% smaller",
        "Exact KB Auto-Fit presets (20KB, 50KB, 100KB, 200KB, 500KB)",
        "Real-time side-by-side before & after visual preview",
        "Format conversion between JPG, WebP, and PNG",
        "100% client-side in-browser privacy with zero server uploads",
      ],
    },
    {
      "@type": "HowTo",
      name: "How to Compress an Image Online for Free",
      description:
        "Reduce JPG, PNG, or WebP image file size in 4 simple steps directly in your browser.",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Select or Drop Your Image",
          text: "Click 'Select Image to Compress' or drag and drop a JPG, PNG, or WebP photo into the compressor.",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "Choose Quality or Exact KB Target",
          text: "Slide the quality bar (10%–100%) or click an Exact KB Target preset (20 KB, 50 KB, 100 KB, 200 KB) to auto-fit your required size.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Compare Before & After Preview",
          text: "Inspect the side-by-side preview and exact byte savings percentage in real time.",
        },
        {
          "@type": "HowToStep",
          position: 4,
          name: "Download Compressed Image",
          text: "Click 'Download Compressed Image' to save the optimized JPG, WebP, or PNG file instantly.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: COMPRESS_IMAGE_FAQS.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: {
          "@type": "Answer",
          text: a,
        },
      })),
    },
  ],
};

const EXACT_KB_LINKS = [
  { href: "/compress-image-to-20kb", label: "Compress to 20KB", note: "Signatures & Exam Forms" },
  { href: "/compress-image-to-50kb", label: "Compress to 50KB", note: "Passport & Govt Portals" },
  { href: "/compress-image-to-100kb", label: "Compress to 100KB", note: "Job & Visa Applications" },
  { href: "/compress-image-to-200kb", label: "Compress to 200KB", note: "Web & Portal Uploads" },
  { href: "/compress-image-to-500kb", label: "Compress to 500KB", note: "High-Res Email Photos" },
  { href: "/compress-image-to-1mb", label: "Compress to 1MB", note: "Camera & DSLR Photos" },
];

export default function CompressImagePage() {
  return (
    <div className="flex-1 px-4 py-8 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(COMPRESS_IMAGE_JSON_LD) }}
      />

      {/* Tool Header & Breadcrumb */}
      <div className="space-y-4 text-center sm:text-left border-b border-zinc-200/80 pb-6 dark:border-zinc-800/80">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center justify-center sm:justify-start gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
        >
          <Link href="/" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href="/?cat=images" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">
            Image Tools
          </Link>
          <span>/</span>
          <span className="text-zinc-900 dark:text-zinc-100 font-bold">Compress Image</span>
        </nav>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 leading-tight">
          Compress Image Online <span className="heading-highlight">Free</span>
        </h1>
        <p className="text-lg sm:text-xl text-zinc-700 dark:text-zinc-300 max-w-3xl leading-relaxed font-normal">
          Reduce JPG, PNG, and WebP file size by up to 90% with live quality control or auto-fit to exact 20KB, 50KB, 100KB &amp; 200KB limits. Runs 100% in your browser memory.
        </p>

        {/* Quick Exact-KB Target Pills */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
          <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mr-1">
            <Target className="h-3.5 w-3.5 text-red-600" />
            Exact KB Targets:
          </span>
          {EXACT_KB_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {/* 2-Column Content Section: Tool on left, Trust CTAs on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
        <div className="lg:col-span-8 flex flex-col">
          <CompressImageTool />
        </div>

        <div className="lg:col-span-4 flex flex-col">
          <div className="pb-1 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between mb-3 shrink-0">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Guaranteed Execution
            </h3>
            <span className="text-[11px] font-mono font-medium text-emerald-600 dark:text-emerald-400">
              RAM ONLY
            </span>
          </div>
          <TrustCtaCards className="flex-1" />
        </div>
      </div>

      {/* 4-Step Visual Workflow */}
      <section aria-labelledby="workflow-heading" className="space-y-6 pt-6">
        <h2 id="workflow-heading" className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-50">
          How to Compress Images Online in 4 Easy Steps
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: "01",
              title: "Select or Drop Image",
              desc: "Choose any JPG, PNG, or WebP photo from your computer or phone — or click 'Try with Sample High-Res Photo'.",
            },
            {
              step: "02",
              title: "Set Quality or Target KB",
              desc: "Use the quality slider (60%, 80%, 92%) or click an Exact KB Target (20KB, 50KB, 100KB, 200KB) for automatic fitting.",
            },
            {
              step: "03",
              title: "Compare Live Preview",
              desc: "Inspect original vs. compressed size, saved percentage, and pixel dimensions side by side.",
            },
            {
              step: "04",
              title: "Download Instantly",
              desc: "Save your optimized JPG, WebP, or PNG image immediately with zero watermarks or server queues.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="p-5 rounded-2xl bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200/80 dark:border-zinc-800/80 space-y-2 relative"
            >
              <span className="text-2xl font-black font-mono text-red-600 dark:text-red-400">
                {item.step}
              </span>
              <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                {item.title}
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Dedicated Exact-KB Compression Presets Grid */}
      <section aria-labelledby="exact-kb-heading" className="space-y-5 pt-4">
        <div className="space-y-1">
          <h2 id="exact-kb-heading" className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-50">
            Compress Image to Exact KB Size Limits
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
            Need a strict maximum file size for a government portal, passport form, or job application? Open a pre-configured KB target tool:
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {EXACT_KB_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 hover:border-red-500 dark:hover:border-red-500 transition-all flex items-center justify-between gap-3 shadow-2xs"
            >
              <div>
                <div className="text-base font-bold text-zinc-950 dark:text-zinc-50 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                  {item.label}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{item.note}</div>
              </div>
              <ArrowRight className="h-4 w-4 text-zinc-400 group-hover:text-red-600 group-hover:translate-x-1 transition-all shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* Why Compress Images? (2 Core Benefit Cards) */}
      <section aria-labelledby="benefits-heading" className="space-y-6 pt-4">
        <h2 id="benefits-heading" className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-50">
          Why Compress Your Images Before Uploading?
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 shadow-2xs space-y-3">
            <div className="h-10 w-10 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200/80 dark:border-red-900/60 flex items-center justify-center text-red-600 dark:text-red-400">
              <Zap className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
              Faster Website Speeds &amp; Core Web Vitals SEO
            </h3>
            <p className="text-base text-zinc-700 dark:text-zinc-300 leading-relaxed font-normal">
              Uncompressed images are the #1 bottleneck for Largest Contentful Paint (LCP). Compressing photos to 80% JPG or WebP cuts 60%–85% of payload weight without visible artifacts, improving search rankings and mobile load times.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 shadow-2xs space-y-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-900/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Shield className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
              100% In-Browser Privacy for IDs &amp; Documents
            </h3>
            <p className="text-base text-zinc-700 dark:text-zinc-300 leading-relaxed font-normal">
              Unlike cloud compressors that upload your passport photos, signatures, and private documents to remote servers, our HTML5 Canvas engine compresses images strictly inside your local device RAM.
            </p>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section aria-labelledby="faq-heading" className="space-y-6 pt-4">
        <h2 id="faq-heading" className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-50">
          Frequently Asked Questions — Compress Image Online
        </h2>
        <dl className="space-y-4">
          {COMPRESS_IMAGE_FAQS.map(({ q, a }) => (
            <div
              key={q}
              className="rounded-2xl border border-zinc-200/80 p-6 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/40 space-y-2"
            >
              <dt className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-zinc-50">
                {q}
              </dt>
              <dd className="text-base sm:text-lg text-zinc-700 dark:text-zinc-300 leading-relaxed font-normal">
                {a}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Related Image Tools */}
      <section aria-labelledby="related-tools-heading" className="space-y-5 pt-4 pb-12">
        <h2 id="related-tools-heading" className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-50">
          Related Image &amp; Media Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {
              href: "/tools/image-resizer",
              name: "Image Resizer",
              desc: "Resize image dimensions by exact pixels or percentage scale.",
            },
            {
              href: "/tools/crop-image",
              name: "Crop Image",
              desc: "Visual aspect-ratio cropping for social media and passports.",
            },
            {
              href: "/tools/png-to-webp",
              name: "PNG to WebP Converter",
              desc: "Convert PNG images into lightweight next-gen WebP format.",
            },
            {
              href: "/tools/compress-gif",
              name: "Compress Animated GIF",
              desc: "Shrink animated GIF file size by up to 75% with palette optimization.",
            },
          ].map(({ href, name, desc }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col gap-1.5 rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800/90 dark:bg-zinc-900/50 hover:border-red-500 dark:hover:border-red-500 shadow-2xs hover:shadow-md transition-all"
            >
              <span className="text-base sm:text-lg font-bold text-zinc-950 dark:text-zinc-50 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors flex items-center justify-between">
                {name}
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400 font-normal">
                {desc}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
