import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, RefreshCw, RotateCcw, Send, Sparkles } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { analysisService } from '../services/analysisService';
import { useToast } from '../context/ToastContext';
import { REQUIREMENT_CATEGORIES } from '../constants/taxonomy';
import { Button } from '../components/ui/Button';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { StatusBadge } from '../components/common/StatusBadge';
import { RevealBlock, SPRING_SNAPPY } from '../components/ui/MotionPrimitives';
import { formatRelativeTime } from '../utils/formatters';

const MODEL_TABS = [
  { id: 'status', label: 'Status Model' },
  { id: 'category', label: 'Category Model' },
  { id: 'template', label: 'Template Model' },
];

const TEMPLATE_LABELS_MAP = {
  general: 'General',
  web_app: 'Web App / SaaS',
  ecommerce: 'E-Commerce',
  mobile_app: 'Mobile App',
  capstone: 'Capstone',
  branding: 'Branding',
};

const SAMPLE_SANDBOX_PROMPTS = [
  'Static one-page site with no backend needed, plus user accounts and Stripe checkout.',
  'Total fixed budget is $4,500 USD and launch date is March 15, 2027.',
  'Make it super modern, sleek, and launch ASAP on a reasonable budget.',
  'Hosting provider, domain ownership, and acceptance criteria are not specified yet.',
];

function LossCurveChart({ curve = [] }) {
  if (!curve.length) return null;
  const width = 460;
  const height = 160;
  const padX = 36;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const maxLoss = Math.max(...curve.map((p) => p.loss), 0.1);
  const minLoss = Math.min(...curve.map((p) => p.loss), 0);
  const spanLoss = Math.max(0.05, maxLoss - minLoss);
  const maxEpoch = Math.max(...curve.map((p) => p.epoch), 1);

  const pts = curve.map((p) => {
    const x = padX + (p.epoch / maxEpoch) * innerW;
    const y = padY + (1 - (p.loss - minLoss) / spanLoss) * innerH;
    return { ...p, x, y };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44" role="img" aria-label="Cross-entropy training loss curve">
      <line x1={padX} y1={padY} x2={padX} y2={height - padY} stroke="#d7dfd9" strokeWidth="1" />
      <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#d7dfd9" strokeWidth="1" />
      <path d={areaPath} fill="#0f5c4d" fillOpacity="0.08" />
      <path d={linePath} fill="none" stroke="#0f5c4d" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, idx) =>
        idx === 0 || idx === pts.length - 1 ? (
          <circle key={p.epoch} cx={p.x} cy={p.y} r="3.5" fill="#0f5c4d" />
        ) : null
      )}
      <text x={padX - 6} y={padY + 4} textAnchor="end" className="fill-ink-500 text-[10px] font-mono">
        {maxLoss.toFixed(2)}
      </text>
      <text x={padX - 6} y={height - padY + 3} textAnchor="end" className="fill-ink-500 text-[10px] font-mono">
        {minLoss.toFixed(2)}
      </text>
      <text x={padX} y={height - 3} textAnchor="start" className="fill-ink-500 text-[10px] font-mono">
        Ep 1
      </text>
      <text x={width - padX} y={height - 3} textAnchor="end" className="fill-ink-500 text-[10px] font-mono">
        Ep {maxEpoch}
      </text>
    </svg>
  );
}

function pct(val) {
  return `${Math.round((val || 0) * 1000) / 10}%`;
}

