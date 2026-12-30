import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckSquare,
  Download,
  FileCheck2,
  HelpCircle,
  History,
  ListChecks,
  MessageSquarePlus,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { useProjectReview } from '../hooks/useProjectReview';
import { ROUTES } from '../constants/routes';
import { PRIORITY_LEVELS } from '../constants/taxonomy';
import { getTemplateLabel } from '../constants/templates';
import { formatBriefAsMarkdown, formatBriefAsPlainText } from '../utils/formatters';
import { createRevisionSnapshot, getAnalysisSourceLabel } from '../utils/briefInsights';
import { analysisService } from '../services/analysisService';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EASE_EDITORIAL } from '../components/ui/MotionPrimitives';
import { CopyButton } from '../components/common/CopyButton';
import { EmptyState } from '../components/common/EmptyState';
import { WorkspaceTabs } from '../components/navigation/WorkspaceTabs';
import { SearchFilterBar } from '../components/forms/SearchFilterBar';
import { HighlightedSourcePane } from '../components/features/review/HighlightedSourcePane';
import { RequirementCard } from '../components/features/review/RequirementCard';
import { AddRequirementModal } from '../components/features/review/AddRequirementModal';
import { RiskBreakdownCard } from '../components/features/review/RiskBreakdownCard';
import { RevisionHistoryModal } from '../components/features/review/RevisionHistoryModal';
import { ReanalyzeModal } from '../components/features/review/ReanalyzeModal';
import { QuestionCard } from '../components/features/questions/QuestionCard';
import { ClientMessageComposer } from '../components/features/questions/ClientMessageComposer';
import { ReplyMatcherModal } from '../components/features/questions/ReplyMatcherModal';
import { EditableBriefSection } from '../components/features/brief/EditableBriefSection';
import { DeliverablesChecklist } from '../components/features/brief/DeliverablesChecklist';

