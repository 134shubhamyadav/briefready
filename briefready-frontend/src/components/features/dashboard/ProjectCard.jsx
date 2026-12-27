import { Link } from 'react-router-dom';
import { ArrowRight, Copy, Download, FileText, Trash2 } from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { PROJECT_STATUS_META } from '../../../constants/taxonomy';
import { formatRelativeTime, getReadinessPercentage, getRequirementSummary } from '../../../utils/formatters';
import { Badge } from '../../ui/Badge';
import { ProgressBar } from '../../ui/ProgressBar';

export function ProjectCard({ project, onDuplicate, onDelete }) {
  const summary = getRequirementSummary(project.requirements || []);
  const readiness = getReadinessPercentage(project.requirements || [], project.questions || []);
  const openQuestions = (project.questions || []).filter((q) => !q.answer?.trim()).length;
  const statusMeta = PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.draft;

  return (
    <article className="bg-white border border-ink-200 rounded-xl p-5 shadow-card hover:border-slate-300 hover:shadow-elevated transition-all flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge className={statusMeta.badgeClass} size="xs">
                {statusMeta.label}
              </Badge>
              <span className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
                {project.inputType}
              </span>
            </div>
            <Link
              to={ROUTES.PROJECT_REVIEW(project.id)}
              className="text-base font-semibold text-ink-900 hover:text-brand-700 transition-colors line-clamp-1"
            >
              {project.title}
            </Link>
            <p className="text-xs text-ink-500 mt-0.5 truncate">
              {project.clientName || 'Client not specified'} · Updated {formatRelativeTime(project.updatedAt)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-ink-50 border border-ink-100 flex items-center justify-center text-ink-500 shrink-0">
            <FileText className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>

        <p className="text-xs text-ink-600 line-clamp-2 leading-relaxed">
          &ldquo;{project.sourceText}&rdquo;
        </p>

        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
            {summary.confirmed} Confirmed
          </span>
          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
            {summary.unclear} Unclear
          </span>
          <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200">
            {summary.missing} Missing
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-ink-500">
            <span>Clarity score</span>
            <span className="font-semibold text-ink-800">{readiness}%</span>
          </div>
          <ProgressBar
            value={readiness}
            tone={readiness >= 75 ? 'emerald' : readiness >= 40 ? 'amber' : 'rose'}
            height="h-1.5"
          />
        </div>
      </div>

      <div className="pt-3 border-t border-ink-100 flex items-center justify-between gap-2">
        <span className="text-xs text-ink-500">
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
            className="p-1.5 rounded-md text-ink-500 hover:text-rose-700 hover:bg-rose-50"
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
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
