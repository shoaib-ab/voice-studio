import express from 'express';
import multer from 'multer';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import mammoth from 'mammoth';
import JSZip from 'jszip';

const execFileAsync = promisify(execFile);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 80 * 1024 * 1024 }, // 80 MB max
});

let libreOfficeInstallPromise: Promise<boolean> | null = null;

async function ensureLibreOfficeReady(): Promise<boolean> {
  if (fs.existsSync('/usr/bin/libreoffice') || fs.existsSync('/usr/bin/soffice')) {
    return true;
  }
  if (libreOfficeInstallPromise) return libreOfficeInstallPromise;

  libreOfficeInstallPromise = (async () => {
    try {
      await execFileAsync('apt-get', ['update'], { timeout: 60000 });
      await execFileAsync(
        'apt-get',
        [
          'install',
          '-y',
          '--no-install-recommends',
          'libreoffice-writer',
          'fonts-crosextra-carlito',
          'fonts-crosextra-caladea',
          'fonts-dejavu-core',
        ],
        {
          env: { ...process.env, DEBIAN_FRONTEND: 'noninteractive' },
          timeout: 180000,
        },
      );
      const fontConf = `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <alias binding="same"><family>Calibri</family><accept><family>Carlito</family></accept></alias>
  <alias binding="same"><family>Calibri Light</family><accept><family>Carlito</family></accept></alias>
  <alias binding="same"><family>Cambria</family><accept><family>Caladea</family></accept></alias>
  <alias binding="same"><family>Arial</family><accept><family>Liberation Sans</family></accept></alias>
  <alias binding="same"><family>Times New Roman</family><accept><family>Liberation Serif</family></accept></alias>
  <alias binding="same"><family>Courier New</family><accept><family>Liberation Mono</family></accept></alias>
  <alias binding="same"><family>Consolas</family><accept><family>Liberation Mono</family></accept></alias>
  <alias binding="same"><family>Segoe UI</family><accept><family>Carlito</family></accept></alias>
</fontconfig>`;
      fs.writeFileSync('/etc/fonts/local.conf', fontConf);
      await execFileAsync('fc-cache', ['-f'], { timeout: 20000 });
      return fs.existsSync('/usr/bin/libreoffice') || fs.existsSync('/usr/bin/soffice');
    } catch (err) {
      console.warn('Auto-install LibreOffice check error:', err);
      return false;
    } finally {
      libreOfficeInstallPromise = null;
    }
  })();

  return libreOfficeInstallPromise;
}

function parsePageRanges(rangeStr: string, maxPages: number): number[] {
  if (!rangeStr || rangeStr.trim().toLowerCase() === 'all') {
    return Array.from({ length: maxPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>();
  const parts = rangeStr.split(',').map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [startRaw, endRaw] = part.split('-').map((s) => parseInt(s.trim(), 10));
      if (!isNaN(startRaw) && !isNaN(endRaw)) {
        const start = Math.max(1, Math.min(startRaw, endRaw));
        const end = Math.min(maxPages, Math.max(startRaw, endRaw));
        for (let p = start; p <= end; p++) pages.add(p);
      }
    } else {
      const p = parseInt(part, 10);
      if (!isNaN(p) && p >= 1 && p <= maxPages) {
        pages.add(p);
      }
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}

/**
 * Renders PDF pages to JPEG buffers asynchronously using Ghostscript (/usr/bin/gs)
 * Never blocks the Node.js event loop.
 */
async function renderPdfPagesWithGhostscript(
  pdfBuffer: Buffer,
  options: { dpi?: number; quality?: number; firstPage?: number; lastPage?: number } = {},
): Promise<Buffer[]> {
  const dpi = options.dpi ?? 150;
  const quality = Math.max(10, Math.min(100, options.quality ?? 90));
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'swiftpdf_gs_'));
  const inputPath = path.join(tmpDir, 'input.pdf');
  const outputPattern = path.join(tmpDir, 'page-%04d.jpg');

  try {
    await fs.promises.writeFile(inputPath, pdfBuffer);
    const args = [
      '-sDEVICE=jpeg',
      `-dJPEGQ=${quality}`,
      `-r${dpi}`,
      '-dTextAlphaBits=4',
      '-dGraphicsAlphaBits=4',
      '-dNOPAUSE',
      '-dQUIET',
      '-dBATCH',
    ];
    if (options.firstPage) args.push(`-dFirstPage=${options.firstPage}`);
    if (options.lastPage) args.push(`-dLastPage=${options.lastPage}`);
    args.push(`-sOutputFile=${outputPattern}`, inputPath);

    await execFileAsync('gs', args, { timeout: 45000 });

    const files = (await fs.promises.readdir(tmpDir))
      .filter((f) => f.startsWith('page-') && f.endsWith('.jpg'))
      .sort();

    const buffers: Buffer[] = [];
    for (const f of files) {
      buffers.push(await fs.promises.readFile(path.join(tmpDir, f)));
    }
    return buffers;
  } finally {
    try {
      await fs.promises.rm(tmpDir, { recursive: true, force: true });
    } catch {}
  }
}

/**
 * Sends either a standard binary PDF response OR a single-request JSON bundle containing
 * the base64 PDF + 150 DPI Ghostscript preview pages (eliminating a second network roundtrip).
 */
async function sendPdfOrBundle(
  req: express.Request,
  res: express.Response,
  pdfBuffer: Buffer,
  fileName: string,
  meta: Record<string, any> = {},
) {
  const wantBundle =
    String(req.body?.bundle || req.query?.bundle || '') === '1' ||
    req.headers['x-accept-bundle'] === '1';

  if (wantBundle) {
    let pageCount = Number(meta.pageCount) || 1;
    try {
      const doc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
      pageCount = doc.getPageCount();
    } catch {}

    const renderedBuffers = await renderPdfPagesWithGhostscript(pdfBuffer, {
      dpi: 150,
      quality: 90,
      firstPage: 1,
      lastPage: Math.min(pageCount, 20),
    });

    const previewPages = renderedBuffers.map((buf, idx) => ({
      pageNumber: idx + 1,
      dataUrl: `data:image/jpeg;base64,${buf.toString('base64')}`,
    }));

    res.json({
      fileName,
      sizeBytes: pdfBuffer.length,
      pageCount,
      pdfBase64: pdfBuffer.toString('base64'),
      previewPages,
      ...meta,
    });
    return;
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.send(pdfBuffer);
}

/**
 * Compresses a PDF asynchronously using Ghostscript pdfwrite + pdf-lib object stream optimization
 */
async function compressPdfBuffer(
  pdfBuffer: Buffer,
  level: 'extreme' | 'recommended' | 'high_quality' = 'recommended',
): Promise<{ buffer: Buffer; pageCount: number; method: string }> {
  const srcDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
  const pageCount = srcDoc.getPageCount();

  // 1. Run Ghostscript true stream & image downsampling compression asynchronously
  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'swiftpdf_cmp_'));
  const inPath = path.join(tmpDir, 'in.pdf');
  const gsOutPath = path.join(tmpDir, 'out_gs.pdf');

  let gsBuffer: Buffer | null = null;
  try {
    await fs.promises.writeFile(inPath, pdfBuffer);
    const pdfSetting =
      level === 'extreme' ? '/screen' : level === 'high_quality' ? '/printer' : '/ebook';
    const dpi = level === 'extreme' ? 72 : level === 'high_quality' ? 220 : 130;

    await execFileAsync(
      'gs',
      [
        '-sDEVICE=pdfwrite',
        '-dCompatibilityLevel=1.4',
        `-dPDFSETTINGS=${pdfSetting}`,
        '-dEmbedAllFonts=true',
        '-dSubsetFonts=true',
        '-dDetectDuplicateImages=true',
        '-dCompressFonts=true',
        '-dDownsampleColorImages=true',
        '-dDownsampleGrayImages=true',
        '-dDownsampleMonoImages=true',
        `-dColorImageResolution=${dpi}`,
        `-dGrayImageResolution=${dpi}`,
        `-dMonoImageResolution=${dpi * 2}`,
        '-dNOPAUSE',
        '-dQUIET',
        '-dBATCH',
        `-sOutputFile=${gsOutPath}`,
        inPath,
      ],
      { timeout: 45000 },
    );

    if (fs.existsSync(gsOutPath)) {
      gsBuffer = await fs.promises.readFile(gsOutPath);
    }
  } catch (err) {
    console.warn('Ghostscript compression fallback:', err);
  } finally {
    try {
      await fs.promises.rm(tmpDir, { recursive: true, force: true });
    } catch {}
  }

  // 2. Also run pdf-lib metadata stripping + object stream compression
  srcDoc.setTitle('');
  srcDoc.setAuthor('');
  srcDoc.setSubject('');
  srcDoc.setKeywords([]);
  srcDoc.setProducer('TheSwiftTools PDF Engine');
  srcDoc.setCreator('TheSwiftTools');
  const pdfLibBytes = await srcDoc.save({ useObjectStreams: true, addDefaultPage: false });
  const pdfLibBuffer = Buffer.from(pdfLibBytes);

  // Pick whichever valid output achieved the smallest true byte size
  const candidates: Array<{ buffer: Buffer; method: string }> = [
    { buffer: pdfLibBuffer, method: 'pdf-lib-object-streams' },
  ];
  if (gsBuffer && gsBuffer.length > 100) {
    candidates.push({ buffer: gsBuffer, method: `ghostscript-${level}` });
  }
  candidates.push({ buffer: pdfBuffer, method: 'original-already-optimal' });

  candidates.sort((a, b) => a.buffer.length - b.buffer.length);
  return {
    buffer: candidates[0].buffer,
    pageCount,
    method: candidates[0].method,
  };
}

