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
        title="Gemini AI is configured on the server alongside the Built-in Rule Engine, PDF/DOCX extraction, and PDF export."
      >
        {compact ? 'Gemini AI active' : 'Gemini AI · Local briefs'}
      </span>
    );
  }

  return (
    <span
      className="text-xs font-medium text-ink-500 whitespace-nowrap shrink-0"
      title="Built-in Rule Engine, PDF/DOCX extraction, and PDF export are active. Add a free GEMINI_API_KEY in .env or Settings > Secrets to enable Gemini AI."
    >
      {compact ? 'Rule Engine active' : 'Rule Engine · Local briefs'}
    </span>
  );
}
