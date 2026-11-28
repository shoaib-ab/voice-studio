"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Download,
  ExternalLink,
  FolderHeart,
  Heart,
  Loader2,
  MessageCircle,
  Mic,
  Pause,
  Play,
  Plus,
  Search,
  Send,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Volume2,
  X,
  Scissors,
  Film,
} from "lucide-react";
import { useStudio } from "@/context/StudioContext";
import { NowPlayingDock } from "@/components/AppShell";
import { SuiteHeaderBlock } from "@/components/ui/suite-scroll-nav";
import { VOICE_SUITE_NAV_ITEMS } from "@/components/tools/voice-studio-embed";
import {
  computeDeterministicPeaks,
  formatDuration,
  synthesizeNeuralSpeech,
} from "@/utils/audioSynth";
import { isSystemVoiceTake } from "@/utils/voiceVault";
import { resolveMediaUrl } from "@/lib/api-base";

interface SamplePreset {
  id: string;
  label: string;
  cardTitle: string;
  badge: string;
  voiceId: string;
  voiceName: string;
  language: string;
  script: string;
  audioUrl: string;
  durationSec: number;
  gradientClass: string;
  orbClass: string;
}

const BABAR_SAMPLES: SamplePreset[] = [
  {
    id: "sample_en_interview",
    label: "Default Sample (English Interview)",
    cardTitle: "Default Sample",
    badge: "Sample 1 • Post-Match Interview",
    voiceId: "babar_azam_en",
    voiceName: "Babar Azam",
    language: "English",
    script:
      "We need to improve in batting department you know because middle order not performing good level and we are trying but pressure is there and fielding also we need to work hard because catches are important in matches and we will come back strong.",
    audioUrl: "/api/reference/babar-clean.wav",
    durationSec: 11.4,
    gradientClass: "from-[#f43f5e] via-[#ef4444] to-[#dc2626]",
    orbClass: "from-rose-300/80 via-red-400/60 to-red-700/80",
  },
  {
    id: "sample_ur_press",
    label: "Urdu Press Conference",
    cardTitle: "Urdu Reference Sample",
    badge: "Babar Azam • Urdu Press Conference",
    voiceId: "babar_azam_242",
    voiceName: "Babar Azam",
    language: "Urdu",
    script:
      "آپ کو اچھی پارٹنرشپ کرنی پڑتی ہے، اچھی پارٹنرشپ میں بولنگ کرنی پڑتی ہے، اس پارٹنرشپ کو جو ہے وہ لانگ لے کے جانا پڑتا ہے۔ انشاءاللہ لڑکے کم بیک کریں گے۔",
    audioUrl: "/api/reference/babar-clean.wav",
    durationSec: 6.6,
    gradientClass: "from-[#f59e0b] via-[#ea580c] to-[#d97706]",
    orbClass: "from-amber-200/80 via-orange-400/60 to-amber-700/80",
  },
  {
    id: "sample_en_greeting",
    label: "Season Greeting & Fan Message",
    cardTitle: "Fan Greeting Sample",
    badge: "Babar Azam • Fan Message & Ringtone",
    voiceId: "babar_azam_en",
    voiceName: "Babar Azam",
    language: "English",
    script:
      "Hello everyone, Babar Azam here. Definitely, I am truly excited for the upcoming season and thank you to all the fans for supporting Pakistan cricket.",
    audioUrl: "/api/reference/babar-clean.wav",
    durationSec: 9.6,
    gradientClass: "from-[#6366f1] via-[#7c3aed] to-[#4f46e5]",
    orbClass: "from-indigo-200/80 via-purple-400/60 to-indigo-800/80",
  },
];

const EXTRA_SAMPLES = [
  {
    id: "extra_meme_definitely",
    title: "Babar Azam Iconic 'Definitely' Interview Clip",
    language: "English",
    script:
      "Definitely, boys played really well today. Credit goes to the bowlers and we executed our plans in the middle overs.",
  },
  {
    id: "extra_urdu_responsibility",
    title: "Full 54.4s Original Reference Audio (Urdu Team Responsibility)",
    language: "Urdu",
    script:
      "دیکھیں میرے خیال سے رسپانسبلٹی پوری جو ہے وہ الیون اے سائیڈ کی ہوتی ہے، یہ نہیں کہ بولرز اگر کریں گے بیس آؤٹ تو بیٹسمینوں کا بھی رسپانسبلٹی ہے کہ وہ رنز کریں۔",
  },
  {
    id: "extra_hindi_commentary",
    title: "Hindi / Urdu Cricket Commentary & Cover Drive Analysis",
    language: "Hindi / Urdu",
    script:
      "Haan bilkul, jab aap cover drive khelte hain to head position aur balance sabse zyada zaroori hota hai. Practice mein hum isi par focus karte hain.",
  },
];

interface VoiceChipOption {
  id: string;
  label: string;
  sublabel: string;
  language: string;
  avatarBg: string;
  badgeText: string;
}

const VOICE_CHIP_OPTIONS: VoiceChipOption[] = [
  {
    id: "babar_azam_en",
    label: "Babar Azam (English)",
    sublabel: "Post-Match Interview • 24kHz Clone",
    language: "English",
    avatarBg: "from-emerald-600 to-teal-700",
    badgeText: "BA",
  },
  {
    id: "babar_azam_242",
    label: "Babar Azam (اردو Urdu)",
    sublabel: "Urdu Press Conference • 24kHz Clone",
    language: "Urdu",
    avatarBg: "from-sky-600 to-indigo-700",
    badgeText: "اردو",
  },
  {
    id: "babar_azam_s5",
    label: "Babar Azam (Bilingual)",
    sublabel: "Urdu + English Mix • 24kHz Clone",
    language: "Urdu",
    avatarBg: "from-violet-600 to-purple-700",
    badgeText: "56",
  },
  {
    id: "king_babar_s5",
    label: "King Babar (Captain Tone)",
    sublabel: "Energetic Captain & Ringtone",
    language: "Urdu",
    avatarBg: "from-amber-500 to-orange-600",
    badgeText: "KB",
  },
];

interface DiscoverVoiceItem {
  id: string;
  voiceProfileId: string;
  name: string;
  creator: string;
  flag: string;
  gender: string;
  age: string;
  sampleText: string;
  language: string;
  avatarGradient: string;
  initials: string;
}

