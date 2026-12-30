import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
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
    body: 'Paste raw client messages or upload real .pdf and .docx briefs extracted strictly in memory.',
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
    body: 'Fine-tune every brief field, track deliverables, and download a formatted PDF, Markdown, or plain-text handoff.',
  },
];

const AUDIENCE_GROUPS = [
  {
    kicker: 'For independent makers',
    title: 'Freelancers & Solo Designers',
    body: 'Stop absorbing unpaid rework from vague chats. Pin every quote beside your scope so expectations stay verifiable.',
    span: 'md:col-span-2',
    dark: true,
  },
  {
    kicker: 'For growing builders',
    title: 'Startups & Small Teams',
    body: 'Align engineering, design, and founders on day one before sprint tickets exist.',
    span: 'md:col-span-1',
    dark: false,
  },
  {
    kicker: 'For campus builders',
    title: 'Student Project Teams',
    body: 'Turn loose capstone or hackathon prompts into clear deliverables, owners, and deadlines.',
    span: 'md:col-span-1',
    dark: false,
  },
  {
    kicker: 'For stakeholders',
    title: 'Clients & Project Owners',
    body: 'Answer focused questions instead of writing lengthy specification documents from scratch.',
    span: 'md:col-span-2',
    dark: false,
  },
];

const COMPARISON_ROWS = [
  { tool: 'Jira', focus: 'Task tracking & sprint execution', clarify: 'Assumes scope is already written' },
  { tool: 'ClickUp', focus: 'Docs & all-in-one productivity', clarify: 'General workspace, not quote-verified' },
  { tool: 'ChatGPT', focus: 'Open-ended drafting assistance', clarify: 'Can silently fill gaps with guesses' },
  { tool: 'BriefReady', focus: 'Clarification-first intake review', clarify: 'Quotes verbatim, flags conflicts & marks gaps TBC', highlight: true },
];

const CAPABILITIES = [
  { num: '01.', title: 'Multi-format Intake', body: 'Accepts pasted emails, chats, PDF files, and Word DOCX documents with signature checks.' },
  { num: '02.', title: 'Verbatim Quote Verification', body: 'Confirmed and unclear items always link back to the exact phrase in the client message.' },
  { num: '03.', title: 'Conflicting Scope Detection', body: 'Catches contradictions such as “one-page static site” alongside “user accounts & custom checkout”.' },
  { num: '04.', title: 'No-Assumption Briefs', body: 'Unresolved fields remain explicitly labeled “To be confirmed” until you or the client approve them.' },
  { num: '05.', title: 'Dual Analysis Engines', body: 'Run the instant Built-in Rule Engine right now, or enable Gemini AI via server secrets anytime.' },
  { num: '06.', title: 'One-Click PDF Export', body: 'Download clean, multi-section A4 PDFs alongside Markdown (.md), plain text (.txt), and print preview.' },
];

