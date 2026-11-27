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

async function ensureLibreOfficeReady(): Promise<boolean> {
  return fs.existsSync('/usr/bin/libreoffice') || fs.existsSync('/usr/bin/soffice');
}

let pdf2DocxReadyCached: boolean | null = null;

async function ensurePdf2DocxReady(): Promise<boolean> {
  if (pdf2DocxReadyCached !== null) return pdf2DocxReadyCached;
  try {
    await execFileAsync('python3', ['-c', 'import pdf2docx, docx; print("OK")'], {
      timeout: 4000,
    });
    pdf2DocxReadyCached = true;
    return true;
  } catch {
    pdf2DocxReadyCached = false;
    return false;
  }
}

export interface ExtractedDocxTable {
  id: string;
  index: number;
  rowCount: number;
  colCount: number;
  rows: string[][];
}

export interface ExtractedDocxParagraph {
  index: number;
  style: string;
  text: string;
  originalText?: string;
  isHeading: boolean;
  isBullet?: boolean;
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function buildOpenXmlDocxBuffer(params: {
  title: string;
  paragraphs: ExtractedDocxParagraph[];
  tables: ExtractedDocxTable[];
  fontFamily?: string;
}): Promise<Buffer> {
  const zip = new JSZip();
  const targetFont =
    params.fontFamily && params.fontFamily !== 'auto' ? params.fontFamily : 'Calibri';

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`,
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );

  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
  );

  zip.file(
    'word/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:rPr>
      <w:rFonts w:ascii="${escapeXml(targetFont)}" w:hAnsi="${escapeXml(targetFont)}" w:cs="${escapeXml(targetFont)}" w:eastAsia="${escapeXml(targetFont)}"/>
      <w:sz w:val="22"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:pPr><w:spacing w:before="240" w:after="120"/></w:pPr>
    <w:rPr>
      <w:rFonts w:ascii="${escapeXml(targetFont)}" w:hAnsi="${escapeXml(targetFont)}" w:cs="${escapeXml(targetFont)}" w:eastAsia="${escapeXml(targetFont)}"/>
      <w:b/>
      <w:color w:val="18181B"/>
      <w:sz w:val="32"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:pPr><w:spacing w:before="180" w:after="80"/></w:pPr>
    <w:rPr>
      <w:rFonts w:ascii="${escapeXml(targetFont)}" w:hAnsi="${escapeXml(targetFont)}" w:cs="${escapeXml(targetFont)}" w:eastAsia="${escapeXml(targetFont)}"/>
      <w:b/>
      <w:color w:val="DC2626"/>
      <w:sz w:val="26"/>
    </w:rPr>
  </w:style>
</w:styles>`,
  );

  const bodyParts: string[] = [];

  for (const p of params.paragraphs) {
    if (!p.text || !p.text.trim()) continue;
    const styleId = p.isHeading
      ? p.style.toLowerCase().includes('1')
        ? 'Heading1'
        : 'Heading2'
      : 'Normal';
    const displayText = p.isBullet && !p.text.trim().startsWith('•') ? `• ${p.text.trim()}` : p.text;
    bodyParts.push(`
      <w:p>
        <w:pPr><w:pStyle w:val="${styleId}"/><w:spacing w:after="120"/></w:pPr>
        <w:r><w:rPr><w:rFonts w:ascii="${escapeXml(targetFont)}" w:hAnsi="${escapeXml(targetFont)}" w:cs="${escapeXml(targetFont)}" w:eastAsia="${escapeXml(targetFont)}"/>${p.isHeading ? '<w:b/>' : ''}</w:rPr><w:t xml:space="preserve">${escapeXml(displayText)}</w:t></w:r>
      </w:p>`);
  }

