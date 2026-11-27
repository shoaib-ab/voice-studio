import React, { useEffect } from "react";
import { StudioProvider } from "@/context/StudioContext";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { PatternBackground } from "@/components/layout/pattern-background";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TOOLS, CATEGORIES } from "@/config/tools";
import { FLAGSHIP_TOOL_SCHEMAS, CATEGORY_SEO_DIAGRAMS } from "@/config/seo-schemas";
import { ToolIcon } from "@/components/ui/tool-icon";

// Main & Static Pages
import HomePage from "@/app/(main)/page";
import AboutPage from "@/app/(main)/about/page";
import ContactPage from "@/app/(main)/contact/page";
import PrivacyPage from "@/app/(main)/privacy/page";
import TermsPage from "@/app/(main)/terms/page";
import AgeCalculatorDaysPage from "@/app/(main)/age-calculator-in-days/page";
import Compress20kbPage from "@/app/(main)/compress-image-to-20kb/page";
import Compress50kbPage from "@/app/(main)/compress-image-to-50kb/page";
import Compress100kbPage from "@/app/(main)/compress-image-to-100kb/page";
import Compress200kbPage from "@/app/(main)/compress-image-to-200kb/page";
import Compress500kbPage from "@/app/(main)/compress-image-to-500kb/page";
import Compress1mbPage from "@/app/(main)/compress-image-to-1mb/page";
import NotFoundPage from "@/app/not-found";

// Tool Pages
import AgeCalculatorPage from "@/app/(main)/tools/age-calculator/page";
import Base64ToolPage from "@/app/(main)/tools/base64-tool/page";
import CaseConverterPage from "@/app/(main)/tools/case-converter/page";
import CgpaCalculatorPage from "@/app/(main)/tools/cgpa-calculator/page";
import ColorBlindnessPage from "@/app/(main)/tools/color-blindness-simulator/page";
import ColorContrastPage from "@/app/(main)/tools/color-contrast-checker/page";
import ColorPalettePage from "@/app/(main)/tools/color-palette-generator/page";
import ColorPickerPage from "@/app/(main)/tools/color-picker/page";
import CompressImagePage from "@/app/(main)/tools/compress-image/page";
import CompressPdfPage from "@/app/(main)/tools/compress-pdf/page";
import CropImagePage from "@/app/(main)/tools/crop-image/page";
import DateDiffPage from "@/app/(main)/tools/date-difference-calculator/page";
import EmiCalculatorPage from "@/app/(main)/tools/emi-calculator/page";
import GradientGeneratorPage from "@/app/(main)/tools/gradient-generator/page";
import HeicToJpgPage from "@/app/(main)/tools/heic-to-jpg/page";
import HexToRgbPage from "@/app/(main)/tools/hex-to-rgb/page";
import ImageColorPickerPage from "@/app/(main)/tools/image-color-picker/page";
import ImageResizerPage from "@/app/(main)/tools/image-resizer/page";
import ImageToPdfPage from "@/app/(main)/tools/image-to-pdf/page";
import ImageToWebpPage from "@/app/(main)/tools/image-to-webp/page";
import JpgToPdfPage from "@/app/(main)/tools/jpg-to-pdf/page";
import JpgToPngPage from "@/app/(main)/tools/jpg-to-png/page";
import JpgToWebpPage from "@/app/(main)/tools/jpg-to-webp/page";
import JsonFormatterPage from "@/app/(main)/tools/json-formatter/page";
import MergePdfPage from "@/app/(main)/tools/merge-pdf/page";
import PassportPhotoPage from "@/app/(main)/tools/passport-photo-maker/page";
import PasswordGeneratorPage from "@/app/(main)/tools/password-generator/page";
import PdfToJpgPage from "@/app/(main)/tools/pdf-to-jpg/page";
import PercentageCalculatorPage from "@/app/(main)/tools/percentage-calculator/page";
import PngToWebpPage from "@/app/(main)/tools/png-to-webp/page";
import QrCodeGeneratorPage from "@/app/(main)/tools/qr-code-generator/page";
import RemoveDuplicateLinesPage from "@/app/(main)/tools/remove-duplicate-lines/page";
import RotatePdfPage from "@/app/(main)/tools/rotate-pdf/page";
import SalaryTaxCalculatorPage from "@/app/(main)/tools/salary-tax-calculator/page";
import ShadesTintsPage from "@/app/(main)/tools/shades-tints-generator/page";
import SlugGeneratorPage from "@/app/(main)/tools/slug-generator/page";
import SplitPdfPage from "@/app/(main)/tools/split-pdf/page";
import SvgToPngPage from "@/app/(main)/tools/svg-to-png/page";
import UrlEncodeDecodePage from "@/app/(main)/tools/url-encode-decode/page";
import UuidGeneratorPage from "@/app/(main)/tools/uuid-generator/page";
import WebpToJpgPage from "@/app/(main)/tools/webp-to-jpg/page";
import WordCounterPage from "@/app/(main)/tools/word-counter/page";
import WordToPdfPage from "@/app/(main)/tools/word-to-pdf/page";
import PdfToWordPage from "@/app/(main)/tools/pdf-to-word/page";

