"use client";

import * as React from "react";
import {
  Mail,
  CheckCircle2,
  Send,
  AlertCircle,
  Clock,
  RefreshCw,
} from "lucide-react";
import { CustomSelect } from "@/components/ui/custom-select";
import { buildApiUrl } from "@/lib/api-base";

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "temp-mail.org",
  "10minutemail.com",
  "guerrillamail.com",
  "yopmail.com",
  "trashmail.com",
  "sharklasers.com",
  "getnada.com",
  "maildrop.cc",
  "throwawaymail.com",
  "fakeinbox.com",
]);

const TOPIC_OPTIONS = [
  { value: "bug-report", label: "Report a Bug or Conversion Issue" },
  { value: "feature-request", label: "Request a New Tool or Feature" },
  { value: "voice-ai-studio", label: "AI Voice Cloning, Presets & Video Dubbing" },
  { value: "video-gif-tools", label: "Video Studio & Animated GIF Tools" },
  { value: "image-pdf-tools", label: "Image Compression & PDF Utilities" },
  { value: "privacy-security", label: "Privacy, Security & Data Architecture" },
  { value: "partnership-general", label: "General Feedback or Partnership" },
];

interface FieldErrors {
  name?: string;
  email?: string;
  topic?: string;
  toolUrl?: string;
  message?: string;
  captcha?: string;
  form?: string;
}

