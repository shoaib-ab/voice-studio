import React from "react";
import { StudioProvider } from "@/context/StudioContext";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { PatternBackground } from "@/components/layout/pattern-background";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { usePathname } from "next/navigation";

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

// Voice & Audio AI Pages
import VoiceCloningPage from "@/app/(main)/tools/voice-cloning/page";
import VoiceDesignPage from "@/app/(main)/tools/voice-design/page";
import SavedVoicesPage from "@/app/(main)/tools/saved-voices/page";
import SpeechToTextPage from "@/app/(main)/tools/speech-to-text/page";
import VideoDubbingPage from "@/app/(main)/tools/video-dubbing/page";
import AudiobookStudioPage from "@/app/(main)/tools/audiobook-studio/page";
import WavToMp3Page from "@/app/(main)/tools/wav-to-mp3/page";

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
  "/tools/voice-cloning": VoiceCloningPage,
  "/tools/voice-design": VoiceDesignPage,
  "/tools/saved-voices": SavedVoicesPage,
  "/tools/speech-to-text": SpeechToTextPage,
  "/tools/video-dubbing": VideoDubbingPage,
  "/tools/audiobook-studio": AudiobookStudioPage,
  "/tools/wav-to-mp3": WavToMp3Page,
};

function SwiftToolsRouter() {
  const pathname = usePathname();
  const cleanPath = (pathname || "/").replace(/\/+$/, "") || "/";
  const PageComponent = ROUTE_COMPONENTS[cleanPath] || NotFoundPage;

  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50 relative selection:bg-zinc-200 dark:selection:bg-zinc-800 overflow-x-hidden">
      <PatternBackground />
      <div className="relative z-10 flex flex-col min-h-screen">
        <Header />
        <div className="flex-1 flex flex-col">
          <PageComponent />
        </div>
        <Footer />
      </div>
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