/**
 * Decodes all named and numeric HTML entities and maps Unicode typography to WinAnsi-safe equivalents
 */
function decodeHtmlEntities(str: string): string {
  if (!str) return '';
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#39;/g, "'")
    .replace(/&ndash;/gi, '-')
    .replace(/&mdash;/gi, ' -- ')
    .replace(/&bull;/gi, '-')
    .replace(/&middot;/gi, ' | ')
    .replace(/&hellip;/gi, '...')
    .replace(/&lsquo;|&rsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&copy;/gi, '(c)')
    .replace(/&reg;/gi, '(R)')
    .replace(/&trade;/gi, '(TM)')
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return !isNaN(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return !isNaN(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/[\u00A0\u1680\u2000-\u200B\u202F\u205F\u3000\uFEFF]/g, ' ')
    .replace(/[^\x20-\x7E\xA1-\xFF\n]/g, (ch) => {
      const map: Record<string, string> = {
        '\u2018': "'",
        '\u2019': "'",
        '\u201A': "'",
        '\u201B': "'",
        '\u2032': "'",
        '\u201C': '"',
        '\u201D': '"',
        '\u201E': '"',
        '\u201F': '"',
        '\u2033': '"',
        '\u2010': '-',
        '\u2011': '-',
        '\u2012': '-',
        '\u2013': '-',
        '\u2212': '-',
        '\u2014': ' -- ',
        '\u2015': ' -- ',
        '\u2026': '...',
        '\u2022': '-',
        '\u2023': '-',
        '\u25E6': '-',
        '\u2043': '-',
        '\u2219': '-',
        '\u25AA': '-',
        '\u25AB': '-',
        '\u25CF': '-',
        '\u25CB': '-',
        '\u25A0': '-',
        '\u2192': '->',
        '\u2794': '->',
        '\u27A1': '->',
        '\u2190': '<-',
        '\u2191': '^',
        '\u2193': 'v',
        '\u2713': '[x]',
        '\u2714': '[x]',
        '\u2605': '*',
        '\u2606': '*',
        '\u00B7': ' | ',
      };
      return map[ch] ?? '';
    });
}

interface StyledRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

interface DocBlock {
  type: 'h1' | 'h2' | 'h3' | 'p' | 'li' | 'table' | 'kv-row' | 'hr' | 'img';
  text?: string;
  runs?: StyledRun[];
  bold?: boolean;
  italic?: boolean;
  rows?: string[][];
  hasHeader?: boolean;
  leftText?: string;
  rightText?: string;
  imgBase64?: string;
  imgMime?: string;
}

/**
 * Parses inline HTML (<strong>, <b>, <em>, <i>, <br>) into word-level styled runs
 */
function parseInlineRuns(htmlSnippet: string): StyledRun[] {
  const normalized = htmlSnippet
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n');

  const tokenRegex = /<(\/?)(strong|b|em|i)\b[^>]*>|([^<]+)/gi;
  let boldDepth = 0;
  let italicDepth = 0;
  const runs: StyledRun[] = [];
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(normalized)) !== null) {
    const isClosing = match[1] === '/';
    const tag = (match[2] || '').toLowerCase();
    const rawText = match[3];

    if (tag === 'strong' || tag === 'b') {
      boldDepth = isClosing ? Math.max(0, boldDepth - 1) : boldDepth + 1;
    } else if (tag === 'em' || tag === 'i') {
      italicDepth = isClosing ? Math.max(0, italicDepth - 1) : italicDepth + 1;
    } else if (rawText !== undefined) {
      const cleaned = decodeHtmlEntities(rawText);
      if (cleaned) {
        runs.push({
          text: cleaned,
          bold: boldDepth > 0,
          italic: italicDepth > 0,
        });
      }
    }
  }

  return runs;
}

function isLikelyResumeSectionHeading(text: string, runs: StyledRun[]): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 48 || trimmed.includes('\n')) return false;
  const allBold = runs.length > 0 && runs.every((r) => !r.text.trim() || r.bold);
  const isAllCaps =
    trimmed.length >= 3 &&
    trimmed === trimmed.toUpperCase() &&
    /[A-Z]/.test(trimmed);
  const commonSections =
    /^(summary|professional summary|executive summary|profile|about me|experience|work experience|professional experience|employment history|education|academic background|skills|technical skills|core competencies|projects|key projects|certifications|certificates|awards|languages|publications|references|contact|interests)$/i;

  return (allBold && isAllCaps) || commonSections.test(trimmed.replace(/[:\-–—]+$/, '').trim());
}