  for (const tbl of params.tables) {
    if (!tbl.rows || tbl.rows.length === 0) continue;
    const colCount = Math.max(1, ...tbl.rows.map((r) => r.length));
    const colWidthTwips = Math.floor(9360 / colCount);
    const gridCols = Array.from(
      { length: colCount },
      () => `<w:gridCol w:w="${colWidthTwips}"/>`,
    ).join('');

    const rowsXml = tbl.rows
      .map((row, rIdx) => {
        const isHeader = rIdx === 0;
        const cellsXml = Array.from({ length: colCount }, (_, cIdx) => {
          const cellText = row[cIdx] ?? '';
          const lines = String(cellText).split('\n');
          const parasXml = lines
            .map(
              (ln) => `<w:p>
                <w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr>
                <w:r>
                  <w:rPr><w:rFonts w:ascii="${escapeXml(targetFont)}" w:hAnsi="${escapeXml(targetFont)}" w:cs="${escapeXml(targetFont)}" w:eastAsia="${escapeXml(targetFont)}"/>${isHeader ? '<w:b/><w:color w:val="18181B"/>' : ''}<w:sz w:val="20"/></w:rPr>
                  <w:t xml:space="preserve">${escapeXml(ln)}</w:t>
                </w:r>
              </w:p>`,
            )
            .join('');
          return `<w:tc>
            <w:tcPr>
              <w:tcW w:w="${colWidthTwips}" w:type="dxa"/>
              ${isHeader ? '<w:shd w:val="clear" w:color="auto" w:fill="F4F4F5"/>' : ''}
              <w:tcMar>
                <w:top w:w="80" w:type="dxa"/>
                <w:bottom w:w="80" w:type="dxa"/>
                <w:left w:w="120" w:type="dxa"/>
                <w:right w:w="120" w:type="dxa"/>
              </w:tcMar>
            </w:tcPr>
            ${parasXml}
          </w:tc>`;
        }).join('');
        return `<w:tr>${isHeader ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${cellsXml}</w:tr>`;
      })
      .join('');

    bodyParts.push(`
      <w:tbl>
        <w:tblPr>
          <w:tblW w:w="9360" w:type="dxa"/>
          <w:tblBorders>
            <w:top w:val="single" w:sz="6" w:space="0" w:color="D4D4D8"/>
            <w:left w:val="single" w:sz="6" w:space="0" w:color="D4D4D8"/>
            <w:bottom w:val="single" w:sz="6" w:space="0" w:color="D4D4D8"/>
            <w:right w:val="single" w:sz="6" w:space="0" w:color="D4D4D8"/>
            <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E4E4E7"/>
            <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E4E4E7"/>
          </w:tblBorders>
        </w:tblPr>
        <w:tblGrid>${gridCols}</w:tblGrid>
        ${rowsXml}
      </w:tbl>
      <w:p><w:pPr><w:spacing w:after="160"/></w:pPr></w:p>`);
  }

  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParts.join('\n')}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`,
  );

  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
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
      if (type === 'table-invoice') {
        const tableSampleHtml = `
          <h1>TheSwiftTools Enterprise Financial &amp; Operations Report (Q1–Q4)</h1>
          <p><strong>Prepared For:</strong> Global Operations &amp; Finance Committee | <strong>Document ID:</strong> TST-2026-FIN-09</p>
          <p>This document contains multi-column financial and operational tables designed for testing 1:1 PDF-to-Word (.DOCX) table reconstruction and cell editing.</p>
          <h2>1. Quarterly Cloud &amp; AI Compute Expenditure Breakdown</h2>
          <table>
            <tr>
              <th>Cost Center</th>
              <th>Q1 Actual</th>
              <th>Q2 Actual</th>
              <th>Q3 Actual</th>
              <th>Q4 Forecast</th>
            </tr>
            <tr>
              <td>24kHz Voice Synthesis Nodes</td>
              <td>$18,400.00</td>
              <td>$21,250.00</td>
              <td>$24,800.00</td>
              <td>$27,500.00</td>
            </tr>
            <tr>
              <td>FFmpeg Video &amp; GIF Clusters</td>
              <td>$12,100.00</td>
              <td>$13,900.00</td>
              <td>$15,600.00</td>
              <td>$16,800.00</td>
            </tr>
            <tr>
              <td>Document &amp; PDF Processing</td>
              <td>$6,450.00</td>
              <td>$7,120.00</td>
              <td>$7,890.00</td>
              <td>$8,400.00</td>
            </tr>
            <tr>
              <td>CDN &amp; Edge Caching</td>
              <td>$4,200.00</td>
              <td>$4,550.00</td>
              <td>$4,920.00</td>
              <td>$5,300.00</td>
            </tr>
            <tr>
              <td>Total Quarterly Spend</td>
              <td>$41,150.00</td>
              <td>$46,820.00</td>
              <td>$53,210.00</td>
              <td>$58,000.00</td>
            </tr>
          </table>
          <h2>2. Engineering Deliverable &amp; SLA Compliance Matrix</h2>
          <p>All production suites maintain 99.95% uptime targets with zero-retention ephemeral document buffers.</p>
          <table>
            <tr>
              <th>Suite Module</th>
              <th>Lead Team</th>
              <th>Target Latency</th>
              <th>SLA Status</th>
            </tr>
            <tr>
              <td>PDF to Editable Word (pdf2docx)</td>
              <td>Document Core</td>
              <td>&lt; 2.8 seconds</td>
              <td>Verified 99.98%</td>
            </tr>
            <tr>
              <td>Voice Cloning &amp; Dubbing Studio</td>
              <td>Audio AI Lab</td>
              <td>&lt; 2.5 seconds</td>
              <td>Verified 99.96%</td>
            </tr>
            <tr>
              <td>Lossless Video Trimmer &amp; LUTs</td>
              <td>Media Pipeline</td>
              <td>&lt; 1.4 seconds</td>
              <td>Verified 99.99%</td>
            </tr>
            <tr>
              <td>Split-Screen Image Compressor</td>
              <td>Client WebAssembly</td>
              <td>&lt; 0.4 seconds</td>
              <td>Verified 100.0%</td>
            </tr>
          </table>
        `;
        const blocks = parseHtmlToBlocks(tableSampleHtml);
        const pdfBuf = await renderHtmlBlocksToPdf(
          blocks,
          'TheSwiftTools Financial & Table Report',
        );
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="TheSwiftTools_Financial_Tables_Report.pdf"',
        );
        res.send(pdfBuf);
        return;
      }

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
      const rawMode = String(req.body?.outputMode || req.body?.mode || 'single'); // 'single' | 'zip' | 'merged_pdf' | 'separate_zip'
      const isZip = rawMode === 'zip' || rawMode === 'separate_zip';

      const wantsJson =
        String(req.body?.bundle || req.query?.bundle || '') === '1' ||
        req.headers['x-accept-bundle'] === '1' ||
        (req.headers.accept || '').includes('application/json') ||
        req.body?.mode !== undefined;

      const srcDoc = await PDFDocument.load(req.file.buffer, { ignoreEncryption: true });
      const totalPages = srcDoc.getPageCount();
      const pagesToExtract = parsePageRanges(rangesInput, totalPages);

      if (pagesToExtract.length === 0) {
        res.status(400).json({ error: 'No valid page numbers matched your selection.' });
        return;
      }

      const baseName = req.file.originalname.replace(/\.pdf$/i, '') || 'document';

      if (isZip) {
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
        const zipFileName = `${baseName}-split-pages.zip`;

        if (wantsJson) {
          const zipBase64 = zipBuf.toString('base64');
          const zipDataUrl = `data:application/zip;base64,${zipBase64}`;
          res.json({
            mode: 'separate_zip',
            extractedPages: pagesToExtract,
            zipFileName,
            zipSizeBytes: zipBuf.length,
            zipDataUrl,
            zipBase64,
          });
          return;
        }

        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('X-Extracted-Count', String(pagesToExtract.length));
        res.setHeader('Content-Disposition', `attachment; filename="${zipFileName}"`);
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
      const outFileName = `split-${baseName}.pdf`;

      if (wantsJson) {
        const pdfBase64 = outBuf.toString('base64');
        const pdfDataUrl = `data:application/pdf;base64,${pdfBase64}`;
        res.json({
          mode: 'merged_pdf',
          extractedPages: pagesToExtract,
          fileName: outFileName,
          sizeBytes: outBuf.length,
          pdfBase64,
          pdfDataUrl,
          pageCount: pagesToExtract.length,
        });
        return;
      }

      res.setHeader('X-Extracted-Count', String(pagesToExtract.length));
      res.setHeader('X-Output-Size', String(outBuf.length));

      await sendPdfOrBundle(req, res, outBuf, outFileName, {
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

  /**
   * 10. PDF to Editable Word (.DOCX) with Table Reconstruction (/api/pdf/pdf-to-word)
   * Primary Engine: Artifex pdf2docx (https://github.com/ArtifexSoftware/pdf2docx) + python-docx table extractor
   * Fallback Engine: OpenXML Table & Layout Builder
   */
  app.post('/api/pdf/pdf-to-word', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No PDF file uploaded' });
        return;
      }

      const srcDoc = await PDFDocument.load(req.file.buffer, { ignoreEncryption: true });
      const totalPages = srcDoc.getPageCount();
      const rangesInput = String(req.body?.ranges || 'all');
      const requestedFont = String(req.body?.fontFamily || 'Calibri').trim() || 'Calibri';
      const selectedOneBased = parsePageRanges(rangesInput, totalPages);
      const zeroBasedPages = selectedOneBased.map((p) => p - 1);
      const baseName =
        req.file.originalname.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9._-]/g, '_') ||
        'document';
      const outFileName = `${baseName}-editable.docx`;

      const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'swift_pdf2docx_'));
      const inPdfPath = path.join(tmpDir, 'input.pdf');
      const outDocxPath = path.join(tmpDir, 'output.docx');
      const outJsonPath = path.join(tmpDir, 'extracted.json');
      const pyScriptPath = path.join(tmpDir, 'run_pdf2docx.py');

      let docxBuffer: Buffer | null = null;
      let tables: ExtractedDocxTable[] = [];
      let paragraphs: ExtractedDocxParagraph[] = [];
      let resolvedFontFamily = requestedFont === 'auto' ? 'Calibri' : requestedFont;
      let engineUsed = 'Artifex pdf2docx (1:1 Vector Table & Layout Engine)';

      try {
        await fs.promises.writeFile(inPdfPath, req.file.buffer);
        const ready = await ensurePdf2DocxReady();

        if (ready) {
          const pyCode = `import sys, json, re