// Voice & Audio AI Pages
import BabarAzamVoiceGeneratorPage from "@/app/(main)/tools/babar-azam-voice-generator/page";
import VoiceCloningPage from "@/app/(main)/tools/voice-cloning/page";
import VoiceDesignPage from "@/app/(main)/tools/voice-design/page";
import SavedVoicesPage from "@/app/(main)/tools/saved-voices/page";
import SpeechToTextPage from "@/app/(main)/tools/speech-to-text/page";
import VideoDubbingPage from "@/app/(main)/tools/video-dubbing/page";
import AudiobookStudioPage from "@/app/(main)/tools/audiobook-studio/page";
import WavToMp3Page from "@/app/(main)/tools/wav-to-mp3/page";

// GIF & Animation Studio Pages
import VideoToGifPage from "@/app/(main)/tools/video-to-gif/page";
import GifMakerPage from "@/app/(main)/tools/gif-maker/page";
import GifToMp4Page from "@/app/(main)/tools/gif-to-mp4/page";
import GifResizerPage from "@/app/(main)/tools/gif-resizer/page";
import CropGifPage from "@/app/(main)/tools/crop-gif/page";
import CompressGifPage from "@/app/(main)/tools/compress-gif/page";
import GifSplitterPage from "@/app/(main)/tools/gif-splitter/page";
import AddTextToGifPage from "@/app/(main)/tools/add-text-to-gif/page";
import ReverseGifPage from "@/app/(main)/tools/reverse-gif/page";
import WebpToGifPage from "@/app/(main)/tools/webp-to-gif/page";
import { GIF_SUITE_TOOLS, GifToolMode } from "@/components/tools/gif-studio-tool";

// Video Studio Pages
import TrimVideoPage from "@/app/(main)/tools/trim-video/page";
import ExtractAudioFromVideoPage from "@/app/(main)/tools/extract-audio-from-video/page";
import AddAudioToVideoPage from "@/app/(main)/tools/add-audio-to-video/page";
import VideoFiltersPage from "@/app/(main)/tools/video-filters/page";
import MuteVideoPage from "@/app/(main)/tools/mute-video/page";
import VideoSpeedChangerPage from "@/app/(main)/tools/video-speed-changer/page";
import CompressVideoPage from "@/app/(main)/tools/compress-video/page";
import CropVideoPage from "@/app/(main)/tools/crop-video/page";
import RotateVideoPage from "@/app/(main)/tools/rotate-video/page";
import ReverseVideoPage from "@/app/(main)/tools/reverse-video/page";
import ScreenRecorderPage from "@/app/(main)/tools/screen-recorder/page";
import AddWatermarkToImagePage from "@/app/(main)/tools/add-watermark-to-image/page";
import RotateImagePage from "@/app/(main)/tools/rotate-image/page";
import { VIDEO_SUITE_TOOLS, VideoToolMode } from "@/components/tools/video-studio-tool";

