"use client";

import * as React from "react";
import Link from "next/link";
import {
  Scissors,
  Music,
  Volume2,
  VolumeX,
  Sliders,
  Gauge,
  Upload,
  Play,
  Pause,
  Download,
  RefreshCw,
  Sparkles,
  Mic,
  Square,
  Check,
  Film,
  ArrowRight,
  Wand2,
  Clock,
  FileAudio,
  FileVideo,
  HelpCircle,
  ChevronDown,
  Repeat,
  Minimize2,
  Crop,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Rewind,
} from "lucide-react";
import { useStudio } from "@/context/StudioContext";
import { SuiteHeaderBlock, SuiteNavItem } from "@/components/ui/suite-scroll-nav";
import { buildApiUrl, resolveMediaUrl } from "@/lib/api-base";

export type VideoToolMode =
  | "trim-video"
  | "extract-audio-from-video"
  | "add-audio-to-video"
  | "video-filters"
  | "mute-video"
  | "video-speed-changer"
  | "compress-video"
  | "crop-video"
  | "rotate-video"
  | "reverse-video";

export interface VideoToolConfig {
  mode: VideoToolMode;
  slug: string;
  shortLabel: string;
  h1: string;
  subtitle: string;
  seoTitle: string;
  seoDescription: string;
  howToSteps: Array<{ title: string; text: string }>;
  faqs: Array<{ question: string; answer: string }>;
}