export function ReviewWorkspacePage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { getProjectById, updateProject, isLoading } = useProjects();
  const { showToast } = useToast();

  const project = getProjectById(projectId);
  const { summary, readiness, openQuestions, checklistTotal } = useProjectReview(project);

  const initialTab = ['analysis', 'questions', 'brief'].includes(searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'analysis';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [mobilePane, setMobilePane] = useState('review');
  const [activeRequirementId, setActiveRequirementId] = useState(null);

  const [reqSearch, setReqSearch] = useState('');
  const [reqFilter, setReqFilter] = useState('all');
  const [isAddReqOpen, setIsAddReqOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isReanalyzeOpen, setIsReanalyzeOpen] = useState(false);
  const [isReplyMatcherOpen, setIsReplyMatcherOpen] = useState(false);

  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionPriority, setNewQuestionPriority] = useState('high');

  const reviewScrollRef = useRef(null);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && ['analysis', 'questions', 'brief'].includes(paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId }, { replace: true });
    setMobilePane('review');
  };

  // Keyboard shortcuts: 1/2/3 tabs, n next conflict/open question, e export
  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === '1') handleTabChange('analysis');
      else if (e.key === '2') handleTabChange('questions');
      else if (e.key === '3') handleTabChange('brief');
      else if (e.key.toLowerCase() === 'e') navigate(ROUTES.PROJECT_EXPORT(project.id));
      else if (e.key.toLowerCase() === 'n') {
        const flagged = (project.requirements || []).filter(
          (r) => r.status === 'conflicting' || r.status === 'unclear'
        );
        if (flagged.length > 0) {
          const currIdx = flagged.findIndex((r) => r.id === activeRequirementId);
          const nextItem = flagged[(currIdx + 1) % flagged.length];
          handleSelectHighlight(nextItem.id);
        } else {
          handleTabChange('questions');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleSelectHighlight = (reqId) => {
    const switchingTabs = activeTab !== 'analysis';
    setActiveRequirementId(reqId);
    if (switchingTabs) {
      setActiveTab('analysis');
      setSearchParams({ tab: 'analysis' }, { replace: true });
    }
    setMobilePane('review');

    const scrollToCard = () => {
      const el = reviewScrollRef.current?.querySelector(`[data-card-id="${reqId}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    if (switchingTabs) {
      setTimeout(scrollToCard, 240);
    } else {
      requestAnimationFrame(scrollToCard);
    }
  };

  const filteredRequirements = useMemo(() => {
    if (!project) return [];
    const q = reqSearch.trim().toLowerCase();
    return (project.requirements || []).filter((r) => {
      if (reqFilter !== 'all' && r.status !== reqFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        (r.quote || '').toLowerCase().includes(q) ||
        (r.conflictQuote || '').toLowerCase().includes(q) ||
        (r.rationale || '').toLowerCase().includes(q)
      );
    });
  }, [project, reqSearch, reqFilter]);

  const sortedQuestions = useMemo(() => {
    if (!project) return [];
    return [...(project.questions || [])].sort(
      (a, b) => (PRIORITY_LEVELS[a.priority]?.rank || 9) - (PRIORITY_LEVELS[b.priority]?.rank || 9)
    );
  }, [project]);

  const openQuestionList = useMemo(
    () => sortedQuestions.filter((q) => !q.answer?.trim()),
    [sortedQuestions]
  );

  if (isLoading) {
    return (
      <WorkspaceLayout fullWidth>
        <div className="max-w-6xl w-full mx-auto px-4 py-12 space-y-4">
          <div className="h-8 w-64 bg-ink-200 rounded animate-pulse" />
          <div className="h-96 w-full bg-white border border-ink-200 rounded-xl animate-pulse" />
        </div>
      </WorkspaceLayout>
    );
  }

  if (!project) {
    return (
      <WorkspaceLayout>
        <div className="max-w-2xl w-full mx-auto px-4 py-16">
          <EmptyState
            icon={FileCheck2}
            title="Project brief not found"
            description="This brief may have been deleted or the link is no longer valid."
            action={
              <Link to={ROUTES.DASHBOARD}>
                <Button variant="primary" icon={ArrowLeft}>
                  Back to Saved Briefs
                </Button>
              </Link>
            }
          />
        </div>
      </WorkspaceLayout>
    );
  }

  const pushSnapshot = (label) => {
    const snap = createRevisionSnapshot(project, label);
    const nextRevisions = [snap, ...(project.revisions || [])].slice(0, 20);
    return nextRevisions;
  };

  const handleSaveSnapshot = (label = 'Manual snapshot') => {
    const snap = createRevisionSnapshot(project, label);
    const nextRevisions = [snap, ...(project.revisions || [])].slice(0, 20);
    updateProject(project.id, { revisions: nextRevisions });
    showToast({ message: 'Revision snapshot saved', type: 'success', duration: 2200 });
    return snap;
  };

  const handleRestoreSnapshot = (snapshot) => {
    if (!snapshot?.brief) return;
    const safetySnap = createRevisionSnapshot(project, 'Before restoring snapshot');
    const nextRevisions = [safetySnap, ...(project.revisions || [])].slice(0, 20);
    updateProject(project.id, {
      brief: { ...snapshot.brief },
      revisions: nextRevisions,
    });
    showToast({
      message: `Restored brief sections from "${snapshot.label}" (backup saved)`,
      type: 'success',
    });
  };

  const handleJumpToFlag = (target) => {
    if (!target) return;
    if (target.type === 'filter') {
      setReqFilter(target.filter);
      setReqSearch('');
    } else if (target.type === 'tab') {
      handleTabChange(target.tab);
    }
  };

  const handleAskQuestion = (req) => {
    const existing = (project.questions || []).find((q) => q.linkedRequirementId === req.id);
    if (existing) {
      handleTabChange('questions');
      showToast({ message: 'Opened linked clarification question', type: 'info', duration: 2000 });
      return;
    }
    const promptText =
      req.status === 'conflicting'
        ? `Could you clarify how to resolve: ${req.title}?`
        : req.status === 'missing'
        ? `Could you confirm the details for: ${req.title}?`
        : `Could you clarify what you mean by "${req.quote || req.title}"?`;
    const added = {
      id: `q_${Math.random().toString(36).slice(2, 9)}`,
      linkedRequirementId: req.id,
      priority: req.status === 'conflicting' ? 'high' : 'medium',
      question: promptText,
      reason: `Added from review finding: ${req.title}.`,
      answer: '',
      includeInMessage: true,
    };
    updateProject(project.id, { questions: [added, ...(project.questions || [])] });
    handleTabChange('questions');
    showToast({ message: 'Added question to client follow-up draft', type: 'success' });
  };

  const handleToggleAllIncluded = (checked) => {
    const nextQuestions = (project.questions || []).map((q) =>
      q.answer?.trim() ? q : { ...q, includeInMessage: checked }
    );
    updateProject(project.id, { questions: nextQuestions });
  };

  const handleUpdateRequirement = (reqId, patch) => {
    const previous = project.requirements.find((r) => r.id === reqId);
    const nextReqs = project.requirements.map((r) => (r.id === reqId ? { ...r, ...patch } : r));
    updateProject(project.id, { requirements: nextReqs });

    const labelChanged =
      previous &&
      ((patch.status && patch.status !== previous.status) ||
        (patch.category && patch.category !== previous.category));
    const trainingText = (patch.quote ?? previous?.quote ?? previous?.title ?? '').trim();

    if (labelChanged && trainingText.length >= 6) {
      analysisService
        .submitMlFeedback({
          text: trainingText.slice(0, 480),
          status: patch.status || previous.status,
          category: patch.category || previous.category,
        })
        .catch(() => {
          // Non-blocking feedback learning
        });
      showToast({
        message: 'Requirement updated · classifier learned from your correction',
        type: 'success',
        duration: 2400,
      });
      return;
    }

    showToast({ message: 'Requirement updated', type: 'success', duration: 2000 });
  };

  const handleDeleteRequirement = (reqId) => {
    const nextReqs = project.requirements.filter((r) => r.id !== reqId);
    updateProject(project.id, { requirements: nextReqs });
    if (activeRequirementId === reqId) setActiveRequirementId(null);
    showToast({ message: 'Requirement removed', type: 'info', duration: 2000 });
  };

  const handleAddRequirement = (newItem) => {
    updateProject(project.id, { requirements: [newItem, ...project.requirements] });
    showToast({ message: 'Requirement added to review', type: 'success' });
  };

  const handleUpdateQuestion = (qId, patch) => {
    const nextQuestions = project.questions.map((q) => (q.id === qId ? { ...q, ...patch } : q));
    updateProject(project.id, { questions: nextQuestions });
  };

  const handleDeleteQuestion = (qId) => {
    const nextQuestions = project.questions.filter((q) => q.id !== qId);
    updateProject(project.id, { questions: nextQuestions });
    showToast({ message: 'Question removed', type: 'info', duration: 2000 });
  };

  const handleAddQuestion = (e) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;
    const added = {
      id: `q_${Math.random().toString(36).slice(2, 9)}`,
      linkedRequirementId: null,
      priority: newQuestionPriority,
      question: newQuestionText.trim(),
      reason: 'Added manually during review.',
      answer: '',
      includeInMessage: true,
    };
    updateProject(project.id, { questions: [...project.questions, added] });
    setNewQuestionText('');
    showToast({ message: 'Custom question added', type: 'success', duration: 2000 });
  };

  const applyAnswerBatch = (pairs, snapshotLabel = null) => {
    let nextQuestions = [...(project.questions || [])];
    let nextReqs = [...(project.requirements || [])];
    let nextBrief = { ...(project.brief || {}) };
    let nextChecklist = [...(project.checklist || [])];

    for (const { questionId, answer } of pairs) {
      const question = nextQuestions.find((q) => q.id === questionId);
      if (!question || !answer?.trim()) continue;
      const answerText = answer.trim();
      const prevAnswer = question.answer?.trim() || '';

      nextQuestions = nextQuestions.map((q) =>
        q.id === question.id ? { ...q, answer: answerText } : q
      );

      if (question.linkedRequirementId) {
        const target = nextReqs.find((r) => r.id === question.linkedRequirementId);
        if (target) {
          nextReqs = nextReqs.map((r) =>
            r.id === target.id
              ? {
                  ...r,
                  status: 'confirmed',
                  conflictQuote: null,
                  rationale: `Client confirmed: ${answerText}`,
                }
              : r
          );

          if (target.briefField) {
            const existing = nextBrief[target.briefField]?.trim() || '';
            const isTbc = !existing || existing.toLowerCase() === 'to be confirmed';
            if (isTbc) {
              nextBrief[target.briefField] = answerText;
            } else if (prevAnswer && existing === prevAnswer) {
              nextBrief[target.briefField] = answerText;
            } else if (prevAnswer && existing.includes(`Confirmed update: ${prevAnswer}`)) {
              nextBrief[target.briefField] = existing.replace(
                `Confirmed update: ${prevAnswer}`,
                `Confirmed update: ${answerText}`
              );
            } else if (!existing.includes(answerText)) {
              nextBrief[target.briefField] = `${existing}\nConfirmed update: ${answerText}`;
            }
          }

          nextChecklist = nextChecklist.map((item) =>
            item.linkedRequirementId === target.id ? { ...item, confirmed: true } : item
          );
        }
      }
    }

    const remainingOpen = nextQuestions.filter((q) => !q.answer?.trim()).length;
    updateProject(project.id, {
      questions: nextQuestions,
      requirements: nextReqs,
      brief: nextBrief,
      checklist: nextChecklist,
      status: remainingOpen === 0 ? 'ready' : project.status,
      ...(snapshotLabel ? { revisions: pushSnapshot(snapshotLabel) } : {}),
    });
  };

  const handleResolveAnswer = (question, answerText) => {
    applyAnswerBatch([{ questionId: question.id, answer: answerText }]);
    showToast({
      message: 'Answer applied and linked requirement marked Confirmed',
      type: 'success',
    });
  };

  const handleApplyReplyMatches = (matches) => {
    applyAnswerBatch(
      matches.map((m) => ({ questionId: m.questionId, answer: m.answer })),
      `Before applying ${matches.length} client reply ${matches.length === 1 ? 'answer' : 'answers'}`
    );
    showToast({
      message: `Applied ${matches.length} matched client ${matches.length === 1 ? 'answer' : 'answers'} to brief`,
      type: 'success',
    });
  };

  const handleReanalyzeComplete = (fresh, { preserveEdits }) => {
    const nextRevisions = pushSnapshot(
      `Before re-analysis (${getAnalysisSourceLabel(project.analysisSource)})`
    );

    const nextBrief = { ...fresh.brief };
    if (preserveEdits && project.brief) {
      for (const key of Object.keys(nextBrief)) {
        const oldVal = (project.brief[key] || '').trim();
        if (oldVal && oldVal.toLowerCase() !== 'to be confirmed') {
          nextBrief[key] = oldVal;
        }
      }
    }

    const preservedAnswers = preserveEdits
      ? (project.questions || []).filter((q) => q.answer?.trim())
      : [];

    const mergedQuestions = [...fresh.questions];
    for (const answered of preservedAnswers) {
      const exists = mergedQuestions.some(
        (fq) => fq.question.toLowerCase() === answered.question.toLowerCase()
      );
      if (!exists) mergedQuestions.push(answered);
    }

    updateProject(project.id, {
      requirements: fresh.requirements,
      questions: mergedQuestions,
      brief: nextBrief,
      checklist: fresh.checklist,
      templateId: fresh.templateId,
      analysisSource: fresh.analysisSource,
      revisions: nextRevisions,
    });

    const sourceLabel = fresh.analysisSource === 'smart-ai' ? 'Smart AI' : 'Built-in Engine';
    showToast({
      message: fresh.usedFallback && fresh.fallbackNote
        ? `${fresh.fallbackNote} (snapshot saved)`
        : `Re-analyzed with ${sourceLabel} (snapshot saved)`,
      type: fresh.usedFallback ? 'info' : 'success',
    });
  };

  const handleBriefChange = (fieldKey, value) => {
    updateProject(project.id, {
      brief: {
        ...project.brief,
        [fieldKey]: value,
      },
    });
  };

  const handleToggleChecklist = (itemId) => {
    const nextChecklist = project.checklist.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    updateProject(project.id, { checklist: nextChecklist });
  };

  const handleAddChecklist = (item) => {
    updateProject(project.id, { checklist: [...project.checklist, item] });
  };

  const handleDeleteChecklist = (itemId) => {
    updateProject(project.id, {
      checklist: project.checklist.filter((item) => item.id !== itemId),
    });
  };

  const tabs = [
    { id: 'analysis', label: 'Analysis', icon: FileCheck2, count: summary.total },
    { id: 'questions', label: 'Questions', icon: HelpCircle, count: openQuestions },
    { id: 'brief', label: 'Brief & Checklist', icon: ListChecks, count: checklistTotal },
  ];

  return (
    <WorkspaceLayout fullWidth>
      {/* Workspace Header Bar */}
      <div className="bg-white border-b border-ink-200 px-4 sm:px-6 py-3">
        <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <Link
              to={ROUTES.DASHBOARD}
              className="p-1.5 rounded-lg text-ink-500 hover:text-ink-900 hover:bg-ink-100 shrink-0 mt-0.5 sm:mt-0"
              aria-label="Back to saved briefs"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={project.title}
                  onChange={(e) => updateProject(project.id, { title: e.target.value })}
                  aria-label="Project title"
                  className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink-900 bg-transparent border border-transparent hover:border-ink-200 focus:border-brand-700 focus:bg-white rounded px-1.5 -ml-1.5 max-w-full truncate"
                />
                <select
                  value={project.status}
                  onChange={(e) => updateProject(project.id, { status: e.target.value })}
                  aria-label="Brief status"
                  className="text-xs font-semibold px-2.5 py-1 rounded-md border border-ink-200 bg-ink-50 text-ink-700 cursor-pointer"
                >
                  <option value="draft">Draft</option>
                  <option value="awaiting_client">Awaiting Client</option>
                  <option value="ready">Ready for Sign-off</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-ink-500 mt-0.5 tabular-nums">
                <input
                  type="text"
                  value={project.clientName || ''}
                  onChange={(e) => updateProject(project.id, { clientName: e.target.value })}
                  placeholder="Add client name..."
                  aria-label="Client name"
                  className="bg-transparent border-b border-transparent hover:border-ink-300 focus:border-brand-700 text-ink-700 placeholder:text-ink-400 text-xs w-36"
                />
                <span className="hidden sm:inline text-ink-300">|</span>
                <span className="flex items-center gap-2">
                  <span>Clarity: {readiness}%</span>
                  <span className="w-20 inline-block">
                    <ProgressBar
                      value={readiness}
                      height="h-1.5"
                      tone={readiness >= 75 ? 'emerald' : readiness >= 40 ? 'amber' : 'rose'}
                    />
                  </span>
                </span>
                <span className="hidden sm:inline text-ink-300">|</span>
                <span className="text-[11px] font-medium text-ink-600">
                  {getAnalysisSourceLabel(project.analysisSource)}
                  {project.templateId && project.templateId !== 'general'
                    ? ` · ${getTemplateLabel(project.templateId)}`
                    : ''}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={History}
              onClick={() => setIsHistoryOpen(true)}
            >
              History{(project.revisions || []).length > 0 ? ` (${project.revisions.length})` : ''}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              onClick={() => setIsReanalyzeOpen(true)}
            >
              Re-analyze
            </Button>
            <CopyButton
              text={formatBriefAsPlainText(project)}
              label="Copy Brief"
              copiedLabel="Brief Copied"
              toastMessage="Formatted brief copied to clipboard"
              size="sm"
              id="header-copy-brief"
            />
            <Link to={ROUTES.PROJECT_EXPORT(project.id)}>
              <Button variant="primary" size="sm" icon={Download}>
                Export Brief
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Pane Toggle */}
      <div className="lg:hidden bg-white border-b border-ink-200 px-4 py-2">
        <div className="grid grid-cols-2 p-1 rounded-lg bg-ink-100 border border-ink-200 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMobilePane('source')}
            className={`py-1.5 rounded-md transition-colors ${
              mobilePane === 'source' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-600'
            }`}
          >
            Original Request
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('review')}
            className={`py-1.5 rounded-md transition-colors ${
              mobilePane === 'review' ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-600'
            }`}
          >
            Review Panel
          </button>
        </div>
      </div>

      {/* Split-Screen Workspace */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:h-[calc(100vh-8.5rem)]">
        {/* Left: Original Source Pane */}
        <section
          className={`lg:col-span-5 h-[65vh] lg:h-full min-h-0 ${
            mobilePane === 'source' ? 'block' : 'hidden lg:block'
          }`}
          aria-label="Original client request"
        >
          <HighlightedSourcePane
            sourceText={project.sourceText}
            inputType={project.inputType}
            fileName={project.fileName}
            requirements={project.requirements}
            activeRequirementId={activeRequirementId}
            onSelectRequirement={handleSelectHighlight}
          />
        </section>

        {/* Right: Review / Questions / Brief */}
        <section
          className={`lg:col-span-7 flex flex-col bg-white border border-ink-200 rounded-xl overflow-hidden h-full min-h-[60vh] lg:min-h-0 ${
            mobilePane === 'review' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="px-4 pt-2 bg-white flex items-center justify-between gap-2">
            <WorkspaceTabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} />
            <span className="hidden xl:inline text-[10px] font-mono text-ink-400 shrink-0 pr-1">
              Keys: 1/2/3 tabs · N next · E export
            </span>
          </div>

          <div
            ref={reviewScrollRef}
            className="flex-1 overflow-y-auto subtle-scrollbar p-4 sm:p-5 bg-ink-50/40"
          >
            <AnimatePresence mode="wait" initial={false}>
              {activeTab === 'analysis' && (
                <motion.div
                  key="tab-analysis"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EASE_EDITORIAL }}
                  className="space-y-4"
                >
                  <RiskBreakdownCard project={project} onJumpToFlag={handleJumpToFlag} />

                  <SearchFilterBar
                    searchValue={reqSearch}
                    onSearchChange={setReqSearch}
                    placeholder="Filter extracted points or quotes..."
                    activeFilter={reqFilter}
                    onFilterChange={setReqFilter}
                    filters={[
                      { value: 'all', label: 'All', count: summary.total },
                      { value: 'confirmed', label: 'Confirmed', count: summary.confirmed },
                      { value: 'unclear', label: 'Unclear', count: summary.unclear },
                      { value: 'conflicting', label: 'Conflicting', count: summary.conflicting },
                      { value: 'missing', label: 'Missing', count: summary.missing },
                    ]}
                    rightSlot={
                      <Button
                        variant="secondary"
                        size="xs"
                        icon={Plus}
                        onClick={() => setIsAddReqOpen(true)}
                      >
                        Add item
                      </Button>
                    }
                  />

                  {filteredRequirements.length === 0 ? (
                    <EmptyState
                      icon={CheckSquare}
                      title="No items match this filter"
                      description="Try clearing your search or add a new requirement manually."
                    />
                  ) : (
                    <div className="space-y-3">
                      {filteredRequirements.map((req) => (
                        <RequirementCard
                          key={req.id}
                          requirement={req}
                          isActive={activeRequirementId === req.id}
                          onSelect={(id) => {
                            setActiveRequirementId(id);
                            setMobilePane('source');
                          }}
                          onUpdate={handleUpdateRequirement}
                          onDelete={handleDeleteRequirement}
                          onAskQuestion={handleAskQuestion}
                        />
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'questions' && (
                <motion.div
                  key="tab-questions"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EASE_EDITORIAL }}
                  className="space-y-5"
                >
                  <ClientMessageComposer
                    questions={sortedQuestions}
                    projectTitle={project.title}
                    project={project}
                    onToggleAllIncluded={handleToggleAllIncluded}
                  />

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-ink-900">
                        Prioritised Questions ({openQuestions} open)
                      </h3>
                      <Button
                        variant="secondary"
                        size="xs"
                        icon={MessageSquarePlus}
                        disabled={openQuestionList.length === 0}
                        onClick={() => setIsReplyMatcherOpen(true)}
                      >
                        Paste Client Reply
                      </Button>
                    </div>

                    {sortedQuestions.length === 0 ? (
                      <EmptyState
                        icon={HelpCircle}
                        title="No clarification questions yet"
                        description="Add custom questions below for anything you want the client to confirm."
                      />
                    ) : (
                      sortedQuestions.map((q, idx) => (
                        <QuestionCard
                          key={q.id}
                          question={q}
                          index={idx}
                          onUpdate={handleUpdateQuestion}
                          onDelete={handleDeleteQuestion}
                          onResolveAnswer={handleResolveAnswer}
                        />
                      ))
                    )}
                  </div>

                  {/* Add Custom Question */}
                  <form
                    onSubmit={handleAddQuestion}
                    className="bg-white border border-ink-200 rounded-xl p-4 space-y-2.5"
                  >
                    <p className="text-xs font-semibold text-ink-700">Add a custom question</p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newQuestionText}
                        onChange={(e) => setNewQuestionText(e.target.value)}
                        placeholder="Ask the client something specific..."
                        className="flex-1 px-3 py-1.5 text-sm border border-ink-200 rounded-lg focus:border-brand-700"
                      />
                      <select
                        value={newQuestionPriority}
                        onChange={(e) => setNewQuestionPriority(e.target.value)}
                        aria-label="Question priority"
                        className="px-2.5 py-1.5 text-xs font-medium border border-ink-200 rounded-lg bg-white text-ink-700"
                      >
                        <option value="high">High priority</option>
                        <option value="medium">Medium priority</option>
                        <option value="low">Low priority</option>
                      </select>
                      <Button type="submit" variant="primary" size="sm" icon={Plus}>
                        Add
                      </Button>
                    </div>
                  </form>
                </motion.div>
              )}

              {activeTab === 'brief' && (
                <motion.div
                  key="tab-brief"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EASE_EDITORIAL }}
                  className="space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-ink-900">Editable Draft Brief</h3>
                      <p className="text-xs text-ink-500">Changes save automatically in your browser.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <CopyButton
                        text={formatBriefAsMarkdown(project)}
                        label="Copy Markdown"
                        copiedLabel="Copied MD"
                        size="xs"
                        id="copy-md"
                        toastMessage="Markdown brief copied"
                      />
                      <CopyButton
                        text={formatBriefAsPlainText(project)}
                        label="Copy Text"
                        copiedLabel="Copied Text"
                        size="xs"
                        id="copy-txt"
                        toastMessage="Plain text brief copied"
                      />
                    </div>
                  </div>

                  <EditableBriefSection brief={project.brief} onChange={handleBriefChange} />

                  <DeliverablesChecklist
                    checklist={project.checklist || []}
                    onToggle={handleToggleChecklist}
                    onAdd={handleAddChecklist}
                    onDelete={handleDeleteChecklist}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </div>

      <AddRequirementModal
        isOpen={isAddReqOpen}
        onClose={() => setIsAddReqOpen(false)}
        onAdd={handleAddRequirement}
      />
      <RevisionHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        project={project}
        onSaveSnapshot={handleSaveSnapshot}
        onRestoreSnapshot={handleRestoreSnapshot}
      />
      <ReanalyzeModal
        isOpen={isReanalyzeOpen}
        onClose={() => setIsReanalyzeOpen(false)}
        project={project}
        onComplete={handleReanalyzeComplete}
      />
      <ReplyMatcherModal
        isOpen={isReplyMatcherOpen}
        onClose={() => setIsReplyMatcherOpen(false)}
        openQuestions={openQuestionList}
        onApplyMatches={handleApplyReplyMatches}
      />
    </WorkspaceLayout>
  );
}
