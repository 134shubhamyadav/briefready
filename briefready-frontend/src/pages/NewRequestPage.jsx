import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlignLeft,
  AlertTriangle,
  ArrowRight,
  Cpu,
  FileText,
  FileUp,
  Info,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { analysisService } from '../services/analysisService';
import { ROUTES } from '../constants/routes';
import { validateRequestText } from '../utils/validators';
import { Button } from '../components/ui/Button';
import { EASE_EDITORIAL, SPRING_SNAPPY } from '../components/ui/MotionPrimitives';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { FileDropzone } from '../components/forms/FileDropzone';
import { AnalysisProgressStepper } from '../components/features/intake/AnalysisProgressStepper';

const INPUT_TABS = [
  { id: 'text', label: 'Paste Text', icon: AlignLeft },
  { id: 'pdf', label: 'Upload PDF', icon: FileText },
  { id: 'docx', label: 'Upload DOCX', icon: FileUp },
];

export function NewRequestPage() {
  const navigate = useNavigate();
  const { addProject } = useProjects();
  const { showToast } = useToast();

  const [inputMode, setInputMode] = useState('text');
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [sourceText, setSourceText] = useState('');

  const [aiConfigured, setAiConfigured] = useState(null);
  const [analysisMode, setAnalysisMode] = useState('rules');

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionNote, setExtractionNote] = useState(null);

  const [submitError, setSubmitError] = useState(null);
  const [submitErrorCode, setSubmitErrorCode] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState('validate');

  const validation = validateRequestText(sourceText);

  useEffect(() => {
    let active = true;
    analysisService
      .getHealth()
      .then((health) => {
        if (!active) return;
        const hasAi = Boolean(health?.aiConfigured);
        setAiConfigured(hasAi);
        setAnalysisMode(hasAi ? 'gemini' : 'rules');
      })
      .catch(() => {
        if (!active) return;
        setAiConfigured(false);
        setAnalysisMode('rules');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleFileSelect = async (file, fileType) => {
    setSelectedFile(file);
    setInputMode(fileType);
    setFileError(null);
    setSubmitError(null);
    setSubmitErrorCode(null);
    setIsExtracting(true);
    try {
      const result = await analysisService.extractTextFromFile(file);
      setSourceText(result.text);
      setExtractionNote(result.note || null);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.(pdf|docx)$/i, '').replace(/[-_]+/g, ' '));
      }
      showToast({
        message: `Extracted ${result.wordCount || ''} words from ${file.name}`.trim(),
        type: 'success',
      });
    } catch (err) {
      setExtractionNote(null);
      setFileError(err.message || 'Could not extract text from the uploaded file.');
    } finally {
      setIsExtracting(false);
    }
  };

  const runAnalysisWithMode = async (modeToUse) => {
    setSubmitError(null);
    setSubmitErrorCode(null);

    const check = validateRequestText(sourceText);
    if (!check.isValid) {
      setSubmitError(check.error);
      return;
    }

    setIsAnalyzing(true);
    setAnalysisStage('validate');

    try {
      const project = await analysisService.analyzeRequest(
        {
          sourceText: check.trimmed,
          title,
          clientName,
          inputType: inputMode,
          fileName: selectedFile?.name || null,
          mode: modeToUse,
        },
        (stage) => setAnalysisStage(stage)
      );

      await addProject(project);
      showToast({
        message:
          modeToUse === 'gemini'
            ? 'Gemini AI brief review complete'
            : 'Rule Engine brief review complete',
        type: 'success',
      });
      navigate(ROUTES.PROJECT_REVIEW(project.id));
    } catch (err) {
      setSubmitError(err.message || 'Analysis failed. Please try again.');
      setSubmitErrorCode(err?.details?.code || null);
      setIsAnalyzing(false);
    }
  };

  const handleAnalyze = (e) => {
    e.preventDefault();
    runAnalysisWithMode(analysisMode);
  };

  return (
    <WorkspaceLayout>
      <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 space-y-7">
        <div className="space-y-1.5 border-b border-ink-200 pb-6">
          <p className="font-mono text-xs text-brand-700">New Intake</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">
            Review a project request
          </h1>
          <p className="text-sm text-ink-600 max-w-2xl leading-relaxed">
            Paste a client email or chat message, or upload a PDF or DOCX document. BriefReady quotes exact phrases, catches contradictions, and flags missing decisions.
          </p>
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
              className="space-y-6"
            >
              <div className="bg-white border border-ink-200 rounded-2xl p-6 sm:p-8 space-y-6">
                {/* Input Mode & Analysis Engine Segmented Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    className="inline-flex items-center p-1 rounded-lg bg-ink-100"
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
                            if (tab.id !== inputMode) {
                              setSelectedFile(null);
                              setExtractionNote(null);
                            }
                            setInputMode(tab.id);
                            setFileError(null);
                            setSubmitError(null);
                            setSubmitErrorCode(null);
                          }}
                          className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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
                          <Icon className="relative z-10 w-3.5 h-3.5" aria-hidden="true" />
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className="inline-flex items-center p-1 rounded-lg bg-ink-100"
                    role="radiogroup"
                    aria-label="Analysis engine"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={analysisMode === 'rules'}
                      onClick={() => {
                        setAnalysisMode('rules');
                        setSubmitError(null);
                        setSubmitErrorCode(null);
                      }}
                      className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        analysisMode === 'rules' ? 'text-ink-900' : 'text-ink-600 hover:text-ink-900'
                      }`}
                    >
                      {analysisMode === 'rules' && (
                        <motion.span
                          layoutId="analysis-mode-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 bg-white rounded-md shadow-card"
                        />
                      )}
                      <Cpu className="relative z-10 w-3.5 h-3.5 text-brand-700" aria-hidden="true" />
                      <span className="relative z-10">Rule Engine</span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={analysisMode === 'gemini'}
                      onClick={() => {
                        setAnalysisMode('gemini');
                        setSubmitError(null);
                        setSubmitErrorCode(null);
                      }}
                      className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        analysisMode === 'gemini' ? 'text-ink-900' : 'text-ink-600 hover:text-ink-900'
                      }`}
                    >
                      {analysisMode === 'gemini' && (
                        <motion.span
                          layoutId="analysis-mode-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 bg-white rounded-md shadow-card"
                        />
                      )}
                      <Sparkles className="relative z-10 w-3.5 h-3.5 text-confirmed-solid" aria-hidden="true" />
                      <span className="relative z-10">Gemini AI</span>
                    </button>
                  </div>
                </div>

                {aiConfigured === false && (
                  <div className="flex items-start gap-2.5 rounded-lg bg-brand-50 border border-brand-200 px-4 py-3 text-xs text-brand-900 leading-relaxed">
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-brand-700" />
                    <span>
                      <strong className="font-semibold">No API key needed to start.</strong> The Built-in Rule Engine, PDF/DOCX extraction, and PDF export run free right now. When you&apos;re ready, add a free{' '}
                      <span className="font-mono font-medium">GEMINI_API_KEY</span> in <span className="font-mono font-medium">.env</span> or{' '}
                      <strong className="font-semibold">Settings &gt; Secrets</strong> to unlock Gemini AI.
                    </span>
                  </div>
                )}

                {/* Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

                {/* PDF / DOCX Dropzone */}
                <AnimatePresence initial={false}>
                  {(inputMode === 'pdf' || inputMode === 'docx') && (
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
                          acceptExt={inputMode === 'pdf' ? '.pdf' : '.docx'}
                          selectedFile={selectedFile}
                          onFileSelect={handleFileSelect}
                          onClear={() => {
                            setSelectedFile(null);
                            setExtractionNote(null);
                          }}
                          error={fileError}
                          setError={setFileError}
                        />
                        {isExtracting && (
                          <div className="flex items-center gap-2 text-xs font-medium text-brand-700">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Extracting text from document...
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

                {/* Source Textarea */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="req-source" className="text-xs font-semibold text-ink-700">
                      {inputMode === 'text'
                        ? 'Client project request *'
                        : 'Extracted text preview (editable before review) *'}
                    </label>
                    <span className="text-[11px] font-mono text-ink-500 tabular-nums">
                      {validation.wordCount} words · {validation.charCount} chars
                    </span>
                  </div>
                  <textarea
                    id="req-source"
                    rows={9}
                    value={sourceText}
                    onChange={(e) => {
                      setSourceText(e.target.value);
                      if (submitError) {
                        setSubmitError(null);
                        setSubmitErrorCode(null);
                      }
                    }}
                    placeholder="Paste the client's chat message, email, or brief notes here..."
                    className="w-full px-4 py-3 text-sm leading-relaxed bg-ink-50/50 border border-ink-200 rounded-xl transition-colors focus:bg-white focus:border-brand-700 resize-y"
                  />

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
                    className="space-y-2.5"
                  >
                    <ErrorBanner
                      title={
                        submitErrorCode === 'GEMINI_KEY_MISSING'
                          ? 'Free Gemini AI key not added yet'
                          : 'Cannot start review'
                      }
                      message={submitError}
                    />
                    {submitErrorCode === 'GEMINI_KEY_MISSING' && (
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          icon={Cpu}
                          onClick={() => {
                            setAnalysisMode('rules');
                            runAnalysisWithMode('rules');
                          }}
                        >
                          Switch to Rule Engine &amp; Analyze Now
                        </Button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-ink-500">
                  Using{' '}
                  <strong className="font-semibold text-ink-800">
                    {analysisMode === 'gemini' ? 'Gemini AI' : 'Built-in Rule Engine'}
                  </strong>{' '}
                  · Original wording stays pinned beside the review.
                </p>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={isExtracting}
                  iconRight={ArrowRight}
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