from collections import Counter
from pdf2docx import Converter
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

in_pdf = sys.argv[1]
out_docx = sys.argv[2]
out_json = sys.argv[3]
pages_raw = json.loads(sys.argv[4])
req_font = sys.argv[5] if len(sys.argv) > 5 else "Calibri"

cv = Converter(in_pdf)
cv.convert(out_docx, pages=pages_raw if len(pages_raw) > 0 else None)
cv.close()

d = docx.Document(out_docx)

BULLET_CHARS = set("•●▪◦‣⁃∙·-*+›»➢➣➤\\uf0b7\\uf0a7\\uf0d8\\u2022\\u2023\\u25cf\\u25cb\\u25aa\\u25ab")

def is_bullet_only(txt):
    s = "".join(ch for ch in (txt or "") if not ch.isspace())
    if not s:
        return False
    return all(ch in BULLET_CHARS for ch in s)

def clean_pdf_font_name(raw):
    if not raw:
        return ""
    s = re.sub(r"^[A-Z]{6}\\+", "", str(raw).strip())
    low = s.lower()
    if any(k in low for k in ["simsun", "song", "ming", "cidfont", "symbol", "wingdings", "zapf"]):
        return ""
    if any(k in low for k in ["times", "georgia", "garamond", "cambria", "serif", "palatino"]):
        return "Times New Roman"
    if any(k in low for k in ["arial", "helvetica", " liberation sans"]):
        return "Arial"
    if any(k in low for k in ["inter"]):
        return "Inter"
    if any(k in low for k in ["calibri", "carlito", "segoe", "roboto", "open sans", "jakarta", "lato", "montserrat", "poppins", "sans"]):
        return "Calibri"
    return "Calibri"

