"use client";

import * as React from "react";
import { Play, ChevronDown, FileText } from "lucide-react";
import { SuiteScrollNav } from "@/components/ui/suite-scroll-nav";

const VIDEO_CHAPTERS = [
  {
    label: "The Problem",
    timeLabel: "0:00",
    startSec: 0,
    endSec: 24,
    transcriptSegment:
      "Every single day, creators, students, and professionals waste hours jumping between dozens of websites just to finish simple digital tasks. You try to trim a video and you get hit with a watermark. You try to clone a voice or dub a clip and you hit a paywall. You try to compress an image or merge a confidential PDF and you are forced to wait in a slow upload queue.",
  },
  {
    label: "65+ Browser Tools",
    timeLabel: "0:24",
    startSec: 24,
    endSec: 37,
    transcriptSegment:
      "Welcome to TheSwiftTools—the all-in-one, privacy-first creative and utility workspace that brings over 65 professional tools together in one place, completely free and right inside your browser.",
  },
  {
    label: "24kHz AI Voice & Babar",
    timeLabel: "0:37",
    startSec: 37,
    endSec: 68,
    transcriptSegment:
      "At the heart of our platform is the AI Voice and Audio Studio. Whether you are a content creator, podcaster, or sports fan, you can generate ultra-realistic speech in under three seconds using our pre-calibrated 24kHz Babar Azam AI Voice Generator in English, Urdu, or Hindi. Upload a short audio clip or an iPhone Voice Memo to clone any voice across more than 600 languages, transcribe long recordings into clean text in one click, or dub entire videos into multiple languages with synchronized subtitles.",
  },
  {
    label: "Online Video Studio",
    timeLabel: "1:08",
    startSec: 68,
    endSec: 92,
    transcriptSegment:
      "Next, step into our Online Video Studio. Without installing heavy software, you can cut and trim videos with lossless precision, extract clean voice tracks as high-bitrate MP3 or WAV files, or mix a brand-new voiceover and background music directly onto your video. Transform flat footage with 8 cinema color-grading filters, crop widescreen videos into vertical formats for TikTok, Reels, and Shorts, or record your desktop screen in Full HD with zero watermarks.",
  },
  {
    label: "Animated GIF Studio",
    timeLabel: "1:32",
    startSec: 92,
    endSec: 114,
    transcriptSegment:
      "Need eye-catching animations? Our Animated GIF Studio converts any video into a smooth looping GIF in seconds. Shrink oversized GIFs by up to 75 percent for Discord and Slack, create seamless Boomerang loops, add bold captions, or split any GIF into individual PNG frames.",
  },
  {
    label: "Image, PDF & Calculators",
    timeLabel: "1:54",
    startSec: 114,
    endSec: 171,
    transcriptSegment:
      "And for your everyday files and calculations, TheSwiftTools has you covered. Drag our interactive before-and-after split-screen slider to compress WebP, JPEG, and PNG images down to exact 20, 50, or 100 kilobyte portal limits without losing sharpness. Merge, split, and compress private PDF documents directly in your device memory with zero cloud uploads, and run instant salary tax, loan EMI, and GPA calculations whenever you need them. No sign-ups. No watermarks. No daily limits.",
  },
];

interface WalkthroughVideoPlayerProps {
  id?: string;
  showCaptionBar?: boolean;
}

