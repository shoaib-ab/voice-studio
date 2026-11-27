import type { Metadata } from "next";
import { PdfToWordConverter } from "@/components/tools/pdf-to-word-converter";
import { SuiteHeaderBlock } from "@/components/ui/suite-scroll-nav";
import {
  Table2,
  FileText,
  FolderInput,
  Scissors,
  Minimize2,
  FileImage,
  RotateCw,
  ShieldCheck,
  FileSpreadsheet,
  Type,
} from "lucide-react";

export const metadata: Metadata = {
  title: "PDF to Word Converter (Editable .DOCX & Tables) — Free Online | TheSwiftTools",
  description:
    "Convert PDF documents to 100% editable Microsoft Word (.docx) files with accurate table reconstruction and normalized font families. Edit PDF tables and text online for free.",
};

const PDF_SUITE_NAV_ITEMS = [
  { id: "pdf-to-word", label: "PDF to Word (Editable Tables)", href: "/tools/pdf-to-word", icon: Table2 },
  { id: "word-to-pdf", label: "Word to PDF", href: "/tools/word-to-pdf", icon: FileText },
  { id: "merge-pdf", label: "Merge PDF", href: "/tools/merge-pdf", icon: FolderInput },
  { id: "split-pdf", label: "Split PDF", href: "/tools/split-pdf", icon: Scissors },
  { id: "compress-pdf", label: "Compress PDF", href: "/tools/compress-pdf", icon: Minimize2 },
  { id: "pdf-to-jpg", label: "PDF to JPG", href: "/tools/pdf-to-jpg", icon: FileImage },
  { id: "rotate-pdf", label: "Rotate PDF", href: "/tools/rotate-pdf", icon: RotateCw },
];