def detect_target_font(doc, requested):
    if requested and requested.lower() != "auto":
        return requested
    counts = Counter()
    for p in doc.paragraphs:
        for r in p.runs:
            cleaned = clean_pdf_font_name(r.font.name)
            if cleaned and r.text.strip():
                counts[cleaned] += len(r.text.strip())
    for tbl in doc.tables:
        for row in tbl.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    for r in p.runs:
                        cleaned = clean_pdf_font_name(r.font.name)
                        if cleaned and r.text.strip():
                            counts[cleaned] += len(r.text.strip())
    if counts:
        return counts.most_common(1)[0][0]
    return "Calibri"

def set_element_rfonts(rPr, font_name):
    if rPr is None:
        return
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    for attr in ["w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"]:
        rFonts.set(qn(attr), font_name)
    for theme_attr in ["w:asciiTheme", "w:hAnsiTheme", "w:cstheme", "w:eastAsiaTheme"]:
        if qn(theme_attr) in rFonts.attrib:
            del rFonts.attrib[qn(theme_attr)]

def apply_font_to_paragraph(p, font_name):
    pPr = p._p.find(qn("w:pPr"))
    if pPr is not None:
        p_rPr = pPr.find(qn("w:rPr"))
        if p_rPr is not None:
            set_element_rfonts(p_rPr, font_name)
    for r in p.runs:
        txt = r.text or ""
        # Keep bullet symbol runs intact if they only contain a single symbol char, else normalize font
        if txt.strip() and is_bullet_only(txt):
            r.text = re.sub(r"[\\uf0b7\\uf0a7\\uf0d8]", "•", txt)
        r.font.name = font_name
        rPr = r._r.get_or_add_rPr()
        set_element_rfonts(rPr, font_name)

