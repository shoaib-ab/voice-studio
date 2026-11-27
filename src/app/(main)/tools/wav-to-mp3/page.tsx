import type { Metadata } from "next";
import Link from "next/link";
import { VoiceStudioToolEmbed } from "@/components/tools/voice-studio-embed";

export const metadata: Metadata = {
  title:
    "WAV to MP3 & iPhone Voice Memo (.M4A) to Computer Converter | TheSwiftTools",
  description:
    "Convert WAV to MP3 (320kbps) or copy & convert iPhone Voice Memos (.m4a) to MP3/WAV on Windows PC and Mac. Includes -16 LUFS loudness normalization and silence trimming.",
  keywords: [
    "wav to mp3 converter",
    "how to copy iphone voice memos to computer",
    "how to copy voice memos from iphone to computer",
    "how to copy voice memos from iphone to pc",
    "how to copy iphone voice memos to pc",
    "how to copy voice memos from iphone to mac",
    "how do i copy voice memos from iphone to computer",
    "iphone voice memo m4a to mp3 converter",
    "audio loudness normalizer online",
  ],
  alternates: { canonical: "/tools/wav-to-mp3" },
};

const FAQS = [
  {
    q: "How to copy iPhone Voice Memos to a computer (Windows PC or Mac)?",
    a: "1) Open the Voice Memos app on your iPhone and select the recording. 2) Tap the three dots (...) and tap Share. 3) For Windows PC, choose 'Save to Files' (iCloud Drive), Google Drive, or Email; for Mac, choose AirDrop or iCloud sync. 4) Once the .m4a file is on your computer, drop it into the converter above to convert it into universally playable MP3 or WAV format.",
  },
  {
    q: "Why won't my iPhone Voice Memo (.m4a) play in some Windows PC programs?",
    a: "Apple's Voice Memos app records in an MPEG-4 Audio (.m4a / ALAC or AAC) container that many older Windows media players, video editors, and web portals reject. Converting the .m4a file to 192kbps or 320kbps MP3 or 16-bit PCM WAV makes it 100% compatible with every PC and Mac program.",
  },
  {
    q: "How do I convert a WAV or M4A file to a 320kbps MP3 online?",
    a: "Upload your WAV or iPhone .M4A file in the converter above, select MP3 as the target format, choose 320k bitrate, and click Convert. Your high-bitrate MP3 is encoded via FFmpeg and ready to download in seconds.",
  },
  {
    q: "What does the -16 LUFS / -1.0 dBFS loudness normalizer do?",
    a: "It applies EBU R128 broadcast loudness normalization so quiet iPhone voice memos or microphone recordings are boosted cleanly without clipping, matching the standard loudness target used by YouTube, Spotify, and Apple Podcasts.",
  },
  {
    q: "How can I copy the text transcript or clone a voice from an iPhone Voice Memo?",
    a: "To extract and copy the written text from a Voice Memo, open our Audio to Text Transcriber (/tools/speech-to-text). To copy or clone the speaker's voice with AI, upload the memo into our AI Voice Cloning Studio (/tools/voice-cloning).",
  },
];

const WAV_TO_MP3_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "WAV to MP3 & iPhone Voice Memo (.M4A) Converter Studio",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Windows PC, macOS, iOS, Android, Web Browser",
      url: "https://theswifttools.com/tools/wav-to-mp3",
      description:
        "Convert WAV, MP3, and iPhone Voice Memos (.m4a) on PC or Mac with -16 LUFS loudness normalization and automatic silence trimming.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "HowTo",
      name: "How to Copy Voice Memos from iPhone to Computer (PC & Mac) and Convert to MP3",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Share Voice Memo from iPhone",
          text: "Open the Voice Memos app on iPhone, tap the '...' icon on your recording, and share via iCloud Drive, Email, Google Drive (for Windows PC), or AirDrop (for Mac).",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "Drop the .M4A File into the Audio Studio",
          text: "On your PC or Mac, drag the downloaded .m4a file into the converter above and select MP3 (up to 320kbps) or WAV.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Normalize & Download to Computer",
          text: "Click Convert to normalize loudness (-16 LUFS), strip dead air, and save the universally compatible MP3/WAV file to your computer.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