function parseHtmlToBlocks(html: string, isTopLevel = true): DocBlock[] {
  const blocks: DocBlock[] = [];
  if (!html || !html.trim()) return blocks;

  const tokenRegex =
    /<(h1|h2|h3|h4|h5|h6|p|li|table|hr|img)\b([^>]*)>([\s\S]*?)<\/\1>|<(hr|img)\b([^>]*)\/?>/gi;
  let match: RegExpExecArray | null;
  let isFirstTextBlock = isTopLevel;

  while ((match = tokenRegex.exec(html)) !== null) {
    const tag = (match[1] || match[4] || '').toLowerCase();
    const attrs = match[2] || match[5] || '';
    const inner = match[3] || '';

    if (tag === 'hr') {
      blocks.push({ type: 'hr' });
      continue;
    }

    if (tag === 'img') {
      const srcMatch = attrs.match(/src=["']data:(image\/(?:png|jpeg|jpg));base64,([^"']+)["']/i);
      if (srcMatch) {
        blocks.push({
          type: 'img',
          imgMime: srcMatch[1].toLowerCase(),
          imgBase64: srcMatch[2],
        });
      }
      continue;
    }

    if (tag === 'table') {
      const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
      const rawRows: string[][] = [];
      let hasTh = false;
      let trMatch: RegExpExecArray | null;

      while ((trMatch = trRegex.exec(inner)) !== null) {
        const rowHtmls: string[] = [];
        const tdRegex = /<(td|th)\b[^>]*>([\s\S]*?)<\/\1>/gi;
        let tdMatch: RegExpExecArray | null;
        while ((tdMatch = tdRegex.exec(trMatch[1])) !== null) {
          if (tdMatch[1].toLowerCase() === 'th') hasTh = true;
          rowHtmls.push(tdMatch[2]);
        }
        if (rowHtmls.length > 0) rawRows.push(rowHtmls);
      }

      if (rawRows.length === 0) continue;

      const maxCols = Math.max(...rawRows.map((r) => r.length));
      const hasComplexNestedBlocks = rawRows.some((r) =>
        r.some(
          (cellHtml) =>
            /<(h[1-6]|ul|ol|li|table)\b/i.test(cellHtml) ||
            (cellHtml.match(/<p\b/gi)?.length ?? 0) > 2 ||
            decodeHtmlEntities(cellHtml.replace(/<[^>]+>/g, '')).trim().length > 260,
        ),
      );

      // Unwrap resume layout tables so headings, paragraphs, and bullet lists flow naturally
      if (maxCols === 1 || hasComplexNestedBlocks) {
        for (const r of rawRows) {
          // If it's a 2-column row with short text on both sides (e.g. Role on left, Date on right)
          if (
            r.length === 2 &&
            !r.some((c) => /<(h[1-6]|ul|ol|li|table)\b/i.test(c)) &&
            (r[0].match(/<p\b/gi)?.length ?? 0) <= 2 &&
            (r[1].match(/<p\b/gi)?.length ?? 0) <= 2
          ) {
            const leftClean = decodeHtmlEntities(
              r[0].replace(/<\/p>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim(),
            );
            const rightClean = decodeHtmlEntities(
              r[1].replace(/<\/p>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim(),
            );
            if (leftClean && rightClean && leftClean.length < 120 && rightClean.length < 80) {
              blocks.push({
                type: 'kv-row',
                leftText: leftClean.replace(/\s+/g, ' '),
                rightText: rightClean.replace(/\s+/g, ' '),
                bold: /<(strong|b)\b/i.test(r[0]),
              });
              continue;
            }
          }

          for (const cellHtml of r) {
            const innerBlocks = parseHtmlToBlocks(cellHtml, false);
            if (innerBlocks.length > 0) {
              blocks.push(...innerBlocks);
            } else {
              const fallbackCell = decodeHtmlEntities(
                cellHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
              );
              if (fallbackCell) {
                blocks.push({
                  type: 'p',
                  text: fallbackCell,
                  runs: parseInlineRuns(cellHtml),
                });
              }
            }
          }
        }
        continue;
      }

      // Structured multi-column table
      const cleanRows: string[][] = rawRows.map((r) =>
        r.map((cellHtml) =>
          decodeHtmlEntities(
            cellHtml
              .replace(/<li\b[^>]*>/gi, '\n- ')
              .replace(/<\/(p|div|li|tr)>/gi, '\n')
              .replace(/<br\s*\/?>/gi, '\n')
              .replace(/<[^>]+>/g, ' ')
              .replace(/[ \t]+/g, ' ')
              .replace(/\n\s+/g, '\n')
              .replace(/\n{2,}/g, '\n')
              .trim(),
          ),
        ),
      );

      blocks.push({
        type: 'table',
        rows: cleanRows,
        hasHeader: hasTh || cleanRows.length > 1,
      });
      continue;
    }

    // Check if inner contains an embedded base64 image
    const innerImgMatch = inner.match(
      /<img\b[^>]*src=["']data:(image\/(?:png|jpeg|jpg));base64,([^"']+)["'][^>]*>/i,
    );
    if (innerImgMatch) {
      blocks.push({
        type: 'img',
        imgMime: innerImgMatch[1].toLowerCase(),
        imgBase64: innerImgMatch[2],
      });
    }

    // If a <p> contains a nested <ul> or <ol>, skip outer match
    if (tag === 'p' && /<(ul|ol|table)\b/i.test(inner)) {
      const nested = parseHtmlToBlocks(inner, false);
      blocks.push(...nested);
      continue;
    }

    const runs = parseInlineRuns(inner);
    const cleanText = runs
      .map((r) => r.text)
      .join('')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n[ \t]+/g, '\n')
      .trim();

    if (!cleanText) continue;

    const allBold = runs.length > 0 && runs.every((r) => !r.text.trim() || r.bold);
    const anyItalic = runs.some((r) => r.italic);

    if (tag === 'h1') {
      blocks.push({ type: 'h1', text: cleanText, runs, bold: true });
      isFirstTextBlock = false;
    } else if (tag === 'h2') {
      blocks.push({ type: 'h2', text: cleanText, runs, bold: true });
      isFirstTextBlock = false;
    } else if (tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
      blocks.push({ type: 'h3', text: cleanText, runs, bold: true });
      isFirstTextBlock = false;
    } else if (tag === 'li') {
      blocks.push({ type: 'li', text: cleanText, runs, bold: allBold, italic: anyItalic });
      isFirstTextBlock = false;
    } else {
      // Detect candidate name at top of resume or ALL-CAPS bold section headers
      if (isFirstTextBlock && allBold && cleanText.length <= 60 && !cleanText.includes('\n')) {
        blocks.push({ type: 'h1', text: cleanText, runs, bold: true });
        isFirstTextBlock = false;
      } else if (isLikelyResumeSectionHeading(cleanText, runs)) {
        blocks.push({ type: 'h2', text: cleanText, runs, bold: true });
        isFirstTextBlock = false;
      } else {
        blocks.push({ type: 'p', text: cleanText, runs, bold: allBold, italic: anyItalic });
        isFirstTextBlock = false;
      }
    }
  }

  if (blocks.length === 0) {
    const fallback = decodeHtmlEntities(
      html
        .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/[ \t]+/g, ' ')
        .trim(),
    );
    if (fallback) {
      for (const para of fallback.split(/\n+/).map((s) => s.trim()).filter(Boolean)) {
        blocks.push({ type: 'p', text: para, runs: [{ text: para }] });
      }
    }
  }

  return blocks;
}

/**
 * Renders structured DOCX HTML blocks to a rich multi-page vector PDF via pdf-lib
 */
