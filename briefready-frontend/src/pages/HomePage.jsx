import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  FilePlus2,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { ROUTES } from '../constants/routes';
import { Button } from '../components/ui/Button';
import { EASE_EDITORIAL, RevealBlock } from '../components/ui/MotionPrimitives';

const RESEARCH_STATS = [
  {
    figure: '47%',
    label: 'Goals missed from poor requirements',
    source: 'PMI Pulse of the Profession, 2014 (historical finding)',
  },
  {
    figure: '39%',
    label: 'Project failures citing inaccurate gathering',
    source: 'PMI Pulse of the Profession, 2017 (historical finding)',
  },
  {
    figure: '30%',
    label: 'Failures linked to poor communication',
    source: 'PMI Pulse of the Profession, 2017 (historical finding)',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Intake any format',
    body: 'Paste raw client messages or upload real .pdf, .docx, .txt, or screenshot briefs processed in memory.',
  },
  {
    num: '02',
    title: 'Separate fact from gap',
    body: 'Flag confirmed scope, vague wording like “modern” or “ASAP”, contradicting statements, and missing decisions.',
  },
  {
    num: '03',
    title: 'Clarify before building',
    body: 'Copy prioritised questions to your client, then record replies to promote open items straight into the brief.',
  },
  {
    num: '04',
    title: 'Edit, checklist & export',
    body: 'Fine-tune every brief field, track deliverables, and download a formatted PDF, DOCX, Markdown, or text handoff.',
  },
];

const AUDIENCE_GROUPS = [
  {
    kicker: 'For independent makers',
    title: 'Freelancers & Solo Designers',
    body: 'Stop absorbing unpaid rework from vague chats. Pin every quote beside your scope so expectations stay verifiable.',
    span: 'md:col-span-2',
    featured: true,
  },
  {
    kicker: 'For growing builders',
    title: 'Startups & Small Teams',
    body: 'Align engineering, design, and founders on day one before sprint tickets exist.',
    span: 'md:col-span-1',
    featured: false,
  },
  {
    kicker: 'For campus builders',
    title: 'Student Project Teams',
    body: 'Turn loose capstone or hackathon prompts into clear deliverables, owners, and deadlines.',
    span: 'md:col-span-1',
    featured: false,
  },
  {
    kicker: 'For stakeholders',
    title: 'Clients & Project Owners',
    body: 'Answer focused questions instead of writing lengthy specification documents from scratch.',
    span: 'md:col-span-2',
    featured: false,
  },
];

const COMPARISON_ROWS = [
  { tool: 'Jira', focus: 'Task tracking & sprint execution', clarify: 'Assumes scope is already written' },
  { tool: 'ClickUp', focus: 'Docs & all-in-one productivity', clarify: 'General workspace, not quote-verified' },
  { tool: 'ChatGPT', focus: 'Open-ended drafting assistance', clarify: 'Can silently fill gaps with guesses' },
  {
    tool: 'BriefReady',
    focus: 'Clarification-first intake review',
    clarify: 'Quotes verbatim, flags conflicts & marks gaps TBC',
    highlight: true,
  },
];

const CAPABILITIES = [
  { num: '01', title: 'Multi-format Intake', body: 'Accepts pasted emails, chats, PDF, Word DOCX documents, and screenshots via Smart AI OCR.' },
  { num: '02', title: 'Verbatim Quote Verification', body: 'Confirmed and unclear items always link back to the exact phrase in the client message.' },
  { num: '03', title: 'Conflicting Scope Detection', body: 'Catches contradictions such as “one-page static site” alongside “user accounts & custom checkout”.' },
  { num: '04', title: 'No-Assumption Briefs', body: 'Unresolved fields remain explicitly labeled “To be confirmed” until you or the client approve them.' },
  { num: '05', title: 'Dual Analysis Modes', body: 'Run the instant Built-in Engine right now, or switch to Smart AI with automatic fallback.' },
  { num: '06', title: 'One-Click PDF & DOCX Export', body: 'Download clean, multi-section A4 PDFs and Word files alongside Markdown and print preview.' },
];