export default function PdfToWordPage() {
  return (
    <div className="page-shell flex-1 font-body text-[var(--token-text-primary)]">
      {/* Unified Suite Header Block (Consistent with Trim Video / GIF / Voice Suites) */}
      <SuiteHeaderBlock
        ariaLabel="PDF & Document Suite Tools"
        items={PDF_SUITE_NAV_ITEMS}
        activeId="pdf-to-word"
        suiteLabel="PDF & Document Suite"
        engineLabel="Artifex pdf2docx 1:1 Table & Font Engine"
        title="PDF to Editable Word (.DOCX) & Table Converter"
        subtitle="Convert PDF documents with complex tables, financial schedules, resumes, and multi-column layouts into 100% editable Microsoft Word (.docx) files with normalized Word font families."
      />

      {/* Main Interactive Tool Zone */}
      <section aria-label="PDF to Editable Word Converter Workspace">
        <PdfToWordConverter />
      </section>

      {/* Helpful SEO & Feature Info Section */}
      <div className="flex flex-col gap-[var(--token-section-gap)] pt-8 border-t border-[var(--token-border-subtle)]">
        <section aria-labelledby="pdf2docx-benefits-title" className="flex flex-col gap-4">
          <h2
            id="pdf2docx-benefits-title"
            className="type-section-title font-heading text-[var(--token-text-primary)]"
          >
            Why Use Our Free PDF to Word &amp; Editable Table Studio?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 grid-gap pt-1">
            <div className="rounded-2xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/50 card-pad">
              <Table2 className="h-7 w-7 text-[var(--token-brand)] mb-3" />
              <h3 className="type-card-title font-heading text-[var(--token-text-primary)]">
                1:1 Editable Table &amp; List Reconstruction
              </h3>
              <p className="type-card-desc text-[var(--token-text-secondary)] mt-2">
                Powered by the open-source Artifex <strong>pdf2docx</strong> layout engine, our converter detects true multi-column data tables while keeping resume bullet lists and headings cleanly formatted as editable paragraphs.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/50 card-pad">
              <Type className="h-7 w-7 text-emerald-600 mb-3" />
              <h3 className="type-card-title font-heading text-[var(--token-text-primary)]">
                Unified Word Font Normalization
              </h3>
              <p className="type-card-desc text-[var(--token-text-secondary)] mt-2">
                PDFs often embed subsetted font tags that cause mismatched fonts in Word. Choose <strong>Calibri</strong>, <strong>Arial</strong>, <strong>Inter</strong>, or <strong>Times New Roman</strong> to normalize every heading, paragraph, and cell.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/50 card-pad">
              <ShieldCheck className="h-7 w-7 text-blue-600 mb-3" />
              <h3 className="type-card-title font-heading text-[var(--token-text-primary)]">
                In-Browser Editing &amp; 100% Free
              </h3>
              <p className="type-card-desc text-[var(--token-text-secondary)] mt-2">
                Edit extracted table cells, headings, or bullet points right in your browser before downloading your <strong>.docx</strong> or <strong>.csv</strong> file—with zero watermarks and automatic temporary buffer cleanup.
              </p>
            </div>
          </div>
        </section>

        {/* How to use */}
        <section aria-labelledby="how-to-pdf2docx-title" className="flex flex-col gap-4">
          <h2
            id="how-to-pdf2docx-title"
            className="type-section-title font-heading text-[var(--token-text-primary)]"
          >
            How to Convert a PDF into an Editable Word Document
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-3 grid-gap">
            <li className="flex gap-4 card-pad rounded-2xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/40">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--token-brand)] text-white font-bold text-base tabular-digits">
                1
              </span>
              <div>
                <strong className="type-card-title font-heading text-[var(--token-text-primary)] block mb-1">
                  Upload Your PDF &amp; Pick Font
                </strong>
                <p className="type-caption text-[var(--token-text-secondary)] font-normal">
                  Select your preferred Word font family (Calibri, Arial, Inter, or Times New Roman) and drop any PDF invoice, financial report, or resume.
                </p>
              </div>
            </li>
            <li className="flex gap-4 card-pad rounded-2xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/40">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--token-brand)] text-white font-bold text-base tabular-digits">
                2
              </span>
              <div>
                <strong className="type-card-title font-heading text-[var(--token-text-primary)] block mb-1">
                  Edit Tables or Document Text Live
                </strong>
                <p className="type-caption text-[var(--token-text-secondary)] font-normal">
                  For table PDFs, edit cells or export to CSV/Excel. For text &amp; resume PDFs, edit headings, paragraphs, and bullet points directly.
                </p>
              </div>
            </li>
            <li className="flex gap-4 card-pad rounded-2xl border border-[var(--token-border-subtle)] bg-[var(--token-surface-subtle)]/40">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--token-brand)] text-white font-bold text-base tabular-digits">
                3
              </span>
              <div>
                <strong className="type-card-title font-heading text-[var(--token-text-primary)] block mb-1">
                  Download Editable .DOCX
                </strong>
                <p className="type-caption text-[var(--token-text-secondary)] font-normal">
                  Download your native Microsoft Word (<strong>.docx</strong>) file ready for Microsoft Word, Google Docs, or LibreOffice Writer.
                </p>
              </div>
            </li>
          </ol>
        </section>

        {/* FAQs */}
        <section aria-labelledby="faq-pdf2docx-title" className="flex flex-col gap-4">
          <h2
            id="faq-pdf2docx-title"
            className="type-section-title font-heading text-[var(--token-text-primary)]"
          >
            Frequently Asked Questions
          </h2>
          <dl className="flex flex-col gap-4">
            <div className="rounded-2xl border border-[var(--token-border-subtle)] card-pad bg-[var(--token-surface-bg)]">
              <dt className="type-faq-q font-heading text-[var(--token-text-primary)]">
                Why did my converted Word file previously have different fonts, and how is it fixed?
              </dt>
              <dd className="mt-2 type-body text-[var(--token-text-secondary)]">
                PDF files embed subsetted font names (such as <em>BCDFEE+FontName</em> or mixed symbol fonts) that Microsoft Word substitutes unpredictably. Our converter normalizes all runs, styles, headings, and table cells to your chosen standard Word font family (such as Calibri, Arial, Inter, or Times New Roman).
              </dd>
            </div>

            <div className="rounded-2xl border border-[var(--token-border-subtle)] card-pad bg-[var(--token-surface-bg)]">
              <dt className="type-faq-q font-heading text-[var(--token-text-primary)]">
                What happens if I upload a resume or PDF without any tables?
              </dt>
              <dd className="mt-2 type-body text-[var(--token-text-secondary)]">
                When you upload a PDF without bordered data tables (such as a resume with bullet lists, a cover letter, or an article), our engine automatically unwraps bullet-list layout blocks into clean headings, paragraphs, and bullet points and opens the <strong>Editable Document Content</strong> studio instead of showing empty or fake tables.
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
