import { Sparkles } from 'lucide-react';
import { SAMPLE_REQUESTS } from '../../../services/mockData';

export function SamplePresetPicker({ onSelect }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
        <Sparkles className="w-3.5 h-3.5 text-brand-700" aria-hidden="true" />
        <span>Try a realistic client request:</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {SAMPLE_REQUESTS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => onSelect(sample)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-ink-200 text-ink-700 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50/40 transition-colors"
          >
            <span>{sample.label}</span>
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-ink-100 text-ink-500">
              {sample.tag}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