export const VIDEO_SUITE_TOOLS: Record<VideoToolMode, VideoToolConfig> = {
  "trim-video": {
    mode: "trim-video",
    slug: "/tools/trim-video",
    shortLabel: "Trim Video",
    h1: "Trim Video & Online Video Cutter",
    subtitle:
      "Cut MP4, MOV, and WebM videos to exact start and end timestamps. Preview your cut loop in real time and export via instant Lossless Stream Copy or frame-accurate H.264 MP4.",
    seoTitle: "Trim Video Online Free — Fast MP4, MOV & WebM Video Cutter | TheSwiftTools",
    seoDescription:
      "Cut and trim MP4, MOV, and WebM videos online for free. Set exact start and end timestamps with frame-by-frame preview and lossless stream copy export.",
    howToSteps: [
      {
        title: "Upload Video or Load Sample",
        text: "Drop any MP4, MOV, or WebM video file into the editor or click 'Load Sample Video' to test immediately.",
      },
      {
        title: "Set Start & End Timestamps",
        text: "Drag the Start and End sliders or pause the video at the exact moment and click 'Set Start to Playhead' / 'Set End to Playhead'.",
      },
      {
        title: "Export Trimmed MP4",
        text: "Choose Lossless Stream Copy (instant, zero re-encoding) or Frame-Accurate H.264 MP4 and download your cut clip.",
      },
    ],
    faqs: [
      {
        question: "Does trimming a video reduce its video quality?",
        answer:
          "No. When 'Fast Lossless Stream Copy' is enabled, our cutter slices the video and audio streams directly at the container level without re-encoding, preserving 100% of the original resolution and bitrate.",
      },
      {
        question: "What video formats are supported by the online video cutter?",
        answer:
          "You can upload MP4, MOV (iPhone/Mac QuickTime), WebM, and MKV files. All trimmed clips are exported as universally playable fast-start H.264 MP4 files.",
      },
      {
        question: "Can I extract the voice or add new audio after trimming my video?",
        answer:
          "Yes! Click 'Use Result as Source Video' after trimming and switch to the 'Extract Voice' or 'Add Voice to Video' tab in the top toolbar to continue editing the trimmed clip.",
      },
    ],
  },
  "extract-audio-from-video": {
    mode: "extract-audio-from-video",
    slug: "/tools/extract-audio-from-video",
    shortLabel: "Extract Voice / Audio",
    h1: "Extract Voice & Audio from Video (MP4 to MP3 / WAV)",
    subtitle:
      "Rip clean voice, speech, or music tracks from any MP4, MOV, or WebM video as 320kbps MP3, 24kHz WAV, or M4A. Includes Vocal Clarity Isolation, -16 LUFS normalization, and 1-click AI Voice Cloning handoff.",
    seoTitle: "Extract Voice & Audio from Video Online (MP4 to MP3, WAV, M4A) | TheSwiftTools",
    seoDescription:
      "Extract clean voice, speech, or music from any MP4, MOV, or WebM video as 320kbps MP3, 24kHz WAV, or M4A with vocal clarity filter and -16 LUFS normalization.",
    howToSteps: [
      {
        title: "Select Your Video File",
        text: "Upload an MP4, MOV, or WebM video containing the speech, interview, or music track you want to extract.",
      },
      {
        title: "Choose Audio Format & Vocal Filter",
        text: "Pick MP3 (320kbps), WAV (24kHz PCM for AI voice cloning), or M4A. Toggle 'Isolate Speech Frequencies' to strip low-end rumble and hiss.",
      },
      {
        title: "Extract & Download or Clone Voice",
        text: "Click 'Extract Voice / Audio' to download your audio file, or send the extracted voice clip directly into the AI Voice Cloning Studio.",
      },
    ],
    faqs: [
      {
        question: "How do I extract someone's voice from a video to clone or copy their voice?",
        answer:
          "Upload the video, select 'WAV (24kHz Studio)' format, enable 'Isolate Speech Band (140Hz–3.8kHz)', and set a 6–15 second start/end window where only that speaker is talking. Once extracted, click 'Clone This Extracted Voice' to open it in the AI Voice Cloning Studio.",
      },
      {
        question: "Can I extract only a specific timestamp range from a long video?",
        answer:
          "Yes. Use the Start Time and End Time controls to extract audio only from the exact segment you need without processing the entire video.",
      },
      {
        question: "What does -16 LUFS Loudness Normalization do?",
        answer:
          "It automatically balances quiet recordings to broadcast-standard volume (-16 LUFS with -1.0 dB true-peak ceiling) so the extracted MP3 or WAV sounds clear and consistent without clipping.",
      },
    ],
  },
  "add-audio-to-video": {
    mode: "add-audio-to-video",
    slug: "/tools/add-audio-to-video",
    shortLabel: "Add Voice to Video",
    h1: "Add Voice or Audio to Video (Replace or Mix Sound)",
    subtitle:
      "Add a voiceover, MP3 music track, iPhone Voice Memo (.m4a), live microphone recording, or AI-cloned voice take onto any video. Replace original sound completely or blend background audio with custom volume and start offset.",
    seoTitle: "Add Voice or Audio to Video Online Free — Mix or Replace Video Sound | TheSwiftTools",
    seoDescription:
      "Add a voiceover, MP3 song, iPhone Voice Memo (.m4a), or live microphone recording to any video. Replace original audio or mix background volume with start offset.",
    howToSteps: [
      {
        title: "Upload Video",
        text: "Drop your MP4, MOV, or WebM video into Step 1 (or load the built-in sample video).",
      },
      {
        title: "Upload Audio, Record Mic, or Pick AI Voice",
        text: "Choose how to supply your audio: upload an MP3/WAV/M4A file, record your voice live via microphone, or pick a saved AI voice take.",
      },
      {
        title: "Set Volume Balance & Delay, Then Mux MP4",
        text: "Choose 'Replace Original Audio' (0% original video sound) or 'Mix Background Audio' (e.g., 20% original + 100% voiceover), set optional start delay, and export your MP4.",
      },
    ],
    faqs: [
      {
        question: "Can I completely replace the original audio in a video with my own voiceover?",
        answer:
          "Yes! Select 'Replace Original Video Audio (Mute Source)' or set Original Video Volume to 0%. The original audio stream is stripped and replaced with your new voiceover or music file without re-encoding the video frames.",
      },
      {
        question: "Can I keep the video's background sound at a low volume while my voiceover plays?",
        answer:
          "Yes. Switch to 'Mix Voiceover + Original Audio' and set Original Video Volume to 15%–25% and Added Voice Volume to 100%–130% for a clean documentary-style voiceover mix.",
      },
      {
        question: "Can I record my voice directly in the browser while watching the video?",
        answer:
          "Yes! Click the 'Record Voice Live' tab in Step 2, hit 'Start Mic Recording', speak your commentary, and mux it directly onto the video.",
      },
    ],
  },
  "video-filters": {
    mode: "video-filters",
    slug: "/tools/video-filters",
    shortLabel: "Video Filters",
    h1: "Online Video Filters & Color Grading Studio",
    subtitle:
      "Transform video look and mood with 8 cinema-grade color presets (Teal & Orange, Warm Vintage, B&W Noir, Vivid, Cyber, Sepia, Crisp) plus fine-grained Brightness, Contrast, Saturation, Hue, and Sharpness controls.",
    seoTitle: "Online Video Filters & Color Grading Studio — Cinematic, B&W, Vintage | TheSwiftTools",
    seoDescription:
      "Apply real-time video filters (Cinematic Teal & Orange, Warm Vintage, B&W Noir, Vivid, Sepia) and fine-tune brightness, contrast, saturation, hue, and sharpness.",
    howToSteps: [
      {
        title: "Load Your Video",
        text: "Upload any MP4, MOV, or WebM clip to preview filters in real time on the interactive monitor.",
      },
      {
        title: "Pick a Color Grade Preset & Fine-Tune Sliders",
        text: "Click presets like Cinematic, Warm Vintage, or B&W Noir, and adjust Brightness, Contrast, Saturation, Hue, and Edge Sharpening.",
      },
      {
        title: "Render Filtered H.264 MP4",
        text: "Click 'Apply Filters & Render MP4' to permanently bake the color grade into a downloadable MP4 video with original audio preserved.",
      },
    ],
    faqs: [
      {
        question: "Does the live video preview match the exported MP4?",
        answer:
          "Yes. Our live monitor previews your preset and slider values immediately, and the FFmpeg color-grading pipeline (`colorbalance`, `eq`, `hue`, `unsharp`) bakes the exact look into the downloadable MP4 file.",
      },
      {
        question: "Is the original audio preserved when applying video filters?",
        answer:
          "Yes, the audio stream is copied directly (`-c:a copy`) so your video's sound remains untouched while the visual color grade is rendered.",
      },
    ],
  },
  "mute-video": {
    mode: "mute-video",
    slug: "/tools/mute-video",
    shortLabel: "Mute Video",
    h1: "Mute Video Online — Remove Audio from Video Instantly",
    subtitle:
      "Strip unwanted audio, wind noise, or background chatter from any MP4, MOV, or WebM video in one click with zero video quality loss—or silence only a selected timestamp interval.",
    seoTitle: "Mute Video Online Free — Remove Audio from Video Instantly | TheSwiftTools",
    seoDescription:
      "Strip sound and background noise from any MP4, MOV, or WebM video in one click without re-encoding video quality, or mute a specific timestamp range.",
    howToSteps: [
      {
        title: "Upload Video",
        text: "Select the MP4, MOV, or WebM video you want to silence.",
      },
      {
        title: "Choose Full Mute or Timestamp Range Mute",
        text: "Pick 'Remove Entire Audio Track (Lossless)' for instant stripping, or 'Mute Selected Time Range Only' to bleep/silence a specific section.",
      },
      {
        title: "Download Silent MP4",
        text: "Click 'Mute Video Now' and download your clean, silent MP4 file.",
      },
    ],
    faqs: [
      {
        question: "Does muting a video reduce its resolution or frame rate?",
        answer:
          "Never. Full video muting uses lossless stream copying (`ffmpeg -c:v copy -an`), which removes the audio track without touching a single video pixel.",
      },
      {
        question: "Does removing the audio track make the MP4 file smaller?",
        answer:
          "Yes, stripping the audio stream typically reduces MP4 file size by 5% to 20% depending on the original audio bitrate.",
      },
    ],
  },
  "video-speed-changer": {
    mode: "video-speed-changer",
    slug: "/tools/video-speed-changer",
    shortLabel: "Video Speed",
    h1: "Video Speed Changer — Slow Motion (0.25x) to Fast Forward (4x)",
    subtitle:
      "Speed up or slow down MP4, MOV, and WebM videos from 0.25x smooth slow-motion up to 4x fast-forward timelapse with automatic pitch-corrected audio.",
    seoTitle: "Video Speed Changer Online — Slow Motion (0.25x) to Fast Forward (4x) | TheSwiftTools",
    seoDescription:
      "Speed up or slow down MP4, MOV, and WebM videos from 0.25x slow-motion up to 4x timelapse with pitch-corrected audio.",
    howToSteps: [
      {
        title: "Upload Video",
        text: "Drop any MP4, MOV, or WebM clip into the speed studio.",
      },
      {
        title: "Select Playback Speed Multiplier",
        text: "Choose a preset (0.25x, 0.5x, 0.75x, 1.25x, 1.5x, 2x, 3x, 4x) or dial in a custom speed slider. Preview the speed live in the player.",
      },
      {
        title: "Render Speed-Adjusted MP4",
        text: "Click 'Render Speed MP4' to export your video with synchronized, pitch-corrected audio (or muted audio for timelapses).",
      },
    ],
    faqs: [
      {
        question: "Will speeding up my video make the voice sound like a chipmunk?",
        answer:
          "No! Unlike basic players, our encoder uses pitch-preserving time-stretching (`atempo` filter stages) so speech remains at its natural vocal pitch even at 1.5x or 2x speed.",
      },
      {
        question: "Can I mute the audio when creating a 4x timelapse video?",
        answer:
          "Yes. Toggle 'Mute Audio Track on Export' if you want a clean, silent slow-motion or fast-forward video.",
      },
    ],
  },
  "compress-video": {
    mode: "compress-video",
    slug: "/tools/compress-video",
    shortLabel: "Compress Video",
    h1: "Compress Video Online — Reduce MP4, MOV & WebM File Size up to 80%",
    subtitle:
      "Shrink large MP4, MOV, and WebM videos for WhatsApp, Discord (under 8MB/10MB), email attachments, and faster web loading using H.264 Constant Rate Factor (CRF) and smart resolution scaling.",
    seoTitle: "Compress Video Online Free — Reduce MP4, MOV & WebM File Size | TheSwiftTools",
    seoDescription:
      "Compress MP4, MOV, and WebM videos online by up to 80% without losing visual clarity. Shrink videos for Discord, WhatsApp, email, and web uploads.",
    howToSteps: [
      {
        title: "Upload Your Video File",
        text: "Select any MP4, MOV, or WebM video you want to shrink.",
      },
      {
        title: "Pick Compression Preset or CRF Quality",
        text: "Choose 'Discord / WhatsApp Fast Share', 'Balanced HD', or dial in custom H.264 CRF (18–35) and max resolution (1080p, 720p, 480p).",
      },
      {
        title: "Compress & Compare Size Savings",
        text: "Click 'Compress Video Now' to view the exact KB/MB saved and download your optimized MP4.",
      },
    ],
    faqs: [
      {
        question: "How does H.264 CRF compression reduce video size without making it blurry?",
        answer:
          "Constant Rate Factor (CRF) allocates more bits to high-motion details and fewer bits to flat backgrounds. A CRF between 24 and 28 typically cuts file size by 50%–75% while keeping 720p/1080p edges crisp.",
      },
      {
        question: "How do I compress a video for Discord or WhatsApp?",
        answer:
          "Select the 'WhatsApp / Discord (<8MB)' preset, which combines CRF 28 with a 720p resolution cap and 96kbps AAC audio for maximum size reduction.",
      },
    ],
  },
  "crop-video": {
    mode: "crop-video",
    slug: "/tools/crop-video",
    shortLabel: "Crop & Resize Video",
    h1: "Crop & Resize Video Online — 9:16 TikTok/Reels, 1:1 Square & 16:9",
    subtitle:
      "Convert widescreen videos to 9:16 vertical for TikTok, Instagram Reels, and YouTube Shorts, 1:1 square, or 4:5 portrait. Choose smart center-crop or letterbox cinema bars.",
    seoTitle: "Crop & Resize Video Online Free — 9:16 TikTok, 1:1 Square, 16:9 | TheSwiftTools",
    seoDescription:
      "Crop and resize MP4, MOV, and WebM videos online for TikTok (9:16), Instagram Reels, YouTube (16:9), and 1:1 square posts.",
    howToSteps: [
      {
        title: "Load Video Clip",
        text: "Upload your MP4, MOV, or WebM video into the interactive monitor.",
      },
      {
        title: "Choose Aspect Ratio & Fit Mode",
        text: "Select 9:16 Vertical (Reels/TikTok), 1:1 Square, 4:5 Portrait, or 16:9 Widescreen, and pick 'Center Fill Crop' or 'Fit with Cinema Bars'.",
      },
      {
        title: "Export Cropped MP4",
        text: "Click 'Crop & Resize MP4' to render your social-ready H.264 video with original audio preserved.",
      },
    ],
    faqs: [
      {
        question: "What is the difference between 'Center Fill Crop' and 'Fit with Cinema Bars'?",
        answer:
          "Center Fill Crop zooms in to fill the entire target aspect ratio (e.g., 9:16 vertical) with no black bars. Fit with Cinema Bars keeps 100% of the original frame visible and adds clean black letterbox/pillarbox padding.",
      },
      {
        question: "What resolution should I pick for TikTok, Reels, and YouTube Shorts?",
        answer:
          "Choose the 9:16 aspect ratio with 1080p (1080×1920) or 720p (720×1280) height for crisp full-screen vertical playback.",
      },
    ],
  },
  "rotate-video": {
    mode: "rotate-video",
    slug: "/tools/rotate-video",
    shortLabel: "Rotate & Flip Video",
    h1: "Rotate & Flip Video Online — Fix Sideways MP4 & Mirror Video",
    subtitle:
      "Rotate sideways or upside-down iPhone and Android videos by 90° clockwise, 90° counter-clockwise, or 180°, and flip videos horizontally (mirror) or vertically with live preview.",
    seoTitle: "Rotate & Flip Video Online Free — Rotate MP4 90°, 180° & Mirror | TheSwiftTools",
    seoDescription:
      "Rotate sideways or upside-down MP4, MOV, and WebM videos by 90°, 180°, or 270° and flip/mirror videos horizontally or vertically online.",
    howToSteps: [
      {
        title: "Upload Sideways or Mirrored Video",
        text: "Drop your MP4, MOV, or WebM file into the rotation studio.",
      },
      {
        title: "Click Rotate 90° / 180° or Mirror Flip",
        text: "Preview your exact orientation and mirror flip live in the video monitor.",
      },
      {
        title: "Export Permanently Rotated MP4",
        text: "Click 'Render Rotated MP4' to permanently bake the new orientation into the video stream so it plays upright on every device.",
      },
    ],
    faqs: [
      {
        question: "Why does my phone video play sideways on Windows or web browsers?",
        answer:
          "Many phones only write a rotation metadata flag instead of rotating the actual pixels. Our tool physically transposes the video frames so it plays upright on every player, TV, and browser.",
      },
      {
        question: "Can I mirror a selfie video horizontally?",
        answer:
          "Yes! Enable 'Horizontal Mirror Flip' (with 0° rotation) to un-mirror front-camera recordings so text on signs and shirts reads normally.",
      },
    ],
  },
  "reverse-video": {
    mode: "reverse-video",
    slug: "/tools/reverse-video",
    shortLabel: "Reverse Video",
    h1: "Reverse Video & Boomerang Loop Maker Online",
    subtitle:
      "Play any MP4, MOV, or WebM video clip backwards or turn it into a seamless forward-plus-reverse Boomerang loop. Choose reversed audio, original audio, or silent export.",
    seoTitle: "Reverse Video Online Free — Play MP4 Backwards & Boomerang Maker | TheSwiftTools",
    seoDescription:
      "Reverse MP4, MOV, and WebM videos online to play backwards or create a seamless Ping-Pong Boomerang video loop with reversed or muted audio.",
    howToSteps: [
      {
        title: "Upload Video Clip",
        text: "Select the MP4, MOV, or WebM clip you want to play in reverse.",
      },
      {
        title: "Choose Full Reverse or Boomerang Loop",
        text: "Pick 'Play Backwards (Reverse)' or 'Boomerang Ping-Pong Loop (Forward + Reverse)', and choose whether to reverse or mute the audio.",
      },
      {
        title: "Render Reversed MP4",
        text: "Click 'Reverse Video & Export MP4' to download your backwards or boomerang video.",
      },
    ],
    faqs: [
      {
        question: "What does Boomerang Ping-Pong mode do?",
        answer:
          "It plays your video clip forward and then immediately plays the exact same frames in reverse, creating a smooth, continuous back-and-forth loop ideal for Instagram Reels and social posts.",
      },
      {
        question: "Can I reverse the audio track as well as the video frames?",
        answer:
          "Yes! Select 'Reverse Audio Track Too' to flip both the video frames and the audio waveform backwards, or select 'Mute Audio' for a clean visual effect.",
      },
    ],
  },
};