const DISCOVER_MALE_VOICES: DiscoverVoiceItem[] = [
  {
    id: "disc_babar_captain_press",
    voiceProfileId: "babar_azam_en",
    name: "Babar Azam (Captain Press)",
    creator: "TheSwiftTools Studio",
    flag: "🇵🇰",
    gender: "Male",
    age: "Middle Aged",
    language: "English",
    sampleText: "Definitely, we need to build partnerships in the middle overs and back our strengths.",
    avatarGradient: "from-emerald-500 to-green-700",
    initials: "BA",
  },
  {
    id: "disc_babar_urdu_original",
    voiceProfileId: "babar_azam_242",
    name: "Babar Azam (Urdu Original)",
    creator: "PCB Studio Archive",
    flag: "🇵🇰",
    gender: "Male",
    age: "Middle Aged",
    language: "Urdu",
    sampleText: "آپ کو اچھی پارٹنرشپ کرنی پڑتی ہے، اچھی پارٹنرشپ میں بولنگ کرنی پڑتی ہے۔",
    avatarGradient: "from-teal-500 to-emerald-800",
    initials: "ب",
  },
  {
    id: "disc_stadium_announcer",
    voiceProfileId: "feat_narrator",
    name: "Super Stadium Announcer",
    creator: "Club Dub Studios",
    flag: "🇺🇸",
    gender: "Male",
    age: "Middle Aged",
    language: "English",
    sampleText: "Ladies and gentlemen, welcome to the grand finale under the floodlights!",
    avatarGradient: "from-amber-500 to-red-600",
    initials: "SA",
  },
  {
    id: "disc_cricket_commentator",
    voiceProfileId: "demo_clone",
    name: "Cricket Broadcast Commentator",
    creator: "Studio Sports Archive",
    flag: "🇬🇧",
    gender: "Male",
    age: "Middle Aged",
    language: "English",
    sampleText: "What a magnificent cover drive through extra cover for four runs!",
    avatarGradient: "from-blue-600 to-indigo-800",
    initials: "CB",
  },
  {
    id: "disc_doc_stadium_narrator",
    voiceProfileId: "feat_villain",
    name: "Documentary Stadium Narrator",
    creator: "History Voice Lab",
    flag: "🇺🇸",
    gender: "Male",
    age: "Middle Aged",
    language: "English",
    sampleText: "Across the quiet stadium, history was waiting to be rewritten.",
    avatarGradient: "from-stone-600 to-zinc-800",
    initials: "DS",
  },
  {
    id: "disc_south_asian_analyst",
    voiceProfileId: "babar_azam_en",
    name: "South Asian Cricket Analyst",
    creator: "Sports Desk AI",
    flag: "🇵🇰",
    gender: "Male",
    age: "Middle Aged",
    language: "English",
    sampleText: "That shot had timing, placement, and pure class written all over it.",
    avatarGradient: "from-cyan-500 to-blue-700",
    initials: "SC",
  },
];

const DISCOVER_CONVERSATIONAL_VOICES: DiscoverVoiceItem[] = [
  {
    id: "disc_babar_casual_vlog",
    voiceProfileId: "babar_azam_en",
    name: "Babar Azam (Casual Vlog)",
    creator: "TheSwiftTools Studio",
    flag: "🇵🇰",
    gender: "Male",
    age: "Middle Aged",
    language: "English",
    sampleText: "Guys, make sure you subscribe and drop your questions for the next Q&A session.",
    avatarGradient: "from-emerald-500 to-teal-700",
    initials: "BV",
  },
  {
    id: "disc_lahore_podcast_host",
    voiceProfileId: "babar_azam_242",
    name: "Lahore Podcast Host",
    creator: "UrduWave Official",
    flag: "🇵🇰",
    gender: "Male",
    age: "Middle Aged",
    language: "Urdu",
    sampleText: "السلام علیکم دوستو، آج کے شو میں ہم کرکٹ اور اے آئی وائس کلوننگ پر بات کریں گے۔",
    avatarGradient: "from-emerald-600 to-cyan-800",
    initials: "LP",
  },
  {
    id: "disc_karachi_street_cricket",
    voiceProfileId: "babar_azam_242",
    name: "Karachi Street Cricket",
    creator: "Cricket Reels Studio",
    flag: "🇵🇰",
    gender: "Male",
    age: "Young",
    language: "Urdu",
    sampleText: "بھائی آج کا میچ تو بالکل اخیر ہو گیا، بابر اعظم کی کور ڈرائیو کمال تھی!",
    avatarGradient: "from-green-600 to-emerald-900",
    initials: "KS",
  },
];

export interface FAQItem {
  question: string;
  answer: string;
}

export const BABAR_VOICE_FAQS: FAQItem[] = [
  {
    question: "How do I use Babar Azam voice generator?",
    answer:
      "Babar Azam's official 24kHz clean studio reference voice is already pre-loaded into this generator. Simply type or paste your English, Urdu, or Roman Urdu/Hindi script into the box at the top of this page and click the Generate & Play button. Your cloned Babar Azam audio renders on GPU in ~2.5 seconds and can be played or downloaded as MP3/WAV.",
  },
  {
    question: "Is Babar Azam AI voice free to use and download as MP3?",
    answer:
      "Yes! Our Babar Azam AI Voice Generator is 100% free to use online with no credit card required. You can generate unlimited text-to-speech clips, preview sample voiceovers, and download high-fidelity MP3 or 24kHz mono WAV audio files for ringtones, reels, YouTube shorts, and memes.",
  },
  {
    question: "Where do my saved voices and generated Babar Azam clips go?",
    answer:
      "Every Babar Azam audio clip you generate appears immediately in the 'Your Generated Babar Azam Voice Takes' section right below the generator card, and is also automatically synced to our Firebase Cloud Firestore database. Click 'Save to My Voices DB' or 'Open Saved Voices DB' anytime to access your saved voices across sessions.",
  },
  {
    question: "Can I generate Babar Azam voice in Urdu, Hindi, and English?",
    answer:
      "Yes. All presets on this page use Babar Azam's real 24kHz acoustic reference recording from his official press conference, supporting natural English post-match interviews, fluent Urdu (اردو), and Roman Urdu/Hindi scripts.",
  },
  {
    question: "How do I clone my own custom voice or upload another person's audio?",
    answer:
      "This page is dedicated exclusively to Babar Azam's pre-loaded voice so you can generate immediately without uploading files. To clone your own voice or upload any custom WAV/MP3 reference clip, click the floating 'Clone Custom Voice Studio' button or visit /tools/voice-cloning.",
  },
  {
    question: "What can I create with Babar Azam AI voice?",
    answer:
      "Creators use the Babar Azam AI voice generator for cricket commentary videos, funny post-match interview parodies ('Definitely'), custom Babar Azam ringtones, TikTok & Instagram Reels voiceovers, WhatsApp voice notes, podcast intros, and bilingual Urdu/English greetings.",
  },
];

export const POPULAR_SEARCH_KEYWORDS = [
  "babar voice cloning",
  "babar azam voice generator",
  "babar azam ai voice generator",
  "babar azam voice mp3",
  "free babar azam ai voice generator",
  "babar azam hifi tts text to speech",
  "babar azam voice changer",
  "babar azam interview ai voice",
  "babar azam ringtone download mp3",
  "babar azam ai voice cover",
  "fish audio babar azam alternative",
  "babar azam funny voice generator",
  "free ai voice generator hindi urdu",
  "pakistan cricket ai voice clone",
];

const VOICE_TOOL_TABS = [
  {
    id: "babar-azam-voice-generator",
    label: "Babar Azam AI Voice",
    href: "/tools/babar-azam-voice-generator",
  },
  {
    id: "voice-cloning",
    label: "Custom Voice Cloning Studio",
    href: "/tools/voice-cloning",
  },
  { id: "saved-voices", label: "Saved Voices DB", href: "/tools/saved-voices" },
  { id: "voice-design", label: "Voice Designer", href: "/tools/voice-design" },
  { id: "speech-to-text", label: "Audio to Text (ASR)", href: "/tools/speech-to-text" },
  { id: "video-dubbing", label: "Video Dubbing", href: "/tools/video-dubbing" },
  { id: "audiobook-studio", label: "Audiobook Creator", href: "/tools/audiobook-studio" },
  { id: "wav-to-mp3", label: "WAV to MP3 & Audio", href: "/tools/wav-to-mp3" },
];

