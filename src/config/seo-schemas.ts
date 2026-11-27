export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoHowToStep {
  name: string;
  text: string;
}

export interface ToolRichSeoSchema {
  howToTitle: string;
  howToDescription: string;
  totalTimeIso: string;
  steps: SeoHowToStep[];
  faqs: SeoFaqItem[];
  diagramImage?: {
    url: string;
    caption: string;
    width: number;
    height: number;
  };
}

export const CATEGORY_SEO_DIAGRAMS: Record<
  string,
  { url: string; caption: string; width: number; height: number }
> = {
  audio: {
    url: "/assets/seo/voice-ai-workflow.svg",
    caption:
      "3-Step 24kHz AI Voice Cloning, Babar Azam Voice Generator, and Multilingual Video Dubbing Workflow",
    width: 1200,
    height: 420,
  },
  video: {
    url: "/assets/seo/video-studio-workflow.svg",
    caption:
      "Lossless Online Video Cutter, 320kbps MP3 / 24kHz WAV Voice Extractor, and 8 Cinema LUT Color Grading Pipeline",
    width: 1200,
    height: 420,
  },
  gif: {
    url: "/assets/seo/gif-studio-comparison.svg",
    caption:
      "Animated GIF Studio Before and After Comparison: 14.8 MB Raw Video to 2.1 MB Adaptive LZW Looping GIF (85% Smaller)",
    width: 1200,
    height: 420,
  },
  images: {
    url: "/assets/seo/image-pdf-comparison.svg",
    caption:
      "Interactive Split-Screen Image Compressor: Auto-Fit 20KB, 50KB, 100KB, and 200KB WebP/JPEG Portal Targets",
    width: 1200,
    height: 420,
  },
  pdf: {
    url: "/assets/seo/image-pdf-comparison.svg",
    caption:
      "100% Client-Side WebAssembly PDF Merge, Split, and Compression Engine with Zero Cloud Uploads",
    width: 1200,
    height: 420,
  },
  documents: {
    url: "/assets/seo/image-pdf-comparison.svg",
    caption:
      "100% Client-Side WebAssembly PDF & Document Processing Engine",
    width: 1200,
    height: 420,
  },
  calculators: {
    url: "/assets/seo/image-pdf-comparison.svg",
    caption:
      "Pakistan FBR 2025-2026 Salary Tax, Loan EMI, Age, and CGPA Financial & Academic Calculators",
    width: 1200,
    height: 420,
  },
};