export function HomePage() {
  return (
    <MainLayout>
      {/* Hero */}
      <section className="border-b border-ink-200 bg-ink-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: EASE_EDITORIAL }}
            className="lg:col-span-6 flex flex-col justify-center space-y-6"
          >
            <p className="text-sm font-medium text-brand-700">
              Clarification-first project intake
            </p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.03em] text-ink-900 leading-[1.06] [text-wrap:balance]">
              Turn vague requests into honest, sign-off briefs.
            </h1>

            <p className="text-base sm:text-[17px] text-ink-600 leading-relaxed max-w-xl">
              Paste a client message or upload a PDF or DOCX. BriefReady separates{' '}
              <span className="font-semibold text-confirmed-text">confirmed facts</span>,{' '}
              <span className="font-semibold text-unclear-text">unclear wording</span>,{' '}
              <span className="font-semibold text-conflict-text">conflicting statements</span>, and{' '}
              <span className="font-semibold text-missing-text">missing decisions</span>—quoting the
              source text without guessing.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to={ROUTES.NEW_REQUEST}>
                <Button variant="primary" size="lg" iconRight={ArrowRight}>
                  Review a Request
                </Button>
              </Link>
              <Link
                to={ROUTES.DASHBOARD}
                className="text-sm font-semibold text-ink-800 hover:text-brand-700 underline underline-offset-4 decoration-ink-300 hover:decoration-brand-700 transition-colors"
              >
                Open saved briefs
              </Link>
            </div>

            <p className="text-xs text-ink-500 pt-2">
              Instant Built-in Rule Engine · Optional free Gemini AI · Briefs saved privately in your browser
            </p>
          </motion.div>

          {/* Editorial Split-Preview Specimen */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.56, delay: 0.08, ease: EASE_EDITORIAL }}
            className="lg:col-span-6 flex"
          >
            <div className="w-full bg-white border border-ink-200 rounded-2xl shadow-elevated overflow-hidden flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5">
              <div className="px-5 py-3.5 border-b border-ink-200 bg-ink-50/70 flex items-center justify-between text-xs text-ink-500">
                <span className="font-mono text-ink-700">clothing-store-request.txt</span>
                <span>Verbatim quote review</span>
              </div>

              <div className="p-6 space-y-6 flex-1 flex flex-col justify-center">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-ink-500">Client wording</p>
                  <p className="text-base sm:text-[17px] leading-relaxed text-ink-900 font-normal">
                    &ldquo;I need a{' '}
                    <span className="highlight-unclear !cursor-default">modern</span>{' '}
                    <span className="highlight-confirmed !cursor-default">website for my clothing business</span>. It
                    should look <span className="highlight-unclear !cursor-default">attractive</span> and allow
                    customers to <span className="highlight-confirmed !cursor-default">buy products</span>.&rdquo;
                  </p>
                </div>

                <div className="border-t border-ink-200 pt-5 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-confirmed-text">Confirmed</p>
                    <p className="text-ink-800 text-[13px] leading-snug">
                      Clothing website with online purchasing
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-unclear-text">Unclear · 2</p>
                    <p className="text-ink-800 text-[13px] font-mono leading-snug">
                      &ldquo;modern&rdquo;, &ldquo;attractive&rdquo;
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-conflict-text">Conflict Check</p>
                    <p className="text-ink-800 text-[13px] leading-snug">
                      Scans contradicting dates & scope
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-missing-text">Missing · 4</p>
                    <p className="text-ink-800 text-[13px] leading-snug">
                      Budget, deadline, payment, delivery
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-ink-950 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-ink-400">Draft brief timeline:</span>
                  <span className="font-mono text-[#ecd3a1]">To be confirmed</span>
                </div>
                <span className="text-ink-300">Zero invented facts</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 01. Research & Evidence */}
      <section id="s1" className="border-b border-ink-200 bg-white">
        <RevealBlock className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-mono text-brand-700">01. Research &amp; Evidence</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-900 [text-wrap:balance]">
              The hidden cost of unclear requirements.
            </h2>
            <p className="text-sm sm:text-base text-ink-600 leading-relaxed">
              Each historical PMI figure below measures a separate factor—shown individually, never combined.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-ink-200 divide-y md:divide-y-0 md:divide-x divide-ink-200">
            {RESEARCH_STATS.map((stat) => (
              <div key={stat.figure} className="py-8 md:px-8 first:md:pl-0 last:md:pr-0 space-y-2">
                <p className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-brand-700 tabular-nums">
                  {stat.figure}
                </p>
                <p className="text-sm font-semibold text-ink-900">{stat.label}</p>
                <p className="text-xs text-ink-500 leading-relaxed">{stat.source}</p>
              </div>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* 02. Workflow */}
      <section id="s2" className="border-b border-ink-200 bg-ink-50">
        <RevealBlock className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-mono text-brand-700">02. Workflow</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-900 [text-wrap:balance]">
                From raw message to confirmed brief.
              </h2>
            </div>
            <Link
              to={ROUTES.WORKFLOW}
              className="group text-sm font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              Architecture details
              <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.num} className="border-t-2 border-ink-900 pt-5 space-y-2.5">
                <p className="font-mono text-xs text-brand-700 tabular-nums">{step.num}</p>
                <h3 className="font-display text-lg font-semibold text-ink-900">{step.title}</h3>
                <p className="text-sm text-ink-600 leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* 03. Target Users (Asymmetric Bento) */}
      <section id="s3" className="border-b border-ink-200 bg-white">
        <RevealBlock className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-mono text-brand-700">03. Who It Serves</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-900 [text-wrap:balance]">
              Built for people who turn loose ideas into shipped work.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {AUDIENCE_GROUPS.map((group) => (
              <div
                key={group.title}
                className={`${group.span} rounded-2xl p-7 flex flex-col justify-between gap-6 border transition-transform duration-200 hover:-translate-y-0.5 ${
                  group.dark
                    ? 'bg-brand-950 text-white border-brand-900'
                    : 'bg-ink-50 text-ink-900 border-ink-200 hover:border-ink-300'
                }`}
              >
                <p className={`text-xs font-medium ${group.dark ? 'text-brand-200' : 'text-ink-500'}`}>
                  {group.kicker}
                </p>
                <div className="space-y-2">
                  <h3 className="font-display text-2xl font-semibold tracking-tight">
                    {group.title}
                  </h3>
                  <p className={`text-sm leading-relaxed max-w-lg ${group.dark ? 'text-brand-100/90' : 'text-ink-600'}`}>
                    {group.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* 04. Comparison */}
      <section id="s4" className="border-b border-ink-200 bg-ink-50">
        <RevealBlock className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-mono text-brand-700">04. Market Gap</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-900 [text-wrap:balance]">
              Other tools manage tasks. BriefReady fixes the start.
            </h2>
          </div>

          <div className="overflow-x-auto border-t border-b border-ink-200 bg-white rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-ink-200 text-xs font-semibold text-ink-500">
                  <th className="py-3.5 px-5">Tool</th>
                  <th className="py-3.5 px-5">Primary Focus</th>
                  <th className="py-3.5 px-5">Clarification Approach</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100 text-sm">
                {COMPARISON_ROWS.map((row) => (
                  <tr
                    key={row.tool}
                    className={`transition-colors ${row.highlight ? 'bg-brand-50/70' : 'hover:bg-ink-50/60'}`}
                  >
                    <td className="py-4 px-5 font-semibold text-ink-900 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        {row.highlight && <Check className="w-4 h-4 text-brand-700" aria-hidden="true" />}
                        {row.tool}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-ink-600">{row.focus}</td>
                    <td className={`py-4 px-5 ${row.highlight ? 'font-semibold text-brand-800' : 'text-ink-600'}`}>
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
      <section id="s5" className="border-b border-ink-200 bg-white">
        <RevealBlock className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-mono text-brand-700">05. Capabilities</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-900 [text-wrap:balance]">
              Everything needed before kickoff.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
            {CAPABILITIES.map((cap) => (
              <div key={cap.num} className="border-t border-ink-200 pt-5 space-y-1.5">
                <h3 className="font-display text-lg font-semibold text-ink-900">
                  <span className="font-mono text-sm text-brand-700 mr-2 tabular-nums">{cap.num}</span>
                  {cap.title}
                </h3>
                <p className="text-sm text-ink-600 leading-relaxed">{cap.body}</p>
              </div>
            ))}
          </div>
        </RevealBlock>
      </section>

      {/* 06. Closing Showcase Band */}
      <section id="s6" className="bg-ink-50 py-16 sm:py-24 px-4 sm:px-6">
        <RevealBlock className="max-w-6xl mx-auto rounded-2xl bg-ink-950 text-white px-7 py-12 sm:px-12 sm:py-16 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <p className="font-mono text-xs text-brand-300">06. Start Reviewing</p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] [text-wrap:balance]">
              Clarify first. Execute better.
            </h2>
            <p className="text-sm sm:text-base text-ink-300 leading-relaxed max-w-xl">
              Drop in your next client message or document and turn unclear wording into a structured, editable project brief in seconds.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link to={ROUTES.NEW_REQUEST}>
              <Button variant="primary" size="lg" iconRight={ArrowRight}>
                Start Free Review
              </Button>
            </Link>
          </div>
        </RevealBlock>
      </section>
    </MainLayout>
  );
}