target_font = detect_target_font(d, req_font)

for style in d.styles:
    try:
        if hasattr(style, "font") and style.font is not None:
            style.font.name = target_font
        if hasattr(style, "_element") and style._element is not None:
            s_rPr = style._element.find(qn("w:rPr"))
            if s_rPr is not None:
                set_element_rfonts(s_rPr, target_font)
    except Exception:
        pass

for p in d.paragraphs:
    apply_font_to_paragraph(p, target_font)

for tbl in d.tables:
    for row in tbl.rows:
        for cell in row.cells:
            for p in cell.paragraphs:
                apply_font_to_paragraph(p, target_font)

def extract_unique_row_cells(row):
    seen_tc = set()
    cells_out = []
    for c in row.cells:
        tc_id = id(c._tc)
        if tc_id not in seen_tc:
            seen_tc.add(tc_id)
            cells_out.append(c)
    return cells_out

def classify_and_extract_table(tbl, tbl_idx):
    rows_cells = []
    rows_text = []
    max_cols = 0
    for row in tbl.rows:
        u_cells = extract_unique_row_cells(row)
        r_txt = [c.text.strip() for c in u_cells]
        if len(r_txt) > max_cols:
            max_cols = len(r_txt)
        rows_cells.append(u_cells)
        rows_text.append(r_txt)

    if not rows_text or max_cols == 0:
        return ("empty", [])

    # Check if this table is a bullet-list layout table (e.g. col 0 is bullets '•••••' and col 1 is bullet lines)
    is_bullet_table = False
    if max_cols == 2:
        col0_vals = [r[0] for r in rows_text if len(r) > 0 and r[0]]
        col1_vals = [r[1] for r in rows_text if len(r) > 1 and r[1]]
        if col0_vals and all(is_bullet_only(v) for v in col0_vals) and col1_vals:
            is_bullet_table = True

    if is_bullet_table:
        extracted_bullets = []
        for r_i, u_cells in enumerate(rows_cells):
            if len(u_cells) >= 2:
                right_text = u_cells[1].text.strip()
                lines = [ln.strip() for ln in right_text.split("\\n") if ln.strip()]
                # Also fix the stacked '•••••' cell in the DOCX so Word displays one clean bullet per line
                if lines:
                    u_cells[0].text = "\\n".join(["•"] * len(lines))
                    for p in u_cells[0].paragraphs:
                        apply_font_to_paragraph(p, target_font)
                for ln in lines:
                    clean_ln = re.sub(r"^[•●▪◦‣⁃∙·\\-\\*\\uf0b7\\uf0a7]+\\s*", "", ln).strip()
                    if clean_ln:
                        extracted_bullets.append({
                            "style": "Bullet Point",
                            "text": f"• {clean_ln}",
                            "originalText": clean_ln,
                            "isHeading": False,
                            "isBullet": True
                        })
        return ("paras", extracted_bullets)

    # Count how many columns contain real non-bullet text across the table
    non_bullet_cols = 0
    for c_i in range(max_cols):
        col_items = [r[c_i] for r in rows_text if c_i < len(r) and r[c_i].strip()]
        if col_items and not all(is_bullet_only(v) for v in col_items):
            non_bullet_cols += 1

    # Single-row tables or <2 non-bullet columns are layout blocks (headers, callouts, date lines, or lists)
    if len(rows_text) < 2 or non_bullet_cols < 2:
        extracted_paras = []
        for r in rows_text:
            non_empty = [c for c in r if c and not is_bullet_only(c)]
            if not non_empty:
                continue
            if len(non_empty) == 2 and "\\n" not in non_empty[0] and "\\n" not in non_empty[1] and len(non_empty[1]) < 45:
                combined = f"{non_empty[0]}  —  {non_empty[1]}"
                extracted_paras.append({
                    "style": "Section / Role Header",
                    "text": combined,
                    "originalText": non_empty[0],
                    "isHeading": True,
                    "isBullet": False
                })
            else:
                for cell_str in non_empty:
                    for ln in [x.strip() for x in cell_str.split("\\n") if x.strip()]:
                        if is_bullet_only(ln):
                            continue
                        has_b = ln[0] in BULLET_CHARS
                        clean_ln = re.sub(r"^[•●▪◦‣⁃∙·\\-\\*\\uf0b7\\uf0a7]+\\s*", "", ln).strip()
                        if not clean_ln:
                            continue
                        extracted_paras.append({
                            "style": "Bullet Point" if has_b else ("Section Header" if len(clean_ln) < 65 and len(rows_text) == 1 else "Normal"),
                            "text": f"• {clean_ln}" if has_b else clean_ln,
                            "originalText": clean_ln,
                            "isHeading": (not has_b) and len(clean_ln) < 65 and len(rows_text) == 1,
                            "isBullet": has_b
                        })
        return ("paras", extracted_paras)

    # Genuine multi-row, multi-column data table
    normalized_rows = []
    for r in rows_text:
        padded = [r[i] if i < len(r) else "" for i in range(max_cols)]
        normalized_rows.append(padded)

    return ("table", {
        "index": tbl_idx,
        "rowCount": len(normalized_rows),
        "colCount": max_cols,
        "rows": normalized_rows
    })

