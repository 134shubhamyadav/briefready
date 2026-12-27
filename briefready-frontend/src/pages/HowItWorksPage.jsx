import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Database,
  FileDown,
  FileText,
  FlaskConical,
  Layers,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { ROUTES } from '../constants/routes';
import { APP_CONFIG } from '../constants/config';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

const ARCHITECTURE_LAYERS = [
  {
    layer: 'Frontend UI (Built)',
    tech: 'React.js · Vite · Tailwind CSS · React Router',
    status: 'Implemented',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: Layers,
    detail: 'Intake tabs, validation preview, side-by-side quote highlighting, editable brief, checklist, saved dashboard, copy & export.',
  },
  {
    layer: 'API Backend (Future)',
    tech: 'Python + FastAPI',
    status: 'API Layer Ready',
    badge: 'bg-blue-50 text-blue-800 border-blue-200',
    icon: Server,
    detail: 'REST contract defined in src/services/apiClient.js and .env.example. Flip VITE_USE_MOCK_API=false to connect.',
  },
  {
    layer: 'AI Analysis Engine (Mocked)',
    tech: 'Google Gemini API',
    status: 'Demo Mock',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Sparkles,
    detail: 'Simulated locally via deterministic extraction rules in mockEngine.js (verbatim quote matching, vague-term flagging, missing-decision checks).',
  },
  {
    layer: 'Document Parsers (Mocked)',
    tech: 'PyMuPDF (PDF) · python-docx (DOCX)',
    status: 'Demo Preview',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: FileText,
    detail: 'Frontend validates file type/size and prepares multipart upload payloads. Demo Mode loads an editable preview document.',
  },
  {
    layer: 'Database (Mocked)',
    tech: 'SQLite',
    status: 'localStorage',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Database,
    detail: 'Browser localStorage persists saved briefs across refreshes in Demo Mode, wrapped cleanly inside projectService.js.',
  },
  {
    layer: 'PDF Export (Fallback Active)',
    tech: 'ReportLab + Browser Print CSS',
    status: 'Print / MD / TXT',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: FileDown,
    detail: 'Instant Markdown (.md), Plain Text (.txt), and print-optimized Save-as-PDF work client-side today; ReportLab endpoint contract is wired for backend use.',
  },
];

const WORKFLOW_NODES = [
  'Input Type (Text / PDF / DOCX)',
  'Text Extraction & Validation',
  'Requirement Extraction',
  'Ambiguity & Missing-Info Detection',
  'Prioritised Clarification Questions',
  'User Review & Client Answers',
  'Editable Brief & Deliverables Checklist',
  'Save to Database & Export PDF / Copy',
];

export function HowItWorksPage() {
  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">
            Workflow & Architecture Disclosures
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-ink-900">
            How BriefReady keeps project reviews transparent
          </h1>
          <p className="text-sm sm:text-base text-ink-600 leading-relaxed">
            BriefReady follows a strict human-in-the-loop workflow designed to prevent scope guesswork.
            Every simulated backend capability in this frontend build is clearly disclosed below.
          </p>
        </div>

        {/* Active mode banner */}
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-sm text-amber-950">
          <FlaskConical className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">
              Current runtime mode: {APP_CONFIG.useMockApi ? 'Demo Mode (Frontend Only)' : 'Live API Mode'}
            </p>
            <p className="text-xs text-amber-900/90 leading-relaxed">
              {APP_CONFIG.useMockApi
                ? 'All text analysis and project saving run locally inside your browser using deterministic rules and localStorage. No client messages leave your device in Demo Mode.'
                : `Connected to FastAPI backend at ${APP_CONFIG.apiBaseUrl}.`}
            </p>
          </div>
        </div>

        {/* Workflow Pipeline */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink-900">End-to-End Processing Workflow</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {WORKFLOW_NODES.map((node, idx) => (
              <div
                key={node}
                className="relative bg-white border border-ink-200 rounded-xl p-4 shadow-card space-y-1.5"
              >
                <span className="text-[11px] font-mono font-semibold text-brand-700">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <p className="text-sm font-medium text-ink-900 leading-snug">{node}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Technology Stack & Mock Transparency */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink-900">
            Technology Stack & Integration Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ARCHITECTURE_LAYERS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.layer} padding="p-5" className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-ink-100 text-ink-700 flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-ink-900">{item.layer}</h3>
                        <p className="text-xs font-mono text-ink-500">{item.tech}</p>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-full border whitespace-nowrap ${item.badge}`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs text-ink-600 leading-relaxed">{item.detail}</p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Responsible Design */}
        <section className="bg-white border border-ink-200 rounded-xl p-6 shadow-card space-y-3">
          <div className="flex items-center gap-2 text-ink-900">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
            <h2 className="text-base font-semibold">Responsible Design & Human Oversight</h2>
          </div>
          <ul className="space-y-2 text-sm text-ink-600 list-disc list-inside leading-relaxed">
            <li>Confirmed and unclear points always quote the client&apos;s exact wording.</li>
            <li>Missing fields are explicitly marked <span className="font-mono text-ink-800">To be confirmed</span> rather than fabricated.</li>
            <li>Every extracted requirement, status label, question, and brief section is fully editable by the user.</li>
            <li>Demo Mode processes data locally in the browser with no silent third-party calls.</li>
          </ul>
          <div className="pt-2">
            <Link to={ROUTES.NEW_REQUEST}>
              <Button variant="primary" size="sm" iconRight={ArrowRight}>
                Try BriefReady Now
              </Button>
            </Link>
          </div>
        </section>
      </div>
    </MainLayout>
  );
}