const ROUTE_COMPONENTS: Record<string, React.ComponentType> = {
  "/": HomePage,
  "/about": AboutPage,
  "/contact": ContactPage,
  "/privacy": PrivacyPage,
  "/terms": TermsPage,
  "/age-calculator-in-days": AgeCalculatorDaysPage,
  "/compress-image-to-20kb": Compress20kbPage,
  "/compress-image-to-50kb": Compress50kbPage,
  "/compress-image-to-100kb": Compress100kbPage,
  "/compress-image-to-200kb": Compress200kbPage,
  "/compress-image-to-500kb": Compress500kbPage,
  "/compress-image-to-1mb": Compress1mbPage,

  // Tools
  "/tools/age-calculator": AgeCalculatorPage,
  "/tools/base64-tool": Base64ToolPage,
  "/tools/case-converter": CaseConverterPage,
  "/tools/cgpa-calculator": CgpaCalculatorPage,
  "/tools/color-blindness-simulator": ColorBlindnessPage,
  "/tools/color-contrast-checker": ColorContrastPage,
  "/tools/color-palette-generator": ColorPalettePage,
  "/tools/color-picker": ColorPickerPage,
  "/tools/compress-image": CompressImagePage,
  "/tools/compress-pdf": CompressPdfPage,
  "/tools/crop-image": CropImagePage,
  "/tools/date-difference-calculator": DateDiffPage,
  "/tools/emi-calculator": EmiCalculatorPage,
  "/tools/gradient-generator": GradientGeneratorPage,
  "/tools/heic-to-jpg": HeicToJpgPage,
  "/tools/hex-to-rgb": HexToRgbPage,
  "/tools/image-color-picker": ImageColorPickerPage,
  "/tools/image-resizer": ImageResizerPage,
  "/tools/image-to-pdf": ImageToPdfPage,
  "/tools/image-to-webp": ImageToWebpPage,
  "/tools/jpg-to-pdf": JpgToPdfPage,
  "/tools/jpg-to-png": JpgToPngPage,
  "/tools/jpg-to-webp": JpgToWebpPage,
  "/tools/json-formatter": JsonFormatterPage,
  "/tools/merge-pdf": MergePdfPage,
  "/tools/passport-photo-maker": PassportPhotoPage,
  "/tools/password-generator": PasswordGeneratorPage,
  "/tools/pdf-to-jpg": PdfToJpgPage,
  "/tools/pdf-to-word": PdfToWordPage,
  "/tools/pdf-to-docx": PdfToWordPage,
  "/tools/percentage-calculator": PercentageCalculatorPage,
  "/tools/png-to-webp": PngToWebpPage,
  "/tools/qr-code-generator": QrCodeGeneratorPage,
  "/tools/remove-duplicate-lines": RemoveDuplicateLinesPage,
  "/tools/rotate-pdf": RotatePdfPage,
  "/tools/salary-tax-calculator": SalaryTaxCalculatorPage,
  "/tools/shades-tints-generator": ShadesTintsPage,
  "/tools/slug-generator": SlugGeneratorPage,
  "/tools/split-pdf": SplitPdfPage,
  "/tools/svg-to-png": SvgToPngPage,
  "/tools/url-encode-decode": UrlEncodeDecodePage,
  "/tools/uuid-generator": UuidGeneratorPage,
  "/tools/webp-to-jpg": WebpToJpgPage,
  "/tools/word-counter": WordCounterPage,
  "/tools/word-to-pdf": WordToPdfPage,

  // Voice & Audio AI
  "/tools/babar-azam-voice-generator": BabarAzamVoiceGeneratorPage,
  "/tools/babar-voice-cloning": BabarAzamVoiceGeneratorPage,
  "/tools/voice-cloning": VoiceCloningPage,
  "/tools/copy-voice": VoiceCloningPage,
  "/tools/voice-design": VoiceDesignPage,
  "/tools/saved-voices": SavedVoicesPage,
  "/tools/speech-to-text": SpeechToTextPage,
  "/tools/copy-transcript-from-voice-memos": SpeechToTextPage,
  "/tools/video-dubbing": VideoDubbingPage,
  "/tools/audiobook-studio": AudiobookStudioPage,
  "/tools/wav-to-mp3": WavToMp3Page,
  "/tools/iphone-voice-memos-to-computer": WavToMp3Page,

  // GIF & Animation Studio
  "/tools/video-to-gif": VideoToGifPage,
  "/tools/mp4-to-gif": VideoToGifPage,
  "/tools/gif-maker": GifMakerPage,
  "/tools/gif-to-mp4": GifToMp4Page,
  "/tools/gif-resizer": GifResizerPage,
  "/tools/crop-gif": CropGifPage,
  "/tools/compress-gif": CompressGifPage,
  "/tools/gif-optimizer": CompressGifPage,
  "/tools/gif-splitter": GifSplitterPage,
  "/tools/add-text-to-gif": AddTextToGifPage,
  "/tools/reverse-gif": ReverseGifPage,
  "/tools/webp-to-gif": WebpToGifPage,

  // Video Studio
  "/tools/trim-video": TrimVideoPage,
  "/tools/video-cutter": TrimVideoPage,
  "/tools/extract-audio-from-video": ExtractAudioFromVideoPage,
  "/tools/video-to-mp3": ExtractAudioFromVideoPage,
  "/tools/add-audio-to-video": AddAudioToVideoPage,
  "/tools/replace-audio-in-video": AddAudioToVideoPage,
  "/tools/video-filters": VideoFiltersPage,
  "/tools/mute-video": MuteVideoPage,
  "/tools/remove-audio-from-video": MuteVideoPage,
  "/tools/video-speed-changer": VideoSpeedChangerPage,
  "/tools/compress-video": CompressVideoPage,
  "/tools/video-compressor": CompressVideoPage,
  "/tools/crop-video": CropVideoPage,
  "/tools/resize-video": CropVideoPage,
  "/tools/rotate-video": RotateVideoPage,
  "/tools/flip-video": RotateVideoPage,
  "/tools/reverse-video": ReverseVideoPage,
  "/tools/screen-recorder": ScreenRecorderPage,
  "/tools/add-watermark-to-image": AddWatermarkToImagePage,
  "/tools/add-text-to-image": AddWatermarkToImagePage,
  "/tools/rotate-image": RotateImagePage,
  "/tools/flip-image": RotateImagePage,
};

