import { useEffect, useState } from 'react';
import { GitCompare, History, Plus, RotateCcw } from 'lucide-react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { computeProjectDiff, getAnalysisSourceLabel } from '../../../utils/briefInsights';
import { formatRelativeTime } from '../../../utils/formatters';

export function RevisionHistoryModal({ isOpen, onClose, project, onSaveSnapshot, onRestoreSnapshot }) {
  const revisions = project?.revisions || [];
  const [selectedId, setSelectedId] = useState(revisions[0]?.id || null);

  useEffect(() => {
    if (isOpen && revisions.length > 0 && !revisions.some((r) => r.id === selectedId)) {
      setSelectedId(revisions[0].id);
    }
  }, [isOpen, revisions, selectedId]);

  const activeSnapshot =
    revisions.find((r) => r.id === selectedId) || revisions[0] || null;
  const diff = activeSnapshot ? computeProjectDiff(activeSnapshot, project) : null;

  const hasChanges =
    diff &&
    (diff.briefChanges.length > 0 || diff.addedReqs.length > 0 || diff.removedReqs.length > 0);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Revision History & Scope-Creep Diff" maxWidth="max-w-2xl">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-600">
            Snapshots save automatically before re-analysis or reply imports. Compare any version or restore its brief sections.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            icon={Plus}
            onClick={() => {
              const saved = onSaveSnapshot('Manual snapshot');
              if (saved?.id) setSelectedId(saved.id);
            }}
          >
            Save snapshot
          </Button>
        </div>

        {revisions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50/50 p-8 text-center space-y-2">
            <History className="w-6 h-6 text-ink-400 mx-auto" />
            <p className="text-sm font-medium text-ink-800">No snapshots yet</p>
            <p className="text-xs text-ink-500">
              Click &ldquo;Save snapshot&rdquo; above or apply a client reply to start tracking scope changes.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-5 space-y-1.5 max-h-72 overflow-y-auto subtle-scrollbar pr-1">
              {revisions.map((rev) => {
                const active = activeSnapshot?.id === rev.id;
                return (
                  <button
                    key={rev.id}
                    type="button"
                    onClick={() => setSelectedId(rev.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      active
                        ? 'bg-brand-50 border-brand-700 text-brand-900'
                        : 'bg-white border-ink-200 text-ink-700 hover:border-ink-300'
                    }`}
                  >
                    <p className="text-xs font-semibold truncate">{rev.label}</p>
                    <p className="text-[11px] text-ink-500 mt-0.5 tabular-nums">
                      {formatRelativeTime(rev.createdAt)} · {rev.readiness}% clarity · {getAnalysisSourceLabel(rev.analysisSource)}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="sm:col-span-7 space-y-3 max-h-72 overflow-y-auto subtle-scrollbar pr-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-800">
                  <GitCompare className="w-3.5 h-3.5 text-brand-700" />
                  Diff vs. Current Brief
                </div>
                {onRestoreSnapshot && activeSnapshot?.brief && hasChanges && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    icon={RotateCcw}
                    onClick={() => {
                      onRestoreSnapshot(activeSnapshot);
                      onClose();
                    }}
                  >
                    Restore brief
                  </Button>
                )}
              </div>

              {!hasChanges ? (
                <p className="text-xs text-ink-500 italic">
                  No changes between this snapshot and the current brief.
                </p>
              ) : (
                <div className="space-y-3">
                  {diff?.briefChanges.map((change) => (
                    <div key={change.key} className="rounded-lg border border-ink-200 bg-white p-3 space-y-1 text-xs">
                      <p className="font-semibold text-ink-900">{change.label}</p>
                      <p className="text-missing-text line-through bg-missing-bg/60 rounded px-2 py-1">
                        {change.before}
                      </p>
                      <p className="text-confirmed-text bg-confirmed-bg/60 rounded px-2 py-1">
                        {change.after}
                      </p>
                    </div>
                  ))}

                  {diff?.addedReqs.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold text-confirmed-text">Added findings</p>
                      {diff.addedReqs.map((r) => (
                        <p key={r} className="text-xs bg-confirmed-bg/60 text-confirmed-text rounded px-2 py-1">
                          + {r}
                        </p>
                      ))}
                    </div>
                  )}

                  {diff?.removedReqs.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold text-missing-text">Removed / changed findings</p>
                      {diff.removedReqs.map((r) => (
                        <p key={r} className="text-xs bg-missing-bg/60 text-missing-text rounded px-2 py-1">
                          − {r}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
