import { AlertCircle, AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import { STATUS_META } from '../../constants/taxonomy';
import { Badge } from '../ui/Badge';

const STATUS_ICONS = {
  confirmed: CheckCircle2,
  unclear: HelpCircle,
  conflicting: AlertTriangle,
  missing: AlertCircle,
};

export function StatusBadge({ status, size = 'sm', showIcon = true, count }) {
  const meta = STATUS_META[status] || STATUS_META.missing;
  const Icon = STATUS_ICONS[status] || AlertCircle;

  return (
    <Badge className={meta.badgeClass} size={size}>
      {showIcon && <Icon className={size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5'} aria-hidden="true" />}
      <span>{meta.label}</span>
      {typeof count === 'number' && (
        <span className="ml-0.5 font-semibold opacity-80">{count}</span>
      )}
    </Badge>
  );
}