const STATIC_ROUTE_SEO: Record<string, { title: string; description: string }> = {
  "/": {
    title: "TheSwiftTools — 65+ Free AI Voice Cloning, Video Editor, GIF, Image & PDF Tools",
    description:
      "Free online AI Voice Cloning & Babar Azam 24kHz Voice Generator, Video Cutter & Audio Extractor, Video to GIF Studio, Split-Screen Image Compressor, and Private PDF Tools.",
  },
  "/about": {
    title: "About TheSwiftTools — Privacy-First Online Utilities & AI Voice Studio",
    description:
      "Learn how TheSwiftTools builds fast, browser-native PDF, GIF, image, calculator, color, and AI voice tools with zero watermarks or sign-ups.",
  },
  "/contact": {
    title: "Contact TheSwiftTools — Support, Feature Requests & Feedback",
    description:
      "Get in touch with TheSwiftTools engineering team for support, bug reports, or new tool requests.",
  },
  "/privacy": {
    title: "Privacy Policy — TheSwiftTools",
    description:
      "Read how TheSwiftTools protects your files with client-side WebAssembly processing and zero permanent cloud retention.",
  },
  "/terms": {
    title: "Terms of Service — TheSwiftTools",
    description:
      "Terms and conditions for using TheSwiftTools online PDF, GIF, image, calculator, color, and AI voice utilities.",
  },
  "/age-calculator-in-days": {
    title: "Age Calculator in Days, Hours, Minutes & Seconds | TheSwiftTools",
    description:
      "Calculate your exact age in total days, weeks, hours, and seconds from your date of birth.",
  },
  "/compress-image-to-20kb": {
    title: "Compress Image to 20KB Online Free (JPG, PNG, WebP) | TheSwiftTools",
    description:
      "Reduce signature and ID photo file size to under 20KB online for government and exam portals without losing clarity.",
  },
  "/compress-image-to-50kb": {
    title: "Compress Image to 50KB Online Free (Passport & Form Photos) | TheSwiftTools",
    description:
      "Compress JPG, PNG, and WebP photos to exact 50KB size limits for online job applications and visa forms.",
  },
  "/compress-image-to-100kb": {
    title: "Compress Image to 100KB Online Free — Fast & Private | TheSwiftTools",
    description:
      "Shrink photo size to under 100KB in your browser while preserving crisp resolution and dimensions.",
  },
  "/compress-image-to-200kb": {
    title: "Compress Image to 200KB Online Free | TheSwiftTools",
    description:
      "Optimize images to 200KB or less for web uploads, portals, and email attachments.",
  },
  "/compress-image-to-500kb": {
    title: "Compress Image to 500KB Online Free | TheSwiftTools",
    description:
      "Compress high-resolution photos to under 500KB in seconds with live quality preview.",
  },
  "/compress-image-to-1mb": {
    title: "Compress Image to 1MB Online Free | TheSwiftTools",
    description:
      "Reduce large camera and smartphone photos to under 1MB online with zero server uploads.",
  },
};

