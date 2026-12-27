import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlignLeft, AlertTriangle, ArrowRight, FileText, FileUp, Info, Loader2 } from 'lucide-react';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { analysisService } from '../services/analysisService';
import { ROUTES } from '../constants/routes';
import { validateRequestText } from '../utils/validators';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { FileDropzone } from '../components/forms/FileDropzone';
import { SamplePresetPicker } from '../components/features/intake/SamplePresetPicker';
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

  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionNote, setExtractionNote] = useState(null);

  const [submitError, setSubmitError] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState('validate');

  const validation = validateRequestText(sourceText);

  const handleSampleSelect = (sample) => {
    setInputMode('text');
    setTitle(sample.title);
    setClientName(sample.clientName);
    setSourceText(sample.text);
    setSelectedFile(null);
    setExtractionNote(null);
    setSubmitError(null);
  };

  const handleFileSelect = async (file, fileType) => {
    setSelectedFile(file);
    setInputMode(fileType);
    setFileError(null);
    setSubmitError(null);
    setIsExtracting(true);
    try {
      const result = await analysisService.extractTextFromFile(file, fileType);
      setSourceText(result.text);
      setExtractionNote(result.note || null);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.(pdf|docx)$/i, '').replace(/[-_]+/g, ' '));
      }
      showToast({ message: `Extracted text preview from ${file.name}`, type: 'info' });
    } catch (err) {
      setFileError(err.message || 'Could not extract text from the uploaded file.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setSubmitError(null);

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
        },
        (stage) => setAnalysisStage(stage)
      );

      await addProject(project);
      showToast({ message: 'Brief review complete!', type: 'success' });
      navigate(ROUTES.PROJECT_REVIEW(project.id));
    } catch (err) {
      setSubmitError(err.message || 'Analysis failed. Please try again.');
      setIsAnalyzing(false);
    }
  };

  return (
    <WorkspaceLayout>
      <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">
            Review a New Project Request
          </h1>
          <p className="text-sm text-ink-500">
            Paste a client email/chat message or upload a PDF/DOCX document. BriefReady will extract
            explicit facts, flag vague wording, and identify what still needs confirmation.
          </p>
        </div>

        {isAnalyzing ? (
          <AnalysisProgressStepper currentStageId={analysisStage} />
        ) : (
          <form onSubmit={handleAnalyze} className="space-y-5">
            <Card className="space-y-5" padding="p-5 sm:p-6">
              {/* Input Mode Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  className="inline-flex items-center p-1 rounded-lg bg-ink-100 border border-ink-200"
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
                          setSubmitError(null);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-white text-ink-900 shadow-sm'
                            : 'text-ink-600 hover:text-ink-900'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Project metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="req-title" className="block text-xs font-medium text-ink-700 mb-1.5">
                    Project Title <span className="text-ink-400 font-normal">(optional)</span>
                  </label>
                  <input
                    id="req-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Auto-detected if left blank"
                    className="w-full px-3 py-2 text-sm bg-white border border-ink-200 rounded-lg focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
                <div>
                  <label htmlFor="req-client" className="block text-xs font-medium text-ink-700 mb-1.5">
                    Client / Company <span className="text-ink-400 font-normal">(optional)</span>
                  </label>
                  <input
                    id="req-client"
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g., Northstar Advisory"
                    className="w-full px-3 py-2 text-sm bg-white border border-ink-200 rounded-lg focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
              </div>

              {/* Upload Zone for PDF / DOCX */}
              {(inputMode === 'pdf' || inputMode === 'docx') && (
                <div className="space-y-3">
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
                    <div className="flex items-center gap-2 text-xs text-brand-700">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Extracting text from document...
                    </div>
                  )}
                  {extractionNote && (
                    <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
                      <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                      <span>{extractionNote}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Extracted / Pasted Text Editor (Validation Preview) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="req-source" className="text-xs font-medium text-ink-700">
                    {inputMode === 'text'
                      ? 'Client Project Request *'
                      : 'Extracted Text Preview (editable before review) *'}
                  </label>
                  <span className="text-[11px] font-mono text-ink-400">
                    {validation.wordCount} words · {validation.charCount} chars
                  </span>
                </div>
                <textarea
                  id="req-source"
                  rows={8}
                  value={sourceText}
                  onChange={(e) => {
                    setSourceText(e.target.value);
                    if (submitError) setSubmitError(null);
                  }}
                  placeholder={`Paste the client's chat message or email here...\n\nExample: "Build a modern website quickly for our consulting business. Keep it simple and clean."`}
                  className="w-full px-3.5 py-3 text-sm leading-relaxed bg-white border border-ink-200 rounded-xl focus:border-brand-600 focus:ring-2 focus:ring-brand-100 resize-y"
                />

                {validation.warnings.map((warn) => (
                  <p key={warn} className="flex items-center gap-1.5 text-xs text-amber-700">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    {warn}
                  </p>
                ))}
              </div>

              {/* Sample Request Pickers */}
              <div className="pt-2 border-t border-ink-100">
                <SamplePresetPicker onSelect={handleSampleSelect} />
              </div>
            </Card>

            {submitError && <ErrorBanner title="Cannot start review" message={submitError} />}

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-ink-500">
                Your original wording stays pinned beside the review with exact quote highlights.
              </p>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isExtracting}
                iconRight={ArrowRight}
              >
                Analyze & Generate Brief
              </Button>
            </div>
          </form>
        )}
      </div>
    </WorkspaceLayout>
  );
}
