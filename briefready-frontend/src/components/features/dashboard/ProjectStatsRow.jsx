import { AlertCircle, CheckCircle2, FileText, HelpCircle } from 'lucide-react';
import { Card } from '../../ui/Card';

export function ProjectStatsRow({ projects = [] }) {
  const totalBriefs = projects.length;
  const totalConfirmed = projects.reduce(
    (sum, p) => sum + (p.requirements || []).filter((r) => r.status === 'confirmed').length,
    0
  );
  const totalUnclear = projects.reduce(
    (sum, p) => sum + (p.requirements || []).filter((r) => r.status === 'unclear').length,
    0
  );
  const openQuestions = projects.reduce(
    (sum, p) => sum + (p.questions || []).filter((q) => !q.answer?.trim()).length,
    0
  );

  const stats = [
    {
      label: 'Saved Briefs',
      value: totalBriefs,
      icon: FileText,
      tone: 'bg-ink-100 text-ink-700',
    },
    {
      label: 'Confirmed Points',
      value: totalConfirmed,
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Flagged Vague Terms',
      value: totalUnclear,
      icon: HelpCircle,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Open Client Questions',
      value: openQuestions,
      icon: AlertCircle,
      tone: 'bg-rose-50 text-rose-700',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label} padding="p-4" className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-ink-500">{stat.label}</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink-900">{stat.value}</p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${stat.tone}`}>
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
          </Card>
        );
      })}
    </div>
  );
}