# Walk paragraphs and tables in true top-to-bottom document body order
para_map = {id(p._p): p for p in d.paragraphs}
table_map = {id(t._tbl): (idx, t) for idx, t in enumerate(d.tables)}

tables_out = []
paras_out = []

for child in d.element.body.iterchildren():
    cid = id(child)
    if cid in para_map:
        p = para_map[cid]
        raw_txt = p.text.strip()
        if not raw_txt or is_bullet_only(raw_txt):
            continue
        st = p.style.name if p.style and p.style.name else "Normal"
        is_h = "heading" in st.lower() or "title" in st.lower() or (len(raw_txt) <= 55 and raw_txt.isupper())
        for ln in [x.strip() for x in raw_txt.split("\\n") if x.strip()]:
            if is_bullet_only(ln):
                continue
            has_b = ln[0] in BULLET_CHARS
            clean_ln = re.sub(r"^[•●▪◦‣⁃∙·\\-\\*\\uf0b7\\uf0a7]+\\s*", "", ln).strip()
            if not clean_ln:
                continue
            paras_out.append({
                "index": len(paras_out),
                "style": "Bullet Point" if has_b else ("Heading" if is_h else st),
                "text": f"• {clean_ln}" if has_b else clean_ln,
                "originalText": clean_ln,
                "isHeading": is_h and not has_b,
                "isBullet": has_b
            })
    elif cid in table_map:
        t_idx, tbl = table_map[cid]
        kind, payload = classify_and_extract_table(tbl, t_idx)
        if kind == "table":
            payload["id"] = f"table-{len(tables_out)+1}"
            tables_out.append(payload)
        elif kind == "paras":
            for item in payload:
                item["index"] = len(paras_out)
                paras_out.append(item)

d.save(out_docx)

with open(out_json, "w", encoding="utf-8") as f:
    json.dump({
        "tables": tables_out,
        "paragraphs": paras_out,
        "fontFamily": target_font
    }, f, ensure_ascii=False)
