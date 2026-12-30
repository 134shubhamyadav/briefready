import { Link } from 'react-router-dom';
import { Archive, ArchiveRestore, ArrowRight, Copy, Download, Trash2 } from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { PROJECT_STATUS_META } from '../../../constants/taxonomy';
import { getTemplateLabel } from '../../../constants/templates';
import { getAnalysisSourceLabel } from '../../../utils/briefInsights';
import { formatRelativeTime, getReadinessPercentage, getRequirementSummary } from '../../../utils/formatters';
import { ProgressBar } from '../../ui/ProgressBar';

export function ProjectCard({
  project,
  selected = false,
  onToggleSelect,
  onArchiveToggle,
  onDuplicate,
  onDelete,
}) {
  const summary = getRequirementSummary(project.requirements || []);
  const readiness = getReadinessPercentage(project.requirements || [], project.questions || []);
  const openQuestions = (project.questions || []).filter((q) => !q.answer?.trim()).length;
  const statusMeta = PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.draft;
  const sourceLabel = getAnalysisSourceLabel(project.analysisSource);
  const templateLabel = getTemplateLabel(project.templateId);

  return (
    <article
      className={`group bg-white border rounded-xl p-5 hover:-translate-y-0.5 hover:shadow-elevated transition-all duration-200 flex flex-col justify-between gap-5 ${
        selected ? 'border-brand-700 ring-1 ring-brand-700/20' : 'border-ink-200 hover:border-brand-300'
      } ${project.archived ? 'opacity-75' : ''}`}
    >
      <div className="space-y-3">
        {/* Quiet unboxed metadata line */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-500">
            <span className={`font-semibold ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
            <span aria-hidden="true">·</span>
            <span className="uppercase tracking-wide font-mono text-[11px]">{project.inputType}</span>
            <span aria-hidden="true">·</span>
            <span>{sourceLabel}</span>
            {project.templateId && project.templateId !== 'general' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-brand-700 font-medium">{templateLabel}</span>
              </>
            )}
          </div>
          {onToggleSelect && (
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect(project.id)}
              aria-label={`Select ${project.title}`}
              className="mt-0.5 rounded border-ink-300 text-brand-700 focus:ring-brand-700 shrink-0 cursor-pointer"
            />
          )}
        </div>

        <div>
          <Link
            to={ROUTES.PROJECT_REVIEW(project.id)}
            className="font-display text-lg font-semibold text-ink-900 hover:text-brand-700 transition-colors line-clamp-1 block"
          >
            {project.title}
          </Link>
          <p className="text-xs text-ink-500 mt-0.5 truncate">
            {project.clientName || 'Client not specified'} · Updated {formatRelativeTime(project.updatedAt)}
          </p>
        </div>

        <p className="text-xs text-ink-600 line-clamp-2 leading-relaxed">
          &ldquo;{project.sourceText}&rdquo;
        </p>

        {/* Unboxed tabular counts */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
          <span className="text-confirmed-text font-medium">{summary.confirmed} confirmed</span>
          <span className="text-unclear-text font-medium">{summary.unclear} unclear</span>
          {summary.conflicting > 0 && (
            <span className="text-conflict-text font-semibold">
              {summary.conflicting} {summary.conflicting === 1 ? 'conflict' : 'conflicts'}
            </span>
          )}
          <span className="text-missing-text font-medium">{summary.missing} missing</span>
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[11px] text-ink-500">
            <span>Clarity score</span>
            <span className="font-mono font-medium text-ink-900 tabular-nums">{readiness}%</span>
          </div>
          <ProgressBar
            value={readiness}
            tone={readiness >= 75 ? 'emerald' : readiness >= 40 ? 'amber' : 'rose'}
            height="h-1.5"
          />
        </div>
      </div>

      <div className="pt-3.5 border-t border-ink-100 flex items-center justify-between gap-2">
        <span className="text-xs text-ink-500 tabular-nums">
          {openQuestions} open {openQuestions === 1 ? 'question' : 'questions'}
        </span>

        <div className="flex items-center gap-1">
          <Link
            to={ROUTES.PROJECT_EXPORT(project.id)}
            className="p-1.5 rounded-md text-ink-500 hover:text-ink-900 hover:bg-ink-100"
            title="Export brief"
            aria-label={`Export ${project.title}`}
          >
            <Download className="w-4 h-4" />
          </Link>
          {onArchiveToggle && (
            <button
              type="button"
              onClick={() => onArchiveToggle(project)}
              className="p-1.5 rounded-md text-ink-500 hover:text-ink-900 hover:bg-ink-100"
              title={project.archived ? 'Unarchive brief' : 'Archive brief'}
              aria-label={project.archived ? `Unarchive ${project.title}` : `Archive ${project.title}`}
            >
              {project.archived ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => onDuplicate?.(project.id)}
            className="p-1.5 rounded-md text-ink-500 hover:text-ink-900 hover:bg-ink-100"
            title="Duplicate brief"
            aria-label={`Duplicate ${project.title}`}
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete?.(project)}
            className="p-1.5 rounded-md text-ink-500 hover:text-missing-text hover:bg-missing-bg"
            title="Delete brief"
            aria-label={`Delete ${project.title}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <Link
            to={ROUTES.PROJECT_REVIEW(project.id)}
            className="ml-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800 px-2.5 py-1.5 rounded-lg hover:bg-brand-50 transition-colors"
          >
            Open
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