function upsertMetaTag(attr: "name" | "property", key: string, content: string) {
  if (typeof document === "undefined") return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function RouteSeoHead({ cleanPath }: { cleanPath: string }) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });

    const matchedTool = TOOLS.find((t) => t.href === cleanPath);
    const modeKey = cleanPath.replace("/tools/", "");
    const gifSeoConfig = GIF_SUITE_TOOLS[modeKey as GifToolMode];
    const videoSeoConfig = VIDEO_SUITE_TOOLS[modeKey as VideoToolMode];
    const suiteSeo = gifSeoConfig || videoSeoConfig;
    const staticSeo = STATIC_ROUTE_SEO[cleanPath];
    const origin = window.location.origin || "https://theswifttools.com";
    const canonicalUrl = `${origin}${cleanPath === "/" ? "" : cleanPath}`;

    const title =
      suiteSeo?.seoTitle ||
      (matchedTool
        ? `${matchedTool.name} — Free Online Tool | TheSwiftTools`
        : staticSeo?.title || "TheSwiftTools — Free Online PDF, GIF, Video, Image, AI Voice & Color Tools");
    const description =
      suiteSeo?.seoDescription ||
      matchedTool?.description ||
      staticSeo?.description ||
      "Free, fast, privacy-first online tools for Video editing, Video to GIF, PDF, images, AI voice cloning & video dubbing, calculators, and color design.";

    document.title = title;
    upsertMetaTag("name", "description", description);
    upsertMetaTag("property", "og:title", title);
    upsertMetaTag("property", "og:description", description);
    upsertMetaTag("property", "og:url", canonicalUrl);
    upsertMetaTag("property", "og:type", "website");
    upsertMetaTag("name", "twitter:card", "summary_large_image");
    upsertMetaTag("name", "twitter:title", title);
    upsertMetaTag("name", "twitter:description", description);

    let canonicalEl = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalEl) {
      canonicalEl = document.createElement("link");
      canonicalEl.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute("href", canonicalUrl);

    // Inject dynamic Schema.org SoftwareApplication + BreadcrumbList (+ FAQPage for GIF Suite) JSON-LD
    let scriptEl = document.getElementById("dynamic-route-jsonld") as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement("script");
      scriptEl.id = "dynamic-route-jsonld";
      scriptEl.type = "application/ld+json";
      document.head.appendChild(scriptEl);
    }

    if (matchedTool) {
      // Track recently visited tool for Quick-Launch Workspace & Command Palette
      try {
        const prev = JSON.parse(window.localStorage.getItem("tst_recent_tools") || "[]");
        const list = Array.isArray(prev) ? prev : [];
        const next = [matchedTool.href, ...list.filter((h: string) => h !== matchedTool.href)].slice(0, 6);
        window.localStorage.setItem("tst_recent_tools", JSON.stringify(next));
        window.dispatchEvent(new Event("tst-recent-updated"));
      } catch {}

      const cat = CATEGORIES.find((c) => c.id === matchedTool.category);
      const flagshipSchema = FLAGSHIP_TOOL_SCHEMAS[cleanPath];
      const catDiagram = CATEGORY_SEO_DIAGRAMS[matchedTool.category];
      const diagramImageUrl = catDiagram
        ? `${origin}${catDiagram.url}`
        : `${origin}/assets/aistudio/intro-video-poster.jpg`;

      upsertMetaTag("property", "og:image", diagramImageUrl);
      upsertMetaTag("name", "twitter:image", diagramImageUrl);

      const graph: any[] = [
        {
          "@type": "SoftwareApplication",
          name: gifSeoConfig?.h1 || videoSeoConfig?.h1 || matchedTool.name,
          description,
          url: canonicalUrl,
          image: diagramImageUrl,
          applicationCategory: cat?.label || "MultimediaApplication",
          operatingSystem: "Any (Web Browser)",
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: origin,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: cat?.label || "Tools",
              item: `${origin}/?cat=${matchedTool.category}`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: matchedTool.name,
              item: canonicalUrl,
            },
          ],
        },
      ];

      if (flagshipSchema?.steps?.length) {
        graph.push({
          "@type": "HowTo",
          name: flagshipSchema.howToTitle,
          description: flagshipSchema.howToDescription,
          totalTime: flagshipSchema.totalTimeIso,
          step: flagshipSchema.steps.map((s, idx) => ({
            "@type": "HowToStep",
            position: idx + 1,
            name: s.name,
            text: s.text,
          })),
        });
      }

      const faqsToUse =
        gifSeoConfig?.faqs || videoSeoConfig?.faqs || flagshipSchema?.faqs;
      if (faqsToUse?.length) {
        graph.push({
          "@type": "FAQPage",
          mainEntity: faqsToUse.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: f.answer,
            },
          })),
        });
      }

      if (catDiagram) {
        graph.push({
          "@type": "ImageObject",
          contentUrl: `${origin}${catDiagram.url}`,
          url: `${origin}${catDiagram.url}`,
          name: catDiagram.caption,
          caption: catDiagram.caption,
          width: catDiagram.width,
          height: catDiagram.height,
        });
      }

      scriptEl.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": graph,
      });
    } else {
      const introVideoUrl = `${origin}/assets/aistudio/theswifttools-intro_90b128f1.mp4`;
      const introPosterUrl = `${origin}/assets/aistudio/intro-video-poster.svg`;
      if (cleanPath === "/" || cleanPath === "/about") {
        upsertMetaTag("property", "og:image", introPosterUrl);
        upsertMetaTag("property", "og:video", introVideoUrl);
        upsertMetaTag("property", "og:video:url", introVideoUrl);
        upsertMetaTag("property", "og:video:secure_url", introVideoUrl);
        upsertMetaTag("property", "og:video:type", "video/mp4");
        upsertMetaTag("property", "og:video:width", "1920");
        upsertMetaTag("property", "og:video:height", "1080");
      }

      const homeGraph: any[] = [
        {
          "@type": "WebSite",
          name: "TheSwiftTools",
          url: origin,
          description,
        },
        {
          "@type": "VideoObject",
          name: "TheSwiftTools — Official Platform Walkthrough (AI Voice, Video, GIF, Image & PDF Suite)",
          description:
            "Guided 2-minute 51-second overview of TheSwiftTools covering 24kHz AI Voice Cloning, Babar Azam Voice Generator, Lossless Video Trimmer & Voice Extractor, Animated GIF Studio, and Split-Screen Image Compression.",
          thumbnailUrl: [introPosterUrl, `${origin}/favicon.svg`],
          uploadDate: "2026-11-02T00:00:00Z",
          duration: "PT2M51S",
          contentUrl: introVideoUrl,
          embedUrl: cleanPath === "/about" ? `${origin}/about#about-video-tour` : `${origin}/#video-tour`,
          inLanguage: "en",
          isFamilyFriendly: true,
          publisher: {
            "@type": "Organization",
            name: "TheSwiftTools",
            url: origin,
            logo: {
              "@type": "ImageObject",
              url: `${origin}/favicon.svg`,
            },
          },
          transcript:
            "Every single day, creators, students, and professionals waste hours jumping between dozens of websites just to finish simple digital tasks. You try to trim a video and you get hit with a watermark. You try to clone a voice or dub a clip and you hit a paywall. You try to compress an image or merge a confidential PDF and you are forced to wait in a slow upload queue. Welcome to TheSwiftTools—the all-in-one, privacy-first creative and utility workspace that brings over 65 professional tools together in one place, completely free and right inside your browser. At the heart of our platform is the AI Voice and Audio Studio. Whether you are a content creator, podcaster, or sports fan, you can generate ultra-realistic speech in under three seconds using our pre-calibrated 24kHz Babar Azam AI Voice Generator in English, Urdu, or Hindi. Want to use your own voice? Upload a short audio clip or an iPhone Voice Memo to clone any voice across more than 600 languages, transcribe long recordings into clean text in one click, or dub entire videos into multiple languages with synchronized subtitles. Next, step into our Online Video Studio. Without installing heavy software, you can cut and trim videos with lossless precision, extract clean voice tracks as high-bitrate MP3 or WAV files, or mix a brand-new voiceover and background music directly onto your video. Transform flat footage with 8 cinema color-grading filters, crop widescreen videos into vertical formats for TikTok, Reels, and Shorts, or record your desktop screen in Full HD with zero watermarks. Need eye-catching animations? Our Animated GIF Studio converts any video into a smooth looping GIF in seconds. Shrink oversized GIFs by up to 75% for Discord and Slack, create seamless Boomerang loops, add bold captions, or split any GIF into individual PNG frames. And for your everyday files and calculations, TheSwiftTools has you covered. Drag our interactive before-and-after split-screen slider to compress WebP, JPEG, and PNG images down to exact 20, 50, or 100 kilobyte portal limits without losing sharpness. Merge, split, and compress private PDF documents directly in your device memory with zero cloud uploads, and run instant salary tax, loan EMI, and GPA calculations whenever you need them. No sign-ups. No watermarks. No daily limits. Everything you need to create, convert, and edit—all in one place. Explore TheSwiftTools today and experience how fast the web was meant to be.",
          hasPart: [
            {
              "@type": "Clip",
              name: "The Problem with Legacy Online Tools",
              startOffset: 0,
              endOffset: 24,
              url: `${origin}/#video-tour`,
            },
            {
              "@type": "Clip",
              name: "Welcome to TheSwiftTools (65+ Free Browser Tools)",
              startOffset: 24,
              endOffset: 37,
              url: `${origin}/#explore`,
            },
            {
              "@type": "Clip",
              name: "AI Voice Studio, Babar Azam 24kHz & Video Dubbing",
              startOffset: 37,
              endOffset: 68,
              url: `${origin}/#seo-voice-tools`,
            },
            {
              "@type": "Clip",
              name: "Online Video Studio: Trim, Extract Voice & Cinema Filters",
              startOffset: 68,
              endOffset: 92,
              url: `${origin}/#seo-video-tools`,
            },
            {
              "@type": "Clip",
              name: "Animated GIF Studio: MP4 to GIF, Optimizer & Frame Splitter",
              startOffset: 92,
              endOffset: 114,
              url: `${origin}/#seo-gif-tools`,
            },
            {
              "@type": "Clip",
              name: "Split-Screen Image Compressor, Private PDFs & Calculators",
              startOffset: 114,
              endOffset: 171,
              url: `${origin}/#seo-image-pdf-calculators`,
            },
          ],
        },
        {
          "@type": "ItemList",
          name: "Featured Online Creative & Utility Suites",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Babar Azam AI Voice Generator (24kHz)",
              url: `${origin}/tools/babar-azam-voice-generator`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: "Custom AI Voice Cloning & Copy Voice Studio",
              url: `${origin}/tools/voice-cloning`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "AI Video Dubbing & Translator Studio",
              url: `${origin}/tools/video-dubbing`,
            },
            {
              "@type": "ListItem",
              position: 4,
              name: "Trim Video & Lossless Video Cutter",
              url: `${origin}/tools/trim-video`,
            },
            {
              "@type": "ListItem",
              position: 5,
              name: "Extract Voice & Audio from Video (MP4 to MP3/WAV)",
              url: `${origin}/tools/extract-audio-from-video`,
            },
            {
              "@type": "ListItem",
              position: 6,
              name: "Video to GIF Converter (MP4 to GIF)",
              url: `${origin}/tools/video-to-gif`,
            },
            {
              "@type": "ListItem",
              position: 7,
              name: "Compress Image with Split-Screen Preview",
              url: `${origin}/tools/compress-image`,
            },
          ],
        },
      ];
      scriptEl.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": homeGraph,
      });
    }
  }, [cleanPath]);

  return null;
}

