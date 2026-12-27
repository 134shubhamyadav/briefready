import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCopy,
  FileSearch,
  FileUp,
  HelpCircle,
  MessageSquareQuote,
  ShieldCheck,
} from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { ROUTES } from '../constants/routes';
import { Button } from '../components/ui/Button';

const PRINCIPLES = [
  {
    icon: MessageSquareQuote,
    title: 'Verbatim Source Citations',
    description:
      'Every confirmed and unclear item quotes the exact phrase from the client message so nothing is taken out of context.',
  },
  {
    icon: ShieldCheck,
    title: 'No Silent Assumptions',
    description:
      'Unresolved decisions stay clearly labeled "To be confirmed" instead of being invented as facts inside your brief.',
  },
  {
    icon: ClipboardCopy,
    title: 'Editable & Copy-Ready',
    description:
      'Refine requirements, record client answers, check off deliverables, and copy a prioritised follow-up email in one click.',
  },
];

const PIPELINE = [
  {
    step: '01',
    icon: FileUp,
    title: 'Paste or upload request',
    desc: 'Paste chat/email text directly, or upload PDF / DOCX files for extracted-text review.',
  },
  {
    step: '02',
    icon: FileSearch,
    title: 'Separate fact from ambiguity',
    desc: 'Review confirmed scope, flagged vague words like "modern" or "ASAP", and missing decisions.',
  },
  {
    step: '03',
    icon: HelpCircle,
    title: 'Clarify with the client',
    desc: 'Copy prioritised questions, then record client answers to resolve "To be confirmed" gaps.',
  },
  {
    step: '04',
    icon: CheckCircle2,
    title: 'Edit, checklist & export',
    desc: 'Finalize an honest brief and deliverables checklist ready for Markdown, TXT, or PDF export.',
  },
];

export function HomePage() {
  return (
    <MainLayout>
      {/* Hero */}
      <section className="border-b border-ink-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ink-100 border border-ink-200 text-xs font-medium text-ink-700">
              <span>Built for freelancers & small teams</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-ink-900 leading-[1.1]">
              Turn vague client messages into clear, honest briefs.
            </h1>

            <p className="text-base sm:text-lg text-ink-600 leading-relaxed max-w-xl">
              Paste a project request or upload a document. BriefReady separates{' '}
              <span className="font-semibold text-emerald-800">confirmed requirements</span> from{' '}
              <span className="font-semibold text-amber-800">unclear wording</span> and{' '}
              <span className="font-semibold text-rose-800">missing decisions</span>—quoting the
              original text and never inventing details.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={ROUTES.NEW_REQUEST}>
                <Button variant="primary" size="lg" iconRight={ArrowRight}>
                  Review a Project Request
                </Button>
              </Link>
              <Link to={ROUTES.DASHBOARD}>
                <Button variant="secondary" size="lg">
                  Explore Sample Briefs
                </Button>
              </Link>
            </div>

            <p className="text-xs text-ink-500">
              No integrations required · Works instantly in Demo Mode with local browser storage.
            </p>
          </div>

          {/* Realistic Product Preview Card */}
          <div className="lg:col-span-6">
            <div className="bg-ink-50 border border-ink-200 rounded-2xl p-4 sm:p-5 shadow-elevated space-y-4">
              <div className="flex items-center justify-between border-b border-ink-200 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-mono text-ink-500">briefready-review</span>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-ink-200 text-ink-600">
                  Side-by-side review
                </span>
              </div>

              <div className="bg-white border border-ink-200 rounded-xl p-4 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                  Original Client Request
                </p>
                <p className="text-sm leading-relaxed text-ink-800">
                  &ldquo;Hey! Build a{' '}
                  <span className="px-1 rounded bg-amber-100 border-b-2 border-amber-500 border-dashed text-amber-950 font-medium">
                    modern
                  </span>{' '}
                  <span className="px-1 rounded bg-emerald-100 border-b-2 border-emerald-500 text-emerald-950 font-medium">
                    website
                  </span>{' '}
                  <span className="px-1 rounded bg-amber-100 border-b-2 border-amber-500 border-dashed text-amber-950 font-medium">
                    quickly
                  </span>{' '}
                  for our consulting firm. Keep it{' '}
                  <span className="px-1 rounded bg-amber-100 border-b-2 border-amber-500 border-dashed text-amber-950 font-medium">
                    simple
                  </span>{' '}
                  so clients reach out.&rdquo;
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Confirmed
                  </div>
                  <p className="text-xs text-emerald-950">Website requested for consulting firm</p>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                    <HelpCircle className="w-3.5 h-3.5" />
                    Unclear (3)
                  </div>
                  <p className="text-xs text-amber-950">
                    &ldquo;modern&rdquo;, &ldquo;quickly&rdquo;, &ldquo;simple&rdquo;
                  </p>
                </div>

                <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-800">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Missing (4)
                  </div>
                  <p className="text-xs text-rose-950">
                    Pages, content owner, deadline, done criteria
                  </p>
                </div>
              </div>

              <div className="bg-ink-900 text-white rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="text-xs">
                  <span className="text-ink-400">Draft Brief Timeline:</span>{' '}
                  <span className="font-mono text-amber-300 font-medium">To be confirmed</span>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white/10 text-slate-200">
                  Zero invented facts
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Principles */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PRINCIPLES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white border border-ink-200 rounded-xl p-6 shadow-card space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 border border-brand-100 flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold text-ink-900">{item.title}</h2>
                <p className="text-sm text-ink-600 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-step workflow */}
      <section className="border-t border-ink-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">
                End-to-End Flow
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-ink-900">
                From messy request to sign-off brief
              </h2>
            </div>
            <Link
              to={ROUTES.WORKFLOW}
              className="text-sm font-medium text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              See full architecture & disclosures
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PIPELINE.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-ink-50 border border-ink-200 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold text-ink-400">
                      STEP {item.step}
                    </span>
                    <Icon className="w-4 h-4 text-ink-600" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-ink-900">{item.title}</h3>
                  <p className="text-xs text-ink-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