export function HomePage() {
  return (
    <MainLayout>
      {/* Hero — Dumroo-inspired centered sky-white atmosphere with fanned glass cards & floating prompt bar */}
      <section className="dumroo-hero-bg relative overflow-hidden border-b border-ink-200/70 lg:min-h-[calc(100svh-4rem)] flex flex-col justify-center">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8 flex flex-col items-center text-center gap-6">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: EASE_EDITORIAL }}
            className="max-w-4xl mx-auto space-y-4"
          >
            <p className="text-base sm:text-lg font-medium text-ink-800">
              Clarification-first project intake
            </p>

            <h1 className="font-display text-4xl sm:text-6xl lg:text-[68px] xl:text-[76px] font-semibold tracking-[-0.045em] text-[#01377D] leading-[1.03] drop-shadow-sm [text-wrap:balance]">
              Turn vague requests into{' '}
              <span className="bg-gradient-to-r from-[#009DD1] via-[#26B170] to-[#7ED348] bg-clip-text text-transparent">
                honest
              </span>{' '}
              briefs.
            </h1>

            <p className="text-sm sm:text-base lg:text-[17px] text-ink-600 leading-relaxed max-w-2xl mx-auto">
              Paste a client message or upload a PDF, DOCX, or screenshot. BriefReady separates{' '}
              <span className="font-semibold text-confirmed-text">confirmed facts</span>,{' '}
              <span className="font-semibold text-unclear-text">unclear wording</span>,{' '}
              <span className="font-semibold text-conflict-text">conflicting statements</span>, and{' '}
              <span className="font-semibold text-missing-text">missing decisions</span>—without guessing.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <Link
                to={ROUTES.NEW_REQUEST}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl font-bold text-base text-white ring-1 ring-white/45 dumroo-cta-gradient active:scale-[0.98] transition-all"
              >
                Review a Request
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to={ROUTES.DASHBOARD}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-ink-800 bg-white/80 backdrop-blur-md border border-ink-200 hover:bg-white hover:border-brand-200 shadow-card transition-all"
              >
                Open saved briefs
              </Link>
            </div>
          </motion.div>

          {/* Fanned Frosted Glass Specimen Cards */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.56, delay: 0.1, ease: EASE_EDITORIAL }}
            className="w-full max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch pt-2"
          >
            {/* Card 1 */}
            <div className="dumroo-glass-card rounded-[24px] p-5 text-left flex flex-col justify-between gap-5 md:-rotate-2 hover:rotate-0 hover:-translate-y-1 transition-all duration-300">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-confirmed-text bg-confirmed-bg border border-confirmed-border px-2.5 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Confirmed Facts
                </div>
                <p className="text-[19px] font-bold tracking-tight text-ink-900 leading-snug">
                  Website for clothing business
                </p>
                <p className="text-[14px] text-ink-600 leading-relaxed">
                  Exact quote: <span className="highlight-confirmed">buy products online</span> pinned directly beside each deliverable.
                </p>
              </div>
              <div className="border-t border-ink-300/40 pt-3 flex items-center justify-between text-[11px] uppercase tracking-widest text-ink-500">
                <span>Verbatim Check</span>
                <span className="font-mono text-confirmed-text">6 Verified</span>
              </div>
            </div>

            {/* Card 2 (Center Elevated) */}
            <div className="dumroo-glass-card rounded-[24px] p-5 text-left flex flex-col justify-between gap-5 md:-translate-y-3 hover:-translate-y-4 transition-all duration-300">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-unclear-text bg-unclear-bg border border-unclear-border px-2.5 py-1 rounded-full">
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  Unclear Wording
                </div>
                <p className="text-[19px] font-bold tracking-tight text-ink-900 leading-snug">
                  “modern”, “attractive”, “ASAP”
                </p>
                <p className="text-[14px] text-ink-600 leading-relaxed">
                  Subjective adjectives are automatically flagged as <span className="highlight-unclear">open questions</span> instead of guessed scope.
                </p>
              </div>
              <div className="border-t border-ink-300/40 pt-3 flex items-center justify-between text-[11px] uppercase tracking-widest text-ink-500">
                <span>Risk Scanner</span>
                <span className="font-mono text-unclear-text">5 Flagged</span>
              </div>
            </div>

            {/* Card 3 */}
            <div className="dumroo-glass-card rounded-[24px] p-5 text-left flex flex-col justify-between gap-5 md:rotate-2 hover:rotate-0 hover:-translate-y-1 transition-all duration-300">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-conflict-text bg-conflict-bg border border-conflict-border px-2.5 py-1 rounded-full">
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  Conflict &amp; Missing
                </div>
                <p className="text-[19px] font-bold tracking-tight text-ink-900 leading-snug">
                  Static site vs. user accounts
                </p>
                <p className="text-[14px] text-ink-600 leading-relaxed">
                  Contradicting scope &amp; missing budget, deadline, or payment decisions stay <span className="font-semibold text-missing-text">To be confirmed</span>.
                </p>
              </div>
              <div className="border-t border-ink-300/40 pt-3 flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-ink-500 whitespace-nowrap">
                <span>Zero Guessing</span>
                <span className="font-mono text-conflict-text">1 Conflict · 4 TBC</span>
              </div>
            </div>
          </motion.div>

          {/* Floating Glass Prompt / Intake Bar */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: EASE_EDITORIAL }}
            className="w-full max-w-3xl mx-auto"
          >
            <Link
              to={ROUTES.NEW_REQUEST}
              className="group flex items-center justify-between gap-3 rounded-3xl border border-white/80 bg-white/55 backdrop-blur-xl px-4 sm:px-5 py-3 shadow-[0_18px_48px_rgba(15,23,42,0.10)] hover:bg-white/75 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-2xl bg-brand-100 text-brand-600 shrink-0">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="text-sm sm:text-[15px] text-ink-500 truncate">
                  Paste a client message or drop a PDF, DOCX, or screenshot...
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-ink-600 bg-ink-100/80 border border-ink-200/80 rounded-full px-3 py-1.5">
                  <FilePlus2 className="w-3.5 h-3.5 text-brand-600" aria-hidden="true" />
                  Add files
                </span>
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-brand-600 text-white shadow-blueGlow group-hover:scale-105 transition-transform">
                  <ArrowUp className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
            </Link>
            <p className="text-xs text-ink-600 mt-3">
              Instant Built-in Engine · Smart AI with automatic fallback · Briefs saved privately in your browser
            </p>
          </motion.div>
        </div>
      </section>

      {/* 01. Research & Evidence */}
      <section id="s1" className="border-b border-ink-200/70 bg-white">
        <RevealBlock className="w-full px-4 sm:px-6 lg:px-10 py-16 sm:py-24 space-y-12">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <span className="dumroo-eyebrow-pill">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" aria-hidden="true" />
              Research &amp; Evidence
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" aria-hidden="true" />
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.04em] text-ink-900 leading-[1.08] [text-wrap:balance]">
              The hidden cost of <span className="text-brand-600">unclear</span> requirements.
            </h2>
            <p className="text-sm sm:text-base text-ink-600 leading-relaxed max-w-2xl mx-auto">
              Each historical PMI figure below measures a separate factor—shown individually, never combined.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {RESEARCH_STATS.map((stat) => (
              <div
                key={stat.figure}
                className="rounded-3xl bg-[#f2fbfe] border border-ink-200/80 p-8 space-y-3 shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-all"
              >
                <p className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-brand-600 tabular-nums">
                  {stat.figure}
                </p>
                <p className="text-base font-semibold text-ink-900">{stat.label}</p>
                <p className="text-xs text-ink-500 leading-relaxed">{stat.source}</p>
              </div>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* 02. Workflow (How It Works) */}
      <section id="s2" className="border-b border-ink-200/70 bg-ink-50 relative overflow-hidden">
        <RevealBlock className="w-full px-4 sm:px-6 lg:px-10 py-16 sm:py-24 space-y-14">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <span className="dumroo-eyebrow-pill">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" aria-hidden="true" />
              How It Works
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" aria-hidden="true" />
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.04em] text-ink-900 leading-[1.08]">
              From raw message to <span className="text-brand-600">confirmed brief.</span>
            </h2>
            <div>
              <Link
                to={ROUTES.WORKFLOW}
                className="group text-sm font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1.5"
              >
                Architecture details
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.num}
                className="relative rounded-3xl bg-white border border-ink-200/80 pt-10 pb-7 px-6 space-y-3 text-center shadow-[0_12px_36px_-14px_rgba(50,91,255,0.12)] hover:-translate-y-1 transition-transform duration-200"
              >
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-gradient-to-br from-[#01377D] via-[#009DD1] to-[#26B170] text-white font-mono text-sm font-bold shadow-blueGlow absolute -top-5 left-1/2 -translate-x-1/2 ring-4 ring-ink-50">
                  {step.num}
                </span>
                <h3 className="font-display text-lg font-semibold text-ink-900">{step.title}</h3>
                <p className="text-sm text-ink-600 leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* 03. Target Users (Asymmetric Bento) */}
      <section id="s3" className="border-b border-ink-200/70 bg-white">
        <RevealBlock className="w-full px-4 sm:px-6 lg:px-10 py-16 sm:py-24 space-y-10">
          <div className="max-w-3xl space-y-3">
            <span className="dumroo-eyebrow-pill">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" aria-hidden="true" />
              Who It Serves
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" aria-hidden="true" />
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.04em] text-ink-900 [text-wrap:balance]">
              Built for people who turn loose ideas into shipped work.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {AUDIENCE_GROUPS.map((group) => (
              <div
                key={group.title}
                className={`${group.span} rounded-[28px] p-8 flex flex-col justify-between gap-8 border transition-all duration-200 hover:-translate-y-0.5 ${
                  group.featured
                    ? 'bg-gradient-to-br from-[#01377D] via-[#009DD1] to-[#26B170] text-white border-brand-500 shadow-blueGlow'
                    : 'bg-[#f6fcff] text-ink-900 border-ink-200/80 hover:border-brand-200 shadow-card'
                }`}
              >
                <p className={`text-xs font-semibold uppercase tracking-wider ${group.featured ? 'text-gold-200' : 'text-brand-600'}`}>
                  {group.kicker}
                </p>
                <div className="space-y-2">
                  <h3 className="font-display text-2xl font-bold tracking-tight">
                    {group.title}
                  </h3>
                  <p className={`text-sm leading-relaxed max-w-lg ${group.featured ? 'text-white/90' : 'text-ink-600'}`}>
                    {group.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* 04. Comparison */}
      <section id="s4" className="border-b border-ink-200/70 bg-ink-50">
        <RevealBlock className="w-full px-4 sm:px-6 lg:px-10 py-16 sm:py-24 space-y-8">
          <div className="max-w-3xl space-y-3">
            <span className="dumroo-eyebrow-pill">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" aria-hidden="true" />
              Market Gap
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" aria-hidden="true" />
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.04em] text-ink-900 [text-wrap:balance]">
              Other tools manage tasks. <span className="text-brand-600">BriefReady</span> fixes the start.
            </h2>
          </div>

          <div className="overflow-x-auto border border-ink-200/80 bg-white rounded-3xl shadow-card">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-ink-200 text-xs font-semibold uppercase tracking-wider text-ink-500 bg-[#f2fbfe]">
                  <th className="py-4 px-6">Tool</th>
                  <th className="py-4 px-6">Primary Focus</th>
                  <th className="py-4 px-6">Clarification Approach</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100 text-sm">
                {COMPARISON_ROWS.map((row) => (
                  <tr
                    key={row.tool}
                    className={`transition-colors ${row.highlight ? 'bg-brand-50/80' : 'hover:bg-ink-50/70'}`}
                  >
                    <td className="py-4 px-6 font-semibold text-ink-900 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        {row.highlight && <Check className="w-4 h-4 text-brand-600" aria-hidden="true" />}
                        {row.tool}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-ink-600">{row.focus}</td>
                    <td className={`py-4 px-6 ${row.highlight ? 'font-semibold text-brand-700' : 'text-ink-600'}`}>
                      {row.clarify}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </RevealBlock>
      </section>

      {/* 05. Core Capabilities */}
      <section id="s5" className="border-b border-ink-200/70 bg-white">
        <RevealBlock className="w-full px-4 sm:px-6 lg:px-10 py-16 sm:py-24 space-y-10">
          <div className="max-w-3xl space-y-3">
            <span className="dumroo-eyebrow-pill">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" aria-hidden="true" />
              Capabilities
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" aria-hidden="true" />
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.04em] text-ink-900 [text-wrap:balance]">
              Everything needed before kickoff.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAPABILITIES.map((cap) => (
              <div
                key={cap.num}
                className="rounded-2xl bg-[#f2fbfe] border border-ink-200/80 p-6 space-y-2.5 hover:border-brand-200 hover:bg-white hover:shadow-card transition-all"
              >
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-brand-100 text-brand-700 font-mono text-xs font-bold">
                  {cap.num}
                </span>
                <h3 className="font-display text-lg font-semibold text-ink-900">{cap.title}</h3>
                <p className="text-sm text-ink-600 leading-relaxed">{cap.body}</p>
              </div>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* 06. Closing Unified CTA */}
      <section id="s6" className="dumroo-hero-bg py-16 sm:py-24 px-4 sm:px-6 lg:px-10">
        <RevealBlock className="w-full rounded-[32px] bg-white/80 backdrop-blur-xl border border-white/80 shadow-elevated px-8 py-12 sm:px-14 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-2.5 max-w-2xl">
            <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.045em] text-ink-900 leading-[1.08]">
              Clarify first.
            </h2>
            <p className="font-display text-2xl sm:text-4xl font-normal tracking-[-0.04em] text-brand-600 leading-tight">
              Execute better with honest briefs.
            </p>
            <p className="text-sm sm:text-base text-ink-600 leading-relaxed pt-2 max-w-xl">
              Drop in your next client message, PDF, DOCX, or screenshot and turn unclear wording into a structured, editable project brief in seconds.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link to={ROUTES.NEW_REQUEST}>
              <Button variant="primary" size="lg" iconRight={ArrowRight} className="rounded-full px-8 py-3.5 text-base">
                Start Free Review
              </Button>
            </Link>
          </div>
        </RevealBlock>
      </section>
    </MainLayout>
  );
}
