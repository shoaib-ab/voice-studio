import * as React from "react";
import type { Metadata } from "next";
import { VideoStudioTool } from "@/components/tools/video-studio-tool";

export const metadata: Metadata = {
  title: "Compress Video Online Free — Reduce MP4, MOV & WebM File Size | TheSwiftTools",
  description:
    "Compress MP4, MOV, and WebM videos online by up to 80% without losing visual clarity. Shrink videos for Discord, WhatsApp, email, and web uploads.",
  alternates: { canonical: "/tools/compress-video" },
};

export default function CompressVideoPage() {
  return <VideoStudioTool initialMode="compress-video" />;
}