function syncSingleRangeProgress(el: HTMLInputElement) {
  const min = el.min !== "" ? Number(el.min) : 0;
  const max = el.max !== "" ? Number(el.max) : 100;
  const val = Number(el.value);
  const span = max - min;
  const pct = span > 0 ? Math.max(0, Math.min(100, ((val - min) / span) * 100)) : 50;
  el.style.setProperty("--range-progress", `${pct.toFixed(2)}%`);
}

function ScrollToTopProgress() {
  const [scrollPct, setScrollPct] = React.useState(0);
  const [visible, setVisible] = React.useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setScrollPct(pct);
      setVisible(scrollTop > 220);
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, []);

  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (scrollPct / 100) * circumference;

  return (
    <button
      type="button"
      aria-label="Scroll back to top"
      title={`Back to top (${Math.round(scrollPct)}%)`}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`fixed bottom-6 right-6 z-50 h-13 w-13 rounded-full bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md shadow-xl shadow-zinc-900/15 dark:shadow-black/60 flex items-center justify-center cursor-pointer group transition-all duration-200 hover:-translate-y-1 ${
        visible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-4 pointer-events-none"
      }`}
    >
      {/* Circular SVG Progress Ring */}
      <svg
        className="absolute inset-0 h-full w-full -rotate-90 pointer-events-none"
        viewBox="0 0 52 52"
      >
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          className="text-zinc-200 dark:text-zinc-800"
        />
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke="#dc2626"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-[stroke-dashoffset] duration-100 ease-out"
        />
      </svg>

      {/* Center Up Arrow Icon */}
      <svg
        className="h-5 w-5 text-zinc-900 dark:text-zinc-100 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors relative z-10"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m5 12 7-7 7 7" />
        <path d="M12 19V5" />
      </svg>
    </button>
  );
}