export function BabarVoiceGeneratorShowcase() {
  const {
    profiles,
    takes,
    setSelectedVoiceId,
    setCloneScript,
    createSynthesisTake,
    toggleStarTake,
    deleteTake,
    canModifyTake,
    playAudio,
    togglePlayPause,
    isPlaying,
    nowPlaying,
    toggleStarProfile,
    notify,
    toastMessage,
  } = useStudio();

  const [script, setScript] = React.useState<string>(BABAR_SAMPLES[1].script);
  const [activeChipId, setActiveChipId] = React.useState<string>("babar_azam_242");
  const [activeSampleId, setActiveSampleId] = React.useState<string>("sample_ur_press");
  const [isGenerating, setIsGenerating] = React.useState<boolean>(false);
  const [loadingCardId, setLoadingCardId] = React.useState<string | null>(null);
  const [lastSynthesizedKey, setLastSynthesizedKey] = React.useState<string>("");
  const [heroPlaybackId, setHeroPlaybackId] = React.useState<string>("");
  const [showMoreSamples, setShowMoreSamples] = React.useState<boolean>(false);
  const [openFaqIndex, setOpenFaqIndex] = React.useState<number | null>(0);
  const [likeCount, setLikeCount] = React.useState<number>(59);
  const [liked, setLiked] = React.useState<boolean>(false);
  const [shareCount, setShareCount] = React.useState<number>(19);
  const [savedCount, setSavedCount] = React.useState<number>(23);
  const [savedToCollection, setSavedToCollection] = React.useState<boolean>(false);
  const [totalUses, setTotalUses] = React.useState<number>(16147);
  const [lastGeneratedAudioUrl, setLastGeneratedAudioUrl] = React.useState<string>(
    "/api/reference/babar-clean.wav"
  );
  const [shareModalOpen, setShareModalOpen] = React.useState<boolean>(false);
  const [shareTargetTitle, setShareTargetTitle] = React.useState<string>(
    "Babar Azam AI Voice Generator — Free Urdu & English Cloned Voice"
  );
  const [copiedShareUrl, setCopiedShareUrl] = React.useState<boolean>(false);

  const generatedTakesSectionRef = React.useRef<HTMLDivElement | null>(null);

  const currentHeroKey = `${activeChipId}|${script.trim()}`;
  const isHeroTrackLoaded =
    Boolean(nowPlaying) &&
    lastSynthesizedKey === currentHeroKey &&
    Boolean(heroPlaybackId) &&
    nowPlaying?.id === heroPlaybackId;
  const isHeroTrackPlaying = isHeroTrackLoaded && isPlaying;

  // Filter takes that belong to Babar Azam (excluding old preview-only clutter if any)
  const babarTakes = React.useMemo(() => {
    return takes.filter(
      (t) =>
        !t.title.endsWith("— Preview") &&
        (t.voiceName.toLowerCase().includes("babar") ||
          t.title.toLowerCase().includes("babar") ||
          t.voiceId.includes("babar"))
    );
  }, [takes]);

  const [babarTakeSearch, setBabarTakeSearch] = React.useState<string>("");
  const [babarTakeFilter, setBabarTakeFilter] = React.useState<"all" | "starred" | "Urdu" | "English">("all");
  const [babarTakePage, setBabarTakePage] = React.useState<number>(1);
  const babarTakesPerPage = 5;

  const filteredBabarTakes = React.useMemo(() => {
    const q = babarTakeSearch.trim().toLowerCase();
    return babarTakes.filter((t) => {
      if (babarTakeFilter === "starred" && !t.starred) return false;
      if (babarTakeFilter === "Urdu" && t.language !== "Urdu") return false;
      if (babarTakeFilter === "English" && t.language !== "English") return false;
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.text.toLowerCase().includes(q) ||
          t.language.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [babarTakes, babarTakeSearch, babarTakeFilter]);

  const totalBabarTakePages = Math.max(1, Math.ceil(filteredBabarTakes.length / babarTakesPerPage));
  const safeBabarTakePage = Math.min(babarTakePage, totalBabarTakePages);
  const paginatedBabarTakes = React.useMemo(() => {
    const start = (safeBabarTakePage - 1) * babarTakesPerPage;
    return filteredBabarTakes.slice(start, start + babarTakesPerPage);
  }, [filteredBabarTakes, safeBabarTakePage]);

  // Inject dynamic SEO title, meta tags, canonical, OpenGraph, and JSON-LD into document.head
  React.useEffect(() => {
    const seoTitle =
      "Babar Azam AI Voice Generator & Voice Cloning (Free MP3 Download) | TheSwiftTools";
    const seoDescription =
      "Generate realistic Babar Azam AI voice with pre-loaded 24kHz zero-shot voice cloning & text-to-speech (TTS) in Urdu, English & Hindi. Trusted by 16,147+ creators. Instant MP3 & WAV download.";
    const seoKeywords = POPULAR_SEARCH_KEYWORDS.join(", ");

    document.title = seoTitle;

    const upsertMeta = (attr: "name" | "property", key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    upsertMeta("name", "description", seoDescription);
    upsertMeta("name", "keywords", seoKeywords);
    upsertMeta("name", "robots", "index, follow, max-image-preview:large, max-snippet:-1");
    upsertMeta("property", "og:title", seoTitle);
    upsertMeta("property", "og:description", seoDescription);
    upsertMeta("property", "og:type", "website");
    upsertMeta("property", "og:site_name", "TheSwiftTools VoiceStudio");
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", seoTitle);
    upsertMeta("name", "twitter:description", seoDescription);
  }, []);

  const currentChip =
    VOICE_CHIP_OPTIONS.find((c) => c.id === activeChipId) || VOICE_CHIP_OPTIONS[0];

  const handleSelectChip = (chip: VoiceChipOption) => {
    setActiveChipId(chip.id);
    const mappedVoiceId =
      chip.id === "babar_azam_s5"
        ? "babar_azam_en"
        : chip.id === "king_babar_s5"
        ? "babar_azam_242"
        : chip.id;
    setSelectedVoiceId(mappedVoiceId);
    if (chip.language === "Urdu" && script === BABAR_SAMPLES[0].script) {
      setScript(BABAR_SAMPLES[1].script);
      setActiveSampleId("sample_ur_press");
    } else if (chip.language === "English" && script === BABAR_SAMPLES[1].script) {
      setScript(BABAR_SAMPLES[0].script);
      setActiveSampleId("sample_en_interview");
    }
  };

  const handleLoadSampleIntoEditor = (sample: SamplePreset) => {
    setActiveSampleId(sample.id);
    setScript(sample.script);
    setActiveChipId(sample.voiceId);
    setSelectedVoiceId(sample.voiceId);
    setCloneScript(sample.script);
  };

  const handleGenerateAndPlay = async (forceNew = false) => {
    if (!script.trim()) {
      notify("Please enter some text for Babar Azam to speak.");
      return;
    }

    if (!forceNew && isHeroTrackLoaded) {
      togglePlayPause();
      return;
    }

    setIsGenerating(true);
    try {
      const mappedVoiceId =
        activeChipId === "babar_azam_s5"
          ? "babar_azam_en"
          : activeChipId === "king_babar_s5"
          ? "babar_azam_242"
          : activeChipId;

      const isUrduText = /[\u0600-\u06FF]/.test(script);
      const language = isUrduText ? "Urdu" : currentChip.language;

      const take = await createSynthesisTake({
        title: `Babar Azam AI Voice — ${script.slice(0, 38)}${script.length > 38 ? "..." : ""}`,
        text: script.trim(),
        voiceId: mappedVoiceId,
        voiceName: "Babar Azam",
        kind: "clone",
        language,
        instruct: "Babar Azam conversational interview voice, male, middle-aged, natural pacing",
        speed: 1.0,
        steps: 16,
        guidance: 2.2,
        seed: 42,
        watermarked: false,
      });

      setHeroPlaybackId(`take-${take.id}`);
      setLastSynthesizedKey(currentHeroKey);
      setLastGeneratedAudioUrl(take.audioUrl);
      setTotalUses((u) => u + 1);
    } finally {
      setIsGenerating(false);
    }
  };

  // Plays sample cards WITHOUT polluting the user's Generated Audio Takes list!
  const handlePlaySampleCard = async (sample: SamplePreset) => {
    const samplePlaybackId = `sample-${sample.id}`;
    const sampleTitle = `${sample.voiceName} — ${sample.badge}`;
    if (nowPlaying?.id === samplePlaybackId) {
      togglePlayPause();
      return;
    }

    setScript(sample.script);
    setActiveSampleId(sample.id);
    setActiveChipId(sample.voiceId);
    setSelectedVoiceId(sample.voiceId);

    if (sample.id === "sample_ur_press") {
      setLastGeneratedAudioUrl("/api/reference/babar-clean.wav");
      playAudio({
        id: samplePlaybackId,
        title: sampleTitle,
        subtitle: `${sample.language} • Babar Azam 24kHz Clean Reference`,
        audioUrl: "/api/reference/babar-clean.wav",
        durationSec: sample.durationSec,
        peaks: computeDeterministicPeaks(sample.id, 48),
        autoPlay: true,
        forceRestart: true,
        text: sample.script,
        language: sample.language,
        profileName: sample.voiceName,
      });
      return;
    }

    setLoadingCardId(sample.id);
    try {
      const synth = await synthesizeNeuralSpeech({
        text: sample.script,
        language: sample.language,
        profileName: "Babar Azam",
        refAudioUrl: "/api/reference/babar-clean.wav",
        kind: "clone",
        steps: 16,
        guidance: 2.2,
        speed: 1.0,
      });
      setLastGeneratedAudioUrl(synth.audioUrl);
      playAudio({
        id: samplePlaybackId,
        title: sampleTitle,
        subtitle: `${sample.language} • ${synth.engineLabel || "Babar Azam Zero-Shot Clone"}`,
        audioUrl: synth.audioUrl,
        durationSec: synth.durationSec,
        peaks: synth.peaks,
        autoPlay: true,
        forceRestart: true,
        isBrowserFallback: !synth.isNeural,
        text: sample.script,
        language: sample.language,
        profileName: "Babar Azam",
      });
    } finally {
      setLoadingCardId(null);
    }
  };

  // Previews Discover cards via playAudio WITHOUT adding clutter to Generated Audio Takes!
  const handlePreviewDiscoverVoice = async (item: DiscoverVoiceItem) => {
    const discoverPlaybackId = `discover-${item.id}`;
    const previewTitle = `${item.name} (${item.language})`;
    if (nowPlaying?.id === discoverPlaybackId) {
      togglePlayPause();
      return;
    }
    setLoadingCardId(item.id);
    try {
      const isBabar = item.voiceProfileId.includes("babar") || item.id.includes("babar");
      const synth = await synthesizeNeuralSpeech({
        text: item.sampleText,
        language: item.language,
        profileName: item.name,
        refAudioUrl: isBabar ? "/api/reference/babar-clean.wav" : undefined,
        kind: isBabar ? "clone" : "design",
        instruct: `${item.gender}, ${item.age}, conversational`,
      });
      playAudio({
        id: discoverPlaybackId,
        title: previewTitle,
        subtitle: `${item.creator} • ${item.language}`,
        audioUrl: synth.audioUrl,
        durationSec: synth.durationSec,
        peaks: synth.peaks,
        autoPlay: true,
        forceRestart: true,
        isBrowserFallback: !synth.isNeural,
        text: item.sampleText,
        language: item.language,
        profileName: item.name,
      });
    } finally {
      setLoadingCardId(null);
    }
  };

  const handleDownloadAudio = (url: string, filename: string) => {
    const a = document.createElement("a");
    a.href = resolveMediaUrl(url);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    notify(`Downloading ${filename}`);
  };

  const openSocialShareModal = (title?: string) => {
    setShareTargetTitle(
      title ||
        `Listen to this Babar Azam AI Voice clip: "${script.slice(0, 70)}${
          script.length > 70 ? "..." : ""
        }"`
    );
    setCopiedShareUrl(false);
    setShareModalOpen(true);
  };

  const sharePageUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/tools/babar-azam-voice-generator`
      : "https://theswifttools.com/tools/babar-azam-voice-generator";

  const encodedUrl = encodeURIComponent(sharePageUrl);
  const encodedText = encodeURIComponent(
    `${shareTargetTitle} — Try the free Babar Azam AI Voice Generator:`
  );

  const socialPlatforms = [
    {
      name: "WhatsApp",
      color: "bg-emerald-600 hover:bg-emerald-500 text-white",
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      badge: "WA",
    },
    {
      name: "X (Twitter)",
      color: "bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white",
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      badge: "𝕏",
    },
    {
      name: "Facebook",
      color: "bg-blue-600 hover:bg-blue-500 text-white",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
      badge: "FB",
    },
    {
      name: "Telegram",
      color: "bg-sky-500 hover:bg-sky-400 text-white",
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      badge: "TG",
    },
    {
      name: "Reddit",
      color: "bg-orange-600 hover:bg-orange-500 text-white",
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedText}`,
      badge: "RD",
    },
    {
      name: "LinkedIn",
      color: "bg-blue-700 hover:bg-blue-600 text-white",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      badge: "IN",
    },
  ];

  const isOriginalRefPlaying =
    isPlaying && nowPlaying?.id === "hero-babar-original-ref";

  return (
    <div className="page-shell flex-1 pb-24">
      {/* Top Breadcrumb + Cloud DB Indicator + Voice Tools Bar */}
      {/* Unified Voice & Audio AI Studio Navigation Bar & Centered Hero Header */}
      <SuiteHeaderBlock
        ariaLabel="Voice & Audio Studio Tools Navigation"
        items={VOICE_SUITE_NAV_ITEMS}
        activeId="babar-azam-voice-generator"
        extraLinks={[
          { label: "Trim Video", href: "/tools/trim-video", icon: Scissors, tone: "amber" },
          { label: "Video to GIF", href: "/tools/video-to-gif", icon: Film, tone: "red" },
        ]}
        suiteLabel="Voice & Audio AI Studio"
        engineLabel="Real 24kHz Acoustic Reference Pre-Loaded"
        title="Babar Azam AI Voice Generator"
        subtitle={`Generate realistic Babar Azam voice trusted by ${totalUses.toLocaleString()}+ creators. Babar Azam's authentic 24kHz press conference voice reference is pre-loaded — just type your Urdu, English, or Hindi script below and click Play.`}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 left-4 sm:left-6 z-50 px-4 py-3 rounded-xl bg-zinc-900 text-white border border-indigo-500/40 shadow-xl text-sm font-bold flex items-center gap-2 max-w-[calc(100vw-2rem)]">
          <Sparkles className="h-4 w-4 text-indigo-400 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {/* Floating Action Button to Separate Custom Voice Cloning Studio */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2 max-w-[calc(100vw-2rem)]">
        <Link
          href="/tools/voice-cloning"
          className="group inline-flex items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-3 sm:py-3.5 rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-600 hover:from-indigo-500 hover:to-rose-500 text-white font-extrabold text-xs sm:text-sm shadow-[0_12px_35px_-5px_rgba(99,102,241,0.55)] ring-2 ring-white/20 transition-all hover:scale-[1.03]"
        >
          <Mic className="h-4 w-4 animate-pulse shrink-0" />
          <span className="truncate">Clone Your Own Voice (Full Studio)</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 shrink-0" />
        </Link>
      </div>

      {/* Social Media Share Modal */}
      {shareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          onClick={() => setShareModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="share-modal-title"
                  className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50"
                >
                  Share Babar Azam AI Voice
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Share this voice generator or your generated audio clip across social media
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                aria-label="Close share modal"
                className="p-1.5 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 p-3 text-xs text-zinc-700 dark:text-zinc-300 line-clamp-2">
              {shareTargetTitle}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {socialPlatforms.map((platform) => (
                <a
                  key={platform.name}
                  href={platform.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    setShareCount((c) => c + 1);
                    notify(`Sharing to ${platform.name}`);
                  }}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-2xs ${platform.color}`}
                >
                  <span className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center text-[11px] font-extrabold">
                    {platform.badge}
                  </span>
                  <span>{platform.name}</span>
                </a>
              ))}
            </div>

            <div className="space-y-2 pt-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Direct Link
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={sharePageUrl}
                  className="flex-1 h-9 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 text-xs text-zinc-700 dark:text-zinc-300 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator !== "undefined" && navigator.clipboard) {
                      navigator.clipboard.writeText(sharePageUrl);
                      setCopiedShareUrl(true);
                      setShareCount((c) => c + 1);
                      notify("Link copied to clipboard!");
                    }
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold cursor-pointer"
                >
                  {copiedShareUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() =>
                  handleDownloadAudio(
                    lastGeneratedAudioUrl,
                    `babar-azam-ai-voice-${Date.now()}.wav`
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Audio File to Share on Reels / TikTok</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          1. BABAR AZAM AI VOICE GENERATOR CARD
         ═══════════════════════════════════════════════════════════════════════ */}
      <section aria-label="Babar Azam AI Voice Generator Playground" className="space-y-8">
        {/* Wider Centerpiece Interactive Playground Card */}
        <div className="w-full rounded-[28px] p-1.5 sm:p-2 bg-gradient-to-b from-zinc-200/80 via-indigo-200/50 to-purple-300/60 dark:from-zinc-800 dark:via-indigo-950/50 dark:to-purple-950/60 shadow-[0_24px_70px_-15px_rgba(99,102,241,0.22)]">
          <div className="rounded-[22px] bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 overflow-hidden">
            {/* Profile Header Bar */}
            <div className="p-5 sm:p-7 pb-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                {/* Avatar */}
                <div className="relative shrink-0">
                  <div className="h-14 w-14 rounded-full bg-gradient-to-br from-emerald-600 via-teal-600 to-green-800 flex items-center justify-center text-white font-extrabold text-xl shadow-md ring-2 ring-emerald-500/30">
                    BA
                  </div>
                  <span
                    title="Verified Zero-Shot Voice Clone Model"
                    className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-full bg-emerald-500 border-2 border-white dark:border-zinc-900 flex items-center justify-center text-[10px] text-white font-bold"
                  >
                    ✓
                  </span>
                </div>

                {/* Title & Metrics */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-zinc-950 dark:text-zinc-50">
                      Babar Azam
                    </h2>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800">
                      ★ 4.9 (29)
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      Real 24kHz Reference Integrated
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Babar Azam Official Voice Reference (6.6s Denoised 24kHz Prompt + 54.4s Original Interview)
                  </p>

                  {/* Metrics + Tags row */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>
                      <strong className="font-bold text-zinc-900 dark:text-zinc-100">
                        {totalUses.toLocaleString()}
                      </strong>{" "}
                      Total Uses
                    </span>
                    <span>•</span>
                    <span>
                      <strong className="font-bold text-zinc-900 dark:text-zinc-100">
                        {likeCount}
                      </strong>{" "}
                      Likes
                    </span>
                    <span>•</span>
                    <span>
                      <strong className="font-bold text-zinc-900 dark:text-zinc-100">
                        {shareCount}
                      </strong>{" "}
                      Shares
                    </span>
                    <span>•</span>
                    <span>
                      <strong className="font-bold text-zinc-900 dark:text-zinc-100">
                        {savedCount}
                      </strong>{" "}
                      Saved in DB
                    </span>

                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-semibold text-[11px]">
                      Urdu (اردو)
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-semibold text-[11px]">
                      English
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 font-semibold text-[11px]">
                      Male • Captain
                    </span>
                  </div>
                </div>
              </div>

              {/* Pre-Loaded Original Babar Azam Reference Preview + Custom Clone Link */}
              <div className="flex flex-wrap items-center gap-2 self-start">
                <button
                  type="button"
                  onClick={() =>
                    playAudio({
                      id: "hero-babar-original-ref",
                      title: "Babar Azam (Original 24kHz Studio Reference)",
                      subtitle: "Pre-loaded Authentic Reference Voice • 6.6s Clean Slice",
                      audioUrl: "/api/reference/babar-clean.wav",
                      durationSec: 6.6,
                      peaks: [0.35, 0.65, 0.85, 0.6, 0.9, 0.7, 0.5, 0.8, 0.6, 0.4],
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 text-xs font-bold text-emerald-800 dark:text-emerald-300 transition-colors cursor-pointer"
                >
                  {isOriginalRefPlaying ? (
                    <Pause className="h-3.5 w-3.5 fill-current text-emerald-600" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current text-emerald-600" />
                  )}
                  <span>
                    {isOriginalRefPlaying
                      ? "Pause Original Reference"
                      : "Hear Original Babar Reference"}
                  </span>
                </button>

                <Link
                  href="/tools/voice-cloning"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-100 transition-colors shadow-2xs"
                >
                  <Mic className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Clone Another Voice</span>
                </Link>
              </div>
            </div>

            {/* Editable Script Area */}
            <div className="px-5 sm:px-7 pb-4">
              <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 p-4 sm:p-5 space-y-3.5">
                {/* Sample Preset Selector Pills */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Quick Scripts:
                    </span>
                    {BABAR_SAMPLES.map((sample, idx) => {
                      const isSelected = activeSampleId === sample.id;
                      return (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => handleLoadSampleIntoEditor(sample)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all border cursor-pointer ${
                            isSelected
                              ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700 shadow-2xs"
                              : "bg-transparent text-zinc-600 dark:text-zinc-400 border-transparent hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60"
                          }`}
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>{idx === 0 ? "English Interview" : sample.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Textarea */}
                <textarea
                  value={script}
                  onChange={(e) => setScript(e.target.value.slice(0, 500))}
                  rows={4}
                  dir={/[\u0600-\u06FF]/.test(script) ? "auto" : undefined}
                  aria-label="Text to synthesize in Babar Azam voice"
                  placeholder="Type or paste any Urdu (اردو), English, or Roman Urdu text for Babar Azam to speak..."
                  className="w-full bg-transparent text-zinc-900 dark:text-zinc-100 text-sm sm:text-base leading-relaxed resize-none focus:outline-none font-normal"
                />

                {/* Babar Azam Voice Style Strip */}
                <div className="pt-2.5 border-t border-zinc-200/60 dark:border-zinc-800/80 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  <span className="text-[11px] font-bold text-zinc-400 shrink-0 mr-1">
                    Babar Voice Mode:
                  </span>
                  {VOICE_CHIP_OPTIONS.map((chip) => {
                    const active = chip.id === activeChipId;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => handleSelectChip(chip)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 border transition-all cursor-pointer ${
                          active
                            ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white shadow-xs"
                            : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200/90 dark:border-zinc-800 hover:border-zinc-300"
                        }`}
                      >
                        <span
                          className={`h-4 w-4 rounded-full bg-gradient-to-br ${chip.avatarBg} text-white text-[9px] font-bold flex items-center justify-center`}
                        >
                          {chip.badgeText}
                        </span>
                        <span>{chip.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Controls Bar — Clear, Unambiguous Actions for New Users */}
            <div className="px-5 sm:px-7 pb-5 flex flex-wrap items-center justify-between gap-3">
              {/* Left Action Pills: Save to My Voices DB + View DB Link + Like + Share Modal + Download */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSavedToCollection((prev) => !prev);
                    setSavedCount((c) => (savedToCollection ? c - 1 : c + 1));
                    toggleStarProfile("babar_azam_en");
                    notify(
                      savedToCollection
                        ? "Removed Babar Azam from your Saved Voices DB"
                        : "Saved Babar Azam voice to your Saved Voices DB (/tools/saved-voices)"
                    );
                  }}
                  title="Bookmark Babar Azam in your permanent Cloud Saved Voices Database"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    savedToCollection
                      ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  {savedToCollection ? (
                    <BookmarkCheck className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {savedToCollection ? "Saved in My Voices DB" : "Save to My Voices DB"}
                  </span>
                </button>

                <Link
                  href="/tools/saved-voices"
                  title="Open your Saved Voices & Generated Audio Database"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/60 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <FolderHeart className="h-3.5 w-3.5" />
                  <span>Open Saved DB ({profiles.length})</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setLiked((prev) => !prev);
                    setLikeCount((c) => (liked ? c - 1 : c + 1));
                    notify(liked ? "Removed like" : "Liked Babar Azam AI Voice!");
                  }}
                  title="Like Babar Azam Voice Model"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    liked
                      ? "border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-400"
                      : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
                  <span>
                    {liked ? "Liked" : "Like"} ({likeCount})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => openSocialShareModal()}
                  title="Share on WhatsApp, X, Facebook, Telegram, Reddit, LinkedIn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleDownloadAudio(
                      lastGeneratedAudioUrl,
                      `babar-azam-ai-voice-${Date.now()}.wav`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download MP3 / WAV</span>
                </button>
              </div>

              {/* Right Character Counter + Generate & Play/Pause Buttons */}
              <div className="flex items-center gap-2.5 ml-auto">
                <span className="text-xs font-medium text-zinc-400 dark:text-zinc-500 tabular-nums">
                  {script.length}/500
                </span>

                {isHeroTrackLoaded && (
                  <button
                    type="button"
                    onClick={() => handleGenerateAndPlay(true)}
                    disabled={isGenerating}
                    className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    Regenerate Clone
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleGenerateAndPlay(false)}
                  disabled={isGenerating}
                  aria-label={
                    isHeroTrackPlaying
                      ? "Pause Babar Azam AI voice"
                      : "Generate and play Babar Azam AI voice"
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-900 hover:bg-indigo-600 dark:bg-white dark:hover:bg-indigo-400 text-white dark:text-zinc-950 text-xs sm:text-sm font-extrabold shadow-md transition-all cursor-pointer disabled:opacity-60"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Cloning Babar Voice (~2.5s)…</span>
                    </>
                  ) : isHeroTrackPlaying ? (
                    <>
                      <Pause className="h-4 w-4 fill-current" />
                      <span>Pause Audio</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      <span>{isHeroTrackLoaded ? "Play Audio" : "Generate Babar Voice"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Subtle Model Attribution Footer */}
            <div className="py-2.5 px-6 bg-gradient-to-r from-indigo-50/80 via-purple-50/80 to-indigo-50/80 dark:from-indigo-950/40 dark:via-purple-950/40 dark:to-indigo-950/40 border-t border-zinc-200/60 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
              <span>
                Powered by k2-fsa/OmniVoice Zero-Shot GPU Engine • Pre-loaded 24kHz Clean Babar Azam
                Reference
              </span>
              <Link
                href="/tools/voice-cloning"
                className="text-indigo-600 dark:text-indigo-400 hover:underline font-bold"
              >
                Want to upload your own reference audio? Open Custom Voice Cloning Studio →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Global Now Playing Audio Bar when active */}
      <div className="w-full rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <NowPlayingDock />
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          2. YOUR GENERATED BABAR AZAM AUDIO TAKES (With Working Play / Pause Toggle!)
         ═══════════════════════════════════════════════════════════════════════ */}
      <section
        ref={generatedTakesSectionRef}
        aria-labelledby="babar-takes-heading"
        className="w-full rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 sm:p-6 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Volume2 className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="babar-takes-heading"
                className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-zinc-100"
              >
                Generated Babar Azam Audio Takes ({filteredBabarTakes.length} of {babarTakes.length})
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                All clips you generate above are automatically saved here and synced to Firebase Cloud DB
              </p>
            </div>
          </div>
          <Link
            href="/tools/saved-voices"
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            View All Saved Voices &amp; Takes →
          </Link>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="text"
              value={babarTakeSearch}
              onChange={(e) => {
                setBabarTakeSearch(e.target.value);
                setBabarTakePage(1);
              }}
              placeholder="Search generated Babar Azam clips by script or title…"
              aria-label="Search Babar Azam audio takes"
              className="h-8 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-8 pr-7 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
            {babarTakeSearch && (
              <button
                type="button"
                onClick={() => {
                  setBabarTakeSearch("");
                  setBabarTakePage(1);
                }}
                className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-900 p-1">
            {(
              [
                ["all", `All (${babarTakes.length})`],
                ["starred", `★ Starred`],
                ["Urdu", "Urdu (اردو)"],
                ["English", "English"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setBabarTakeFilter(id);
                  setBabarTakePage(1);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  babarTakeFilter === id
                    ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {paginatedBabarTakes.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40 p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No matching Babar Azam clips found. Try clearing your search or filter.
          </div>
        ) : (
          <div className="space-y-2.5">
            {paginatedBabarTakes.map((take) => {
              const takePlaybackId = `take-${take.id}`;
              const isTakePlaying = isPlaying && nowPlaying?.id === takePlaybackId;
              return (
                <div
                  key={take.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 transition-all ${
                    isTakePlaying
                      ? "border-emerald-500/60 bg-emerald-50/50 dark:bg-emerald-950/30 shadow-xs"
                      : "border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-950/50 hover:border-zinc-300 dark:hover:border-zinc-700"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <button
                      type="button"
                      aria-label={isTakePlaying ? `Pause ${take.title}` : `Play ${take.title}`}
                      onClick={() =>
                        playAudio({
                          id: takePlaybackId,
                          title: take.title,
                          subtitle: `${take.voiceName} · ${take.language}`,
                          audioUrl: take.audioUrl,
                          durationSec: take.durationSec,
                          peaks: take.peaks,
                        })
                      }
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all cursor-pointer ${
                        isTakePlaying
                          ? "bg-emerald-600 text-white shadow-md scale-105"
                          : "bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white"
                      }`}
                    >
                      {isTakePlaying ? (
                        <Pause className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="h-4 w-4 fill-current ml-0.5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                          {take.title}
                        </span>
                        {isTakePlaying && (
                          <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                            · Playing Now
                          </span>
                        )}
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                          · {take.voiceName} · {take.language} ·{" "}
                          {isSystemVoiceTake(take.id)
                            ? "🔒 Built-in · Protected"
                            : canModifyTake(take)
                            ? "🔒 My Vault"
                            : "🌐 Shared · Read-Only"}
                        </span>
                      </div>
                      <p
                        dir={/[\u0600-\u06FF]/.test(take.text) ? "auto" : undefined}
                        className="mt-1 line-clamp-1 text-xs text-zinc-600 dark:text-zinc-400"
                      >
                        {take.text}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      {formatDuration(take.durationSec)}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleStarTake(take.id)}
                      aria-label="Star take"
                      className={`rounded-lg p-1.5 cursor-pointer ${
                        take.starred
                          ? "text-amber-400"
                          : "text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                      }`}
                    >
                      <Star className={`h-4 w-4 ${take.starred ? "fill-current" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openSocialShareModal(`${take.title}: "${take.text}"`)}
                      title="Share this generated clip"
                      className="rounded-lg p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                    <a
                      href={take.audioUrl}
                      download={`${take.title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.wav`}
                      className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-200 hover:border-emerald-500"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>WAV</span>
                    </a>
                    {canModifyTake(take) && (
                      <button
                        type="button"
                        onClick={() => deleteTake(take.id)}
                        aria-label="Delete take"
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {totalBabarTakePages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 dark:border-zinc-800 pt-3 text-xs">
            <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
              Showing {(safeBabarTakePage - 1) * babarTakesPerPage + 1}–
              {Math.min(safeBabarTakePage * babarTakesPerPage, filteredBabarTakes.length)} of{" "}
              {filteredBabarTakes.length} clips
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safeBabarTakePage <= 1}
                onClick={() => setBabarTakePage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </button>
              {Array.from({ length: totalBabarTakePages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setBabarTakePage(page)}
                  className={`h-8 min-w-8 rounded-lg px-2 text-xs font-bold tabular-nums cursor-pointer ${
                    safeBabarTakePage === page
                      ? "bg-emerald-600 text-white"
                      : "border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                disabled={safeBabarTakePage >= totalBabarTakePages}
                onClick={() => setBabarTakePage((p) => Math.min(totalBabarTakePages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          3. SAMPLES - BABAR AZAM (3 Vibrant Gradient Cards)
         ═══════════════════════════════════════════════════════════════════════ */}
      <section aria-labelledby="samples-heading" className="space-y-6 pt-2">
        <div className="space-y-1">
          <h2
            id="samples-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
          >
            Samples - Babar Azam
          </h2>
          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400">
            Listen to sample generations showcasing Babar Azam&apos;s Urdu and English voice quality
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {BABAR_SAMPLES.map((sample) => {
            const isPlayingThis = isPlaying && nowPlaying?.id === `sample-${sample.id}`;
            const isLoadingThis = loadingCardId === sample.id;
            return (
              <div
                key={sample.id}
                className={`relative rounded-3xl bg-gradient-to-br ${sample.gradientClass} text-white p-6 min-h-[320px] flex flex-col justify-between shadow-lg overflow-hidden group transition-transform hover:-translate-y-0.5`}
              >
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="text-lg font-extrabold tracking-tight">
                    {sample.cardTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadAudio(sample.audioUrl, `babar-azam-${sample.id}.wav`)
                    }
                    title="Download Sample Audio"
                    className="h-8 w-8 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-xs flex items-center justify-center text-white transition-colors cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>

                <div className="relative my-auto flex items-center justify-center py-6">
                  <div
                    className={`h-32 w-32 rounded-full bg-gradient-to-br ${sample.orbClass} blur-[1px] shadow-2xl transition-transform duration-500 ${
                      isPlayingThis ? "scale-110 animate-pulse" : "group-hover:scale-105"
                    }`}
                  />
                </div>

                <div className="relative z-10 flex items-end justify-between gap-3 pt-2">
                  <div className="space-y-1 min-w-0">
                    <div className="inline-flex items-center gap-1 text-xs font-bold text-white/95">
                      <span>{sample.badge}</span>
                    </div>
                    <p
                      dir={sample.language === "Urdu" ? "rtl" : "ltr"}
                      className="text-xs text-white/85 line-clamp-2 leading-relaxed"
                    >
                      {sample.script}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePlaySampleCard(sample)}
                    disabled={isLoadingThis}
                    aria-label={isPlayingThis ? `Pause ${sample.badge}` : `Play ${sample.badge}`}
                    className="h-11 w-11 shrink-0 rounded-full bg-white/25 hover:bg-white/35 backdrop-blur-md flex items-center justify-center text-white shadow-md transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isLoadingThis ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : isPlayingThis ? (
                      <Pause className="h-5 w-5 fill-current" />
                    ) : (
                      <Play className="h-5 w-5 fill-current ml-0.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Explore More Samples Button + Expandable Drawer */}
        <div className="flex flex-col items-center pt-2 space-y-4">
          <button
            type="button"
            onClick={() => setShowMoreSamples((prev) => !prev)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-extrabold tracking-wider uppercase shadow-sm transition-colors cursor-pointer"
          >
            <span>{showMoreSamples ? "HIDE EXTRA SAMPLES" : "EXPLORE MORE SAMPLES"}</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${showMoreSamples ? "rotate-180" : ""}`}
            />
          </button>

          {showMoreSamples && (
            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {EXTRA_SAMPLES.map((extra) => {
                const extraPlaybackId = `extra-${extra.id}`;
                const isPlayingExtra = isPlaying && nowPlaying?.id === extraPlaybackId;
                const isLoadingExtra = loadingCardId === extra.id;
                return (
                  <div
                    key={extra.id}
                    className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-col justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-1.5">
                      <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
                        {extra.language}
                      </span>
                      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {extra.title}
                      </h3>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {extra.script}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => {
                          setScript(extra.script);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                          notify("Loaded script into Babar Azam generator");
                        }}
                        className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Load in Generator
                      </button>
                      <button
                        type="button"
                        disabled={isLoadingExtra}
                        onClick={async () => {
                          if (nowPlaying?.id === extraPlaybackId) {
                            togglePlayPause();
                            return;
                          }
                          setLoadingCardId(extra.id);
                          try {
                            const synth = await synthesizeNeuralSpeech({
                              text: extra.script,
                              language: extra.language === "Urdu" ? "Urdu" : "English",
                              profileName: "Babar Azam",
                              refAudioUrl: "/api/reference/babar-clean.wav",
                              kind: "clone",
                            });
                            playAudio({
                              id: extraPlaybackId,
                              title: extra.title,
                              subtitle: `Babar Azam • ${extra.language}`,
                              audioUrl: synth.audioUrl,
                              durationSec: synth.durationSec,
                              peaks: synth.peaks,
                              autoPlay: true,
                              forceRestart: true,
                              text: extra.script,
                            });
                          } finally {
                            setLoadingCardId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {isLoadingExtra ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : isPlayingExtra ? (
                          <Pause className="h-3 w-3 fill-current" />
                        ) : (
                          <Play className="h-3 w-3 fill-current" />
                        )}
                        <span>{isPlayingExtra ? "Pause" : "Preview"}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          4. DISCOVER MORE MALE, MIDDLE AGED, CONVERSATIONAL VOICES
         ═══════════════════════════════════════════════════════════════════════ */}
      <section aria-labelledby="discover-voices-heading" className="space-y-8 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="discover-voices-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
          >
            Discover More Male &amp; Sports Commentary Voices
          </h2>
          <Link
            href="/tools/voice-cloning"
            className="text-xs sm:text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Open Full Voice Cloning Studio →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...DISCOVER_MALE_VOICES, ...DISCOVER_CONVERSATIONAL_VOICES].map((voice) => {
            const discoverPlaybackId = `discover-${voice.id}`;
            const isPlayingCard = isPlaying && nowPlaying?.id === discoverPlaybackId;
            const isLoadingCard = loadingCardId === voice.id;
            return (
              <button
                key={voice.id}
                type="button"
                onClick={() => handlePreviewDiscoverVoice(voice)}
                className={`flex items-center gap-3.5 p-3.5 rounded-2xl border transition-all text-left group cursor-pointer ${
                  isPlayingCard
                    ? "border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30"
                    : "border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 hover:border-indigo-400 dark:hover:border-indigo-600"
                }`}
              >
                <div
                  className={`h-12 w-12 shrink-0 rounded-full bg-gradient-to-br ${voice.avatarGradient} text-white font-bold text-sm flex items-center justify-center shadow-xs`}
                >
                  {voice.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                      {voice.name}
                    </p>
                    {isLoadingCard ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500 shrink-0" />
                    ) : isPlayingCard ? (
                      <Pause className="h-3.5 w-3.5 fill-current text-indigo-600 shrink-0" />
                    ) : (
                      <Play className="h-3.5 w-3.5 text-zinc-400 group-hover:text-indigo-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {voice.creator}
                  </p>
                  <div className="flex items-center gap-1.5 pt-1 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                    <span>{voice.flag}</span>
                    <span>{voice.gender}</span>
                    <span>•</span>
                    <span>{voice.language}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          5. HOW TO USE BABAR AZAM VOICE GENERATOR + DEDICATED STUDIO CTA
         ═══════════════════════════════════════════════════════════════════════ */}
      <section aria-labelledby="how-to-use-heading" className="space-y-10 pt-4">
        <div className="text-center space-y-2">
          <h2
            id="how-to-use-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
          >
            How to Use Babar Azam Voice Generator
          </h2>
          <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400">
            Create realistic Babar Azam voiceovers in 3 simple steps
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 space-y-4 shadow-xs flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100">
                  01
                </span>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Enter Your Script
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Type or paste any text you want Babar Azam to speak in Urdu (اردو), English, or
                Roman Urdu/Hindi. Babar Azam&apos;s real 24kHz voice reference is already loaded.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline text-left pt-2 cursor-pointer"
            >
              Try the generator above →
            </button>
          </div>

          <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 space-y-4 shadow-xs flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100">
                  02
                </span>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Generate Cloned Audio (~2.5s)
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Click &lsquo;Generate Babar Voice&rsquo; to clone Babar Azam&apos;s authentic
                cricket captain cadence on GPU in ~2.5 seconds.
              </p>
            </div>
            <p className="text-xs font-medium text-zinc-400 dark:text-zinc-500 pt-2">
              {totalUses.toLocaleString()}+ creators have used this voice
            </p>
          </div>

          <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 space-y-4 shadow-xs flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100">
                  03
                </span>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Download, Share, or Clone Custom Voice
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Download your clip in WAV/MP3, share directly to WhatsApp/X/Facebook, or open our
                separate Custom Voice Cloning Studio to clone your own voice.
              </p>
            </div>
            <Link
              href="/tools/voice-cloning"
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline text-left pt-2"
            >
              Open Custom Voice Cloning Studio →
            </Link>
          </div>
        </div>

        {/* Dedicated CTA Banner to Separate Custom Voice Cloning Studio & Saved DB */}
        <div className="rounded-3xl bg-gradient-to-r from-sky-100/80 via-indigo-50/90 to-purple-100/80 dark:from-sky-950/40 dark:via-indigo-950/50 dark:to-purple-950/40 border border-indigo-200/60 dark:border-indigo-900/60 p-8 sm:p-12 text-center space-y-6">
          <div className="space-y-2 max-w-2xl mx-auto">
            <h3 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
              Want to clone your own voice or upload custom audio?
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              Use our dedicated AI Voice Cloning Studio to upload any 5–15s WAV/MP3 clip or record
              from your microphone across 646 languages.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/tools/voice-cloning"
              className="px-6 py-3 rounded-full bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-extrabold uppercase tracking-wider shadow-sm transition-colors"
            >
              OPEN CUSTOM VOICE CLONING STUDIO
            </Link>
            <Link
              href="/tools/saved-voices"
              className="px-6 py-3 rounded-full bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 text-xs font-extrabold uppercase tracking-wider transition-colors"
            >
              VIEW SAVED VOICES DB ({profiles.length})
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          6. FREQUENTLY ASKED QUESTIONS ABOUT BABAR AZAM
         ═══════════════════════════════════════════════════════════════════════ */}
      <section aria-labelledby="faq-heading" className="w-full space-y-8 pt-4">
        <h2
          id="faq-heading"
          className="text-2xl sm:text-3xl font-bold tracking-tight text-center text-zinc-950 dark:text-zinc-50"
        >
          Frequently Asked Questions about Babar Azam AI Voice
        </h2>

        <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border-t border-b border-zinc-200 dark:border-zinc-800">
          {BABAR_VOICE_FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={faq.question} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 py-2 text-left text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                      isOpen ? "rotate-180 text-indigo-600" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pt-2 pb-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════
          7. SEO KEYWORD CLOUD & RELATED SEARCHES
         ═══════════════════════════════════════════════════════════════════════ */}
      <section
        aria-labelledby="seo-keywords-heading"
        className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-6 sm:p-8 space-y-6"
      >
        <div className="space-y-2">
          <h2
            id="seo-keywords-heading"
            className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100"
          >
            About Babar Azam AI Voice Generator, HiFi TTS &amp; MP3 Soundboard
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Whether you are looking for a{" "}
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
              free Babar Azam AI voice generator
            </strong>
            ,{" "}
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
              Babar voice cloning
            </strong>
            , or a{" "}
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
              Babar Azam voice MP3 download
            </strong>{" "}
            for cricket commentary, post-match interview memes, TikTok reels, and custom ringtones,
            TheSwiftTools VoiceStudio provides instant zero-shot GPU synthesis backed by Babar
            Azam&apos;s pre-loaded 24kHz mono acoustic reference slice and persistent Firebase Cloud
            Firestore storage.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            People Also Search For
          </h3>
          <div className="flex flex-wrap gap-2">
            {POPULAR_SEARCH_KEYWORDS.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors cursor-pointer"
              >
                {kw}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