const FILTER_PRESETS: Array<{
  id: string;
  label: string;
  desc: string;
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  sharpen: boolean;
  cssExtra: string;
}> = [
  {
    id: "original",
    label: "Original",
    desc: "Neutral ungraded video",
    brightness: 0,
    contrast: 1.0,
    saturation: 1.0,
    hue: 0,
    sharpen: false,
    cssExtra: "",
  },
  {
    id: "cinematic",
    label: "Cinematic Teal/Orange",
    desc: "Rich contrast + film color balance",
    brightness: -0.02,
    contrast: 1.18,
    saturation: 1.15,
    hue: -4,
    sharpen: true,
    cssExtra: "",
  },
  {
    id: "vintage",
    label: "Warm Vintage",
    desc: "Golden nostalgia & soft shadows",
    brightness: 0.04,
    contrast: 0.95,
    saturation: 0.78,
    hue: 8,
    sharpen: false,
    cssExtra: "sepia(0.22)",
  },
  {
    id: "noir",
    label: "B&W Noir",
    desc: "High-contrast monochrome cinema",
    brightness: -0.03,
    contrast: 1.35,
    saturation: 0,
    hue: 0,
    sharpen: true,
    cssExtra: "grayscale(1)",
  },
  {
    id: "vivid",
    label: "Vivid Pop",
    desc: "Punchy colors for Reels & Shorts",
    brightness: 0.02,
    contrast: 1.15,
    saturation: 1.55,
    hue: 0,
    sharpen: true,
    cssExtra: "",
  },
  {
    id: "cyber",
    label: "Cool Cyber",
    desc: "Neon cyan & magenta night grade",
    brightness: 0,
    contrast: 1.22,
    saturation: 1.35,
    hue: -18,
    sharpen: true,
    cssExtra: "",
  },
  {
    id: "sepia",
    label: "Classic Sepia",
    desc: "Archival warm brown film tone",
    brightness: 0.02,
    contrast: 1.06,
    saturation: 0.85,
    hue: 0,
    sharpen: false,
    cssExtra: "sepia(0.85)",
  },
  {
    id: "crisp",
    label: "Crisp Broadcast",
    desc: "Unsharp mask edge clarity + clean pop",
    brightness: 0.01,
    contrast: 1.1,
    saturation: 1.12,
    hue: 0,
    sharpen: true,
    cssExtra: "",
  },
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = (s % 60).toFixed(1);
  return mins > 0 ? `${mins}:${Number(rem) < 10 ? "0" : ""}${rem}` : `${rem}s`;
}

