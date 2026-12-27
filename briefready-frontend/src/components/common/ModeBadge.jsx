import { FlaskConical, Server } from 'lucide-react';
import { APP_CONFIG } from '../../constants/config';

export function ModeBadge({ compact = false }) {
  if (APP_CONFIG.useMockApi) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200"
        title="Running locally with deterministic analysis and browser storage. Ready to connect to FastAPI + Gemini."
      >
        <FlaskConical className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Demo Mode' : 'Demo Mode · Local Processing'}</span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200"
      title={`Connected to API: ${APP_CONFIG.apiBaseUrl}`}
    >
      <Server className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>Live API</span>
    </span>
  );
}
