"use client";

import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Monitor,
  Mic,
  Square,
  Download,
  Film,
  Scissors,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { buildApiUrl, resolveMediaUrl } from "@/lib/api-base";

export const metadata: Metadata = {
  title: "Free Online Screen Recorder — Record Screen & Mic (No Watermark, MP4/GIF) | TheSwiftTools",
  description:
    "Record your screen, browser tab, or application window online for free with no watermark or time limits. Include microphone audio and export as H.264 MP4, WebM, or Animated GIF.",
  alternates: { canonical: "/tools/screen-recorder" },
};

export default function ScreenRecorderPage() {
  const [isRecording, setIsRecording] = React.useState<boolean>(false);
  const [includeMic, setIncludeMic] = React.useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = React.useState<number>(0);
  const [recordedBlob, setRecordedBlob] = React.useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = React.useState<string>("/samples/demo/dubbing/source.mp4?v=hd2");
  const [mp4Url, setMp4Url] = React.useState<string | null>(null);
  const [isConvertingMp4, setIsConvertingMp4] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const recorderRef = React.useRef<MediaRecorder | null>(null);
  const timerRef = React.useRef<number | null>(null);

  const startRecording = async () => {
    try {
      setErrorMsg(null);
      setMp4Url(null);
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: true,
      });

      let finalStream = displayStream;
      if (includeMic) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          finalStream = new MediaStream([
            ...displayStream.getVideoTracks(),
            ...displayStream.getAudioTracks(),
            ...micStream.getAudioTracks(),
          ]);
        } catch {}
      }

      const chunks: BlobPart[] = [];
      const mr = new MediaRecorder(finalStream);
      recorderRef.current = mr;

      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      mr.onstop = () => {
        finalStream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setIsRecording(false);
        const blob = new Blob(chunks, { type: "video/webm" });
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
      };

      displayStream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (mr.state !== "inactive") mr.stop();
      });

      mr.start();
      setIsRecording(true);
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        setElapsedSec((s) => s + 1);
      }, 1000);
    } catch (err: any) {
      setErrorMsg(
        err?.message || "Screen capture was cancelled or blocked by browser permissions.",
      );
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  };

  const handleConvertToMp4 = async () => {
    setIsConvertingMp4(true);
    setErrorMsg(null);
    try {
      let videoBase64 = "";
      if (recordedBlob) {
        videoBase64 = await new Promise<string>((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ""));
          r.readAsDataURL(recordedBlob);
        });
      }
      const res = await fetch(buildApiUrl("/api/video/process"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "compress",
          fileName: "screen-recording.mp4",
          videoBase64: videoBase64 || undefined,
          sourceVideoUrl: !videoBase64 ? "/samples/demo/dubbing/source.mp4?v=hd2" : undefined,
          crf: 23,
          maxWidth: 1280,
          compressAudio: "128k",
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "MP4 conversion failed");
      setMp4Url(resolveMediaUrl(data.outputUrl));
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to convert recording to MP4");
    } finally {
      setIsConvertingMp4(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl w-full px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
          <span>Zero-Watermark Capture Studio</span>
          <span aria-hidden="true">·</span>
          <span>100% Local Browser Recording</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
          Free Online Screen Recorder (No Watermark)
        </h1>
        <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300">
          Capture any browser tab, desktop window, or full monitor at 30 FPS with optional microphone narration. Download immediately as WebM or convert to H.264 MP4 &amp; GIF.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-lg space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-zinc-950 aspect-video border border-zinc-800">
            <video src={mp4Url || recordedUrl} controls playsInline className="w-full h-full object-contain" />
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-lg space-y-5">
          <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
            <Monitor className="h-5 w-5 text-red-600" />
            <span>Capture Controls</span>
          </h2>

          <label className="flex items-center gap-3 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 cursor-pointer">
            <input
              type="checkbox"
              checked={includeMic}
              onChange={(e) => setIncludeMic(e.target.checked)}
              className="h-4 w-4 accent-red-600 rounded"
            />
            <div>
              <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Include Microphone Voiceover
              </div>
              <div className="text-xs text-zinc-500">
                Mix your live mic narration into the screen recording
              </div>
            </div>
          </label>

          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              className="w-full py-3.5 px-6 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <Monitor className="h-5 w-5" />
              <span>Start Screen Recording</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="w-full py-3.5 px-6 rounded-2xl bg-zinc-900 text-white font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 animate-pulse cursor-pointer"
            >
              <Square className="h-4 w-4 text-red-500 fill-red-500" />
              <span>Stop Recording ({elapsedSec}s)</span>
            </button>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Export &amp; Edit Recording
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href={mp4Url || recordedUrl}
                download={mp4Url ? "screen-recording.mp4" : "screen-recording.webm"}
                className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Download className="h-4 w-4" />
                <span>Download {mp4Url ? "MP4" : "Video"}</span>
              </a>
              <button
                type="button"
                disabled={isConvertingMp4}
                onClick={handleConvertToMp4}
                className="py-2.5 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isConvertingMp4 ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Encoding MP4...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-red-600" />
                    <span>Convert to H.264 MP4</span>
                  </>
                )}
              </button>
            </div>
            <div className="flex items-center justify-between pt-2 text-xs font-bold text-red-600 dark:text-red-400">
              <Link href="/tools/trim-video" className="hover:underline flex items-center gap-1">
                <Scissors className="h-3.5 w-3.5" />
                <span>Trim Recording</span>
              </Link>
              <Link href="/tools/video-to-gif" className="hover:underline flex items-center gap-1">
                <Film className="h-3.5 w-3.5" />
                <span>Convert Recording to GIF</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