export function VideoStudioTool({ initialMode }: { initialMode: VideoToolMode }) {
  const config = VIDEO_SUITE_TOOLS[initialMode] || VIDEO_SUITE_TOOLS["trim-video"];
  const { profiles, takes } = useStudio();

  // Video source state
  const [videoFileName, setVideoFileName] = React.useState<string>("hd_nature_scenes_demo.mp4");
  const [videoPreviewUrl, setVideoPreviewUrl] = React.useState<string>("/samples/demo/dubbing/source.mp4?v=hd2");
  const [videoBase64, setVideoBase64] = React.useState<string>("");
  const [sourceVideoServerUrl, setSourceVideoServerUrl] = React.useState<string>("/samples/demo/dubbing/source.mp4?v=hd2");
  const [videoDuration, setVideoDuration] = React.useState<number>(11.4);
  const [currentTime, setCurrentTime] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);

  // Trim & range controls
  const [startSec, setStartSec] = React.useState<number>(0);
  const [endSec, setEndSec] = React.useState<number>(8.0);
  const [streamCopy, setStreamCopy] = React.useState<boolean>(false);
  const [loopTrimPreview, setLoopTrimPreview] = React.useState<boolean>(true);

  // Extract Audio controls
  const [audioFormat, setAudioFormat] = React.useState<"mp3" | "wav" | "m4a">("mp3");
  const [audioBitrate, setAudioBitrate] = React.useState<"128k" | "192k" | "320k">("320k");
  const [isolateVoice, setIsolateVoice] = React.useState<boolean>(false);
  const [normalizeAudio, setNormalizeAudio] = React.useState<boolean>(true);
  const [extractTrimRange, setExtractTrimRange] = React.useState<boolean>(false);

  // Add Voice / Audio to Video controls
  const [audioSourceTab, setAudioSourceTab] = React.useState<"upload" | "record" | "library">("upload");
  const [addedAudioName, setAddedAudioName] = React.useState<string>("Babar Azam 24kHz Sample Voice.wav");
  const [addedAudioBase64, setAddedAudioBase64] = React.useState<string>("");
  const [addedAudioServerUrl, setAddedAudioServerUrl] = React.useState<string>("");
  const [addedAudioPreviewUrl, setAddedAudioPreviewUrl] = React.useState<string>("/samples/babar_azam_reference.wav");
  const [mixMode, setMixMode] = React.useState<"replace" | "mix">("replace");
  const [origVolumePct, setOrigVolumePct] = React.useState<number>(0);
  const [addedVolumePct, setAddedVolumePct] = React.useState<number>(100);
  const [audioDelaySec, setAudioDelaySec] = React.useState<number>(0);

  // Live microphone recording for Add Voice to Video
  const [isRecordingMic, setIsRecordingMic] = React.useState<boolean>(false);
  const [recordingSec, setRecordingSec] = React.useState<number>(0);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const micChunksRef = React.useRef<Blob[]>([]);
  const recordTimerRef = React.useRef<number | null>(null);

  // Video Filters controls
  const [filterPreset, setFilterPreset] = React.useState<string>("cinematic");
  const [brightness, setBrightness] = React.useState<number>(-0.02);
  const [contrast, setContrast] = React.useState<number>(1.18);
  const [saturation, setSaturation] = React.useState<number>(1.15);
  const [hue, setHue] = React.useState<number>(-4);
  const [sharpen, setSharpen] = React.useState<boolean>(true);

  // Mute Video controls
  const [muteRangeOnly, setMuteRangeOnly] = React.useState<boolean>(false);

  // Video Speed controls
  const [speed, setSpeed] = React.useState<number>(1.5);
  const [muteSpeedAudio, setMuteSpeedAudio] = React.useState<boolean>(false);

  // Compress Video controls
  const [compressPreset, setCompressPreset] = React.useState<"discord" | "balanced" | "max" | "custom">("balanced");
  const [crf, setCrf] = React.useState<number>(26);
  const [maxWidth, setMaxWidth] = React.useState<number>(1280);
  const [compressAudio, setCompressAudio] = React.useState<"192k" | "128k" | "96k" | "64k" | "mute">("128k");

  // Crop & Resize Video controls
  const [aspectRatio, setAspectRatio] = React.useState<"9:16" | "1:1" | "16:9" | "4:5" | "4:3">("9:16");
  const [targetHeight, setTargetHeight] = React.useState<number>(720);
  const [fitStyle, setFitStyle] = React.useState<"crop" | "pad">("crop");

  // Rotate & Flip Video controls
  const [rotation, setRotation] = React.useState<0 | 90 | 180 | 270>(90);
  const [flipH, setFlipH] = React.useState<boolean>(false);
  const [flipV, setFlipV] = React.useState<boolean>(false);

  // Reverse Video controls
  const [boomerang, setBoomerang] = React.useState<boolean>(false);
  const [reverseAudioMode, setReverseAudioMode] = React.useState<"reverse" | "mute" | "original">("reverse");

  // Processing & Output state
  const [isProcessing, setIsProcessing] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<{
    outputUrl: string;
    outputType: "video" | "audio";
    fileName: string;
    format: string;
    sizeBytes: number;
    sourceSizeBytes?: number;
    durationSec: number;
  } | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = React.useState<number>(0);

  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const videoInputRef = React.useRef<HTMLInputElement | null>(null);
  const audioInputRef = React.useRef<HTMLInputElement | null>(null);

  // Sync live playback speed on the preview <video> when in speed mode
  React.useEffect(() => {
    if (!videoRef.current) return;
    if (initialMode === "video-speed-changer") {
      videoRef.current.playbackRate = Math.max(0.25, Math.min(4.0, speed));
    } else {
      videoRef.current.playbackRate = 1.0;
    }
  }, [initialMode, speed]);

  // Handle video file upload
  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setResult(null);
    setVideoFileName(file.name);
    const blobUrl = URL.createObjectURL(file);
    setVideoPreviewUrl(blobUrl);
    setSourceVideoServerUrl("");

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setVideoBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Load built-in sample video
  const handleLoadSampleVideo = () => {
    setErrorMsg(null);
    setResult(null);
    setVideoFileName("hd_nature_scenes_demo.mp4");
    setVideoPreviewUrl("/samples/demo/dubbing/source.mp4?v=hd2");
    setSourceVideoServerUrl("/samples/demo/dubbing/source.mp4?v=hd2");
    setVideoBase64("");
    setStartSec(0);
    setEndSec(8.0);
  };

  // Handle audio file upload for Add Voice to Video
  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAddedAudioName(file.name);
    const blobUrl = URL.createObjectURL(file);
    setAddedAudioPreviewUrl(blobUrl);
    setAddedAudioServerUrl("");

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAddedAudioBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Start / Stop live microphone voiceover recording
  const startMicRecording = async () => {
    try {
      setErrorMsg(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      micChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) micChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(micChunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setAddedAudioPreviewUrl(url);
        setAddedAudioName(`mic_voiceover_${Date.now()}.webm`);
        setAddedAudioServerUrl("");
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            setAddedAudioBase64(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setIsRecordingMic(true);
      setRecordingSec(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSec((s) => s + 1);
      }, 1000);
    } catch (err: any) {
      setErrorMsg("Microphone permission was denied or unavailable. Please upload an audio file instead.");
    }
  };

  const stopMicRecording = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecordingMic(false);
  };

  // Select a filter preset
  const applyFilterPreset = (presetId: string) => {
    const found = FILTER_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setFilterPreset(found.id);
    setBrightness(found.brightness);
    setContrast(found.contrast);
    setSaturation(found.saturation);
    setHue(found.hue);
    setSharpen(found.sharpen);
  };

  // Compute CSS filter string for live video monitor preview
  const liveCssFilter = React.useMemo(() => {
    if (initialMode !== "video-filters") return "none";
    const found = FILTER_PRESETS.find((p) => p.id === filterPreset);
    const b = Math.max(0.2, 1 + brightness);
    const c = Math.max(0.2, contrast);
    const s = Math.max(0, saturation);
    const h = hue;
    return `brightness(${b}) contrast(${c}) saturate(${s}) hue-rotate(${h}deg) ${found?.cssExtra || ""}`.trim();
  }, [initialMode, filterPreset, brightness, contrast, saturation, hue]);

  // Compute CSS transform string for live Rotate & Flip preview
  const liveCssTransform = React.useMemo(() => {
    if (initialMode !== "rotate-video") return "none";
    const parts: string[] = [];
    if (rotation !== 0) {
      parts.push(`rotate(${rotation}deg)`);
      if (rotation === 90 || rotation === 270) {
        parts.push("scale(0.58)");
      }
    }
    const sx = flipH ? -1 : 1;
    const sy = flipV ? -1 : 1;
    if (sx !== 1 || sy !== 1) {
      parts.push(`scale(${sx}, ${sy})`);
    }
    return parts.length > 0 ? parts.join(" ") : "none";
  }, [initialMode, rotation, flipH, flipV]);

  // Execute FFmpeg processing on backend
  const handleRunProcess = async () => {
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const apiMode =
        initialMode === "trim-video"
          ? "trim"
          : initialMode === "extract-audio-from-video"
            ? "extract-audio"
            : initialMode === "add-audio-to-video"
              ? "add-audio"
              : initialMode === "video-filters"
                ? "filters"
                : initialMode === "mute-video"
                  ? "mute"
                  : initialMode === "video-speed-changer"
                    ? "speed"
                    : initialMode === "compress-video"
                      ? "compress"
                      : initialMode === "crop-video"
                        ? "crop"
                        : initialMode === "rotate-video"
                          ? "rotate"
                          : "reverse";

      const payload: Record<string, any> = {
        mode: apiMode,
        fileName: videoFileName,
        videoBase64: videoBase64 || undefined,
        sourceVideoUrl: !videoBase64 ? sourceVideoServerUrl : undefined,
        startSec:
          initialMode === "extract-audio-from-video" && !extractTrimRange ? 0 : startSec,
        endSec:
          initialMode === "extract-audio-from-video" && !extractTrimRange ? 0 : endSec,
        streamCopy,
        audioFormat,
        audioBitrate,
        isolateVoice,
        normalizeAudio,
        audioBase64: addedAudioBase64 || undefined,
        sourceAudioUrl: !addedAudioBase64 ? addedAudioServerUrl : undefined,
        origVolume: mixMode === "replace" ? 0 : origVolumePct / 100,
        addedVolume: addedVolumePct / 100,
        audioDelaySec,
        filterPreset,
        brightness,
        contrast,
        saturation,
        hue,
        sharpen,
        muteRangeOnly,
        speed,
        muteAudio: muteSpeedAudio,
        crf,
        maxWidth,
        compressAudio,
        aspectRatio,
        targetHeight,
        fitStyle,
        rotation,
        flipH,
        flipV,
        boomerang,
        reverseAudioMode,
      };

      const res = await fetch(buildApiUrl("/api/video/process"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Video processing failed");
      }
      setResult(data);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to process video");
    } finally {
      setIsProcessing(false);
    }
  };

  // Chain output video back into the source monitor to apply another tool
  const handleUseResultAsSource = () => {
    if (!result || result.outputType !== "video") return;
    setVideoPreviewUrl(resolveMediaUrl(result.outputUrl));
    setSourceVideoServerUrl(result.outputUrl);
    setVideoBase64("");
    setVideoFileName(result.fileName);
    setResult(null);
  };

  // JSON-LD Structured Data (SoftwareApplication + HowTo + FAQPage)
  const jsonLd = React.useMemo(
    () => ({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareApplication",
          name: config.h1,
          applicationCategory: "MultimediaApplication",
          operatingSystem: "Any (Web Browser)",
          description: config.seoDescription,
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
        },
        {
          "@type": "HowTo",
          name: `How to Use ${config.shortLabel} Online`,
          step: config.howToSteps.map((s, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: s.title,
            text: s.text,
          })),
        },
        {
          "@type": "FAQPage",
          mainEntity: config.faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: f.answer,
            },
          })),
        },
      ],
    }),
    [config],
  );

  return (
    <div className="page-shell">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Unified Video Studio Suite Navigation Bar & Hero Header */}
      <SuiteHeaderBlock
        ariaLabel="Video Studio Tools Navigation"
        items={(Object.values(VIDEO_SUITE_TOOLS) as VideoToolConfig[]).map((item): SuiteNavItem => ({
          id: item.mode,
          label: item.shortLabel,
          href: item.slug,
          icon:
            item.mode === "trim-video"
              ? Scissors
              : item.mode === "extract-audio-from-video"
              ? Music
              : item.mode === "add-audio-to-video"
              ? Volume2
              : item.mode === "video-filters"
              ? Sliders
              : item.mode === "mute-video"
              ? VolumeX
              : item.mode === "video-speed-changer"
              ? Gauge
              : item.mode === "compress-video"
              ? Minimize2
              : item.mode === "crop-video"
              ? Crop
              : item.mode === "rotate-video"
              ? RotateCw
              : Rewind,
        }))}
        activeId={initialMode}
        extraLinks={[
          { label: "Video to GIF", href: "/tools/video-to-gif", icon: Film, tone: "amber" },
          { label: "AI Video Dubbing", href: "/tools/video-dubbing", icon: Wand2, tone: "red" },
        ]}
        suiteLabel="Video Studio Suite"
        engineLabel="FFmpeg H.264 & 24kHz Audio Engine"
        title={config.h1}
        subtitle={config.subtitle}
      />

      {/* Main 2-Column Interactive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (7 cols): Video Monitor & Timeline */}
        <div className="lg:col-span-7 space-y-5 rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/95 p-5 sm:p-6 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <FileVideo className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0" />
              <span className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100 truncate">
                {videoFileName}
              </span>
              <span className="text-xs font-mono text-zinc-500">
                · {formatTime(videoDuration)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={videoInputRef}
                type="file"
                accept="video/*,.mp4,.mov,.webm,.mkv,.avi"
                onChange={handleVideoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                <span>Upload Video</span>
              </button>
              <button
                type="button"
                onClick={handleLoadSampleVideo}
                className="px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
              >
                Sample Clip
              </button>
            </div>
          </div>

          {/* Interactive Video Player Monitor */}
          <div className="relative rounded-2xl overflow-hidden bg-zinc-950 aspect-video border border-zinc-800 flex items-center justify-center">
            <video
              ref={videoRef}
              src={videoPreviewUrl}
              controls
              playsInline
              style={{ filter: liveCssFilter, transform: liveCssTransform }}
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration;
                if (dur && Number.isFinite(dur)) {
                  const cleanDur = Number(dur.toFixed(1));
                  setVideoDuration(cleanDur);
                  setStartSec(0);
                  setEndSec(cleanDur);
                }
              }}
              onTimeUpdate={(e) => {
                const t = e.currentTarget.currentTime;
                setCurrentTime(t);
                if (
                  (initialMode === "trim-video" ||
                    (initialMode === "extract-audio-from-video" && extractTrimRange) ||
                    (initialMode === "mute-video" && muteRangeOnly)) &&
                  loopTrimPreview &&
                  endSec > startSec + 0.3 &&
                  t >= endSec
                ) {
                  e.currentTarget.currentTime = startSec;
                }
              }}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className="w-full h-full object-contain transition-transform duration-200"
            />
            {initialMode === "crop-video" && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                <div
                  className="border-2 border-dashed border-red-500 bg-red-500/10 rounded-lg flex items-start justify-end p-1.5 shadow-lg transition-all"
                  style={{
                    aspectRatio: aspectRatio.replace(":", "/"),
                    height: aspectRatio === "16:9" ? "82%" : "90%",
                    maxWidth: "92%",
                  }}
                >
                  <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-mono font-bold">
                    {aspectRatio} ({fitStyle === "crop" ? "Center Crop" : "Pad Bars"})
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Playhead & Timestamp Range Bar (shown for Trim, Extract, Mute) */}
          <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              <span>
                Playhead: <strong className="font-mono text-zinc-900 dark:text-zinc-100">{formatTime(currentTime)}</strong> /{" "}
                <strong className="font-mono text-zinc-900 dark:text-zinc-100">{formatTime(videoDuration)}</strong>
              </span>
              <span>
                Selected Slot:{" "}
                <strong className="font-mono text-red-600 dark:text-red-400">
                  {formatTime(startSec)} → {formatTime(endSec)} ({formatTime(Math.max(0, endSec - startSec))})
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <label htmlFor="vid-start-range" className="text-zinc-700 dark:text-zinc-300">
                    Start Time ({startSec.toFixed(1)}s)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextStart = Math.min(currentTime, Math.max(0, endSec - 0.5));
                      setStartSec(Number(nextStart.toFixed(1)));
                    }}
                    className="text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                  >
                    Set to Playhead
                  </button>
                </div>
                <input
                  id="vid-start-range"
                  type="range"
                  min={0}
                  max={Math.max(0.5, videoDuration - 0.5)}
                  step={0.1}
                  value={startSec}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setStartSec(Math.min(v, endSec - 0.4));
                    if (videoRef.current) videoRef.current.currentTime = v;
                  }}
                  className="w-full accent-red-600 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <label htmlFor="vid-end-range" className="text-zinc-700 dark:text-zinc-300">
                    End Time ({endSec.toFixed(1)}s)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextEnd = Math.max(currentTime, startSec + 0.5);
                      setEndSec(Number(Math.min(videoDuration, nextEnd).toFixed(1)));
                    }}
                    className="text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                  >
                    Set to Playhead
                  </button>
                </div>
                <input
                  id="vid-end-range"
                  type="range"
                  min={0.5}
                  max={Math.max(1, videoDuration)}
                  step={0.1}
                  value={endSec}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setEndSec(Math.max(v, startSec + 0.4));
                    if (videoRef.current) videoRef.current.currentTime = v;
                  }}
                  className="w-full accent-red-600 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Mode-Specific Studio Controls & Output */}
        <div className="lg:col-span-5 space-y-6 rounded-3xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/95 p-5 sm:p-6 shadow-lg">
          {/* 1. TRIM VIDEO CONTROLS */}
          {initialMode === "trim-video" && (
            <div className="space-y-5">
              <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <Scissors className="h-5 w-5 text-red-600" />
                <span>Trim &amp; Cut Settings</span>
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                    Start (seconds)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, endSec - 0.4)}
                    step={0.1}
                    value={startSec}
                    onChange={(e) => setStartSec(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                    End (seconds)
                  </label>
                  <input
                    type="number"
                    min={startSec + 0.4}
                    max={videoDuration}
                    step={0.1}
                    value={endSec}
                    onChange={(e) => setEndSec(Math.min(videoDuration, Number(e.target.value)))}
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm font-mono font-bold"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={streamCopy}
                    onChange={(e) => setStreamCopy(e.target.checked)}
                    className="h-4 w-4 accent-red-600 rounded"
                  />
                  <div>
                    <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      Fast Lossless Stream Copy
                    </div>
                    <div className="text-xs text-zinc-500">
                      Slices directly at keyframes without re-encoding (0% quality loss). Leave unchecked for exact sub-second frame accuracy.
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={loopTrimPreview}
                    onChange={(e) => setLoopTrimPreview(e.target.checked)}
                    className="h-4 w-4 accent-red-600 rounded"
                  />
                  <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Loop selected trim range in preview player
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* 2. EXTRACT VOICE / AUDIO CONTROLS */}
          {initialMode === "extract-audio-from-video" && (
            <div className="space-y-5">
              <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <Music className="h-5 w-5 text-red-600" />
                <span>Extract Voice &amp; Audio Options</span>
              </h2>

              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Output Audio Format
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "mp3", label: "MP3", sub: "Universal 320k" },
                    { id: "wav", label: "WAV", sub: "24kHz Voice AI" },
                    { id: "m4a", label: "M4A", sub: "Apple / iPhone" },
                  ].map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setAudioFormat(fmt.id as "mp3" | "wav" | "m4a")}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        audioFormat === fmt.id
                          ? "border-red-600 bg-red-50/80 dark:bg-red-950/40 text-red-700 dark:text-red-300"
                          : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                      }`}
                    >
                      <div className="text-sm font-extrabold">{fmt.label}</div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">{fmt.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {audioFormat === "mp3" && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
                    MP3 Bitrate Quality
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["128k", "192k", "320k"] as const).map((br) => (
                      <button
                        key={br}
                        type="button"
                        onClick={() => setAudioBitrate(br)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                          audioBitrate === br
                            ? "border-red-600 bg-red-600 text-white"
                            : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        {br}bps
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <label className="flex items-center gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isolateVoice}
                    onChange={(e) => setIsolateVoice(e.target.checked)}
                    className="h-4 w-4 accent-red-600 rounded"
                  />
                  <div>
                    <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      Isolate Human Voice Band (140Hz – 3.8kHz)
                    </div>
                    <div className="text-xs text-zinc-500">
                      Attenuates low wind rumble and high hiss—ideal before AI Voice Cloning or Speech-to-Text.
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={normalizeAudio}
                    onChange={(e) => setNormalizeAudio(e.target.checked)}
                    className="h-4 w-4 accent-red-600 rounded"
                  />
                  <div>
                    <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      Broadcast Loudness Normalization (-16 LUFS)
                    </div>
                    <div className="text-xs text-zinc-500">
                      Boosts quiet speech to a crisp, balanced studio level.
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={extractTrimRange}
                    onChange={(e) => setExtractTrimRange(e.target.checked)}
                    className="h-4 w-4 accent-red-600 rounded"
                  />
                  <div>
                    <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      Extract Only Selected Time Range ({formatTime(startSec)} – {formatTime(endSec)})
                    </div>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* 3. ADD VOICE / AUDIO TO VIDEO CONTROLS */}
          {initialMode === "add-audio-to-video" && (
            <div className="space-y-5">
              <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <Volume2 className="h-5 w-5 text-red-600" />
                <span>Add Voiceover or Audio Track</span>
              </h2>

              {/* Audio Source Selector Tabs */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
                {[
                  { id: "upload", label: "Upload Audio" },
                  { id: "record", label: "Record Mic" },
                  { id: "library", label: "AI Voice Take" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAudioSourceTab(tab.id as "upload" | "record" | "library")}
                    className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      audioSourceTab === tab.id
                        ? "bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {audioSourceTab === "upload" && (
                <div className="p-4 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/60 dark:bg-zinc-950/50 space-y-3">
                  <input
                    ref={audioInputRef}
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
                    onChange={handleAudioUpload}
                    className="hidden"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold uppercase text-zinc-400">Selected Audio Track</div>
                      <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                        {addedAudioName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Choose MP3 / WAV / M4A
                    </button>
                  </div>
                  {addedAudioPreviewUrl && (
                    <audio src={addedAudioPreviewUrl} controls className="w-full h-9" />
                  )}
                </div>
              )}

              {audioSourceTab === "record" && (
                <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50 space-y-3 text-center">
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    Record your voiceover directly from your microphone to lay over the video:
                  </div>
                  {!isRecordingMic ? (
                    <button
                      type="button"
                      onClick={startMicRecording}
                      className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Mic className="h-4 w-4" />
                      <span>Start Live Voiceover Recording</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopMicRecording}
                      className="w-full py-2.5 px-4 rounded-xl bg-zinc-900 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 animate-pulse cursor-pointer"
                    >
                      <Square className="h-4 w-4 text-red-500 fill-red-500" />
                      <span>Stop Recording ({recordingSec}s)</span>
                    </button>
                  )}
                  {addedAudioPreviewUrl && (
                    <audio src={addedAudioPreviewUrl} controls className="w-full h-9 mt-2" />
                  )}
                </div>
              )}

              {audioSourceTab === "library" && (
                <div className="p-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50 space-y-2.5 max-h-48 overflow-y-auto">
                  <div className="text-xs font-bold text-zinc-500">
                    Pick a Cloned Voice or Generated Take:
                  </div>
                  {takes.slice(0, 6).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setAddedAudioName(`${t.voiceName}: ${t.text.slice(0, 24)}...`);
                        setAddedAudioPreviewUrl(t.audioUrl);
                        if (t.audioUrl.startsWith("data:")) {
                          setAddedAudioBase64(t.audioUrl);
                          setAddedAudioServerUrl("");
                        } else {
                          setAddedAudioServerUrl(t.audioUrl);
                          setAddedAudioBase64("");
                        }
                      }}
                      className="w-full text-left p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-red-500 bg-white dark:bg-zinc-900 flex items-center justify-between gap-2 text-xs cursor-pointer"
                    >
                      <span className="font-bold truncate">{t.voiceName} — {t.text}</span>
                      <span className="font-mono text-zinc-400 shrink-0">{t.durationSec}s</span>
                    </button>
                  ))}
                  {profiles.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setAddedAudioName(`${p.name} Reference Voice`);
                        setAddedAudioPreviewUrl(p.audio_url || "/samples/babar_azam_reference.wav");
                        setAddedAudioServerUrl(p.audio_url || "/samples/babar_azam_reference.wav");
                        setAddedAudioBase64("");
                      }}
                      className="w-full text-left p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-red-500 bg-white dark:bg-zinc-900 flex items-center justify-between gap-2 text-xs cursor-pointer"
                    >
                      <span className="font-bold truncate">{p.name} ({p.language})</span>
                      <span className="text-red-600 font-bold shrink-0">Use Voice</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Replace vs Mix Mode */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMixMode("replace");
                    setOrigVolumePct(0);
                  }}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    mixMode === "replace"
                      ? "border-red-600 bg-red-50/70 dark:bg-red-950/40"
                      : "border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  <div className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Replace Video Audio
                  </div>
                  <div className="text-[11px] text-zinc-500">Mutes original sound (100% new voice)</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMixMode("mix");
                    if (origVolumePct === 0) setOrigVolumePct(25);
                  }}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    mixMode === "mix"
                      ? "border-red-600 bg-red-50/70 dark:bg-red-950/40"
                      : "border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  <div className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Mix Voice + Video Sound
                  </div>
                  <div className="text-[11px] text-zinc-500">Blend background audio &amp; voiceover</div>
                </button>
              </div>

              {/* Volume & Offset Sliders */}
              <div className="space-y-3 pt-1">
                {mixMode === "mix" && (
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span>Original Video Audio Volume</span>
                      <span className="font-mono">{origVolumePct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={150}
                      value={origVolumePct}
                      onChange={(e) => setOrigVolumePct(Number(e.target.value))}
                      className="w-full accent-red-600 cursor-pointer"
                    />
                  </div>
                )}

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Added Voice / Audio Volume</span>
                    <span className="font-mono">{addedVolumePct}%</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={200}
                    value={addedVolumePct}
                    onChange={(e) => setAddedVolumePct(Number(e.target.value))}
                    className="w-full accent-red-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Voice Start Offset / Delay</span>
                    <span className="font-mono">{audioDelaySec.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, videoDuration - 0.5)}
                    step={0.1}
                    value={audioDelaySec}
                    onChange={(e) => setAudioDelaySec(Number(e.target.value))}
                    className="w-full accent-red-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 4. VIDEO FILTERS & COLOR GRADING CONTROLS */}
          {initialMode === "video-filters" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                  <Sliders className="h-5 w-5 text-red-600" />
                  <span>Cinema Filters &amp; Grading</span>
                </h2>
                <button
                  type="button"
                  onClick={() => applyFilterPreset("original")}
                  className="text-xs font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  Reset Grade
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {FILTER_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyFilterPreset(p.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      filterPreset === p.id
                        ? "border-red-600 bg-red-50/80 dark:bg-red-950/40"
                        : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                      {p.label}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">{p.desc}</div>
                  </button>
                ))}
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Brightness</span>
                    <span className="font-mono">{brightness >= 0 ? `+${Math.round(brightness * 100)}%` : `${Math.round(brightness * 100)}%`}</span>
                  </div>
                  <input
                    type="range"
                    min={-0.4}
                    max={0.4}
                    step={0.02}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-red-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Contrast</span>
                    <span className="font-mono">{Math.round(contrast * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.8}
                    step={0.02}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full accent-red-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Saturation</span>
                    <span className="font-mono">{Math.round(saturation * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2.2}
                    step={0.05}
                    value={saturation}
                    onChange={(e) => setSaturation(Number(e.target.value))}
                    className="w-full accent-red-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Hue Shift</span>
                    <span className="font-mono">{hue}°</span>
                  </div>
                  <input
                    type="range"
                    min={-90}
                    max={90}
                    step={2}
                    value={hue}
                    onChange={(e) => setHue(Number(e.target.value))}
                    className="w-full accent-red-600 cursor-pointer"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs font-bold text-zinc-800 dark:text-zinc-200 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sharpen}
                    onChange={(e) => setSharpen(e.target.checked)}
                    className="h-4 w-4 accent-red-600 rounded"
                  />
                  <span>Apply Luma Edge Sharpening (Unsharp Mask)</span>
                </label>
              </div>
            </div>
          )}

          {/* 5. MUTE VIDEO CONTROLS */}
          {initialMode === "mute-video" && (
            <div className="space-y-5">
              <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <VolumeX className="h-5 w-5 text-red-600" />
                <span>Remove Audio from Video</span>
              </h2>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setMuteRangeOnly(false)}
                  className={`w-full p-3.5 rounded-xl border text-left cursor-pointer ${
                    !muteRangeOnly
                      ? "border-red-600 bg-red-50/70 dark:bg-red-950/40"
                      : "border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                    Strip Entire Audio Track (100% Lossless Video Copy)
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5">
                    Removes the audio stream completely in &lt;1 second without re-encoding video frames.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMuteRangeOnly(true)}
                  className={`w-full p-3.5 rounded-xl border text-left cursor-pointer ${
                    muteRangeOnly
                      ? "border-red-600 bg-red-50/70 dark:bg-red-950/40"
                      : "border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                    Mute Selected Timestamp Window Only ({formatTime(startSec)} – {formatTime(endSec)})
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5">
                    Silences only the chosen interval while keeping sound in the rest of the video.
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* 6. VIDEO SPEED CHANGER CONTROLS */}
          {initialMode === "video-speed-changer" && (
            <div className="space-y-5">
              <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <Gauge className="h-5 w-5 text-red-600" />
                <span>Playback Speed Multiplier</span>
              </h2>

              <div className="grid grid-cols-4 gap-2">
                {[0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 4.0].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setSpeed(spd)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
                      speed === spd
                        ? "border-red-600 bg-red-600 text-white shadow-xs"
                        : "border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Custom Speed ({speed.toFixed(2)}x)</span>
                  <span className="font-mono text-red-600">
                    New Duration: ~{formatTime(videoDuration / Math.max(0.25, speed))}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={4.0}
                  step={0.05}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-full accent-red-600 cursor-pointer"
                />
              </div>

              <label className="flex items-center gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={muteSpeedAudio}
                  onChange={(e) => setMuteSpeedAudio(e.target.checked)}
                  className="h-4 w-4 accent-red-600 rounded"
                />
                <div>
                  <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Mute Audio on Export (Silent Slow-Mo / Timelapse)
                  </div>
                  <div className="text-xs text-zinc-500">
                    Leave unchecked to keep pitch-corrected speech &amp; sound.
                  </div>
                </div>
              </label>
            </div>
          )}

          {/* 7. COMPRESS VIDEO CONTROLS */}
          {initialMode === "compress-video" && (
            <div className="space-y-5">
              <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <Minimize2 className="h-5 w-5 text-red-600" />
                <span>Video Compression &amp; Target Size</span>
              </h2>

              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    id: "discord",
                    label: "WhatsApp / Discord",
                    desc: "720p · CRF 28 · Fast Share",
                    crfVal: 28,
                    wVal: 720,
                    aud: "96k" as const,
                  },
                  {
                    id: "balanced",
                    label: "Balanced Web HD",
                    desc: "720p/1080p · Save ~60%",
                    crfVal: 25,
                    wVal: 1280,
                    aud: "128k" as const,
                  },
                  {
                    id: "max",
                    label: "Max Compression",
                    desc: "480p · CRF 31 · Email Size",
                    crfVal: 31,
                    wVal: 640,
                    aud: "64k" as const,
                  },
                  {
                    id: "custom",
                    label: "Custom Studio",
                    desc: "Fine-tune CRF & resolution",
                    crfVal: crf,
                    wVal: maxWidth,
                    aud: compressAudio,
                  },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setCompressPreset(p.id as any);
                      if (p.id !== "custom") {
                        setCrf(p.crfVal);
                        setMaxWidth(p.wVal);
                        setCompressAudio(p.aud);
                      }
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      compressPreset === p.id
                        ? "border-red-600 bg-red-50/80 dark:bg-red-950/40"
                        : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                      {p.label}
                    </div>
                    <div className="text-[11px] text-zinc-500">{p.desc}</div>
                  </button>
                ))}
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Compression Level (CRF {crf})</span>
                    <span className="font-mono text-red-600">
                      {crf <= 22 ? "High Visual Quality" : crf <= 27 ? "Balanced (~60% smaller)" : "Maximum Shrink (~80% smaller)"}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={18}
                    max={35}
                    step={1}
                    value={crf}
                    onChange={(e) => {
                      setCrf(Number(e.target.value));
                      setCompressPreset("custom");
                    }}
                    className="w-full accent-red-600 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Max Resolution Width
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { w: 1920, label: "1080p" },
                      { w: 1280, label: "720p" },
                      { w: 854, label: "480p" },
                      { w: 640, label: "360p" },
                    ].map((r) => (
                      <button
                        key={r.w}
                        type="button"
                        onClick={() => {
                          setMaxWidth(r.w);
                          setCompressPreset("custom");
                        }}
                        className={`py-2 px-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
                          maxWidth === r.w
                            ? "border-red-600 bg-red-600 text-white"
                            : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Audio Track Compression
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: "192k", label: "192k HQ" },
                      { id: "128k", label: "128k Std" },
                      { id: "64k", label: "64k Lite" },
                      { id: "mute", label: "Mute" },
                    ].map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setCompressAudio(a.id as any)}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold cursor-pointer ${
                          compressAudio === a.id
                            ? "border-red-600 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400"
                            : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 8. CROP & RESIZE VIDEO CONTROLS */}
          {initialMode === "crop-video" && (
            <div className="space-y-5">
              <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <Crop className="h-5 w-5 text-red-600" />
                <span>Aspect Ratio &amp; Social Dimensions</span>
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: "9:16", label: "9:16 Vertical", sub: "TikTok / Reels / Shorts" },
                  { id: "1:1", label: "1:1 Square", sub: "Instagram / Feed" },
                  { id: "16:9", label: "16:9 Widescreen", sub: "YouTube / HD" },
                  { id: "4:5", label: "4:5 Portrait", sub: "IG / FB Portrait" },
                  { id: "4:3", label: "4:3 Classic", sub: "Classic TV Frame" },
                ].map((ar) => (
                  <button
                    key={ar.id}
                    type="button"
                    onClick={() => setAspectRatio(ar.id as any)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      aspectRatio === ar.id
                        ? "border-red-600 bg-red-50/80 dark:bg-red-950/40"
                        : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                      {ar.label}
                    </div>
                    <div className="text-[10px] text-zinc-500">{ar.sub}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFitStyle("crop")}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    fitStyle === "crop"
                      ? "border-red-600 bg-red-50/70 dark:bg-red-950/40"
                      : "border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                    Center Fill Crop
                  </div>
                  <div className="text-[11px] text-zinc-500">Fills full frame without bars</div>
                </button>
                <button
                  type="button"
                  onClick={() => setFitStyle("pad")}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    fitStyle === "pad"
                      ? "border-red-600 bg-red-50/70 dark:bg-red-950/40"
                      : "border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                    Fit with Cinema Bars
                  </div>
                  <div className="text-[11px] text-zinc-500">Keeps entire frame + black pad</div>
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Target Output Resolution
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { h: 1080, label: "1080p Full HD" },
                    { h: 720, label: "720p HD" },
                    { h: 480, label: "480p Fast" },
                  ].map((res) => (
                    <button
                      key={res.h}
                      type="button"
                      onClick={() => setTargetHeight(res.h)}
                      className={`py-2 px-3 rounded-xl border text-xs font-extrabold cursor-pointer ${
                        targetHeight === res.h
                          ? "border-red-600 bg-red-600 text-white"
                          : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                      }`}
                    >
                      {res.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 9. ROTATE & FLIP VIDEO CONTROLS */}
          {initialMode === "rotate-video" && (
            <div className="space-y-5">
              <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <RotateCw className="h-5 w-5 text-red-600" />
                <span>Orientation &amp; Mirror Controls</span>
              </h2>

              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Rotation Angle (Live Previewed)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { deg: 90 as const, label: "90° Clockwise", sub: "Turn right" },
                    { deg: 270 as const, label: "90° Counter-CW", sub: "Turn left (270°)" },
                    { deg: 180 as const, label: "180° Upside Down", sub: "Invert vertically" },
                    { deg: 0 as const, label: "0° No Rotation", sub: "Use with Mirror Flip" },
                  ].map((r) => (
                    <button
                      key={r.deg}
                      type="button"
                      onClick={() => setRotation(r.deg)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        rotation === r.deg
                          ? "border-red-600 bg-red-50/80 dark:bg-red-950/40"
                          : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                      }`}
                    >
                      <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                        {r.label}
                      </div>
                      <div className="text-[11px] text-zinc-500">{r.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Mirror / Flip Axis
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFlipH((v) => !v)}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
                      flipH
                        ? "border-red-600 bg-red-50/80 dark:bg-red-950/40 text-red-700 dark:text-red-300"
                        : "border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    <FlipHorizontal className="h-4 w-4 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold">Flip Horizontal</div>
                      <div className="text-[10px] text-zinc-500">Left ↔ Right Mirror</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFlipV((v) => !v)}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
                      flipV
                        ? "border-red-600 bg-red-50/80 dark:bg-red-950/40 text-red-700 dark:text-red-300"
                        : "border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    <FlipVertical className="h-4 w-4 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold">Flip Vertical</div>
                      <div className="text-[10px] text-zinc-500">Top ↕ Bottom Flip</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 10. REVERSE VIDEO & BOOMERANG CONTROLS */}
          {initialMode === "reverse-video" && (
            <div className="space-y-5">
              <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <Rewind className="h-5 w-5 text-red-600" />
                <span>Reverse &amp; Boomerang Settings</span>
              </h2>

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => setBoomerang(false)}
                  className={`p-3.5 rounded-xl border text-left cursor-pointer ${
                    !boomerang
                      ? "border-red-600 bg-red-50/80 dark:bg-red-950/40"
                      : "border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                    Full Reverse Video (Play Backwards)
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5">
                    Reverses every video frame from the end of the clip back to the beginning.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setBoomerang(true)}
                  className={`p-3.5 rounded-xl border text-left cursor-pointer ${
                    boomerang
                      ? "border-red-600 bg-red-50/80 dark:bg-red-950/40"
                      : "border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                    Boomerang Ping-Pong Loop (Forward + Reverse)
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5">
                    Plays the clip forward and then immediately rewinds it backwards for a seamless social loop.
                  </div>
                </button>
              </div>

              {!boomerang && (
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Audio Track Handling
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "reverse", label: "Reverse Audio" },
                      { id: "mute", label: "Mute Audio" },
                      { id: "original", label: "Keep Forward" },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setReverseAudioMode(m.id as any)}
                        className={`py-2.5 px-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                          reverseAudioMode === m.id
                            ? "border-red-600 bg-red-600 text-white"
                            : "border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Primary Process CTA Button */}
          <button
            type="button"
            disabled={isProcessing}
            onClick={handleRunProcess}
            className="w-full py-3.5 px-6 rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-extrabold text-sm sm:text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <RefreshCw className="h-5 w-5 animate-spin" />
                <span>Processing in FFmpeg Studio...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                <span>
                  {initialMode === "trim-video" && "Cut & Export Trimmed MP4"}
                  {initialMode === "extract-audio-from-video" && `Extract Voice as ${audioFormat.toUpperCase()}`}
                  {initialMode === "add-audio-to-video" && "Mux Voice & Export MP4"}
                  {initialMode === "video-filters" && "Apply Filters & Render MP4"}
                  {initialMode === "mute-video" && "Mute Video & Export MP4"}
                  {initialMode === "video-speed-changer" && `Render ${speed}x Speed MP4`}
                  {initialMode === "compress-video" && `Compress Video (CRF ${crf})`}
                  {initialMode === "crop-video" && `Crop & Resize (${aspectRatio}) MP4`}
                  {initialMode === "rotate-video" && "Render Rotated / Flipped MP4"}
                  {initialMode === "reverse-video" && (boomerang ? "Create Boomerang Loop MP4" : "Reverse Video & Export MP4")}
                </span>
              </>
            )}
          </button>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Output Result Card */}
          {result && (
            <div className="p-4 rounded-2xl border-2 border-emerald-500/70 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Check className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                    Ready: {result.fileName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {result.sourceSizeBytes && result.sourceSizeBytes > result.sizeBytes && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold">
                      -{Math.round((1 - result.sizeBytes / result.sourceSizeBytes) * 100)}%
                    </span>
                  )}
                  <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400">
                    {formatBytes(result.sizeBytes)} · {formatTime(result.durationSec)}
                  </span>
                </div>
              </div>

              {result.outputType === "audio" ? (
                <audio src={resolveMediaUrl(result.outputUrl)} controls className="w-full h-10" />
              ) : (
                <video
                  src={resolveMediaUrl(result.outputUrl)}
                  controls
                  playsInline
                  className="w-full rounded-xl max-h-56 bg-black"
                />
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={resolveMediaUrl(result.outputUrl)}
                  download={result.fileName}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                >
                  <Download className="h-4 w-4" />
                  <span>Download {result.format}</span>
                </a>

                {result.outputType === "video" && (
                  <button
                    type="button"
                    onClick={handleUseResultAsSource}
                    className="py-2.5 px-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-bold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Repeat className="h-3.5 w-3.5" />
                    <span>Use as Source Video</span>
                  </button>
                )}

                {result.outputType === "audio" && (
                  <Link
                    href="/tools/voice-cloning"
                    className="py-2.5 px-3.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Clone This Voice</span>
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* How-To Guide Section */}
      <section className="space-y-6 pt-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 dark:text-zinc-50 text-center">
          How to Use {config.shortLabel} Online
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {config.howToSteps.map((step, idx) => (
            <div
              key={step.title}
              className="p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 space-y-2 shadow-xs"
            >
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                0{idx + 1}. Step {idx + 1}
              </div>
              <h3 className="text-lg font-bold text-zinc-950 dark:text-zinc-100">{step.title}</h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="w-full space-y-6 pt-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 dark:text-zinc-50 text-center">
          Frequently Asked Questions — {config.shortLabel}
        </h2>
        <dl className="divide-y divide-zinc-200 dark:divide-zinc-800 border-t border-b border-zinc-200 dark:border-zinc-800">
          {config.faqs.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={faq.question} className="py-5">
                <dt>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    className="w-full flex items-center justify-between text-left text-base sm:text-lg font-bold text-zinc-950 dark:text-zinc-100 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 text-zinc-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </dt>
                {isOpen && (
                  <dd className="mt-3 text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    {faq.answer}
                  </dd>
                )}
              </div>
            );
          })}
        </dl>
      </section>
    </div>
  );
}
