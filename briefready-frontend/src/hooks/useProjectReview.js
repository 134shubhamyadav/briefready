import { useMemo } from 'react';
import { getReadinessPercentage, getRequirementSummary } from '../utils/formatters';

export function useProjectReview(project) {
  return useMemo(() => {
    if (!project) {
      return {
        summary: { confirmed: 0, unclear: 0, conflicting: 0, missing: 0, total: 0 },
        readiness: 0,
        openQuestions: 0,
        answeredQuestions: 0,
        checklistCompleted: 0,
        checklistTotal: 0,
      };
    }

    const summary = getRequirementSummary(project.requirements || []);
    const questions = project.questions || [];
    const answeredQuestions = questions.filter((q) => q.answer?.trim()).length;
    const openQuestions = questions.length - answeredQuestions;
    const checklist = project.checklist || [];
    const checklistCompleted = checklist.filter((c) => c.completed).length;

    return {
      summary,
      readiness: getReadinessPercentage(project.requirements || [], questions),
      openQuestions,
      answeredQuestions,
      checklistCompleted,
      checklistTotal: checklist.length,
    };
  }, [project]);
}
