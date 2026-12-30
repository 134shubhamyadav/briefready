import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { ROUTES } from '../constants/routes';
import { analysisService } from '../services/analysisService';
import { Button } from '../components/ui/Button';
import { RevealBlock } from '../components/ui/MotionPrimitives';

const WORKFLOW_NODES = [
  { num: '01', title: 'Input Type', detail: 'Paste raw text or attach .pdf / .docx documents.' },
  { num: '02', title: 'Signature Check', detail: 'Verify extension, MIME allowlist, size limit, and magic bytes in memory.' },
  { num: '03', title: 'Requirement Extraction', detail: 'Run either the instant Built-in Rule Engine or optional Gemini AI.' },
  { num: '04', title: 'Gap & Conflict Detection', detail: 'Flag vague terms, contradicting statements, and missing decisions.' },
  { num: '05', title: 'Clarification Questions', detail: 'Generate polite, prioritised questions ready to send verbatim.' },
  { num: '06', title: 'Client Replies', detail: 'Record answers to promote open items straight into Confirmed scope.' },
  { num: '07', title: 'Editable Brief & Checklist', detail: 'Refine every section with unresolved fields labeled “To be confirmed”.' },
  { num: '08', title: 'Save & Export', detail: 'Persist locally in your browser and download PDF, Markdown, or TXT.' },
];

export function HowItWorksPage() {
  const [aiConfigured, setAiConfigured] = useState(null);
  const [aiModel, setAiModel] = useState('gemini-helium');

  useEffect(() => {
    let active = true;
    analysisService
      .getHealth()
      .then((h) => {
        if (!active) return;
        setAiConfigured(Boolean(h?.aiConfigured));
        if (h?.aiModel) setAiModel(h.aiModel);
      })
      .catch(() => {
        if (active) setAiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const architectureLayers = [
    {
      num: '01.',
      layer: 'Frontend Workspace',
      tech: 'React 18 · Vite 6 · Tailwind CSS',
      status: 'Active',
      statusTone: 'text-confirmed-text',
      detail: 'Editorial landing showcase, intake workbench, side-by-side quote highlighting, brief editor, checklist, and saved dashboard.',
    },
    {
      num: '02.',
      layer: 'Express API Server',
      tech: 'Node.js · Express 5',
      status: 'Active',
      statusTone: 'text-confirmed-text',
      detail: 'Handles in-memory document uploads, explicit analysis mode routing, input validation, and direct PDF streaming without exposing secrets.',
    },
    {
      num: '03.',
      layer: 'Built-in Rule Engine',
      tech: 'Deterministic server analyzer',
      status: 'Active',
      statusTone: 'text-confirmed-text',
      detail: 'Works immediately with no API key. Extracts quoted requirements, detects vague wording and conflicts, checks e-commerce gaps, and links checklist items.',
    },
    {
      num: '04.',
      layer: 'Gemini AI Engine',
      tech: `Google Gemini API (${aiModel})`,
      status: aiConfigured ? 'Active' : 'Optional free key',
      statusTone: aiConfigured ? 'text-confirmed-text' : 'text-unclear-text',
      detail: 'Structured JSON output with stateless store: false privacy mode, conflict pair detection, and server-side verbatim quote verification.',
    },
    {
      num: '05.',
      layer: 'Document Parsers',
      tech: 'pdf-parse · mammoth',
      status: 'Active',
      statusTone: 'text-confirmed-text',
      detail: 'Validates magic-byte signatures before extracting text strictly in memory. Uploaded documents are never written to disk.',
    },
    {
      num: '06.',
      layer: 'Storage & PDF Export',
      tech: 'localStorage · PDFKit',
      status: 'Active',
      statusTone: 'text-confirmed-text',
      detail: 'Saved briefs stay privately in your browser with zero login friction. Exports formatted A4 PDFs alongside Markdown (.md), TXT, and Print.',
    },
  ];

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-16">
        {/* Header */}
        <section className="max-w-3xl space-y-4 border-b border-ink-200 pb-10">
          <p className="font-mono text-xs text-brand-700">Workflow &amp; Architecture</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-ink-900 leading-[1.08] [text-wrap:balance]">
            Transparent by design—every claim linked to source text.
          </h1>
          <p className="text-base text-ink-600 leading-relaxed max-w-2xl">
            {aiConfigured
              ? 'Both Gemini AI and the Built-in Rule Engine are active on the server, alongside real PDF/DOCX extraction and PDF export.'
              : 'The Built-in Rule Engine, real PDF/DOCX extraction, and PDF export run free right now with zero API keys. Add a free GEMINI_API_KEY in .env or Settings > Secrets anytime to unlock live Gemini AI.'}
          </p>
        </section>

        {/* Pipeline */}
        <RevealBlock className="space-y-8">
          <div className="space-y-1.5">
            <p className="font-mono text-xs text-brand-700">01. Processing Pipeline</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-900">
              Eight steps from raw request to sign-off
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8">
            {WORKFLOW_NODES.map((node) => (
              <div key={node.num} className="border-t-2 border-ink-900 pt-4 space-y-2">
                <p className="font-mono text-xs text-brand-700 tabular-nums">{node.num}</p>
                <h3 className="font-display text-base font-semibold text-ink-900">{node.title}</h3>
                <p className="text-xs text-ink-600 leading-relaxed">{node.detail}</p>
              </div>
            ))}
          </div>
        </RevealBlock>

        {/* Stack Table */}
        <RevealBlock className="space-y-8">
          <div className="space-y-1.5">
            <p className="font-mono text-xs text-brand-700">02. Stack &amp; Status</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-900">
              Active components and runtime disclosures
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
            {architectureLayers.map((item) => (
              <div key={item.layer} className="border-t border-ink-200 pt-5 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-ink-900">
                    <span className="font-mono text-sm text-brand-700 mr-2 tabular-nums">
                      {item.num}
                    </span>
                    {item.layer}
                  </h3>
                  <span className={`text-xs font-semibold whitespace-nowrap ${item.statusTone}`}>
                    {item.status}
                  </span>
                </div>
                <p className="font-mono text-xs text-ink-500">{item.tech}</p>
                <p className="text-sm text-ink-600 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </RevealBlock>

        {/* Responsible Design Closing Band */}
        <RevealBlock className="rounded-2xl bg-brand-950 text-white px-7 py-10 sm:px-10 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-4">
            <p className="font-mono text-xs text-brand-300">03. Human Oversight</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Responsible design rules we enforce everywhere
            </h2>
            <ul className="space-y-2 text-sm text-brand-100/90 leading-relaxed">
              <li>— Confirmed and unclear points always quote the client&apos;s exact wording.</li>
              <li>— Missing fields stay marked <span className="font-mono text-white">To be confirmed</span> rather than fabricated.</li>
              <li>— Every brief records its true source (Rule Engine or Gemini AI)—never silent fallbacks.</li>
            </ul>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <Link to={ROUTES.NEW_REQUEST}>
              <Button variant="primary" size="lg" iconRight={ArrowRight}>
                Try BriefReady Now
              </Button>
            </Link>
          </div>
        </RevealBlock>
      </div>
    </MainLayout>
  );
}
