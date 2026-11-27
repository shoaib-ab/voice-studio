"use client";

import * as React from "react";
import { GifStudioTool, GIF_SUITE_TOOLS } from "@/components/tools/gif-studio-tool";

const cfg = GIF_SUITE_TOOLS["video-to-gif"];

export default function VideoToGifPage() {
  return <GifStudioTool initialMode="video-to-gif" />;
}