export function ModelLabPage() {
  const { showToast } = useToast();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeModelTab, setActiveModelTab] = useState('status');

  // Hyperparameter controls
  const [epochs, setEpochs] = useState(45);
  const [learningRate, setLearningRate] = useState(0.9);
  const [l2, setL2] = useState(0.0008);
  const [isTraining, setIsTraining] = useState(false);

  // Live sandbox state
  const [testText, setTestText] = useState(SAMPLE_SANDBOX_PROMPTS[0]);
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [teachStatus, setTeachStatus] = useState('conflicting');
  const [teachCategory, setTeachCategory] = useState('Deliverable');
  const [teaching, setTeaching] = useState(false);

  // Reset confirmation
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await analysisService.getMlStatus();
      setStatus(data);
    } catch (err) {
      setLoadError(err.message || 'Unable to load model metrics from the server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const runPrediction = useCallback(async (text) => {
    const clean = text.trim();
    if (clean.length < 4) {
      setPrediction(null);
      return;
    }
    setPredicting(true);
    try {
      const result = await analysisService.predictMlText(clean);
      setPrediction(result);
      if (result?.requirement?.status) setTeachStatus(result.requirement.status);
      if (result?.requirement?.category) setTeachCategory(result.requirement.category);
    } catch {
      // Ignore transient typing errors
    } finally {
      setPredicting(false);
    }
  }, []);

  useEffect(() => {
    if (!status) return undefined;
    const timer = setTimeout(() => {
      runPrediction(testText);
    }, 260);
    return () => clearTimeout(timer);
  }, [testText, status, runPrediction]);

  const handleRetrain = async (e) => {
    e.preventDefault();
    setIsTraining(true);
    try {
      const updated = await analysisService.trainMlModels({
        epochs: Number(epochs),
        learningRate: Number(learningRate),
        l2: Number(l2),
      });
      setStatus(updated);
      showToast({
        message: `Models retrained (v${updated.modelVersion}) · Status ${pct(updated.models.status.metrics.accuracy)}`,
        type: 'success',
      });
      runPrediction(testText);
    } catch (err) {
      showToast({ message: err.message || 'Retraining failed', type: 'error' });
    } finally {
      setIsTraining(false);
    }
  };

  const handleTeach = async (e) => {
    e.preventDefault();
    if (testText.trim().length < 4) return;
    setTeaching(true);
    try {
      const updated = await analysisService.submitMlFeedback({
        text: testText.trim(),
        status: teachStatus,
        category: teachCategory,
      });
      setStatus(updated);
      showToast({
        message: `Saved correction & retrained (v${updated.modelVersion})`,
        type: 'success',
      });
      runPrediction(testText);
    } catch (err) {
      showToast({ message: err.message || 'Could not save feedback', type: 'error' });
    } finally {
      setTeaching(false);
    }
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      const updated = await analysisService.resetMlFeedback();
      setStatus(updated);
      setShowResetModal(false);
      showToast({ message: 'Cleared corrections and restored baseline models', type: 'info' });
      runPrediction(testText);
    } catch (err) {
      showToast({ message: err.message || 'Could not reset corrections', type: 'error' });
    } finally {
      setResetting(false);
    }
  };

  const activeModel = status?.models?.[activeModelTab] || null;
  const maxMatrixVal = activeModel
    ? Math.max(1, ...activeModel.metrics.confusionMatrix.flat())
    : 1;

  return (
    <MainLayout>
      <div className="w-full px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-12">
        {/* Header */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-ink-200 pb-8">
          <div className="space-y-3 max-w-4xl">
            <p className="font-mono text-xs text-brand-700">Local Machine Learning · Zero API Keys</p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-ink-900 leading-[1.08] [text-wrap:balance]">
              Model Training &amp; Evaluation Lab
            </h1>
            <p className="text-sm sm:text-base text-ink-600 leading-relaxed">
              Three TF-IDF + L2-regularized Softmax Regression classifiers trained directly inside BriefReady for requirement status, category, and project template detection. Your edits in the review workspace continuously improve accuracy.
            </p>
          </div>
          {status && (
            <div className="text-left md:text-right font-mono text-xs text-ink-600 space-y-1 shrink-0">
              <p className="text-ink-900 font-semibold">Model v{status.modelVersion}</p>
              <p>Trained {formatRelativeTime(status.trainedAt)}</p>
              <p className="tabular-nums">
                {status.baseRequirementCount} base + {status.feedbackCount} corrections
              </p>
            </div>
          )}
        </section>

        {loadError && (
          <ErrorBanner
            title="Could not reach Model Lab API"
            message={loadError}
            onRetry={loadStatus}
          />
        )}

        {loading && !status && (
          <div className="bg-white border border-ink-200 rounded-2xl p-10 text-center text-sm text-ink-500">
            Loading model metrics and training evaluation...
          </div>
        )}

        {status && (
          <>
            {/* Top summary strip */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {MODEL_TABS.map((tab) => {
                const m = status.models[tab.id];
                const isSelected = activeModelTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveModelTab(tab.id)}
                    className={`text-left bg-white rounded-2xl p-5 border transition-all ${
                      isSelected
                        ? 'border-brand-700 ring-1 ring-brand-700/20 shadow-card'
                        : 'border-ink-200 hover:border-brand-300'
                    }`}
                  >
                    <p className="font-mono text-[11px] text-ink-500">{m.classes.length} classes · {m.vocabSize} features</p>
                    <h2 className="mt-1 font-display text-lg font-bold text-ink-900">{m.name}</h2>
                    <div className="mt-4 flex items-baseline gap-6 tabular-nums">
                      <div>
                        <p className="text-2xl font-display font-bold text-brand-800">
                          {pct(m.metrics.accuracy)}
                        </p>
                        <p className="text-[11px] text-ink-500">Hold-out accuracy</p>
                      </div>
                      <div>
                        <p className="text-lg font-display font-semibold text-ink-900">
                          {pct(m.metrics.macroF1)}
                        </p>
                        <p className="text-[11px] text-ink-500">Macro F1</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </section>

            {/* Live Sandbox + Continuous Learning */}
            <RevealBlock className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white border border-ink-200 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-bold text-ink-900">
                      Live Prediction Sandbox
                    </h2>
                    <p className="text-xs text-ink-500 mt-0.5">
                      Test any client sentence to inspect live probabilities and matched feature signals.
                    </p>
                  </div>
                  {predicting && (
                    <span className="font-mono text-[11px] text-brand-700">Scoring...</span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {SAMPLE_SANDBOX_PROMPTS.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setTestText(sample)}
                      className="text-[11px] px-2.5 py-1 rounded-md border border-ink-200 bg-ink-50/70 text-ink-700 hover:border-brand-400 hover:text-brand-800 transition-colors"
                    >
                      Sample {idx + 1}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={testText}
                  onChange={(e) => setTestText(e.target.value)}
                  placeholder="Type a client project statement to classify..."
                  className="w-full px-3.5 py-2.5 text-sm bg-ink-50/50 border border-ink-200 rounded-xl focus:bg-white focus:border-brand-700 resize-y"
                />

                {prediction && (
                  <div className="space-y-4 pt-2 border-t border-ink-100">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="bg-ink-50 rounded-xl p-3 space-y-1">
                        <p className="text-[11px] text-ink-500">Status</p>
                        <StatusBadge status={prediction.requirement.status} size="xs" />
                        <p className="font-mono text-[11px] text-ink-700 tabular-nums">
                          {pct(prediction.requirement.statusConfidence)} confidence
                        </p>
                      </div>
                      <div className="bg-ink-50 rounded-xl p-3 space-y-1">
                        <p className="text-[11px] text-ink-500">Category</p>
                        <p className="font-semibold text-ink-900">{prediction.requirement.category}</p>
                        <p className="font-mono text-[11px] text-ink-700 tabular-nums">
                          {pct(prediction.requirement.categoryConfidence)} confidence
                        </p>
                      </div>
                      <div className="bg-ink-50 rounded-xl p-3 space-y-1">
                        <p className="text-[11px] text-ink-500">Project template</p>
                        <p className="font-semibold text-ink-900">
                          {TEMPLATE_LABELS_MAP[prediction.template.templateId] || prediction.template.templateId}
                        </p>
                        <p className="font-mono text-[11px] text-ink-700 tabular-nums">
                          {pct(prediction.template.confidence)} confidence
                        </p>
                      </div>
                    </div>

                    {/* Status probability distribution */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold text-ink-600">Status Probability Distribution</p>
                      <div className="space-y-1.5">
                        {Object.entries(prediction.requirement.statusProbs)
                          .sort((a, b) => b[1] - a[1])
                          .map(([label, prob]) => (
                            <div key={label} className="grid grid-cols-12 items-center gap-2 text-xs">
                              <span className="col-span-3 capitalize text-ink-700 font-medium">{label}</span>
                              <div className="col-span-7 h-2 rounded-full bg-ink-100 overflow-hidden">
                                <div
                                  className="h-full bg-brand-700 rounded-full transition-all duration-300"
                                  style={{ width: `${Math.max(2, Math.round(prob * 100))}%` }}
                                />
                              </div>
                              <span className="col-span-2 text-right font-mono text-[11px] text-ink-600 tabular-nums">
                                {pct(prob)}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>

                    {prediction.requirement.topSignals?.length > 0 && (
                      <div className="text-xs text-ink-600">
                        <span className="font-semibold text-ink-700">Strongest matched signals: </span>
                        <span className="font-mono text-[11px]">
                          {prediction.requirement.topSignals.map((s) => `${s.term} (+${s.weight})`).join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Teach correction form */}
                <form onSubmit={handleTeach} className="pt-4 border-t border-ink-100 space-y-3">
                  <p className="text-xs font-semibold text-ink-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand-700" aria-hidden="true" />
                    Teach a correction (appends to dataset &amp; retrains immediately)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <select
                      value={teachStatus}
                      onChange={(e) => setTeachStatus(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-ink-200 rounded-lg"
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="unclear">Unclear</option>
                      <option value="conflicting">Conflicting</option>
                      <option value="missing">Missing</option>
                    </select>
                    <select
                      value={teachCategory}
                      onChange={(e) => setTeachCategory(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-ink-200 rounded-lg"
                    >
                      {REQUIREMENT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <Button type="submit" variant="primary" size="sm" icon={Send} loading={teaching}>
                      Teach &amp; retrain
                    </Button>
                  </div>
                </form>
              </div>

              {/* Training Controls */}
              <div className="lg:col-span-5 bg-white border border-ink-200 rounded-2xl p-6 flex flex-col justify-between gap-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink-900">Training Controls</h2>
                  <p className="text-xs text-ink-500 mt-0.5">
                    Adjust Softmax SGD hyperparameters and re-run stratified evaluation.
                  </p>
                </div>

                <form onSubmit={handleRetrain} className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="ml-epochs" className="font-semibold text-ink-700">Epochs</label>
                      <span className="font-mono text-ink-600 tabular-nums">{epochs}</span>
                    </div>
                    <input
                      id="ml-epochs"
                      type="range"
                      min="15"
                      max="100"
                      step="5"
                      value={epochs}
                      onChange={(e) => setEpochs(Number(e.target.value))}
                      className="w-full accent-brand-700"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="ml-lr" className="font-semibold text-ink-700">Learning rate</label>
                      <span className="font-mono text-ink-600 tabular-nums">{learningRate}</span>
                    </div>
                    <input
                      id="ml-lr"
                      type="range"
                      min="0.1"
                      max="2.0"
                      step="0.1"
                      value={learningRate}
                      onChange={(e) => setLearningRate(Number(e.target.value))}
                      className="w-full accent-brand-700"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="ml-l2" className="font-semibold text-ink-700">L2 regularization</label>
                      <span className="font-mono text-ink-600 tabular-nums">{l2}</span>
                    </div>
                    <input
                      id="ml-l2"
                      type="range"
                      min="0.0001"
                      max="0.01"
                      step="0.0001"
                      value={l2}
                      onChange={(e) => setL2(Number(e.target.value))}
                      className="w-full accent-brand-700"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full"
                    icon={RefreshCw}
                    loading={isTraining}
                  >
                    Retrain all 3 models
                  </Button>
                </form>

                {/* Recent user corrections */}
                <div className="pt-4 border-t border-ink-100 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-ink-800">
                      Learned corrections ({status.feedbackCount})
                    </p>
                    {status.feedbackCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowResetModal(true)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-missing-text hover:underline"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        Reset
                      </button>
                    )}
                  </div>
                  {status.recentFeedback?.length ? (
                    <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {status.recentFeedback.map((item, idx) => (
                        <li
                          key={`${item.createdAt}-${idx}`}
                          className="text-xs bg-ink-50/80 border border-ink-100 rounded-lg p-2.5 space-y-1"
                        >
                          <p className="text-ink-800 line-clamp-2">{item.text}</p>
                          <p className="font-mono text-[10px] text-ink-500">
                            {item.status} · {item.category} · {formatRelativeTime(item.createdAt)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-ink-500 leading-relaxed">
                      No custom corrections yet. Reclassify any requirement in a brief review or submit one in the sandbox to teach the model.
                    </p>
                  )}
                </div>
              </div>
            </RevealBlock>

            {/* Detailed Evaluation Panel */}
            {activeModel && (
              <RevealBlock className="bg-white border border-ink-200 rounded-2xl p-6 sm:p-8 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-ink-100 pb-5">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-ink-900">{activeModel.name}</h2>
                    <p className="text-xs text-ink-500 mt-1">
                      Stratified 78/22 hold-out split ({activeModel.metrics.trainSplitSize} train / {activeModel.metrics.testSplitSize} test), then retrained on all {activeModel.metrics.totalSamples} examples.
                    </p>
                  </div>
                  <div className="inline-flex bg-ink-100 p-1 rounded-lg gap-0.5 self-start">
                    {MODEL_TABS.map((tab) => {
                      const active = activeModelTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveModelTab(tab.id)}
                          className={`relative px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                            active ? 'text-ink-900' : 'text-ink-600 hover:text-ink-900'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="model-eval-tab"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 bg-white rounded-md shadow-card"
                            />
                          )}
                          <span className="relative z-10">{tab.label.replace(' Model', '')}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Loss Curve + Confusion Matrix */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-5 space-y-2">
                    <h3 className="text-xs font-semibold text-ink-700">Training Loss Curve (Cross-Entropy)</h3>
                    <div className="bg-ink-50/60 border border-ink-100 rounded-xl p-3">
                      <LossCurveChart curve={activeModel.lossCurve} />
                    </div>
                    <p className="font-mono text-[11px] text-ink-500">
                      Hyperparams: {activeModel.hyperparams.epochs} epochs · lr {activeModel.hyperparams.learningRate} · L2 {activeModel.hyperparams.l2}
                    </p>
                  </div>

                  <div className="lg:col-span-7 space-y-2 overflow-x-auto">
                    <h3 className="text-xs font-semibold text-ink-700">Hold-Out Confusion Matrix (Rows = True, Cols = Predicted)</h3>
                    <table className="w-full text-[11px] border-collapse">
                      <thead>
                        <tr>
                          <th className="p-2 text-left font-mono text-ink-500 border-b border-ink-200 whitespace-nowrap">True \ Pred</th>
                          {activeModel.metrics.labels.map((lbl) => (
                            <th
                              key={lbl}
                              className="p-2 text-center font-medium text-ink-700 border-b border-ink-200 whitespace-nowrap"
                              title={lbl}
                            >
                              {lbl.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeModel.metrics.confusionMatrix.map((row, rIdx) => {
                          const trueLabel = activeModel.metrics.labels[rIdx];
                          return (
                            <tr key={trueLabel}>
                              <td className="p-2 font-medium text-ink-700 whitespace-nowrap border-b border-ink-100">
                                {trueLabel.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                              </td>
                              {row.map((val, cIdx) => {
                                const intensity = val > 0 ? Math.min(0.85, 0.14 + (val / maxMatrixVal) * 0.7) : 0;
                                const isDiag = rIdx === cIdx;
                                return (
                                  <td
                                    key={cIdx}
                                    className="p-1.5 text-center font-mono tabular-nums border-b border-ink-100"
                                    style={
                                      val > 0
                                        ? {
                                            backgroundColor: isDiag
                                              ? `rgba(15, 92, 77, ${intensity})`
                                              : `rgba(180, 83, 9, ${Math.min(0.45, intensity)})`,
                                            color: intensity > 0.45 && isDiag ? '#ffffff' : '#13201b',
                                          }
                                        : undefined
                                    }
                                  >
                                    {val}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Per-Class Precision / Recall / F1 */}
                <div className="space-y-3 overflow-x-auto">
                  <h3 className="text-xs font-semibold text-ink-700">Per-Class Metrics</h3>
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-ink-200 text-left text-ink-500">
                        <th className="py-2 pr-4 font-semibold">Class</th>
                        <th className="py-2 px-3 font-semibold text-right">Precision</th>
                        <th className="py-2 px-3 font-semibold text-right">Recall</th>
                        <th className="py-2 px-3 font-semibold text-right">F1</th>
                        <th className="py-2 pl-3 font-semibold text-right">Test Support</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeModel.metrics.perClass.map((row) => (
                        <tr key={row.label} className="border-b border-ink-100">
                          <td className="py-2 pr-4 font-medium text-ink-900">
                            {row.label.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-ink-700">{pct(row.precision)}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-ink-700">{pct(row.recall)}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-brand-800">{pct(row.f1)}</td>
                          <td className="py-2 pl-3 text-right font-mono tabular-nums text-ink-500">{row.support}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Top Learned Features */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-ink-700">Top Learned Signals per Class</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {activeModel.classes.map((cls) => (
                      <div key={cls} className="bg-ink-50/70 border border-ink-100 rounded-xl p-3 space-y-1.5">
                        <p className="text-xs font-semibold text-ink-900">{cls}</p>
                        <ul className="space-y-0.5 font-mono text-[10px] text-ink-600">
                          {(activeModel.topFeatures[cls] || []).slice(0, 5).map((feat) => (
                            <li key={feat.term} className="flex justify-between gap-2">
                              <span className="truncate">{feat.term}</span>
                              <span className="text-brand-700 tabular-nums shrink-0">+{feat.weight}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </RevealBlock>
            )}

            <div className="flex items-center gap-2 text-xs text-ink-500 pt-2">
              <Check className="w-3.5 h-3.5 text-brand-700 shrink-0" aria-hidden="true" />
              <span>All training data, weights, and corrections stay strictly on the BriefReady server with zero third-party calls.</span>
            </div>
          </>
        )}
      </div>

      <ConfirmModal
        isOpen={showResetModal}
        title="Reset learned corrections?"
        description="This removes all custom feedback labels you added and retrains the models on the baseline dataset."
        confirmLabel={resetting ? 'Resetting...' : 'Reset models'}
        variant="danger"
        onConfirm={handleConfirmReset}
        onClose={() => !resetting && setShowResetModal(false)}
      />
    </MainLayout>
  );
}