function RelatedToolsSection({ cleanPath }: { cleanPath: string }) {
  const matchedTool = TOOLS.find((t) => t.href === cleanPath);
  if (!matchedTool) return null;

  const cat = CATEGORIES.find((c) => c.id === matchedTool.category);
  const related = TOOLS.filter(
    (t) =>
      t.href !== matchedTool.href &&
      (t.category === matchedTool.category ||
        (matchedTool.category === "documents" && t.category === "pdf") ||
        (matchedTool.category === "pdf" && t.category === "documents"))
  ).slice(0, 6);

  if (related.length === 0) return null;

  return (
    <section
      aria-labelledby="related-tools-heading"
      className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 pb-14 pt-6"
    >
      <div className="card-premium rounded-2xl sm:rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div>
            <span className="type-label font-mono text-red-600 dark:text-red-400 font-bold uppercase tracking-wider text-xs sm:text-sm">
              {cat?.label || "Related"} Suite
            </span>
            <h2
              id="related-tools-heading"
              className="type-section-title text-zinc-950 dark:text-zinc-50 mt-1"
            >
              More Free {cat?.label || "Browser"} Utilities
            </h2>
          </div>
          <Link
            href={`/?cat=${matchedTool.category === "documents" ? "pdf" : matchedTool.category}#explore`}
            className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-red-600 dark:text-red-400 hover:underline shrink-0"
          >
            <span>View all {cat?.label || "tools"}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {related.map((tool) => (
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
      </div>
    </section>
  );
}

function SwiftToolsRouter() {
  const pathname = usePathname();
  const cleanPath = (pathname || "/").replace(/\/+$/, "") || "/";
  const PageComponent = ROUTE_COMPONENTS[cleanPath] || NotFoundPage;

  useEffect(() => {
    if (typeof document === "undefined") return;

    const syncAllRanges = () => {
      document
        .querySelectorAll<HTMLInputElement>('input[type="range"]')
        .forEach(syncSingleRangeProgress);
    };

    const handleRangeEvent = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && target instanceof HTMLInputElement && target.type === "range") {
        syncSingleRangeProgress(target);
      }
    };

    syncAllRanges();
    document.addEventListener("input", handleRangeEvent, true);
    document.addEventListener("change", handleRangeEvent, true);

    const observer = new MutationObserver(() => {
      syncAllRanges();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["value", "min", "max"],
    });

    return () => {
      document.removeEventListener("input", handleRangeEvent, true);
      document.removeEventListener("change", handleRangeEvent, true);
      observer.disconnect();
    };
  }, [cleanPath]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50 relative selection:bg-zinc-200 dark:selection:bg-zinc-800 overflow-x-hidden">
      <RouteSeoHead cleanPath={cleanPath} />
      <PatternBackground />
      <div className="relative z-10 flex flex-col min-h-screen">
        <Header />
        <div className="flex-1 flex flex-col">
          <PageComponent />
          <RelatedToolsSection cleanPath={cleanPath} />
        </div>
        <Footer />
      </div>
      <ScrollToTopProgress />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <StudioProvider>
        <SwiftToolsRouter />
      </StudioProvider>
    </ThemeProvider>
  );
}
