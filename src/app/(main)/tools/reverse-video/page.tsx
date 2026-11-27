import * as React from "react";
import type { Metadata } from "next";
import { VideoStudioTool } from "@/components/tools/video-studio-tool";

export const metadata: Metadata = {
  title: "Reverse Video Online Free — Play MP4 Backwards & Boomerang Maker | TheSwiftTools",
  description:
    "Reverse MP4, MOV, and WebM videos online to play backwards or create a seamless Ping-Pong Boomerang video loop with reversed or muted audio.",
  alternates: { canonical: "/tools/reverse-video" },
};

export default function ReverseVideoPage() {
  return <VideoStudioTool initialMode="reverse-video" />;
}