export default function WavToMp3Page() {
  return (
    <div className="space-y-12 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WAV_TO_MP3_JSON_LD) }}
      />

      <VoiceStudioToolEmbed
        kind="wav-to-mp3"
        titlePrefix="WAV to MP3 &"
        titleHighlight="iPhone Voice Memo (.M4A) Studio"
        description="Convert WAV, MP3, and iPhone Voice Memos (.m4a) on PC or Mac, normalize loudness (-16 LUFS / -1 dBFS), strip silence, and prepare 24kHz mono voice cloning clips."
      />

      <section className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: "01",
              title: "Upload WAV, MP3 or iPhone .M4A Memo",
              desc: "Drop any iPhone Voice Memo (.m4a), uncompressed WAV recording, or video file up to 150 MB—or test immediately with the built-in studio sample.",
            },
            {
              step: "02",
              title: "Choose Format, Bitrate & Mastering",
              desc: "Select MP3 (up to 320kbps), WAV (24kHz/44.1kHz/48kHz), M4A, or OGG, and toggle -16 LUFS normalization and silence removal.",
            },
            {
              step: "03",
              title: "Preview & Save to PC or Mac",
              desc: "Audition your transcoded and loudness-normalized audio in the studio player and download the finished file to your computer in one click.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 p-6 shadow-xs"
            >
              <div className="text-xs font-mono font-bold text-red-600 dark:text-red-400 mb-2">
                STEP {item.step}
              </div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-2">
                {item.title}
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Dedicated PC vs Mac Step-by-Step Comparison Table for iPhone Voice Memos */}
        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
              How to Copy Voice Memos from iPhone to Computer (Windows PC &amp; Mac)
            </h2>
            <div className="flex gap-3 text-xs font-bold">
              <Link href="/tools/speech-to-text" className="text-red-600 dark:text-red-400 hover:underline">
                Copy Transcript →
              </Link>
              <Link href="/tools/voice-cloning" className="text-red-600 dark:text-red-400 hover:underline">
                Clone Voice with AI →
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                  <th className="py-2.5 pr-4 font-bold">Method</th>
                  <th className="py-2.5 px-4 font-bold">Best For</th>
                  <th className="py-2.5 pl-4 font-bold">Exact Steps to Copy &amp; Convert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300">
                <tr>
                  <td className="py-3 pr-4 font-bold text-zinc-900 dark:text-zinc-100">
                    iCloud Drive / Files App
                  </td>
                  <td className="py-3 px-4">Windows PC &amp; Mac (Multiple Memos)</td>
                  <td className="py-3 pl-4">
                    In iPhone Voice Memos → tap <strong>Share → Save to Files</strong> → open <code>icloud.com/iclouddrive</code> on your PC/Mac → download <code>.m4a</code> → convert to MP3/WAV above.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-zinc-900 dark:text-zinc-100">
                    AirDrop / Voice Memos Sync
                  </td>
                  <td className="py-3 px-4">Mac (macOS)</td>
                  <td className="py-3 pl-4">
                    Tap <strong>Share → AirDrop</strong> to your Mac. Drag the received <code>.m4a</code> recording from Downloads into the converter above to export 320kbps MP3.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-zinc-900 dark:text-zinc-100">
                    Email / Google Drive
                  </td>
                  <td className="py-3 px-4">Windows 10 / 11 PC (No iTunes Required)</td>
                  <td className="py-3 pl-4">
                    Tap <strong>Share → Mail or Drive</strong>, open on your Windows PC, and upload here to convert <code>.m4a</code> to standard Windows MP3 or WAV.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60 p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Frequently Asked Questions — Copy iPhone Voice Memos to Computer &amp; WAV to MP3
          </h2>
          <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
            {FAQS.map((faq) => (
              <div key={faq.q} className="py-4 first:pt-0 last:pb-0">
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">{faq.q}</h3>
                <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