export const FLAGSHIP_TOOL_SCHEMAS: Record<string, ToolRichSeoSchema> = {
  "/tools/babar-azam-voice-generator": {
    howToTitle: "How to Generate Babar Azam AI Voice in Urdu, Hindi & English (24kHz)",
    howToDescription:
      "Synthesize realistic Babar Azam cricket commentary, press-conference speech, or custom scripts in under 3 seconds.",
    totalTimeIso: "PT15S",
    steps: [
      {
        name: "Select Language & Preset Script",
        text: "Choose English, Urdu, Hindi, or Auto-Detect and enter your custom script or click a pre-loaded press conference prompt.",
      },
      {
        name: "Adjust Speaking Pace & Stability",
        text: "Optionally fine-tune speaking speed (0.75x to 1.35x) and acoustic guidance for natural baritone cadence.",
      },
      {
        name: "Synthesize & Download 24kHz WAV/MP3",
        text: "Click Generate Speech to render 24kHz studio audio in ~2.5 seconds, preview on the waveform player, and download watermark-free WAV or MP3.",
      },
    ],
    faqs: [
      {
        question: "Can the Babar Azam AI Voice Generator speak both Urdu and English?",
        answer:
          "Yes. The pre-calibrated 24kHz reference model supports fluent Pakistani Urdu, English, Roman Urdu, and Hindi with authentic press-conference intonation.",
      },
      {
        question: "How fast does Babar Azam voice synthesis take?",
        answer:
          "Our cached 24kHz reference audio pipeline generates downloadable speech in approximately 2 to 3 seconds with zero watermarks or sign-up gates.",
      },
      {
        question: "Is the generated audio free to download as WAV or MP3?",
        answer:
          "Yes. Every generated voice clip can be downloaded immediately as a 24kHz mono WAV or MP3 file for reels, cricket edits, and podcasts.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.audio,
  },
  "/tools/voice-cloning": {
    howToTitle: "How to Clone Any Voice Online from WAV, MP3, or iPhone Voice Memos (.m4a)",
    howToDescription:
      "Copy your own voice or clone a custom speaker voice across 646 languages using a 6–15 second reference clip.",
    totalTimeIso: "PT30S",
    steps: [
      {
        name: "Upload or Record a 6–15s Reference Voice Clip",
        text: "Upload a clean WAV, MP3, or iPhone Voice Memo (.m4a) recording, or record directly from your microphone with live noise reduction.",
      },
      {
        name: "Enter Target Script & Choose Language",
        text: "Type the text you want the cloned voice to speak and select from 646 supported languages including English, Urdu, Hindi, Arabic, and Spanish.",
      },
      {
        name: "Generate Cloned Speech & Save Profile",
        text: "Click Clone & Generate to synthesize 24kHz audio in seconds, download the WAV/MP3 output, or save the voice to your Saved Voices library.",
      },
    ],
    faqs: [
      {
        question: "Can I use an iPhone Voice Memo (.m4a) to clone a voice?",
        answer:
          "Yes. Our Voice Cloning Studio natively accepts Apple .m4a Voice Memos, MP3, and WAV files, automatically normalizing them to 24kHz mono reference audio.",
      },
      {
        question: "How many seconds of audio are needed for accurate AI voice cloning?",
        answer:
          "A clear 6 to 15 second speech sample without heavy background music produces the cleanest zero-shot vocal timbre and prosody match.",
      },
      {
        question: "Can a cloned voice speak in a different language than the original recording?",
        answer:
          "Yes. Cross-lingual zero-shot synthesis allows an English or Urdu reference voice to speak fluently across 646 supported languages.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.audio,
  },
  "/tools/video-dubbing": {
    howToTitle: "How to Dub a Video into Another Language with AI Voice & Subtitles",
    howToDescription:
      "Translate and dub MP4, MOV, or WebM videos into Urdu, English, Hindi, Arabic, Spanish, and more with synchronized SRT subtitles.",
    totalTimeIso: "PT1M",
    steps: [
      {
        name: "Upload Video or Choose Studio Demo",
        text: "Upload any MP4, MOV, or WebM video (or audio file) to automatically transcribe and segment spoken dialogue timestamps.",
      },
      {
        name: "Translate Dialogue & Pick Speaker Voice",
        text: "Select your target language (e.g., Urdu, English, Hindi, Spanish, Arabic), review the AI translation, and assign a cloned or studio voice.",
      },
      {
        name: "Render Dubbed MP4 & Export SRT",
        text: "Click Render Dubbed Video to mux time-aligned speech onto your video container and download the finished MP4 plus .SRT/.VTT captions.",
      },
    ],
    faqs: [
      {
        question: "Does AI Video Dubbing keep the speaker timing aligned with the video?",
        answer:
          "Yes. Our Smart-Fit timing engine segments each spoken phrase by timestamp and adjusts syllable pacing so dubbed audio aligns cleanly without overlapping.",
      },
      {
        question: "Can I edit the translated transcript before rendering the dubbed video?",
        answer:
          "Yes. Every timed dialogue cue is editable in the studio timeline before you render the final MP4 video and download SRT subtitles.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.audio,
  },
  "/tools/speech-to-text": {
    howToTitle: "How to Transcribe Audio & Copy Transcript from iPhone Voice Memos",
    howToDescription:
      "Convert iPhone Voice Memos (.m4a), MP3, WAV, or video recordings into clean, punctuated text in one click.",
    totalTimeIso: "PT20S",
    steps: [
      {
        name: "Upload Audio/Video or Record Live",
        text: "Drop an iPhone Voice Memo (.m4a), MP3, WAV, or MP4 file into the transcriber, or record live from your microphone.",
      },
      {
        name: "Run Neural ASR Transcription",
        text: "Click Transcribe Audio to extract a punctuated transcript with optional filler-word cleanup and speaker formatting.",
      },
      {
        name: "Copy Text, Export SRT, or Send to Voice Cloning",
        text: "Copy the transcript in one click, download TXT/SRT/JSON, or hand the audio and transcript directly to the Voice Cloning Studio.",
      },
    ],
    faqs: [
      {
        question: "How do I copy a transcript from iPhone Voice Memos on PC or Mac?",
        answer:
          "Share or drag your .m4a file from the Apple Voice Memos app into this tool, click Transcribe, and press Copy Transcript to copy clean text to your clipboard.",
      },
      {
        question: "Can I use the transcribed audio clip directly for AI Voice Cloning?",
        answer:
          "Yes. Click 'Clone This Voice' after transcription to pass both your audio recording and verified transcript directly into the Voice Cloning Studio.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.audio,
  },
  "/tools/trim-video": {
    howToTitle: "How to Trim & Cut a Video Online Without Losing Quality",
    howToDescription:
      "Cut unwanted intros, outros, or middle sections from MP4, MOV, and WebM videos with frame-accurate timestamps.",
    totalTimeIso: "PT20S",
    steps: [
      {
        name: "Open Your MP4, MOV, or WebM Video",
        text: "Select or drag your video file into the browser timeline player.",
      },
      {
        name: "Set Exact Start & End Timestamps",
        text: "Drag the trim handles or enter millisecond start/end times and preview your cut in a continuous loop.",
      },
      {
        name: "Export Lossless or H.264 MP4",
        text: "Download your trimmed video clip immediately with zero watermarks.",
      },
    ],
    faqs: [
      {
        question: "Does trimming a video reduce its resolution or add a watermark?",
        answer:
          "No. Stream-copy trimming preserves the exact original resolution and frame rate of your video with zero watermarks.",
      },
      {
        question: "What video formats are supported by the online video cutter?",
        answer:
          "You can trim MP4, MOV, WebM, and MKV video files directly in your desktop or mobile browser.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.video,
  },
  "/tools/extract-audio-from-video": {
    howToTitle: "How to Extract Voice & Audio from Video (MP4 to MP3 or 24kHz WAV)",
    howToDescription:
      "Rip clean speech, commentary, or music from any video file as a 320kbps MP3 or 24kHz WAV audio track.",
    totalTimeIso: "PT15S",
    steps: [
      {
        name: "Select Your Source Video",
        text: "Upload any MP4, MOV, or WebM video file into the extractor.",
      },
      {
        name: "Choose Output Format & Vocal Clarity",
        text: "Select 320kbps MP3, 24kHz WAV, or M4A and optionally enable vocal clarity filtering and -16 LUFS loudness normalization.",
      },
      {
        name: "Download Audio or Send to Voice Cloning",
        text: "Download your extracted audio file or send the clean vocal track directly to AI Voice Cloning in one click.",
      },
    ],
    faqs: [
      {
        question: "Can I extract someone's voice from a video and clone it?",
        answer:
          "Yes. Extract the speaker's audio as a 24kHz mono WAV with vocal clarity enabled, then click 'Send to Voice Cloning' to synthesize new speech in that voice.",
      },
      {
        question: "What audio bitrates are available when converting MP4 to MP3?",
        answer:
          "You can export up to 320kbps stereo MP3 or uncompressed 24kHz/48kHz WAV with zero quality degradation.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.video,
  },
  "/tools/compress-video": {
    howToTitle: "How to Compress an MP4 Video Online Without Losing Clarity",
    howToDescription:
      "Shrink oversized MP4, MOV, and WebM videos by up to 80% for Discord, WhatsApp, and email attachments.",
    totalTimeIso: "PT25S",
    steps: [
      {
        name: "Load Your Video File",
        text: "Drop your MP4, MOV, or WebM video into the compressor.",
      },
      {
        name: "Choose Compression Preset or Target Resolution",
        text: "Select High Quality, Balanced, or Maximum Compression (Discord/WhatsApp friendly) and optional 1080p/720p scaling.",
      },
      {
        name: "Compress & Compare File Size Savings",
        text: "Review the before-and-after megabyte savings and download your optimized H.264 MP4 video.",
      },
    ],
    faqs: [
      {
        question: "How much can I shrink an MP4 video without visible blur?",
        answer:
          "Using adaptive CRF H.264 encoding, most 1080p screen recordings and smartphone videos shrink by 60% to 80% while retaining sharp text and motion.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.video,
  },
  "/tools/compress-image": {
    howToTitle: "How to Compress an Image to 20KB, 50KB, or 100KB with Split-Screen Preview",
    howToDescription:
      "Reduce JPG, PNG, and WebP file size up to 90% in your browser while verifying sharpness on an interactive before/after slider.",
    totalTimeIso: "PT10S",
    steps: [
      {
        name: "Drop JPG, PNG, or WebP Image",
        text: "Select your photo—processing happens 100% locally in your browser RAM with zero server uploads.",
      },
      {
        name: "Pick an Exact KB Target or Quality Slider",
        text: "Click a 1-tap preset (20KB, 50KB, 100KB, 200KB) or drag the quality slider and choose WebP, JPEG, or PNG output.",
      },
      {
        name: "Inspect Before/After Slider & Download",
        text: "Drag the interactive split-screen divider to confirm crisp edges and download your compressed image immediately.",
      },
    ],
    faqs: [
      {
        question: "Are my photos uploaded to a server when I compress them?",
        answer:
          "No. Image compression runs entirely inside your web browser using HTML5 Canvas and WebAssembly. Your personal photos and IDs never leave your device.",
      },
      {
        question: "How do I compress a signature or passport photo to under 20KB or 50KB?",
        answer:
          "Select the 20KB or 50KB target preset in the compressor; our binary-search quality engine automatically finds the highest clarity that fits strictly below your portal limit.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.images,
  },
  "/tools/merge-pdf": {
    howToTitle: "How to Merge Multiple PDF Files Online Privately in Your Browser",
    howToDescription:
      "Combine two or more PDF documents in your preferred page order using 100% client-side memory.",
    totalTimeIso: "PT15S",
    steps: [
      {
        name: "Select Multiple PDF Files",
        text: "Drag and drop two or more PDF documents into the workspace.",
      },
      {
        name: "Reorder Documents",
        text: "Arrange the PDF files in the exact sequence you want them combined.",
      },
      {
        name: "Merge & Download Single PDF",
        text: "Click Merge PDF to generate and download your unified PDF instantly with zero cloud uploads.",
      },
    ],
    faqs: [
      {
        question: "Is it safe to merge confidential bank statements or legal PDFs here?",
        answer:
          "Yes. PDF merging runs locally in your browser memory via pdf-lib, so sensitive documents are never transmitted to external cloud storage.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.pdf,
  },
  "/tools/salary-tax-calculator": {
    howToTitle: "How to Calculate Pakistan FBR Salary Income Tax (2025–2026 Slabs)",
    howToDescription:
      "Calculate monthly and annual FBR income tax deduction and net take-home salary for salaried individuals in Pakistan.",
    totalTimeIso: "PT10S",
    steps: [
      {
        name: "Enter Monthly or Annual Gross Salary",
        text: "Type your gross monthly salary in PKR and select the fiscal tax year.",
      },
      {
        name: "Review Progressive FBR Slab Breakdown",
        text: "Inspect the automatic tax calculation across official FBR progressive income slabs and surcharge brackets.",
      },
      {
        name: "Compare Monthly Take-Home Pay",
        text: "View your exact monthly tax deduction, effective tax rate percentage, and net take-home salary.",
      },
    ],
    faqs: [
      {
        question: "Does this calculator include the latest Pakistan FBR salaried tax slabs?",
        answer:
          "Yes. It applies the official Federal Board of Revenue progressive tax brackets for salaried taxpayers, showing both monthly withholding and annual tax liability.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.calculators,
  },
  "/tools/video-filters": {
    howToTitle: "How to Apply Cinema Color Grading & Filters to a Video Online",
    howToDescription:
      "Color grade MP4, MOV, and WebM videos in real time using 8 cinema LUT presets and manual exposure sliders.",
    totalTimeIso: "PT20S",
    steps: [
      {
        name: "Upload Video or Load Sample Clip",
        text: "Drop any MP4, MOV, or WebM video into the studio player.",
      },
      {
        name: "Choose a Cinema Filter & Adjust Grading Sliders",
        text: "Select from 8 presets (Cinematic Teal/Orange, Warm Vintage, B&W Noir, Vivid, Cyber, Sepia, Crisp) and fine-tune Brightness, Contrast, Saturation, Hue, and Sharpness.",
      },
      {
        name: "Render & Download Graded H.264 MP4",
        text: "Click Export Graded Video to bake the color grade into a high-definition H.264 MP4 with zero watermarks.",
      },
    ],
    faqs: [
      {
        question: "Are the color filters permanently baked into the exported MP4?",
        answer:
          "Yes. While the live preview uses real-time GPU rendering, clicking Export encodes your chosen preset and slider settings directly into the downloadable H.264 MP4 file.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.video,
  },
  "/tools/emi-calculator": {
    howToTitle: "How to Calculate Monthly Loan EMI, Total Interest & Amortization Schedule",
    howToDescription:
      "Compute exact monthly EMI payments, principal vs. interest split, and full repayment schedules for home, car, or personal loans.",
    totalTimeIso: "PT10S",
    steps: [
      {
        name: "Enter Loan Principal Amount",
        text: "Input your total loan amount in your preferred currency.",
      },
      {
        name: "Set Annual Interest Rate & Tenure",
        text: "Adjust the annual interest percentage rate and loan duration in months or years.",
      },
      {
        name: "Inspect Monthly EMI & Interest Breakdown",
        text: "View your exact monthly installment, total interest payable, and principal-to-interest ratio.",
      },
    ],
    faqs: [
      {
        question: "How is the monthly loan EMI calculated?",
        answer:
          "The calculator uses the standard reducing-balance compound interest formula P × r × (1 + r)^n / ((1 + r)^n - 1) used by commercial banks.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.calculators,
  },
  "/tools/screen-recorder": {
    howToTitle: "How to Record Your Screen & Microphone Online (No Watermark, MP4/GIF)",
    howToDescription:
      "Capture your entire desktop, application window, or browser tab with system audio and microphone narration.",
    totalTimeIso: "PT30S",
    steps: [
      {
        name: "Configure Audio & Frame Rate",
        text: "Toggle microphone voiceover and system audio capture, and choose 30 FPS or 60 FPS recording.",
      },
      {
        name: "Select Screen, Window, or Tab",
        text: "Click Start Recording and pick the screen or window you want to capture—pause or resume anytime.",
      },
      {
        name: "Export as WebM, H.264 MP4, or Animated GIF",
        text: "Stop recording to preview your capture and export it immediately as WebM, MP4, or a looping GIF with zero watermarks.",
      },
    ],
    faqs: [
      {
        question: "Is there any recording time limit or watermark on the screen recorder?",
        answer:
          "No. Screen capture runs locally in your browser via the MediaStream API with no time limits, no watermarks, and no software installation.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.video,
  },
  "/tools/compress-pdf": {
    howToTitle: "How to Compress PDF File Size Online Privately in Your Browser",
    howToDescription:
      "Reduce oversized PDF scans and documents for email and portal uploads with 100% client-side processing.",
    totalTimeIso: "PT15S",
    steps: [
      {
        name: "Drop PDF Document",
        text: "Select the PDF file you need to shrink—it stays entirely in your device memory.",
      },
      {
        name: "Select Compression Preset",
        text: "Choose Recommended (Balanced DPI), Extreme Compression (Smallest KB), or Lossless Structure Optimization.",
      },
      {
        name: "Download Optimized PDF",
        text: "Review the percentage reduction and download your smaller PDF file immediately.",
      },
    ],
    faqs: [
      {
        question: "Does PDF compression upload my document to an external server?",
        answer:
          "No. All PDF structure optimization and page re-sampling execute locally inside your browser using WebAssembly and HTML5 Canvas.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.pdf,
  },
  "/tools/passport-photo-maker": {
    howToTitle: "How to Make a Passport, Visa, or ID Photo Online Free",
    howToDescription:
      "Crop and format portrait photos to official US (2x2 inch), UK/EU (35x45mm), and Pakistan CNIC/Passport dimensions.",
    totalTimeIso: "PT20S",
    steps: [
      {
        name: "Upload Portrait Photo",
        text: "Select a front-facing photo from your phone or computer.",
      },
      {
        name: "Pick Official Country Size Preset",
        text: "Choose 2x2 inch (US/India), 35x45mm (UK/Schengen/Pakistan), or custom millimeter/pixel dimensions.",
      },
      {
        name: "Download Single Photo or Printable 4x6 Sheet",
        text: "Export a single portal-ready JPEG (with optional 20KB–50KB size limit) or a multi-photo 4×6 print sheet.",
      },
    ],
    faqs: [
      {
        question: "Are my passport or ID photos kept private?",
        answer:
          "Yes. Your portrait is cropped and rendered 100% inside your browser's local canvas memory and is never uploaded to any server.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.images,
  },
  "/tools/age-calculator": {
    howToTitle: "How to Calculate Exact Chronological Age in Years, Months, Days & Seconds",
    howToDescription:
      "Find your exact age in years, months, weeks, days, hours, minutes, and live ticking seconds from your date of birth.",
    totalTimeIso: "PT5S",
    steps: [
      {
        name: "Enter Date of Birth",
        text: "Select your birth date and optional birth time.",
      },
      {
        name: "Choose Target Comparison Date",
        text: "Leave as Today for live chronological age or pick a specific exam/job cutoff date.",
      },
      {
        name: "View Complete Breakdown & Next Birthday Countdown",
        text: "Inspect your exact age in years, months, days, total days lived, and a live countdown to your next birthday.",
      },
    ],
    faqs: [
      {
        question: "Does the age calculator account for leap years and varying month lengths?",
        answer:
          "Yes. It computes exact calendar intervals across 28, 29, 30, and 31-day months including all leap years.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.calculators,
  },
  "/tools/pdf-to-word": {
    howToTitle: "How to Convert PDF to Editable Word (.DOCX) & Reconstruct Tables Online",
    howToDescription:
      "Convert PDF documents containing complex financial tables, schedules, and multi-column layouts into 100% editable Microsoft Word (.docx) files using Artifex pdf2docx.",
    totalTimeIso: "PT10S",
    steps: [
      {
        name: "Upload PDF Document",
        text: "Drag and drop your PDF file or click 'Try Sample PDF with Tables' to load a multi-table financial report.",
      },
      {
        name: "Inspect & Edit Extracted Tables Live",
        text: "Review the tables detected by Artifex pdf2docx in the interactive spreadsheet tab, edit any cell inline, add rows or columns, or copy to Excel.",
      },
      {
        name: "Download Editable Word (.DOCX)",
        text: "Click 'Download Editable Word (.DOCX)' to save the native OpenXML Word file with intact table borders, headers, and paragraphs.",
      },
    ],
    faqs: [
      {
        question: "Are tables in the converted Word document truly editable?",
        answer:
          "Yes. Powered by Artifex pdf2docx, our converter reconstructs native Word (<w:tbl>) tables from PDF vector borders so every row, column, and cell can be edited in Microsoft Word, Google Docs, or LibreOffice.",
      },
      {
        question: "Can I edit PDF table cells right in the browser before downloading?",
        answer:
          "Yes. All extracted tables are displayed in an interactive inline table editor where you can modify cell values, add rows/columns, export CSVs, and save your edits directly into the final .docx file.",
      },
    ],
    diagramImage: CATEGORY_SEO_DIAGRAMS.pdf,
  },
};