async function renderHtmlBlocksToPdf(blocks: DocBlock[], title = 'Document'): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(decodeHtmlEntities(title));
  pdfDoc.setProducer('TheSwiftTools FastAPI/Node PDF Engine');

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const fontBoldItalic = await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 46;
  const contentWidth = pageWidth - margin * 2;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin + 22) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  const pickFont = (bold?: boolean, italic?: boolean) => {
    if (bold && italic) return fontBoldItalic;
    if (bold) return fontBold;
    if (italic) return fontItalic;
    return fontRegular;
  };

  const wrapPlainText = (
    text: string,
    font: typeof fontRegular,
    fontSize: number,
    maxWidth: number,
  ): string[] => {
    const safeText = decodeHtmlEntities(text);
    const paragraphs = safeText.split('\n');
    const lines: string[] = [];
    for (const para of paragraphs) {
      const words = para.split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        lines.push('');
        continue;
      }
      let currentLine = words[0];
      for (let i = 1; i < words.length; i++) {
        const candidate = `${currentLine} ${words[i]}`;
        if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
          currentLine = candidate;
        } else {
          lines.push(currentLine);
          currentLine = words[i];
        }
      }
      lines.push(currentLine);
    }
    return lines;
  };

  interface WordToken {
    word: string;
    bold?: boolean;
    italic?: boolean;
  }

  const wrapStyledRuns = (
    runs: StyledRun[],
    fontSize: number,
    maxWidth: number,
    forceBold?: boolean,
  ): WordToken[][] => {
    // Split runs by newline first
    const logicalLines: WordToken[][] = [[]];
    for (const run of runs) {
      const safe = decodeHtmlEntities(run.text);
      const parts = safe.split('\n');
      parts.forEach((part, idx) => {
        if (idx > 0) logicalLines.push([]);
        const words = part.split(/[ \t]+/).filter(Boolean);
        for (const w of words) {
          logicalLines[logicalLines.length - 1].push({
            word: w,
            bold: forceBold || run.bold,
            italic: run.italic,
          });
        }
      });
    }

    const wrappedLines: WordToken[][] = [];
    for (const tokens of logicalLines) {
      if (tokens.length === 0) continue;
      let currentLine: WordToken[] = [tokens[0]];
      let currentW = pickFont(tokens[0].bold, tokens[0].italic).widthOfTextAtSize(
        tokens[0].word,
        fontSize,
      );

      for (let i = 1; i < tokens.length; i++) {
        const tk = tokens[i];
        const f = pickFont(tk.bold, tk.italic);
        const spaceW = fontRegular.widthOfTextAtSize(' ', fontSize);
        const wordW = f.widthOfTextAtSize(tk.word, fontSize);
        if (currentW + spaceW + wordW <= maxWidth) {
          currentLine.push(tk);
          currentW += spaceW + wordW;
        } else {
          wrappedLines.push(currentLine);
          currentLine = [tk];
          currentW = wordW;
        }
      }
      wrappedLines.push(currentLine);
    }
    return wrappedLines;
  };

  for (const block of blocks) {
    if (block.type === 'hr') {
      ensureSpace(16);
      y -= 5;
      page.drawLine({
        start: { x: margin, y },
        end: { x: pageWidth - margin, y },
        thickness: 0.75,
        color: rgb(0.8, 0.82, 0.86),
      });
      y -= 9;
      continue;
    }

    if (block.type === 'kv-row' && block.leftText && block.rightText) {
      ensureSpace(18);
      y -= 2;
      const rightW = fontBold.widthOfTextAtSize(block.rightText, 10);
      const leftLines = wrapPlainText(
        block.leftText,
        block.bold ? fontBold : fontRegular,
        10.5,
        Math.max(180, contentWidth - rightW - 16),
      );
      page.drawText(leftLines[0] || block.leftText, {
        x: margin,
        y: y - 10.5,
        size: 10.5,
        font: block.bold ? fontBold : fontRegular,
        color: rgb(0.08, 0.08, 0.12),
      });
      page.drawText(block.rightText, {
        x: pageWidth - margin - rightW,
        y: y - 10.5,
        size: 10,
        font: fontBold,
        color: rgb(0.32, 0.35, 0.42),
      });
      y -= 15;
      for (let i = 1; i < leftLines.length; i++) {
        ensureSpace(14);
        page.drawText(leftLines[i], {
          x: margin,
          y: y - 10.5,
          size: 10.5,
          font: block.bold ? fontBold : fontRegular,
          color: rgb(0.08, 0.08, 0.12),
        });
        y -= 14;
      }
      y -= 2;
      continue;
    }

    if (block.type === 'img' && block.imgBase64) {
      try {
        const imgBytes = Buffer.from(block.imgBase64, 'base64');
        const embeddedImg =
          block.imgMime?.includes('png')
            ? await pdfDoc.embedPng(imgBytes)
            : await pdfDoc.embedJpg(imgBytes);
        const scale = Math.min(1, contentWidth / embeddedImg.width, 320 / embeddedImg.height);
        const drawW = embeddedImg.width * scale;
        const drawH = embeddedImg.height * scale;
        ensureSpace(drawH + 14);
        page.drawImage(embeddedImg, {
          x: margin,
          y: y - drawH,
          width: drawW,
          height: drawH,
        });
        y -= drawH + 12;
      } catch {
        // skip unsupported embedded image format
      }
      continue;
    }

    if (block.type === 'table' && block.rows && block.rows.length > 0) {
      const numCols = Math.max(...block.rows.map((r) => r.length));
      const colWidth = contentWidth / Math.max(1, numCols);
      const cellFontSize = 9.5;
      const cellLineHeight = 13;
      y -= 4;

      for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
        const row = block.rows[rIdx];
        const isHeader = rIdx === 0 && block.hasHeader;
        const cellFont = isHeader ? fontBold : fontRegular;

        const wrappedCells: string[][] = [];
        let maxLines = 1;
        for (let cIdx = 0; cIdx < numCols; cIdx++) {
          const cellLines = wrapPlainText(
            row[cIdx] || '',
            cellFont,
            cellFontSize,
            Math.max(40, colWidth - 12),
          );
          wrappedCells.push(cellLines);
          if (cellLines.length > maxLines) maxLines = cellLines.length;
        }

        const rowHeight = Math.max(22, maxLines * cellLineHeight + 10);
        ensureSpace(rowHeight + 6);

        if (isHeader) {
          page.drawRectangle({
            x: margin,
            y: y - rowHeight,
            width: contentWidth,
            height: rowHeight,
            color: rgb(0.94, 0.95, 0.97),
          });
        }

        for (let cIdx = 0; cIdx < numCols; cIdx++) {
          const cellX = margin + cIdx * colWidth;
          page.drawRectangle({
            x: cellX,
            y: y - rowHeight,
            width: colWidth,
            height: rowHeight,
            borderColor: rgb(0.82, 0.84, 0.88),
            borderWidth: 0.6,
          });
          const lines = wrappedCells[cIdx] || [];
          let cellY = y - 14;
          for (const ln of lines) {
            if (ln) {
              page.drawText(ln, {
                x: cellX + 6,
                y: cellY,
                size: cellFontSize,
                font: cellFont,
                color: rgb(0.12, 0.12, 0.15),
              });
            }
            cellY -= cellLineHeight;
          }
        }
        y -= rowHeight;
      }
      y -= 10;
      continue;
    }

    const text = block.text || '';
    if (!text) continue;

    let fontSize = 10.5;
    let lineHeight = 15;
    let indent = 0;
    let spacingBefore = 0;
    let spacingAfter = 5;
    let textColor = rgb(0.13, 0.14, 0.17);
    let forceBold = false;
    let drawHeadingRule = false;

    if (block.type === 'h1') {
      fontSize = 18;
      lineHeight = 23;
      forceBold = true;
      spacingBefore = 6;
      spacingAfter = 6;
      textColor = rgb(0.05, 0.06, 0.09);
    } else if (block.type === 'h2') {
      fontSize = 12.5;
      lineHeight = 17.5;
      forceBold = true;
      spacingBefore = 8;
      spacingAfter = 4;
      textColor = rgb(0.08, 0.09, 0.14);
      drawHeadingRule = true;
    } else if (block.type === 'h3') {
      fontSize = 11.2;
      lineHeight = 16;
      forceBold = true;
      spacingBefore = 5;
      spacingAfter = 3;
      textColor = rgb(0.1, 0.11, 0.15);
    } else if (block.type === 'li') {
      indent = 14;
      spacingAfter = 3;
    }

    ensureSpace(spacingBefore + lineHeight + (drawHeadingRule ? 6 : 0));
    y -= spacingBefore;

    const runs: StyledRun[] =
      block.runs && block.runs.length > 0
        ? block.runs
        : [{ text, bold: block.bold || forceBold, italic: block.italic }];

    const wrappedTokenLines = wrapStyledRuns(runs, fontSize, contentWidth - indent, forceBold);

    for (let i = 0; i < wrappedTokenLines.length; i++) {
      ensureSpace(lineHeight);
      if (block.type === 'li' && i === 0) {
        page.drawCircle({
          x: margin + 5,
          y: y - fontSize + 3.2,
          size: 2,
          color: rgb(0.82, 0.15, 0.15),
        });
      }

      let cursorX = margin + indent;
      const spaceWidth = fontRegular.widthOfTextAtSize(' ', fontSize);
      for (const tk of wrappedTokenLines[i]) {
        const f = pickFont(tk.bold, tk.italic);
        page.drawText(tk.word, {
          x: cursorX,
          y: y - fontSize,
          size: fontSize,
          font: f,
          color: textColor,
        });
        cursorX += f.widthOfTextAtSize(tk.word, fontSize) + spaceWidth;
      }
      y -= lineHeight;
    }

    if (drawHeadingRule) {
      page.drawLine({
        start: { x: margin, y: y + lineHeight - 13.5 },
        end: { x: pageWidth - margin, y: y + lineHeight - 13.5 },
        thickness: 0.65,
        color: rgb(0.82, 0.84, 0.88),
      });
      y -= 3;
    }

    y -= spacingAfter;
  }

  // Draw page numbers on all pages
  const pages = pdfDoc.getPages();
  pages.forEach((p, idx) => {
    const footerText = `Page ${idx + 1} of ${pages.length}`;
    const w = fontRegular.widthOfTextAtSize(footerText, 8.5);
    p.drawText(footerText, {
      x: (pageWidth - w) / 2,
      y: 22,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.55, 0.55, 0.6),
    });
  });

  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return Buffer.from(pdfBytes);
}