`;
          await fs.promises.writeFile(pyScriptPath, pyCode, 'utf-8');
          await execFileAsync(
            'python3',
            [
              pyScriptPath,
              inPdfPath,
              outDocxPath,
              outJsonPath,
              JSON.stringify(zeroBasedPages),
              requestedFont,
            ],
            { timeout: 90000 },
          );

          if (fs.existsSync(outDocxPath)) {
            docxBuffer = await fs.promises.readFile(outDocxPath);
          }
          if (fs.existsSync(outJsonPath)) {
            const parsed = JSON.parse(await fs.promises.readFile(outJsonPath, 'utf-8'));
            if (Array.isArray(parsed.tables)) tables = parsed.tables;
            if (Array.isArray(parsed.paragraphs)) paragraphs = parsed.paragraphs;
            if (parsed.fontFamily) resolvedFontFamily = String(parsed.fontFamily);
          }
        }
      } catch (pyErr) {
        console.warn('pdf2docx execution warning, using OpenXML fallback:', pyErr);
      } finally {
        try {
          await fs.promises.rm(tmpDir, { recursive: true, force: true });
        } catch {}
      }

      if (!docxBuffer || docxBuffer.length < 100) {
        engineUsed = 'OpenXML Table & Layout Reconstructor';
        if (paragraphs.length === 0) {
          paragraphs = [
            {
              index: 0,
              style: 'Heading 1',
              text: baseName.replace(/[-_]+/g, ' '),
              isHeading: true,
            },
            {
              index: 1,
              style: 'Normal',
              text: `Converted from ${req.file.originalname} (${selectedOneBased.length} of ${totalPages} pages).`,
              isHeading: false,
            },
          ];
        }
        docxBuffer = await buildOpenXmlDocxBuffer({
          title: baseName,
          paragraphs,
          tables,
          fontFamily: resolvedFontFamily,
        });
      }

      // Render high-DPI page previews of the source PDF so user can compare side-by-side
      let previewPages: Array<{ pageNumber: number; dataUrl: string }> = [];
      try {
        const rendered = await renderPdfPagesWithGhostscript(req.file.buffer, {
          dpi: 130,
          quality: 86,
          firstPage: 1,
          lastPage: Math.min(totalPages, 12),
        });
        previewPages = rendered.map((buf, idx) => ({
          pageNumber: idx + 1,
          dataUrl: `data:image/jpeg;base64,${buf.toString('base64')}`,
        }));
      } catch {}

      res.json({
        fileName: outFileName,
        originalFileName: req.file.originalname,
        originalSize: req.file.size,
        sizeBytes: docxBuffer.length,
        pageCount: totalPages,
        convertedPagesCount: selectedOneBased.length,
        engine: engineUsed,
        fontFamily: resolvedFontFamily,
        docxBase64: docxBuffer.toString('base64'),
        tables,
        paragraphs,
        previewPages,
      });
    } catch (err: any) {
      console.error('PDF to Word error:', err);
      res.status(500).json({
        error: err?.message || 'Failed to convert PDF to editable Word document.',
      });
    }
  });

  /**
   * 11. Rebuild / Patch Editable Word (.DOCX) with User's Edited Tables, Paragraphs & Font Family (/api/pdf/rebuild-docx)
   */
  app.post('/api/pdf/rebuild-docx', express.json({ limit: '50mb' }), async (req, res) => {
    try {
      const {
        originalDocxBase64,
        tables = [],
        paragraphs = [],
        fileName = 'edited-document.docx',
        fontFamily = 'Calibri',
      } = req.body || {};

      const cleanFileName = String(fileName).endsWith('.docx')
        ? String(fileName)
        : `${String(fileName).replace(/\.[^.]+$/, '')}.docx`;
      const targetFont =
        fontFamily && String(fontFamily).toLowerCase() !== 'auto' ? String(fontFamily) : 'Calibri';

      if (originalDocxBase64 && pdf2DocxReadyCached) {
        const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'swift_patch_docx_'));
        const inDocxPath = path.join(tmpDir, 'in.docx');
        const outDocxPath = path.join(tmpDir, 'out.docx');
        const payloadPath = path.join(tmpDir, 'payload.json');
        const pyPatchPath = path.join(tmpDir, 'patch_docx.py');

        try {
          await fs.promises.writeFile(inDocxPath, Buffer.from(originalDocxBase64, 'base64'));
          await fs.promises.writeFile(
            payloadPath,
            JSON.stringify({ tables, paragraphs, fontFamily: targetFont }),
            'utf-8',
          );

          const pyPatchCode = `import sys, json, re
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

in_docx = sys.argv[1]
out_docx = sys.argv[2]
payload_file = sys.argv[3]

with open(payload_file, "r", encoding="utf-8") as f:
    data = json.load(f)

d = docx.Document(in_docx)
edited_tables = data.get("tables", [])
edited_paras = data.get("paragraphs", [])
target_font = data.get("fontFamily", "Calibri") or "Calibri"

def set_element_rfonts(rPr, font_name):
    if rPr is None:
        return
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    for attr in ["w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"]:
        rFonts.set(qn(attr), font_name)

def apply_font_to_paragraph(p, font_name):
    pPr = p._p.find(qn("w:pPr"))
    if pPr is not None:
        p_rPr = pPr.find(qn("w:rPr"))
        if p_rPr is not None:
            set_element_rfonts(p_rPr, font_name)
    for r in p.runs:
        r.font.name = font_name
        rPr = r._r.get_or_add_rPr()
        set_element_rfonts(rPr, font_name)