export function WalkthroughVideoPlayer({
  id,
  showCaptionBar = true,
}: WalkthroughVideoPlayerProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [showTranscript, setShowTranscript] = React.useState(false);

  const seekToChapter = (startSec: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = startSec;
    vid.play().catch(() => {});
    setCurrentTime(startSec);
  };

  return (
    <figure
      id={id}
      itemScope
      itemType="https://schema.org/VideoObject"
      className="card-premium w-full overflow-hidden rounded-2xl sm:rounded-3xl p-2 sm:p-3.5 flex flex-col gap-3"
    >
      <meta
        itemProp="name"
        content="TheSwiftTools — Official Platform Walkthrough (AI Voice, Video, GIF, Image & PDF Suite)"
      />
      <meta
        itemProp="description"
        content="Complete 2-minute 51-second overview of TheSwiftTools showcasing 65+ free browser utilities: 24kHz AI Voice Cloning, Babar Azam Voice Generator, AI Video Dubbing, Lossless Video Trimmer & Voice Extractor, Animated GIF Studio, Split-Screen Image Compressor, and Private PDF Tools."
      />
      <meta itemProp="duration" content="PT2M51S" />
      <meta itemProp="uploadDate" content="2026-11-02T00:00:00Z" />
      <meta itemProp="thumbnailUrl" content="/assets/aistudio/intro-video-poster.jpg" />
      <meta itemProp="contentUrl" content="/assets/aistudio/theswifttools-intro_90b128f1.mp4" />
      <meta itemProp="inLanguage" content="en" />

      <div className="w-full overflow-hidden rounded-xl sm:rounded-2xl bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800/80">
        <video
          ref={videoRef}
          controls
          playsInline
          preload="metadata"
          poster="/assets/aistudio/intro-video-poster.svg"
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          title="TheSwiftTools — 65+ Free AI Voice, Video, GIF, Image & PDF Tools Walkthrough"
          aria-label="TheSwiftTools official platform introduction video"
          className="w-full aspect-video object-cover block"
        >
          <source src="/assets/aistudio/theswifttools-intro_90b128f1.mp4" type="video/mp4" />
          <track
            kind="captions"
            src="/assets/aistudio/theswifttools-intro.vtt"
            srcLang="en"
            label="English Captions"
            default
          />
          <track
            kind="chapters"
            src="/assets/aistudio/theswifttools-intro-chapters.vtt"
            srcLang="en"
            label="Chapters"
            default
          />
          Your browser does not support HTML5 video. Download the walkthrough at /assets/aistudio/theswifttools-intro_90b128f1.mp4.
        </video>
      </div>

      {/* Interactive Chapter Timestamp Selector with Edge Chevrons */}
      <SuiteScrollNav ariaLabel="Video Chapters">
        {VIDEO_CHAPTERS.map((chap) => {
          const isActive =
            currentTime >= chap.startSec &&
            currentTime < chap.endSec &&
            currentTime > 0;
          return (
            <button
              key={chap.timeLabel}
              type="button"
              data-active={isActive}
              onClick={() => seekToChapter(chap.startSec)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                isActive
                  ? "bg-red-600 text-white shadow-sm shadow-red-600/20"
                  : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-red-600 dark:hover:text-red-400"
              }`}
            >
              <Play
                className={`h-3 w-3 shrink-0 ${
                  isActive ? "fill-white text-white" : "text-red-600 dark:text-red-400"
                }`}
              />
              <span className="font-mono text-[11px] opacity-85">{chap.timeLabel}</span>
              <span>{chap.label}</span>
            </button>
          );
        })}
      </SuiteScrollNav>

      {showCaptionBar && (
        <figcaption className="px-2 pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
          <span className="font-medium">
            <strong className="text-zinc-950 dark:text-zinc-100">
              Official Platform Walkthrough (2:51)
            </strong>{" "}
            — Click any chapter above to jump directly to AI Voice, Video, GIF, Image, or PDF demos.
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              aria-expanded={showTranscript}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
              <span>{showTranscript ? "Hide Transcript" : "Read Transcript"}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  showTranscript ? "rotate-180" : ""
                }`}
              />
            </button>
            <span className="font-mono text-xs text-red-600 dark:text-red-400 uppercase tracking-wider">
              Full HD • CC
            </span>
          </div>
        </figcaption>
      )}

      {/* Interactive Timestamped Transcript Drawer (Always in DOM for SEO itemProp="transcript") */}
      <div
        itemProp="transcript"
        className={
          showTranscript
            ? "mx-1 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 p-4 sm:p-5 space-y-3 text-left"
            : "sr-only"
        }
      >
        <div className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Full Walkthrough Transcript (Click any timestamp to jump)
        </div>
        <div className="space-y-2.5">
          {VIDEO_CHAPTERS.map((chap) => (
            <div
              key={chap.timeLabel}
              onClick={() => seekToChapter(chap.startSec)}
              className="group flex items-start gap-3 p-2.5 rounded-xl hover:bg-white dark:hover:bg-zinc-900 border border-transparent hover:border-zinc-200/80 dark:hover:border-zinc-800 transition-all cursor-pointer"
            >
              <span className="px-2 py-0.5 rounded-md bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 font-mono text-xs font-bold shrink-0 mt-0.5 group-hover:bg-red-600 group-hover:text-white transition-colors">
                {chap.timeLabel}
              </span>
              <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                <strong className="font-bold text-zinc-950 dark:text-zinc-100 mr-1.5">
                  {chap.label}:
                </strong>
                {chap.transcriptSegment}
              </p>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