export function registerPdfRoutes(app: express.Express) {
  // Warm up LibreOffice Writer & Calibri/Cambria metric fonts in the background after port 3000 is listening
  setTimeout(() => {
    ensureLibreOfficeReady().catch(() => {});
  }, 2500);

  /**
   * Lightweight GET ping endpoint so the browser can keep Cloud Run's Nginx Lua auth_token_cache
   * warm via GET before sending multipart/form-data POST requests.
   */
  app.get('/api/pdf/ping', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.json({ ok: true, ts: Date.now() });
  });

  /**
   * 0. Generate a clean sample PDF or DOCX for instant 1-click testing
   */
  app.get('/api/pdf/sample', async (req, res) => {
    try {
      const type = String(req.query.type || 'pdf');
      const doc = await PDFDocument.create();
      const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
      const fontReg = await doc.embedFont(StandardFonts.Helvetica);

      const samplePages = [
        {
          title: 'TheSwiftTools -- Page 1: Executive Overview',
          subtitle: 'High-Precision Server-Side PDF Processing Suite',
          color: rgb(0.86, 0.15, 0.15),
          body: [
            'This multi-page document is generated for testing Merge, Split, Rotate, Compress, and PDF-to-JPG.',
            '* Powered by Ghostscript 9.55 + pdf-lib vector stream manipulation.',
            '* 100% accurate font embedding, vector graphics, and DPI scaling.',
            '* Zero client-side worker crashes or browser memory limits.',
          ],
        },
        {
          title: 'TheSwiftTools -- Page 2: Financial & Tax Summary',
          subtitle: 'Quarterly Revenue & Amortization Breakdown',
          color: rgb(0.15, 0.39, 0.92),
          body: [
            'Q1 Revenue: $142,500.00   |   Operating Margin: 34.2%',
            'Q2 Revenue: $168,900.00   |   Operating Margin: 38.7%',
            'Q3 Revenue: $194,200.00   |   Operating Margin: 41.5%',
            'Q4 Revenue: $231,800.00   |   Operating Margin: 44.0%',
          ],
        },
        {
          title: 'TheSwiftTools -- Page 3: Architecture & Security',
          subtitle: 'Zero-Retention Ephemeral File Processing',
          color: rgb(0.02, 0.59, 0.41),
          body: [
            'All uploaded PDF, Word, and Image files are processed in isolated temporary buffers.',
            'Files are immediately unlinked after response streaming completes.',
            'Try rotating this page 90 degrees or extracting Pages 1-2 in Split PDF!',
          ],
        },
        {
          title: 'TheSwiftTools -- Page 4: Appendix & Verification',
          subtitle: 'End-to-End Checksum & Render Verification',
          color: rgb(0.49, 0.23, 0.93),
          body: [
            'Page 4 of 4 -- Verify multi-page range extraction (e.g., 1, 3-4).',
            'Verify 200 DPI / 300 DPI JPG rendering and 1-click ZIP bundle export.',
          ],
        },
      ];

      samplePages.forEach((sp, idx) => {
        const page = doc.addPage([595.28, 841.89]);
        // Header banner
        page.drawRectangle({
          x: 45,
          y: 710,
          width: 505,
          height: 80,
          color: sp.color,
        });
        page.drawText(sp.title, {
          x: 65,
          y: 755,
          size: 17,
          font: fontBold,
          color: rgb(1, 1, 1),
        });
        page.drawText(sp.subtitle, {
          x: 65,
          y: 730,
          size: 11,
          font: fontReg,
          color: rgb(0.95, 0.95, 0.95),
        });

        // Content box
        page.drawRectangle({
          x: 45,
          y: 420,
          width: 505,
          height: 260,
          borderColor: sp.color,
          borderWidth: 1.5,
          color: rgb(0.98, 0.98, 0.99),
        });

        let y = 640;
        for (const line of sp.body) {
          page.drawText(line, {
            x: 65,
            y,
            size: 11.5,
            font: fontReg,
            color: rgb(0.15, 0.15, 0.2),
          });
          y -= 36;
        }

        // Large visual orientation badge in center-bottom
        page.drawRectangle({
          x: 195,
          y: 180,
          width: 205,
          height: 160,
          color: rgb(0.94, 0.95, 0.97),
          borderColor: sp.color,
          borderWidth: 2,
        });
        page.drawText(`PAGE ${idx + 1}`, {
          x: 245,
          y: 255,
          size: 26,
          font: fontBold,
          color: sp.color,
        });
        page.drawText('TOP ^ ORIENTATION MARKER', {
          x: 222,
          y: 220,
          size: 10,
          font: fontBold,
          color: rgb(0.35, 0.35, 0.4),
        });
      });

      const bytes = await doc.save({ useObjectStreams: false });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="theswifttools-sample-${type}.pdf"`,
      );
      res.send(Buffer.from(bytes));
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to generate sample PDF' });
    }
  });

  /**
   * 1. Inspect PDF & Generate Real Page Thumbnails (/api/pdf/inspect)
   */
  app.post('/api/pdf/inspect', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No PDF file uploaded' });
        return;
      }
      const doc = await PDFDocument.load(req.file.buffer, { ignoreEncryption: true });
      const pageCount = doc.getPageCount();
      const maxThumbs = Math.min(pageCount, 24);
      const thumbs = await renderPdfPagesWithGhostscript(req.file.buffer, {
        dpi: 72,
        quality: 80,
        firstPage: 1,
        lastPage: maxThumbs,
      });

      const pages = doc.getPages().map((p, idx) => {
        const { width, height } = p.getSize();
        return {
          pageNumber: idx + 1,
          width: Math.round(width),
          height: Math.round(height),
          rotation: p.getRotation().angle,
          thumbnailDataUrl: thumbs[idx]
            ? `data:image/jpeg;base64,${thumbs[idx].toString('base64')}`
            : null,
        };
      });

      res.json({
        fileName: req.file.originalname,
        fileSize: req.file.size,
        pageCount,
        pages,
      });
    } catch (err: any) {
      console.error('PDF inspect error:', err);
      res.status(400).json({
        error: err?.message || 'Failed to inspect PDF. File may be corrupted or encrypted.',
      });
    }
  });

  /**
   * 2. Compress PDF (/api/pdf/compress)
   */
  app.post('/api/pdf/compress', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No PDF file uploaded' });
        return;
      }
      const levelRaw = String(req.body?.level || 'recommended');
      const level =
        levelRaw === 'extreme' || levelRaw === 'high_quality' ? levelRaw : 'recommended';

      const result = await compressPdfBuffer(req.file.buffer, level);
      const outFileName = `compressed-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

      res.setHeader('X-Original-Size', String(req.file.size));
      res.setHeader('X-Compressed-Size', String(result.buffer.length));
      res.setHeader('X-Page-Count', String(result.pageCount));
      res.setHeader('X-Compression-Method', result.method);

      await sendPdfOrBundle(req, res, result.buffer, outFileName, {
        originalSize: req.file.size,
        compressedSize: result.buffer.length,
        pageCount: result.pageCount,
        method: result.method,
      });
    } catch (err: any) {
      console.error('Compress PDF error:', err);
      res.status(500).json({ error: err?.message || 'Failed to compress PDF' });
    }
  });

  /**
   * 3. PDF to JPG + ZIP Bundle (/api/pdf/pdf-to-jpg)
   */
  app.post('/api/pdf/pdf-to-jpg', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No PDF file uploaded' });
        return;
      }
      const dpi = Math.max(72, Math.min(300, parseInt(String(req.body?.dpi || '150'), 10) || 150));
      const quality = Math.max(
        50,
        Math.min(100, parseInt(String(req.body?.quality || '92'), 10) || 92),
      );
      const rangeInput = String(req.body?.ranges || 'all');

      const doc = await PDFDocument.load(req.file.buffer, { ignoreEncryption: true });
      const totalPages = doc.getPageCount();
      const targetPages = parsePageRanges(rangeInput, totalPages);

      const allRendered = await renderPdfPagesWithGhostscript(req.file.buffer, {
        dpi,
        quality,
        firstPage: 1,
        lastPage: totalPages,
      });

      const baseName = req.file.originalname.replace(/\.pdf$/i, '') || 'document';
      const zip = new JSZip();
      const pagesPayload: Array<{
        pageNumber: number;
        fileName: string;
        sizeBytes: number;
        dataUrl: string;
      }> = [];

      for (const pageNum of targetPages) {
        const jpgBuf = allRendered[pageNum - 1];
        if (!jpgBuf) continue;
        const fileName = `${baseName}-page-${String(pageNum).padStart(2, '0')}.jpg`;
        zip.file(fileName, jpgBuf);
        pagesPayload.push({
          pageNumber: pageNum,
          fileName,
          sizeBytes: jpgBuf.length,
          dataUrl: `data:image/jpeg;base64,${jpgBuf.toString('base64')}`,
        });
      }

      const zipBuffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.json({
        fileName: req.file.originalname,
        totalPages,
        convertedCount: pagesPayload.length,
        dpi,
        quality,
        pages: pagesPayload,
        zipFileName: `${baseName}-jpg-pages.zip`,
        zipDataUrl: `data:application/zip;base64,${zipBuffer.toString('base64')}`,
      });
    } catch (err: any) {
      console.error('PDF to JPG error:', err);
      res.status(500).json({ error: err?.message || 'Failed to convert PDF pages to JPG' });
    }
  });

  /**
   * 4. Merge PDF (/api/pdf/merge)
   */
  app.post('/api/pdf/merge', upload.array('files', 30), async (req, res) => {
    try {
      const files = req.files as Express.Multer.File[] | undefined;
      if (!files || files.length < 2) {
        res.status(400).json({ error: 'Please upload at least 2 PDF files to merge.' });
        return;
      }

      let rangesList: string[] = [];
      try {
        if (req.body?.ranges) {
          rangesList = JSON.parse(String(req.body.ranges));
        }
      } catch {}

      const mergedPdf = await PDFDocument.create();
      let totalMergedPages = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const srcDoc = await PDFDocument.load(file.buffer, { ignoreEncryption: true });
        const maxP = srcDoc.getPageCount();
        const rangeSpec = rangesList[i] || 'all';
        const ZeroBasedIndices = parsePageRanges(rangeSpec, maxP).map((p) => p - 1);
        const copiedPages = await mergedPdf.copyPages(srcDoc, ZeroBasedIndices);
        copiedPages.forEach((p) => mergedPdf.addPage(p));
        totalMergedPages += copiedPages.length;
      }

      mergedPdf.setProducer('TheSwiftTools FastAPI/Node PDF Engine');
      const mergedBytes = await mergedPdf.save({ useObjectStreams: true });
      const outBuf = Buffer.from(mergedBytes);

      res.setHeader('X-Page-Count', String(totalMergedPages));
      res.setHeader('X-Output-Size', String(outBuf.length));

      await sendPdfOrBundle(req, res, outBuf, 'merged-document.pdf', {
        pageCount: totalMergedPages,
      });
    } catch (err: any) {
      console.error('Merge PDF error:', err);
      res.status(500).json({ error: err?.message || 'Failed to merge PDF files' });
    }
  });

  /**
   * 5. Split PDF (/api/pdf/split)
   */
  app.post('/api/pdf/split', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No PDF file uploaded' });
        return;
      }
      const rangesInput = String(req.body?.ranges || '1');
      const outputMode = String(req.body?.outputMode || 'single'); // 'single' | 'zip'

      const srcDoc = await PDFDocument.load(req.file.buffer, { ignoreEncryption: true });
      const totalPages = srcDoc.getPageCount();
      const pagesToExtract = parsePageRanges(rangesInput, totalPages);

      if (pagesToExtract.length === 0) {
        res.status(400).json({ error: 'No valid page numbers matched your selection.' });
        return;
      }

      const baseName = req.file.originalname.replace(/\.pdf$/i, '') || 'document';

      if (outputMode === 'zip') {
        const zip = new JSZip();
        for (const pageNum of pagesToExtract) {
          const singleDoc = await PDFDocument.create();
          const [copied] = await singleDoc.copyPages(srcDoc, [pageNum - 1]);
          singleDoc.addPage(copied);
          const singleBytes = await singleDoc.save({ useObjectStreams: true });
          zip.file(
            `${baseName}-page-${String(pageNum).padStart(2, '0')}.pdf`,
            Buffer.from(singleBytes),
          );
        }
        const zipBuf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('X-Extracted-Count', String(pagesToExtract.length));
        res.setHeader('Content-Disposition', `attachment; filename="${baseName}-split-pages.zip"`);
        res.send(zipBuf);
        return;
      }

      const newDoc = await PDFDocument.create();
      const copiedPages = await newDoc.copyPages(
        srcDoc,
        pagesToExtract.map((p) => p - 1),
      );
      copiedPages.forEach((p) => newDoc.addPage(p));
      const newBytes = await newDoc.save({ useObjectStreams: true });
      const outBuf = Buffer.from(newBytes);

      res.setHeader('X-Extracted-Count', String(pagesToExtract.length));
      res.setHeader('X-Output-Size', String(outBuf.length));

      await sendPdfOrBundle(req, res, outBuf, `split-${baseName}.pdf`, {
        extractedCount: pagesToExtract.length,
        pageCount: pagesToExtract.length,
      });
    } catch (err: any) {
      console.error('Split PDF error:', err);
      res.status(500).json({ error: err?.message || 'Failed to split PDF' });
    }
  });

  /**
   * 6. Rotate PDF (/api/pdf/rotate)
   */
  app.post('/api/pdf/rotate', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No PDF file uploaded' });
        return;
      }
      const doc = await PDFDocument.load(req.file.buffer, { ignoreEncryption: true });
      const pages = doc.getPages();
      const defaultAngle = parseInt(String(req.body?.angle || '90'), 10) || 90;
      const rangesInput = String(req.body?.ranges || 'all');

      let perPageRotations: Record<string, number> | null = null;
      if (req.body?.pageRotations) {
        try {
          perPageRotations = JSON.parse(String(req.body.pageRotations));
        } catch {}
      }

      if (perPageRotations && Object.keys(perPageRotations).length > 0) {
        for (const [pageStr, deltaAngle] of Object.entries(perPageRotations)) {
          const pIdx = parseInt(pageStr, 10) - 1;
          if (pIdx >= 0 && pIdx < pages.length && deltaAngle) {
            const cur = pages[pIdx].getRotation().angle;
            pages[pIdx].setRotation(degrees(((cur + Number(deltaAngle)) % 360 + 360) % 360));
          }
        }
      } else {
        const targetPages = parsePageRanges(rangesInput, pages.length);
        for (const pageNum of targetPages) {
          const page = pages[pageNum - 1];
          const cur = page.getRotation().angle;
          page.setRotation(degrees(((cur + defaultAngle) % 360 + 360) % 360));
        }
      }

      const outBytes = await doc.save({ useObjectStreams: true });
      const outBuf = Buffer.from(outBytes);
      res.setHeader('X-Page-Count', String(pages.length));

      await sendPdfOrBundle(req, res, outBuf, `rotated-${req.file.originalname}`, {
        pageCount: pages.length,
      });
    } catch (err: any) {
      console.error('Rotate PDF error:', err);
      res.status(500).json({ error: err?.message || 'Failed to rotate PDF' });
    }
  });

  /**
   * 7. JPG / Images to PDF (/api/pdf/images-to-pdf)
   */
  app.post('/api/pdf/images-to-pdf', upload.array('files', 50), async (req, res) => {
    try {
      const files = req.files as Express.Multer.File[] | undefined;
      if (!files || files.length === 0) {
        res.status(400).json({ error: 'Please upload at least one image file.' });
        return;
      }

      const pageSizeMode = String(req.body?.pageSize || 'a4'); // 'a4' | 'letter' | 'fit'
      const orientation = String(req.body?.orientation || 'portrait'); // 'portrait' | 'landscape' | 'auto'
      const marginPt = Math.max(
        0,
        Math.min(100, parseInt(String(req.body?.margin ?? '24'), 10) || 0),
      );

      const pdfDoc = await PDFDocument.create();

      for (const file of files) {
        let imgBuffer = file.buffer;
        const isPng =
          file.mimetype === 'image/png' || file.originalname.toLowerCase().endsWith('.png');
        const isJpg =
          file.mimetype === 'image/jpeg' ||
          file.mimetype === 'image/jpg' ||
          /\.(jpe?g)$/i.test(file.originalname);

        // If WebP or other format, transcode to PNG via ffmpeg asynchronously
        let embedAsPng = isPng;
        if (!isPng && !isJpg) {
          const tmpIn = path.join(
            os.tmpdir(),
            `swiftimg_in_${Date.now()}_${Math.random().toString(36).slice(2)}`,
          );
          const tmpOut = `${tmpIn}.png`;
          try {
            await fs.promises.writeFile(tmpIn, file.buffer);
            await execFileAsync('ffmpeg', ['-y', '-i', tmpIn, tmpOut], { timeout: 10000 });
            if (fs.existsSync(tmpOut)) {
              imgBuffer = await fs.promises.readFile(tmpOut);
              embedAsPng = true;
            }
          } finally {
            try {
              if (fs.existsSync(tmpIn)) await fs.promises.unlink(tmpIn);
              if (fs.existsSync(tmpOut)) await fs.promises.unlink(tmpOut);
            } catch {}
          }
        }

        const embedded = embedAsPng
          ? await pdfDoc.embedPng(imgBuffer)
          : await pdfDoc.embedJpg(imgBuffer);

        if (pageSizeMode === 'fit') {
          const page = pdfDoc.addPage([
            embedded.width + marginPt * 2,
            embedded.height + marginPt * 2,
          ]);
          page.drawImage(embedded, {
            x: marginPt,
            y: marginPt,
            width: embedded.width,
            height: embedded.height,
          });
        } else {
          const baseW = pageSizeMode === 'letter' ? 612 : 595.28;
          const baseH = pageSizeMode === 'letter' ? 792 : 841.89;
          const isImgLandscape = embedded.width > embedded.height;
          const useLandscape =
            orientation === 'landscape' || (orientation === 'auto' && isImgLandscape);

          const pW = useLandscape ? baseH : baseW;
          const pH = useLandscape ? baseW : baseH;
          const page = pdfDoc.addPage([pW, pH]);

          const availW = Math.max(50, pW - marginPt * 2);
          const availH = Math.max(50, pH - marginPt * 2);
          const scale = Math.min(availW / embedded.width, availH / embedded.height);
          const drawW = embedded.width * scale;
          const drawH = embedded.height * scale;

          page.drawImage(embedded, {
            x: (pW - drawW) / 2,
            y: (pH - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }

      const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
      const outBuf = Buffer.from(pdfBytes);
      res.setHeader('X-Page-Count', String(files.length));

      await sendPdfOrBundle(req, res, outBuf, 'images-combined.pdf', {
        pageCount: files.length,
      });
    } catch (err: any) {
      console.error('Images to PDF error:', err);
      res.status(500).json({ error: err?.message || 'Failed to convert images to PDF' });
    }
  });

  /**
   * 8. Word (.docx / .doc / .rtf / .odt / HTML) to PDF (/api/pdf/word-to-pdf)
   * Primary Engine: Native LibreOffice Writer headless OpenXML renderer (100% 1:1 exact layout, colors, columns, tables, fonts, margins)
   * Fallback Engine: Mammoth + OpenXML + pdf-lib vector renderer (for raw HTML / structured text input)
   */
  app.post('/api/pdf/word-to-pdf', upload.single('file'), async (req, res) => {
    try {
      let html = '';
      let docTitle = 'Converted Document';

      if (req.file) {
        docTitle =
          req.file.originalname.replace(/\.(docx?|rtf|odt|txt|md|html)$/i, '') || 'Document';
        const lowerName = req.file.originalname.toLowerCase();

        // 1. Primary 1:1 Native Word Layout Engine via LibreOffice Writer (Async, non-blocking)
        if (/\.(docx?|rtf|odt)$/i.test(lowerName)) {
          await ensureLibreOfficeReady();
          const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'swift_lo_'));
          const ext = path.extname(lowerName) || '.docx';
          const inPath = path.join(tmpDir, `input${ext}`);
          const outPath = path.join(tmpDir, 'input.pdf');
          const profileDir = path.join(tmpDir, 'lo_profile');

          try {
            await fs.promises.writeFile(inPath, req.file.buffer);
            await execFileAsync(
              'libreoffice',
              [
                `--headless`,
                `--nologo`,
                `--nofirststartwizard`,
                `--norestore`,
                `-env:UserInstallation=file://${profileDir}`,
                `--convert-to`,
                `pdf:writer_pdf_Export`,
                `--outdir`,
                tmpDir,
                inPath,
              ],
              { timeout: 60000 },
            );

            if (fs.existsSync(outPath)) {
              const loPdfBuf = await fs.promises.readFile(outPath);
              if (loPdfBuf.length > 100) {
                res.setHeader('X-Conversion-Engine', 'libreoffice-writer-native-1to1');
                await sendPdfOrBundle(req, res, loPdfBuf, `${docTitle}.pdf`, {
                  engine: 'libreoffice-writer-native-1to1',
                });
                return;
              }
            }
          } catch (loErr) {
            console.warn('LibreOffice native conversion error:', loErr);
          } finally {
            try {
              await fs.promises.rm(tmpDir, { recursive: true, force: true });
            } catch {}
          }
        }

        if (lowerName.endsWith('.docx')) {
          const result = await mammoth.convertToHtml({ buffer: req.file.buffer });
          html = result.value || '';

          try {
            const zip = await JSZip.loadAsync(req.file.buffer);
            const extractXmlParagraphs = (
              xml: string,
            ): Array<{ text: string; isBold: boolean; isList: boolean; isHeading: boolean }> => {
              const out: Array<{
                text: string;
                isBold: boolean;
                isList: boolean;
                isHeading: boolean;
              }> = [];
              const pRegex = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
              let pMatch: RegExpExecArray | null;
              while ((pMatch = pRegex.exec(xml)) !== null) {
                const pInner = pMatch[1];
                const texts: string[] = [];
                const tRegex =
                  /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\b[^>]*\/>|<w:br\b[^>]*\/>/g;
                let tMatch: RegExpExecArray | null;
                while ((tMatch = tRegex.exec(pInner)) !== null) {
                  if (tMatch[0].startsWith('<w:tab')) texts.push('   ');
                  else if (tMatch[0].startsWith('<w:br')) texts.push('\n');
                  else if (tMatch[1]) texts.push(tMatch[1]);
                }
                const combined = decodeHtmlEntities(
                  texts.join('').replace(/[ \t]+/g, ' ').trim(),
                );
                if (!combined) continue;
                const isBold = /<w:b\b(?![^>]*w:val=["'](?:0|false)["'])/i.test(pInner);
                const isList = /<w:numPr\b/i.test(pInner);
                const isHeading =
                  /<w:pStyle\b[^>]*w:val=["'](?:Heading|Title|Subtitle)/i.test(pInner);
                out.push({ text: combined, isBold, isList, isHeading });
              }
              return out;
            };

            const plainMammoth = decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ')).toLowerCase();
            const headerHtmlParts: string[] = [];

            for (const hName of ['word/header1.xml', 'word/header2.xml', 'word/header3.xml']) {
              const hFile = zip.file(hName);
              if (hFile) {
                const hXml = await hFile.async('string');
                const hParas = extractXmlParagraphs(hXml);
                hParas.forEach((hp, idx) => {
                  const snippet = hp.text.slice(0, 24).toLowerCase();
                  if (snippet && !plainMammoth.includes(snippet)) {
                    if (idx === 0 && headerHtmlParts.length === 0) {
                      headerHtmlParts.push(`<h1>${hp.text}</h1>`);
                    } else {
                      headerHtmlParts.push(
                        `<p>${hp.isBold ? `<strong>${hp.text}</strong>` : hp.text}</p>`,
                      );
                    }
                  }
                });
              }
            }

            const docXmlFile = zip.file('word/document.xml');
            const missingBodyParts: string[] = [];
            if (docXmlFile) {
              const docXml = await docXmlFile.async('string');
              const docParas = extractXmlParagraphs(docXml);
              for (const dp of docParas) {
                const checkKey = dp.text.slice(0, 28).toLowerCase();
                if (checkKey.length >= 4 && !plainMammoth.includes(checkKey)) {
                  if (dp.isHeading) {
                    missingBodyParts.push(`<h2>${dp.text}</h2>`);
                  } else if (dp.isList) {
                    missingBodyParts.push(
                      `<li>${dp.isBold ? `<strong>${dp.text}</strong>` : dp.text}</li>`,
                    );
                  } else {
                    missingBodyParts.push(
                      `<p>${dp.isBold ? `<strong>${dp.text}</strong>` : dp.text}</p>`,
                    );
                  }
                }
              }
            }

            if (headerHtmlParts.length > 0) {
              html = `${headerHtmlParts.join('\n')}\n<hr/>\n${html}`;
            }
            if (missingBodyParts.length > 0) {
              html = `${html}\n${missingBodyParts.join('\n')}`;
            }
          } catch {}
        } else {
          const rawText = req.file.buffer.toString('utf-8');
          html =
            rawText.includes('<p>') || rawText.includes('<h1>')
              ? rawText
              : rawText
                  .split(/\n\n+/)
                  .map((p) => `<p>${p}</p>`)
                  .join('\n');
        }
      } else if (req.body?.html) {
        html = String(req.body.html);
        docTitle = String(req.body.title || 'Converted Document');
      } else {
        res.status(400).json({ error: 'Please upload a .docx file or provide document HTML.' });
        return;
      }

      const blocks = parseHtmlToBlocks(html);
      const pdfBuf = await renderHtmlBlocksToPdf(blocks, docTitle);

      res.setHeader('X-Block-Count', String(blocks.length));
      res.setHeader('X-Conversion-Engine', 'vector-html-ast');
      await sendPdfOrBundle(req, res, pdfBuf, `${docTitle}.pdf`, {
        engine: 'vector-html-ast',
        blockCount: blocks.length,
      });
    } catch (err: any) {
      console.error('Word to PDF error:', err);
      res.status(500).json({
        error: err?.message || 'Failed to convert Word document to PDF.',
      });
    }
  });

  /**
   * 9. Render High-DPI Preview Pages (/api/pdf/preview-pages)
   */
  app.post('/api/pdf/preview-pages', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No PDF file uploaded for preview' });
        return;
      }
      const doc = await PDFDocument.load(req.file.buffer, { ignoreEncryption: true });
      const pageCount = doc.getPageCount();
      const maxPages = Math.min(pageCount, 20);
      const dpi = Math.max(96, Math.min(200, parseInt(String(req.body?.dpi || '150'), 10) || 150));

      const renderedBuffers = await renderPdfPagesWithGhostscript(req.file.buffer, {
        dpi,
        quality: 90,
        firstPage: 1,
        lastPage: maxPages,
      });

      const pages = renderedBuffers.map((buf, idx) => ({
        pageNumber: idx + 1,
        dataUrl: `data:image/jpeg;base64,${buf.toString('base64')}`,
      }));

      res.json({
        pageCount,
        renderedCount: pages.length,
        dpi,
        pages,
      });
    } catch (err: any) {
      console.error('Preview pages error:', err);
      res.status(500).json({
        error: err?.message || 'Failed to render PDF preview pages',
      });
    }
  });

  // Guard against Cloud Run Nginx 302 auth-bridge redirects converting POST /api/pdf/* into GET /api/pdf/*
  // Without this guard, a redirected GET falls through to Vite SPA middleware and returns <!doctype html>.
  const postOnlyPaths = [
    '/api/pdf/inspect',
    '/api/pdf/compress',
    '/api/pdf/pdf-to-jpg',
    '/api/pdf/merge',
    '/api/pdf/split',
    '/api/pdf/rotate',
    '/api/pdf/images-to-pdf',
    '/api/pdf/word-to-pdf',
    '/api/pdf/preview-pages',
  ];
  for (const p of postOnlyPaths) {
    app.get(p, (_req, res) => {
      res.status(409).json({
        retryPost: true,
        error: 'Session token refreshed; retrying POST request automatically.',
      });
    });
  }
}
