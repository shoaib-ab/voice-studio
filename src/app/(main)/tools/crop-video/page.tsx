import * as React from "react";
import type { Metadata } from "next";
import { VideoStudioTool } from "@/components/tools/video-studio-tool";

export const metadata: Metadata = {
  title: "Crop & Resize Video Online Free — 9:16 TikTok, 1:1 Square, 16:9 | TheSwiftTools",
  description:
    "Crop and resize MP4, MOV, and WebM videos online for TikTok (9:16), Instagram Reels, YouTube (16:9), and 1:1 square posts.",
  alternates: { canonical: "/tools/crop-video" },
};

export default function CropVideoPage() {
  return <VideoStudioTool initialMode="crop-video" />;
}
