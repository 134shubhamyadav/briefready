import { useEffect, useState } from 'react';
import { Cpu, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { ErrorBanner } from '../../common/ErrorBanner';
import { PROJECT_TEMPLATES } from '../../../constants/templates';
import { analysisService } from '../../../services/analysisService';

export function ReanalyzeModal({ isOpen, onClose, project, onComplete }) {
  const [mode, setMode] = useState('rules');
  const [templateId, setTemplateId] = useState(project?.templateId || 'general');
  const [preserveEdits, setPreserveEdits] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setTemplateId(project?.templateId || 'general');
      setError(null);
    }
  }, [isOpen, project?.id, project?.templateId]);

  const handleRun = async () => {
    setError(null);
    setIsRunning(true);
    try {
      const fresh = await analysisService.analyzeRequest({
        sourceText: project.sourceText,
        title: project.title,
        clientName: project.clientName,
        inputType: project.inputType,
        fileName: project.fileName,
        mode,
        templateId,
      });
      onComplete(fresh, { mode, templateId, preserveEdits });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not re-analyze this brief.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Re-analyze Project Brief" maxWidth="max-w-lg">
      <div className="space-y-4">
        <p className="text-xs text-ink-600 leading-relaxed">
          Re-run review with another mode or project template. A revision snapshot is saved automatically first.
        </p>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-ink-700">Analysis mode</p>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { id: 'rules', label: 'Built-in', sub: 'Instant & free', icon: Cpu },
              { id: 'ai', label: 'Smart AI', sub: 'Auto fallback included', icon: Sparkles },
            ].map((eng) => {
              const Icon = eng.icon;
              const active = mode === eng.id;
              return (
                <button
                  key={eng.id}
                  type="button"
                  onClick={() => {
                    setMode(eng.id);
                    setError(null);
                  }}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    active
                      ? 'bg-brand-50 border-brand-700 text-brand-900'
                      : 'bg-white border-ink-200 text-ink-700 hover:border-ink-300'
                  }`}
                >
                  <Icon className="w-4 h-4 mb-1" aria-hidden="true" />
                  <p className="text-xs font-semibold">{eng.label}</p>
                  <p className="text-[11px] text-ink-500">{eng.sub}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reanalyze-template" className="block text-xs font-semibold text-ink-700">
            Project template
          </label>
          <select
            id="reanalyze-template"
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-ink-200 rounded-lg focus:border-brand-700"
          >
            {PROJECT_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} — {t.description}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-start gap-2 text-xs text-ink-700 cursor-pointer">
          <input
            type="checkbox"
            checked={preserveEdits}
            onChange={(e) => setPreserveEdits(e.target.checked)}
            className="mt-0.5 rounded border-ink-300 text-brand-700 focus:ring-brand-700"
          />
          <span>
            Keep already confirmed brief edits and answered questions where possible
          </span>
        </label>

        {error && <ErrorBanner message={error} />}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isRunning}
            icon={isRunning ? Loader2 : RefreshCw}
            onClick={handleRun}
          >
            {isRunning ? 'Re-analyzing...' : 'Run Re-analysis'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
