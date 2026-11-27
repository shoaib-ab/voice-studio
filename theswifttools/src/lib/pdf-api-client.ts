export interface InspectedPdfPage {
  pageNumber: number;
  width: number;
  height: number;
  rotation: number;
  thumbnailDataUrl: string | null;
}

export interface PdfInspectResult {
  fileName: string;
  fileSize: number;
  pageCount: number;
  pages: InspectedPdfPage[];
}

function getApiBase(): string {
  if (typeof window === "undefined") return "";
  const envUrl = (import.meta as any)?.env?.VITE_API_URL || (typeof process !== "undefined" ? (process as any)?.env?.NEXT_PUBLIC_API_URL : "");
  return envUrl ? String(envUrl).replace(/\/$/, "") : "";
}

export async function warmPdfSession(): Promise<void> {
  try {
    await fetch(`${getApiBase()}/api/pdf/ping?t=${Date.now()}`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    // Ignore transient network errors
  }
}

// Start background session heartbeat in browser
if (typeof window !== "undefined") {
  warmPdfSession();
  setInterval(() => {
    warmPdfSession();
  }, 90_000);
}

export async function postPdfJson<T = any>(url: string, body: FormData): Promise<T> {
  const fullUrl = `${getApiBase()}${url}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    await warmPdfSession();
    const res = await fetch(fullUrl, {
      method: "POST",
      body,
      credentials: "include",
    });
    const text = await res.text();
    const trimmed = text.trim();

    if (res.status === 409 || trimmed.startsWith("<!doctype") || trimmed.startsWith("<html")) {
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 250));
        continue;
      }
      throw new Error("Session token refreshed. Please click the button once more.");
    }

    let parsed: any;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(`Invalid JSON response from ${url}`);
    }

    if (!res.ok) {
      throw new Error(parsed?.error || parsed?.detail || `Request failed (${res.status})`);
    }
    return parsed as T;
  }
  throw new Error("Request failed after retries");
}

export async function postPdfBinary(
  url: string,
  body: FormData
): Promise<{ blob: Blob; headers: Headers }> {
  const fullUrl = `${getApiBase()}${url}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    await warmPdfSession();
    const res = await fetch(fullUrl, {
      method: "POST",
      body,
      credentials: "include",
    });

    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (res.status === 409 || contentType.includes("text/html")) {
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 250));
        continue;
      }
      throw new Error("Session token refreshed. Please click the button once more.");
    }

    if (!res.ok) {
      let errMsg = `Server error (${res.status})`;
      try {
        const errJson = await res.json();
        errMsg = errJson?.error || errJson?.detail || errMsg;
      } catch {
        // Ignore
      }
      throw new Error(errMsg);
    }

    const blob = await res.blob();
    return { blob, headers: res.headers };
  }
  throw new Error("Request failed after retries");
}

export async function inspectPdfPages(fileOrBlob: File | Blob, fileName = "document.pdf"): Promise<PdfInspectResult> {
  const fd = new FormData();
  const file =
    fileOrBlob instanceof File
      ? fileOrBlob
      : new File([fileOrBlob], fileName, { type: "application/pdf" });
  fd.append("file", file);
  return postPdfJson<PdfInspectResult>("/api/pdf/inspect", fd);
}

export async function fetchSamplePdf(
  type: "report" | "invoice" | "slides" = "report",
  fileName = "theswifttools-sample.pdf"
): Promise<File> {
  await warmPdfSession();
  const res = await fetch(`${getApiBase()}/api/pdf/sample?type=${type}`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to load sample PDF");
  const blob = await res.blob();
  return new File([blob], fileName, { type: "application/pdf" });
}

export async function fetchSampleDocx(
  fileName = "TheSwiftTools_Enterprise_Proposal.docx"
): Promise<File> {
  await warmPdfSession();
  const res = await fetch(`${getApiBase()}/api/pdf/sample-docx`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to load sample Word document");
  const blob = await res.blob();
  return new File(
    [blob],
    fileName,
    {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }
  );
}