async function computeSha256Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default function ContactPage() {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [topic, setTopic] = React.useState("feature-request");
  const [toolUrl, setToolUrl] = React.useState("");
  const [message, setMessage] = React.useState("");

  // Multi-field Honeypot states (must remain empty for legitimate users)
  const [websiteUrlHoneypot, setWebsiteUrlHoneypot] = React.useState("");
  const [companyFaxHoneypot, setCompanyFaxHoneypot] = React.useState("");
  const [formLoadedAt, setFormLoadedAt] = React.useState<number>(() => Date.now());

  // Security Challenge / reCAPTCHA verification state
  const [challengeId, setChallengeId] = React.useState<string>("");
  const [challengeNonce, setChallengeNonce] = React.useState<string>("");
  const [challengeToken, setChallengeToken] = React.useState<string>("");
  const [captchaState, setCaptchaState] = React.useState<"unverified" | "verifying" | "verified" | "error">("unverified");

  // Validation, Rate-Limit & Submission states
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [cooldownSeconds, setCooldownSeconds] = React.useState(0);
  const [ticketResult, setTicketResult] = React.useState<{
    ticketId: string;
    name: string;
    email: string;
    receivedAt: string;
  } | null>(null);

  const fetchNewChallenge = React.useCallback(async () => {
    try {
      setCaptchaState("unverified");
      setChallengeToken("");
      const res = await fetch(buildApiUrl("/api/contact/challenge"), { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to initialize security check");
      const data = await res.json();
      setChallengeId(String(data.challengeId || ""));
      setChallengeNonce(String(data.nonce || ""));
    } catch {
      setCaptchaState("error");
    }
  }, []);

  React.useEffect(() => {
    setFormLoadedAt(Date.now());
    fetchNewChallenge();

    // Restore active client cooldown if stored in sessionStorage
    try {
      const savedUntil = Number(sessionStorage.getItem("tst_contact_cooldown_until") || "0");
      if (savedUntil > Date.now()) {
        setCooldownSeconds(Math.ceil((savedUntil - Date.now()) / 1000));
      }
    } catch {
      // Ignore storage errors
    }
  }, [fetchNewChallenge]);

  // Countdown timer for rate limiting
  React.useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const validateFields = React.useCallback((): FieldErrors => {
    const nextErrors: FieldErrors = {};
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanToolUrl = toolUrl.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2 || cleanName.length > 80) {
      nextErrors.name = "Name must be between 2 and 80 characters.";
    } else if (/https?:\/\/|<[^>]+>/i.test(cleanName)) {
      nextErrors.name = "Name cannot contain URLs or HTML markup.";
    }

    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
    if (!emailRegex.test(cleanEmail) || cleanEmail.length > 160) {
      nextErrors.email = "Enter a valid email address (e.g., alex@domain.com).";
    } else {
      const domain = cleanEmail.split("@")[1] || "";
      if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
        nextErrors.email = "Temporary or disposable email addresses are blocked.";
      }
    }

    if (!TOPIC_OPTIONS.some((o) => o.value === topic)) {
      nextErrors.topic = "Please select a valid inquiry category.";
    }

    if (cleanToolUrl.length > 200) {
      nextErrors.toolUrl = "Tool reference must be under 200 characters.";
    }

    if (cleanMessage.length < 20) {
      nextErrors.message = `Please enter at least 20 characters (${Math.max(0, 20 - cleanMessage.length)} more needed).`;
    } else if (cleanMessage.length > 2000) {
      nextErrors.message = "Message cannot exceed 2,000 characters.";
    } else {
      const links = cleanMessage.match(/https?:\/\//gi) || [];
      if (links.length > 3) {
        nextErrors.message = "Maximum 3 links allowed per message to prevent spam.";
      }
    }

    if (captchaState !== "verified" || !challengeToken) {
      nextErrors.captcha = "Please check the 'I'm not a robot' box.";
    }

    return nextErrors;
  }, [name, email, topic, toolUrl, message, captchaState, challengeToken]);

  React.useEffect(() => {
    if (Object.keys(touched).length > 0) {
      setErrors(validateFields());
    }
  }, [name, email, topic, toolUrl, message, captchaState, challengeToken, touched, validateFields]);

  const handleVerifyCaptcha = async () => {
    if (captchaState === "verified" || captchaState === "verifying") return;
    setCaptchaState("verifying");
    setTouched((prev) => ({ ...prev, captcha: true }));

    try {
      let activeId = challengeId;
      let activeNonce = challengeNonce;
      if (!activeId || !activeNonce) {
        const res = await fetch(buildApiUrl("/api/contact/challenge"), { cache: "no-store" });
        if (!res.ok) throw new Error("Challenge request failed");
        const data = await res.json();
        activeId = String(data.challengeId || "");
        activeNonce = String(data.nonce || "");
        setChallengeId(activeId);
        setChallengeNonce(activeNonce);
      }

      // Brief interactive verification step + SHA-256 cryptographic proof
      await new Promise((r) => setTimeout(r, 450));
      const proof = await computeSha256Hex(`${activeId}:${activeNonce}:theswifttools-human-v1`);
      setChallengeToken(proof);
      setCaptchaState("verified");
    } catch {
      setCaptchaState("error");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      name: true,
      email: true,
      topic: true,
      toolUrl: true,
      message: true,
      captcha: true,
    });

    const validationErrors = validateFields();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0 || cooldownSeconds > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(buildApiUrl("/api/contact"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          toolUrl: toolUrl.trim(),
          message: message.trim(),
          website_url: websiteUrlHoneypot,
          company_fax: companyFaxHoneypot,
          formLoadedAt,
          challengeId,
          challengeToken,
        }),
      });

      const data = await res.json();

      if (res.status === 429) {
        const retrySec = Number(data.retryAfterSeconds) || 60;
        setCooldownSeconds(retrySec);
        try {
          sessionStorage.setItem("tst_contact_cooldown_until", String(Date.now() + retrySec * 1000));
        } catch {
          // Ignore storage errors
        }
        setErrors({
          form: data.error || `Rate limit active. Please wait ${retrySec} seconds before retrying.`,
        });
        await fetchNewChallenge();
        return;
      }

      if (!res.ok) {
        if (data.field) {
          setErrors({ [data.field]: data.error });
        } else {
          setErrors({ form: data.error || "Unable to submit message. Please check your inputs." });
        }
        if (data.code?.startsWith("CAPTCHA_")) {
          await fetchNewChallenge();
        }
        return;
      }

      const nextCooldown = Number(data.cooldownSeconds) || 60;
      setCooldownSeconds(nextCooldown);
      try {
        sessionStorage.setItem("tst_contact_cooldown_until", String(Date.now() + nextCooldown * 1000));
      } catch {
        // Ignore storage errors
      }

      setTicketResult({
        ticketId: data.ticketId || "TST-VERIFIED",
        name: name.trim(),
        email: email.trim(),
        receivedAt: data.receivedAt || new Date().toISOString(),
      });
    } catch {
      setErrors({
        form: "Network error while submitting your message. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetFormForAnother = async () => {
    setTicketResult(null);
    setMessage("");
    setToolUrl("");
    setTouched({});
    setErrors({});
    setFormLoadedAt(Date.now());
    await fetchNewChallenge();
  };

  const cleanMessageLen = message.trim().length;

  return (
    <div className="page-shell">
      {/* Page Header */}
      <section className="card-premium card-pad-lg space-y-3">
        <h1 className="type-tool-title text-zinc-950 dark:text-zinc-50">
          Contact <span className="heading-highlight">Us</span>
        </h1>
        <p className="type-lead max-w-2xl text-zinc-600 dark:text-zinc-300">
          Have a question, found a bug, or want to request a new tool? Send us a message below and our team will get back to you within 24 hours.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 grid-gap items-start">
        {/* Main Contact Form Card */}
        <div className="lg:col-span-8 card-premium card-pad-lg">
          {ticketResult ? (
            <div className="py-8 sm:py-10 text-center space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/70">
                <CheckCircle2 className="h-7 w-7" />
              </div>

              <div className="space-y-2">
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
                  Message Sent
                </h2>
                <p className="type-body max-w-md mx-auto text-zinc-600 dark:text-zinc-300">
                  Thanks, <strong className="text-zinc-950 dark:text-zinc-100">{ticketResult.name}</strong>. We&apos;ve received your message (Ref:{" "}
                  <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                    #{ticketResult.ticketId}
                  </span>
                  ) and will reply to{" "}
                  <strong className="text-zinc-950 dark:text-zinc-100">{ticketResult.email}</strong> shortly.
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={resetFormForAnother}
                  disabled={cooldownSeconds > 0}
                  className="btn-brand-primary px-6 py-3 text-sm sm:text-base inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {cooldownSeconds > 0 ? (
                    <>
                      <Clock className="h-4 w-4" />
                      <span className="tabular-digits">Wait {cooldownSeconds}s to send another</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Send Another Message</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="border-b border-zinc-200/80 dark:border-zinc-800/80 pb-4">
                <h2 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
                  Send a Message
                </h2>
              </div>

              {/* Global Form / Rate-Limit Error Banner */}
              {errors.form && (
                <div
                  role="alert"
                  className="flex items-start gap-3 p-4 rounded-xl border border-red-300/80 bg-red-50/90 dark:border-red-900/70 dark:bg-red-950/40 text-red-800 dark:text-red-200"
                >
                  <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <div className="text-sm font-medium leading-relaxed">{errors.form}</div>
                </div>
              )}

              {/* Off-screen Honeypot Trap Fields */}
              <div
                aria-hidden="true"
                className="fixed -left-[9999px] top-auto w-px h-px overflow-hidden opacity-0 pointer-events-none"
              >
                <label htmlFor="contact_website_url">Website URL</label>
                <input
                  id="contact_website_url"
                  name="website_url"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteUrlHoneypot}
                  onChange={(e) => setWebsiteUrlHoneypot(e.target.value)}
                />
                <label htmlFor="contact_company_fax">Company Fax</label>
                <input
                  id="contact_company_fax"
                  name="company_fax"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={companyFaxHoneypot}
                  onChange={(e) => setCompanyFaxHoneypot(e.target.value)}
                />
              </div>

              {/* Name & Email Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-name"
                    className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Jane Doe"
                    value={name}
                    onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                    onChange={(e) => setName(e.target.value)}
                    aria-invalid={Boolean(touched.name && errors.name)}
                    className={`h-11 w-full px-3.5 rounded-xl border bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition-all ${
                      touched.name && errors.name
                        ? "border-red-500 focus:ring-red-500"
                        : "border-zinc-300 dark:border-zinc-700 focus:ring-red-500"
                    }`}
                  />
                  {touched.name && errors.name && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400 flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.name}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-email"
                    className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Email <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={160}
                    placeholder="jane@example.com"
                    value={email}
                    onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={Boolean(touched.email && errors.email)}
                    className={`h-11 w-full px-3.5 rounded-xl border bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition-all ${
                      touched.email && errors.email
                        ? "border-red-500 focus:ring-red-500"
                        : "border-zinc-300 dark:border-zinc-700 focus:ring-red-500"
                    }`}
                  />
                  {touched.email && errors.email && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400 flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Topic & Optional Tool Reference Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Subject <span className="text-red-600">*</span>
                  </label>
                  <CustomSelect
                    value={topic}
                    onChange={(val) => {
                      setTopic(String(val));
                      setTouched((prev) => ({ ...prev, topic: true }));
                    }}
                    options={TOPIC_OPTIONS}
                    size="md"
                    className="w-full"
                  />
                  {touched.topic && errors.topic && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {errors.topic}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-tool"
                    className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Tool or Page <span className="font-normal text-zinc-400">(Optional)</span>
                  </label>
                  <input
                    id="contact-tool"
                    type="text"
                    maxLength={200}
                    placeholder="e.g., Compress Image, Voice Cloning"
                    value={toolUrl}
                    onBlur={() => setTouched((prev) => ({ ...prev, toolUrl: true }))}
                    onChange={(e) => setToolUrl(e.target.value)}
                    className="h-11 w-full px-3.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
                  />
                  {touched.toolUrl && errors.toolUrl && (
                    <p className="text-xs font-medium text-red-600 dark:text-red-400">
                      {errors.toolUrl}
                    </p>
                  )}
                </div>
              </div>

              {/* Message Field */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Message <span className="text-red-600">*</span>
                  </label>
                  <span className="text-xs text-zinc-400 dark:text-zinc-500 tabular-digits">
                    {cleanMessageLen} / 2,000
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  required
                  rows={5}
                  maxLength={2000}
                  placeholder="How can we help?"
                  value={message}
                  onBlur={() => setTouched((prev) => ({ ...prev, message: true }))}
                  onChange={(e) => setMessage(e.target.value)}
                  aria-invalid={Boolean(touched.message && errors.message)}
                  className={`w-full p-3.5 rounded-xl border bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none focus:ring-2 transition-all resize-y leading-relaxed ${
                    touched.message && errors.message
                      ? "border-red-500 focus:ring-red-500"
                      : "border-zinc-300 dark:border-zinc-700 focus:ring-red-500"
                  }`}
                />
                {touched.message && errors.message && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400 flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.message}</span>
                  </p>
                )}
              </div>

              {/* Simple Human Verification Checkbox */}
              <div className="space-y-1.5">
                <div
                  onClick={handleVerifyCaptcha}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 transition-colors cursor-pointer select-none ${
                    touched.captcha && errors.captcha
                      ? "border-red-400 bg-red-50/40 dark:border-red-800 dark:bg-red-950/20"
                      : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 hover:border-zinc-300 dark:hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={captchaState === "verified"}
                      aria-label="I'm not a robot"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleVerifyCaptcha();
                      }}
                      className={`h-5 w-5 rounded border flex items-center justify-center transition-all cursor-pointer ${
                        captchaState === "verified"
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : captchaState === "verifying"
                            ? "border-red-500 bg-red-50 dark:bg-red-950/50"
                            : "border-zinc-400 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                      }`}
                    >
                      {captchaState === "verifying" ? (
                        <RefreshCw className="h-3.5 w-3.5 text-red-600 animate-spin" />
                      ) : captchaState === "verified" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                      ) : null}
                    </button>

                    <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                      {captchaState === "verified"
                        ? "Verified"
                        : captchaState === "verifying"
                          ? "Verifying..."
                          : "I'm not a robot"}
                    </span>
                  </div>

                  {captchaState === "error" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fetchNewChallenge();
                      }}
                      className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      Retry
                    </button>
                  )}
                </div>

                {touched.captcha && errors.captcha && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400 flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.captcha}</span>
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting || cooldownSeconds > 0}
                className="w-full h-12 btn-brand-primary text-sm sm:text-base inline-flex items-center justify-center gap-2 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : cooldownSeconds > 0 ? (
                  <>
                    <Clock className="h-4 w-4" />
                    <span className="tabular-digits">Please wait {cooldownSeconds}s</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Send Message</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Sidebar Info */}
        <div className="lg:col-span-4 space-y-5">
          <div className="card-premium p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400 border border-red-200/60 dark:border-red-800/60 shrink-0">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-50">Email Support</h3>
                <a
                  href="mailto:support@theswifttools.com"
                  className="text-sm font-medium text-red-600 dark:text-red-400 hover:underline"
                >
                  support@theswifttools.com
                </a>
              </div>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70">
              Reporting a conversion issue? Mention the tool name and file format (e.g., WebP, MP4, WAV, PDF) so we can reproduce it quickly.
            </p>
          </div>

          <div className="card-premium p-6 space-y-4">
            <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-50">Common Questions</h3>
            <div className="space-y-3.5">
              <div>
                <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Can I request a new tool or voice preset?
                </h4>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                  Yes — choose &ldquo;Request a New Tool or Feature&rdquo; in the subject dropdown and let us know what you need.
                </p>
              </div>
              <div className="pt-3 border-t border-zinc-200/70 dark:border-zinc-800/70">
                <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Are my files stored on your servers?
                </h4>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                  Browser utilities (PDF, Image, GIF, Video cutter, Calculators) run locally on your device and never store your files.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