# 1. Patch edited paragraphs & bullet items by matching originalText across paragraphs and layout tables
replacements = {}
for p_item in edited_paras:
    orig = str(p_item.get("originalText") or "").strip()
    cur = str(p_item.get("text") or "").strip()
    clean_cur = re.sub(r"^[•●▪◦‣⁃∙·\\-\\*]\\s*", "", cur).strip()
    if orig and clean_cur and orig != clean_cur:
        replacements[orig] = clean_cur

if replacements:
    for p in d.paragraphs:
        for orig, new_val in replacements.items():
            if orig in p.text:
                p.text = p.text.replace(orig, new_val)
    for tbl in d.tables:
        for row in tbl.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    for orig, new_val in replacements.items():
                        if orig in p.text:
                            p.text = p.text.replace(orig, new_val)

# 2. Patch edited data tables
for t_item in edited_tables:
    t_idx = int(t_item.get("index", -1))
    new_rows = t_item.get("rows", [])
    if 0 <= t_idx < len(d.tables) and len(new_rows) > 0:
        tbl = d.tables[t_idx]
        while len(tbl.rows) < len(new_rows):
            tbl.add_row()
        for r_i, row_vals in enumerate(new_rows):
            if r_i < len(tbl.rows):
                seen_tc = set()
                u_cells = []
                for c in tbl.rows[r_i].cells:
                    if id(c._tc) not in seen_tc:
                        seen_tc.add(id(c._tc))
                        u_cells.append(c)
                for c_i, val in enumerate(row_vals):
                    if c_i < len(u_cells):
                        if u_cells[c_i].text.strip() != str(val).strip():
                            u_cells[c_i].text = str(val)
    elif t_idx >= len(d.tables) and len(new_rows) > 0:
        cols = max(len(r) for r in new_rows) if new_rows else 1
        new_tbl = d.add_table(rows=len(new_rows), cols=cols)
        for r_i, row_vals in enumerate(new_rows):
            for c_i, val in enumerate(row_vals):
                if c_i < cols:
                    new_tbl.cell(r_i, c_i).text = str(val)

# 3. Apply consistent font family across all styles, paragraphs, and table cells
for style in d.styles:
    try:
        if hasattr(style, "font") and style.font is not None:
            style.font.name = target_font
        if hasattr(style, "_element") and style._element is not None:
            s_rPr = style._element.find(qn("w:rPr"))
            if s_rPr is not None:
                set_element_rfonts(s_rPr, target_font)
    except Exception:
        pass

for p in d.paragraphs:
    apply_font_to_paragraph(p, target_font)

for tbl in d.tables:
    for row in tbl.rows:
        for cell in row.cells:
            for p in cell.paragraphs:
                apply_font_to_paragraph(p, target_font)

d.save(out_docx)
`;
          await fs.promises.writeFile(pyPatchPath, pyPatchCode, 'utf-8');
          await execFileAsync('python3', [pyPatchPath, inDocxPath, outDocxPath, payloadPath], {
            timeout: 30000,
          });

          if (fs.existsSync(outDocxPath)) {
            const patchedBuf = await fs.promises.readFile(outDocxPath);
            res.json({
              fileName: cleanFileName,
              sizeBytes: patchedBuf.length,
              docxBase64: patchedBuf.toString('base64'),
            });
            return;
          }
        } catch (patchErr) {
          console.warn('python-docx patch fallback to OpenXML builder:', patchErr);
        } finally {
          try {
            await fs.promises.rm(tmpDir, { recursive: true, force: true });
          } catch {}
        }
      }

      const rebuiltBuf = await buildOpenXmlDocxBuffer({
        title: cleanFileName.replace(/\.docx$/i, ''),
        paragraphs,
        tables,
        fontFamily: targetFont,
      });

      res.json({
        fileName: cleanFileName,
        sizeBytes: rebuiltBuf.length,
        docxBase64: rebuiltBuf.toString('base64'),
      });
    } catch (err: any) {
      console.error('Rebuild DOCX error:', err);
      res.status(500).json({ error: err?.message || 'Failed to rebuild edited Word document' });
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
    '/api/pdf/pdf-to-word',
    '/api/pdf/rebuild-docx',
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
