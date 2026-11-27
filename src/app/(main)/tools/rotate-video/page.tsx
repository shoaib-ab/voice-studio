import * as React from "react";
import type { Metadata } from "next";
import { VideoStudioTool } from "@/components/tools/video-studio-tool";

export const metadata: Metadata = {
  title: "Rotate & Flip Video Online Free — Rotate MP4 90°, 180° & Mirror | TheSwiftTools",
  description:
    "Rotate sideways or upside-down MP4, MOV, and WebM videos by 90°, 180°, or 270° and flip/mirror videos horizontally or vertically online.",
  alternates: { canonical: "/tools/rotate-video" },
};

export default function RotateVideoPage() {
  return <VideoStudioTool initialMode="rotate-video" />;
}
