import { useEffect, useState } from 'react';
import { analysisService } from '../../services/analysisService';

export function ModeBadge({ compact = false }) {
  const [aiConfigured, setAiConfigured] = useState(null);

  useEffect(() => {
    let active = true;
    analysisService
      .getHealth()
      .then((health) => {
        if (active) setAiConfigured(Boolean(health?.aiConfigured));
      })
      .catch(() => {
        if (active) setAiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (aiConfigured === true) {
    return (
      <span
        className="text-xs font-medium text-confirmed-text whitespace-nowrap shrink-0"
        title="Smart AI is available alongside the Built-in Engine, document extraction, and PDF/DOCX export."
      >
        {compact ? 'Smart AI ready' : 'Smart AI · Local briefs'}
      </span>
    );
  }

  return (
    <span
      className="text-xs font-medium text-ink-500 whitespace-nowrap shrink-0"
      title="Built-in Engine, document extraction, and PDF/DOCX export are active. Smart AI automatically falls back to Built-in Engine when unavailable."
    >
      {compact ? 'Built-in ready' : 'Built-in · Local briefs'}
    </span>
  );
}
