import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlignLeft,
  AlertTriangle,
  ArrowRight,
  Cpu,
  FileUp,
  Image as ImageIcon,
  Info,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { analysisService } from '../services/analysisService';
import { ROUTES } from '../constants/routes';
import { PROJECT_TEMPLATES } from '../constants/templates';
import { validateRequestText } from '../utils/validators';
import { redactPiiText } from '../utils/piiRedactor';
import { Button } from '../components/ui/Button';
import { EASE_EDITORIAL, SPRING_SNAPPY } from '../components/ui/MotionPrimitives';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { FileDropzone } from '../components/forms/FileDropzone';
import { AnalysisProgressStepper } from '../components/features/intake/AnalysisProgressStepper';

const DRAFT_STORAGE_KEY = 'briefready_intake_draft_v1';

const INPUT_TABS = [
  { id: 'text', label: 'Paste Text', shortLabel: 'Paste', icon: AlignLeft },
  { id: 'multi', label: 'Upload Docs', shortLabel: 'Docs', icon: FileUp },
  { id: 'image', label: 'Screenshot OCR', shortLabel: 'OCR', icon: ImageIcon },
];

const ENGINE_OPTIONS = [
  { id: 'rules', label: 'Built-in', icon: Cpu, iconClass: 'text-brand-700' },
  { id: 'ai', label: 'Smart AI', icon: Sparkles, iconClass: 'text-confirmed-solid' },
];

function detectLiveCues(text = '') {
  if (!text.trim()) return [];
  const cues = [];
  if (/[\$₹€£]\s?\d|\b(?:USD|INR|EUR|GBP|Rs\.?)\s?\d|\d+\s*(?:USD|INR|EUR|GBP)\b/i.test(text)) {
    cues.push({ label: 'Budget found', tone: 'text-confirmed-text' });
  }
  if (/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}|\d+\s+(?:days?|weeks?|months?)\b|\bq[1-4]\s+\d{4}\b|\bnext\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(text)) {
    cues.push({ label: 'Timeline found', tone: 'text-confirmed-text' });
  }
  const vagueMatches = text.match(/\b(modern|attractive|stunning|premium|simple|asap|soon|soonest|quickly|fast|basic|affordable|cheap|flexible|etc|everything)\b/gi) || [];
  const uniqueVague = new Set(vagueMatches.map((w) => w.toLowerCase()));
  if (uniqueVague.size > 0) {
    cues.push({
      label: `${uniqueVague.size} vague ${uniqueVague.size === 1 ? 'term' : 'terms'}`,
      tone: 'text-unclear-text',
    });
  }
  return cues;
}

function loadSavedDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function NewRequestPage() {
  const navigate = useNavigate();
  const { addProject } = useProjects();
  const { showToast } = useToast();

  const initialDraft = useMemo(() => loadSavedDraft(), []);

  const [inputMode, setInputMode] = useState(initialDraft?.inputMode || 'text');
  const [title, setTitle] = useState(initialDraft?.title || '');
  const [clientName, setClientName] = useState(initialDraft?.clientName || '');
  const [templateId, setTemplateId] = useState(initialDraft?.templateId || 'general');
  const [sourceText, setSourceText] = useState(initialDraft?.sourceText || '');
  const [redactPii, setRedactPii] = useState(false);

  const [aiConfigured, setAiConfigured] = useState(null);
  const [analysisMode, setAnalysisMode] = useState('rules');

  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [lastFailedBatch, setLastFailedBatch] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionNote, setExtractionNote] = useState(null);

  const [submitError, setSubmitError] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState('validate');
  const [suggestedTemplate, setSuggestedTemplate] = useState(null);

  const validation = validateRequestText(sourceText);
  const piiPreview = useMemo(() => redactPiiText(sourceText), [sourceText]);
  const liveCues = useMemo(() => detectLiveCues(sourceText), [sourceText]);

  // Auto-save draft to sessionStorage so accidental refreshes never wipe pasted requests
  useEffect(() => {
    try {
      if (!sourceText.trim() && !title.trim() && !clientName.trim()) {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        return;
      }
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ inputMode, title, clientName, templateId, sourceText })
      );
    } catch {
      // Ignore storage failure
    }
  }, [inputMode, title, clientName, templateId, sourceText]);

  // Debounced live ML template recommendation as the user types or uploads text
  useEffect(() => {
    const clean = sourceText.trim();
    if (clean.length < 30) {
      setSuggestedTemplate(null);
      return undefined;
    }
    let active = true;
    const timer = setTimeout(() => {
      analysisService
        .predictTemplate(clean)
        .then((res) => {
          if (!active || !res?.templateId) return;
          if (res.confidence >= 0.42 && res.templateId !== templateId) {
            setSuggestedTemplate(res);
          } else {
            setSuggestedTemplate(null);
          }
        })
        .catch(() => {
          if (active) setSuggestedTemplate(null);
        });
    }, 500);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [sourceText, templateId]);

  useEffect(() => {
    let active = true;
    analysisService
      .getHealth()
      .then((res) => {
        if (!active) return;
        setAiConfigured(Boolean(res?.aiConfigured));
      })
      .catch(() => {
        if (!active) return;
        setAiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleClearDraft = () => {
    setTitle('');
    setClientName('');
    setSourceText('');
    setTemplateId('general');
    setUploadedFiles([]);
    setExtractionNote(null);
    setFileError(null);
    setLastFailedBatch(null);
    setSubmitError(null);
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage failure
    }
    showToast({ message: 'Draft cleared', type: 'info', duration: 1800 });
  };

  const handleFilesSelect = async (pairs) => {
    if (!pairs?.length) return;
    setFileError(null);
    setSubmitError(null);
    setLastFailedBatch(null);
    setIsExtracting(true);

    const extractedChunks = [];
    const succeededFiles = [];
    const failedPairs = [];
    let firstError = null;
    let totalWords = 0;

    try {
      for (const pair of pairs) {
        try {
          const result = await analysisService.extractTextFromFile(pair.file);
          succeededFiles.push(pair.file);
          totalWords += result.wordCount || 0;
          extractedChunks.push({ name: pair.file.name, text: result.text });
        } catch (err) {
          failedPairs.push(pair);
          if (!firstError) firstError = err.message || `Could not extract ${pair.file.name}.`;
        }
      }

      if (succeededFiles.length > 0) {
        setUploadedFiles((prev) => [...prev, ...succeededFiles]);
        setSourceText((prev) => {
          const existing = prev.trim();
          const combinedNew = extractedChunks
            .map((c) =>
              extractedChunks.length > 1 || existing
                ? `--- Source: ${c.name} ---\n${c.text}`
                : c.text
            )
            .join('\n\n');
          return existing ? `${existing}\n\n${combinedNew}` : combinedNew;
        });

        const names = succeededFiles.map((f) => f.name).join(', ');
        setExtractionNote(
          `Added ${totalWords} words from ${succeededFiles.length} ${
            succeededFiles.length === 1 ? 'file' : 'files'
          } (${names}).`
        );
        if (!title.trim() && succeededFiles[0]) {
          setTitle(
            succeededFiles[0].name
              .replace(/\.(pdf|docx|txt|md|eml|csv|png|jpg|jpeg|webp)$/i, '')
              .replace(/[-_]+/g, ' ')
          );
        }
        showToast({
          message: `Extracted ${totalWords} words from ${succeededFiles.length} ${
            succeededFiles.length === 1 ? 'file' : 'files'
          }`,
          type: 'success',
        });
      }

      if (failedPairs.length > 0) {
        setLastFailedBatch(failedPairs);
        const failedNames = failedPairs.map((p) => p.file.name).join(', ');
        setFileError(
          failedPairs.length === 1
            ? firstError
            : `${failedPairs.length} files failed (${failedNames}): ${firstError}`
        );
      }
    } finally {
      setIsExtracting(false);
    }
  };

  // Allow pasting a screenshot straight from clipboard (WhatsApp / Slack / Snipping Tool)
  const handleClipboardPaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles = [];
    for (const item of items) {
      if (item.type?.startsWith('image/')) {
        const blob = item.getAsFile();
        if (blob) {
          const ext = item.type.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
          imageFiles.push({
            file: new File([blob], `pasted-screenshot-${Date.now()}.${ext}`, { type: item.type }),
            fileType: 'image',
          });
        }
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      setInputMode('image');
      handleFilesSelect(imageFiles);
    }
  };

  const handleScrubPiiNow = () => {
    if (piiPreview.counts.total === 0) return;
    setSourceText(piiPreview.redactedText);
    setRedactPii(false);
    showToast({
      message: `Scrubbed ${piiPreview.counts.total} personal ${piiPreview.counts.total === 1 ? 'detail' : 'details'} from text`,
      type: 'success',
    });
  };

  const runAnalysisWithMode = async (modeToUse) => {
    setSubmitError(null);

    const check = validateRequestText(sourceText);
    if (!check.isValid) {
      setSubmitError(check.error);
      return;
    }

    const payloadText = redactPii && modeToUse === 'ai' ? piiPreview.redactedText : check.trimmed;

    setIsAnalyzing(true);
    setAnalysisStage('validate');

    try {
      const project = await analysisService.analyzeRequest(
        {
          sourceText: payloadText,
          title,
          clientName,
          inputType: uploadedFiles.length > 1 ? 'multi' : uploadedFiles.length === 1 ? inputMode : 'text',
          fileName: uploadedFiles.map((f) => f.name).join(', ') || null,
          mode: modeToUse,
          templateId,
        },
        (stage) => setAnalysisStage(stage)
      );

      await addProject(project);
      try {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage failure
      }
      if (project.usedFallback && project.fallbackNote) {
        showToast({ message: project.fallbackNote, type: 'info', duration: 4200 });
      } else {
        showToast({
          message:
            project.analysisSource === 'smart-ai'
              ? 'Smart AI brief review complete'
              : 'Built-in brief review complete',
          type: 'success',
        });
      }
      navigate(ROUTES.PROJECT_REVIEW(project.id));
    } catch (err) {
      setSubmitError(err.message || 'Analysis failed. Please try again.');
      setIsAnalyzing(false);
    }
  };

  const handleAnalyze = (e) => {
    e.preventDefault();
    runAnalysisWithMode(analysisMode);
  };

  return (
    <WorkspaceLayout>
      <div
        className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 overflow-x-clip"
        onPaste={handleClipboardPaste}
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink-200 pb-5">
          <div className="space-y-1.5">
            <p className="font-mono text-xs text-brand-700">New Intake</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-900">
              Review a project request
            </h1>
            <p className="text-sm text-ink-600 max-w-2xl leading-relaxed">
              Paste messages, drop screenshots, or upload PDFs, Word files, emails, and notes. BriefReady quotes exact wording, catches contradictions, and scores risk before work starts.
            </p>
          </div>
          {(sourceText.trim() || title.trim() || clientName.trim()) && !isAnalyzing && (
            <button
              type="button"
              onClick={handleClearDraft}
              className="text-xs font-medium text-ink-500 hover:text-missing-text underline underline-offset-2 transition-colors shrink-0"
            >
              Clear draft
            </button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {isAnalyzing ? (
            <motion.div
              key="stepper"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
            >
              <AnalysisProgressStepper currentStageId={analysisStage} mode={analysisMode} />
            </motion.div>
          ) : (
            <motion.form
              key="intake-form"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
              onSubmit={handleAnalyze}
              className="space-y-5"
            >
              <div className="bg-white border border-ink-200 rounded-2xl p-4 sm:p-7 space-y-5 overflow-hidden">
                {/* Input Mode & Unified Engine Controls (mobile-safe, zero overflow) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div
                    className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto items-center p-1 rounded-lg bg-ink-100 min-w-0"
                    role="tablist"
                    aria-label="Input type"
                  >
                    {INPUT_TABS.map((tab) => {
                      const Icon = tab.icon;
                      const active = inputMode === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setInputMode(tab.id);
                            setFileError(null);
                            setLastFailedBatch(null);
                            setSubmitError(null);
                          }}
                          className={`relative flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-colors min-w-0 ${
                            active ? 'text-ink-900' : 'text-ink-600 hover:text-ink-900'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="input-mode-pill"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 bg-white rounded-md shadow-card"
                            />
                          )}
                          <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="relative z-10 sm:hidden truncate">{tab.shortLabel}</span>
                          <span className="relative z-10 hidden sm:inline whitespace-nowrap">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center p-1 rounded-lg bg-ink-100 shrink-0"
                    role="radiogroup"
                    aria-label="Analysis mode"
                  >
                    {ENGINE_OPTIONS.map((engine) => {
                      const Icon = engine.icon;
                      const active = analysisMode === engine.id;
                      return (
                        <button
                          key={engine.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setAnalysisMode(engine.id);
                            setSubmitError(null);
                          }}
                          className={`relative flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                            active ? 'text-ink-900' : 'text-ink-600 hover:text-ink-900'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="analysis-mode-pill"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 bg-white rounded-md shadow-card"
                            />
                          )}
                          <Icon className={`relative z-10 w-3.5 h-3.5 shrink-0 ${engine.iconClass}`} aria-hidden="true" />
                          <span className="relative z-10">{engine.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Project Template Picker */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-ink-700">
                      Project type template
                    </label>
                    {suggestedTemplate && (
                      <button
                        type="button"
                        onClick={() => {
                          setTemplateId(suggestedTemplate.templateId);
                          setSuggestedTemplate(null);
                        }}
                        className="font-mono text-[11px] text-brand-700 hover:text-brand-900 underline underline-offset-2 transition-colors"
                      >
                        Suggested:{' '}
                        {PROJECT_TEMPLATES.find((t) => t.id === suggestedTemplate.templateId)?.label ||
                          suggestedTemplate.templateId}{' '}
                        ({Math.round(suggestedTemplate.confidence * 100)}%) · Apply
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {PROJECT_TEMPLATES.map((tpl) => {
                      const active = templateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setTemplateId(tpl.id)}
                          title={tpl.description}
                          className={`px-3 py-2 rounded-lg border text-left transition-colors min-w-0 ${
                            active
                              ? 'bg-brand-50 border-brand-700 text-brand-900'
                              : 'bg-ink-50/40 border-ink-200 text-ink-700 hover:border-ink-300'
                          }`}
                        >
                          <span className="block text-xs font-semibold truncate">{tpl.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="req-title" className="block text-xs font-semibold text-ink-700 mb-1.5">
                      Project title <span className="text-ink-400 font-normal">(optional)</span>
                    </label>
                    <input
                      id="req-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Auto-detected if left blank"
                      className="w-full px-3.5 py-2.5 text-sm bg-ink-50/50 border border-ink-200 rounded-lg transition-colors focus:bg-white focus:border-brand-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="req-client" className="block text-xs font-semibold text-ink-700 mb-1.5">
                      Client or company <span className="text-ink-400 font-normal">(optional)</span>
                    </label>
                    <input
                      id="req-client"
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Enter client or organization name"
                      className="w-full px-3.5 py-2.5 text-sm bg-ink-50/50 border border-ink-200 rounded-lg transition-colors focus:bg-white focus:border-brand-700"
                    />
                  </div>
                </div>

                {/* Multi-File / OCR Dropzone */}
                <AnimatePresence initial={false}>
                  {(inputMode === 'multi' || inputMode === 'image') && (
                    <motion.div
                      key="dropzone-section"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-3 pt-1">
                        <FileDropzone
                          multiple={inputMode === 'multi'}
                          acceptExt={
                            inputMode === 'image'
                              ? '.png,.jpg,.jpeg,.webp'
                              : '.pdf,.docx,.txt,.md,.eml,.csv'
                          }
                          uploadedFiles={uploadedFiles}
                          onFilesSelect={handleFilesSelect}
                          onRemoveFile={(idx) =>
                            setUploadedFiles((prev) => prev.filter((_, i) => i !== idx))
                          }
                          error={fileError}
                          setError={setFileError}
                          hintText={
                            inputMode === 'image'
                              ? 'Accepts PNG, JPG, or WebP screenshots and whiteboard notes.'
                              : 'Drop one or more .pdf, .docx, .txt, .md, .eml, or .csv files to merge into one review.'
                          }
                        />
                        {isExtracting && (
                          <div className="flex items-center gap-2 text-xs font-medium text-brand-700">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            {inputMode === 'image'
                              ? 'Extracting text from image...'
                              : 'Extracting text from document...'}
                          </div>
                        )}
                        {!isExtracting && fileError && lastFailedBatch && (
                          <div className="flex items-center justify-start">
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => handleFilesSelect(lastFailedBatch)}
                            >
                              Retry extraction
                            </Button>
                          </div>
                        )}
                        {extractionNote && (
                          <div className="flex items-start gap-2 rounded-lg bg-confirmed-bg border border-confirmed-border px-3.5 py-2.5 text-xs text-confirmed-text">
                            <Info className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{extractionNote}</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Source Textarea + PII Redaction Toggle + Live Cues */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="req-source" className="text-xs font-semibold text-ink-700">
                      {inputMode === 'text'
                        ? 'Client project request *'
                        : 'Extracted text preview *'}
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-600 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={redactPii}
                          onChange={(e) => setRedactPii(e.target.checked)}
                          className="rounded border-ink-300 text-brand-700 focus:ring-brand-700"
                        />
                        <ShieldCheck className="w-3.5 h-3.5 text-brand-700" aria-hidden="true" />
                        <span>
                          Mask PII
                          {piiPreview.counts.total > 0 ? ` (${piiPreview.counts.total})` : ''}
                        </span>
                      </label>
                      {piiPreview.counts.total > 0 && (
                        <button
                          type="button"
                          onClick={handleScrubPiiNow}
                          className="text-[11px] font-semibold text-brand-700 hover:text-brand-800 underline underline-offset-2"
                        >
                          Scrub now
                        </button>
                      )}
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          validation.charCount > 30000
                            ? 'text-missing-text font-semibold'
                            : validation.charCount >= 26000
                            ? 'text-unclear-text font-semibold'
                            : 'text-ink-500'
                        }`}
                      >
                        {validation.wordCount}w · {validation.charCount.toLocaleString()}c
                      </span>
                    </div>
                  </div>
                  <textarea
                    id="req-source"
                    rows={8}
                    value={sourceText}
                    onChange={(e) => {
                      setSourceText(e.target.value);
                      if (submitError) setSubmitError(null);
                    }}
                    placeholder="Paste the client's chat message, email thread, brief notes, or Ctrl+V a screenshot..."
                    className="w-full px-3.5 py-3 text-sm leading-relaxed bg-ink-50/50 border border-ink-200 rounded-xl transition-colors focus:bg-white focus:border-brand-700 resize-y"
                  />

                  {liveCues.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-500">
                      <span className="font-medium text-ink-400">Live scan:</span>
                      {liveCues.map((cue) => (
                        <span key={cue.label} className={`font-medium ${cue.tone}`}>
                          {cue.label}
                        </span>
                      ))}
                    </div>
                  )}

                  {redactPii && piiPreview.counts.total > 0 && (
                    <p className="text-[11px] text-confirmed-text">
                      {analysisMode === 'ai'
                        ? `Will redact ${piiPreview.counts.emails} email(s), ${piiPreview.counts.phones} phone(s), and ${piiPreview.counts.urls} link(s) before Smart AI review.`
                        : `Detected ${piiPreview.counts.emails} email(s), ${piiPreview.counts.phones} phone(s), and ${piiPreview.counts.urls} link(s). Built-in review runs locally, or click "Scrub now" to mask them in the text.`}
                    </p>
                  )}

                  {validation.warnings.map((warn) => (
                    <p key={warn} className="flex items-center gap-1.5 text-xs text-unclear-text animate-fade-in">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      {warn}
                    </p>
                  ))}
                </div>
              </div>

              <AnimatePresence>
                {submitError && (
                  <motion.div
                    key="submit-error"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ErrorBanner title="Cannot start review" message={submitError} />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-ink-500">
                  {analysisMode === 'ai'
                    ? aiConfigured
                      ? 'Using Smart AI with automatic fallback to Built-in engine.'
                      : 'Smart AI falls back automatically to the free Built-in engine when unavailable.'
                    : 'Using Built-in engine · Instant & free, no setup needed.'}
                </p>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={isExtracting}
                  iconRight={ArrowRight}
                  className="w-full sm:w-auto justify-center"
                >
                  Analyze &amp; Generate Brief
                </Button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </WorkspaceLayout>
  );
}
