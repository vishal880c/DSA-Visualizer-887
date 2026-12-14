import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  Flame,
  HelpCircle,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
  Bookmark,
  Layers,
  GraduationCap,
} from 'lucide-react';
import type { CodeLanguage, DSAModuleId, PlacementTopicId } from '../../dsa/types';
import { getMcqsByTopic, getMockTestQuestions, type McqQuestion } from '../../data/mcqBank';
import {
  CODING_CHALLENGES,
  COMPANY_QUESTIONS,
  PLACEMENT_TOPICS,
  TOPIC_NOTES,
  getDailyChallenge,
  type CodingChallenge,
} from '../../data/placementData';
import { CS_FUNDAMENTALS, type CsSubjectId } from '../../data/csFundamentalsBank';
import { runJavaSubset } from '../../playground/javaRunner';
import { useProgress } from '../../contexts/ProgressContext';

interface PlacementPrepViewProps {
  defaultLanguage: CodeLanguage;
  onNavigateModule: (moduleId: DSAModuleId) => void;
  onInspect?: (action: string, details: string) => void;
}

type PrepTab = 'mcqs' | 'challenges' | 'mock-test' | 'companies' | 'notes' | 'cs-core' | 'bookmarks';

interface TestRunOutcome {
  label: string;
  passed: boolean;
  expected: string;
  actual: string;
  error?: string;
}

const MCQS_PER_PAGE = 10;

export const PlacementPrepView: React.FC<PlacementPrepViewProps> = ({
  defaultLanguage,
  onNavigateModule,
  onInspect,
}) => {
  const {
    progress,
    recordMcqAttempt,
    recordChallengeSolved,
    recordMockTestCompleted,
    toggleBookmark,
  } = useProgress();
  const [activeTab, setActiveTab] = useState<PrepTab>('mcqs');
  const [selectedCsSubject, setSelectedCsSubject] = useState<CsSubjectId>('java');
  const [csAnswers, setCsAnswers] = useState<Record<string, number>>({});
  const [revIdx, setRevIdx] = useState(0);
  const [revReveal, setRevReveal] = useState(false);

  /* ---------- 100-MCQ Bank State ---------- */
  const [selectedMcqTopic, setSelectedMcqTopic] = useState<PlacementTopicId>('arrays');
  const [mcqDifficulty, setMcqDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [mcqPage, setMcqPage] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});

  const topicMcqs = useMemo(() => {
    const all = getMcqsByTopic(selectedMcqTopic);
    if (mcqDifficulty === 'All') return all;
    return all.filter((q) => q.difficulty === mcqDifficulty);
  }, [selectedMcqTopic, mcqDifficulty]);

  const totalMcqPages = Math.max(1, Math.ceil(topicMcqs.length / MCQS_PER_PAGE));
  const pagedMcqs = useMemo(
    () => topicMcqs.slice(mcqPage * MCQS_PER_PAGE, (mcqPage + 1) * MCQS_PER_PAGE),
    [topicMcqs, mcqPage],
  );

  const handleSelectMcqOption = (q: McqQuestion, optIdx: number) => {
    if (mcqAnswers[q.id] !== undefined) return;
    setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
    const isCorrect = optIdx === q.correctIndex;
    recordMcqAttempt(q.topicId, isCorrect, `${q.topicId.toUpperCase()} MCQ #${q.id.split('-q')[1]}`);
    onInspect?.('MCQ Attempt', `${q.id} (${isCorrect ? 'correct' : 'incorrect'})`);
  };

  /* ---------- Coding Challenges & Daily Challenge State ---------- */
  const dailyChallenge = useMemo(() => getDailyChallenge(), []);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const isDailyDone = progress.dailyCompletedDates.includes(todayIso);

  const [challengeDiffFilter, setChallengeDiffFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(dailyChallenge.id);
  const [challengeLang, setChallengeLang] = useState<CodeLanguage>(defaultLanguage);
  const [challengeCode, setChallengeCode] = useState<string>(
    defaultLanguage === 'python' ? dailyChallenge.starterPython : dailyChallenge.starterJava,
  );
  const [showSolution, setShowSolution] = useState(false);
  const [runningTests, setRunningTests] = useState(false);
  const [testResults, setTestResults] = useState<TestRunOutcome[] | null>(null);

  const filteredChallenges = useMemo(
    () =>
      challengeDiffFilter === 'All'
        ? CODING_CHALLENGES
        : CODING_CHALLENGES.filter((c) => c.difficulty === challengeDiffFilter),
    [challengeDiffFilter],
  );

  const activeChallenge: CodingChallenge = useMemo(
    () => CODING_CHALLENGES.find((c) => c.id === selectedChallengeId) ?? CODING_CHALLENGES[0],
    [selectedChallengeId],
  );

  const openChallenge = (challenge: CodingChallenge, lang = challengeLang) => {
    setSelectedChallengeId(challenge.id);
    setChallengeLang(lang);
    setChallengeCode(lang === 'python' ? challenge.starterPython : challenge.starterJava);
    setShowSolution(false);
    setTestResults(null);
    setActiveTab('challenges');
  };

  const handleSwitchChallengeLang = (lang: CodeLanguage) => {
    setChallengeLang(lang);
    setChallengeCode(lang === 'python' ? activeChallenge.starterPython : activeChallenge.starterJava);
    setTestResults(null);
  };

  const runChallengeTests = async () => {
    setRunningTests(true);
    setTestResults(null);
    const outcomes: TestRunOutcome[] = [];

    for (const tc of activeChallenge.testCases) {
      if (challengeLang === 'java') {
        const res = runJavaSubset(challengeCode, tc.stdin);
        const actual = res.stdout.trim();
        const expected = tc.expectedOutput.trim();
        outcomes.push({
          label: tc.label,
          passed: res.ok && actual === expected,
          expected,
          actual: actual || '(empty output)',
          error: res.ok ? undefined : res.stderr,
        });
      } else {
        try {
          const resp = await fetch('/api/playground/run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ language: 'python', code: challengeCode, stdin: tc.stdin }),
          });
          const data = (await resp.json()) as {
            ok: boolean;
            stdout?: string;
            stderr?: string;
            error?: string;
          };
          const actual = (data.stdout ?? '').trim();
          const expected = tc.expectedOutput.trim();
          outcomes.push({
            label: tc.label,
            passed: Boolean(data.ok && actual === expected),
            expected,
            actual: actual || '(empty output)',
            error: data.ok ? undefined : data.stderr || data.error || 'Execution error',
          });
        } catch (err) {
          outcomes.push({
            label: tc.label,
            passed: false,
            expected: tc.expectedOutput.trim(),
            actual: '(network error)',
            error: err instanceof Error ? err.message : 'Failed to contact Python runner.',
          });
        }
      }
    }

    setTestResults(outcomes);
    setRunningTests(false);

    const allPassed = outcomes.length > 0 && outcomes.every((o) => o.passed);
    if (allPassed) {
      const isDaily = activeChallenge.id === dailyChallenge.id;
      recordChallengeSolved(
        activeChallenge.id,
        activeChallenge.topicId,
        activeChallenge.difficulty,
        activeChallenge.title,
        isDaily,
      );
      onInspect?.('Challenge Solved', `${activeChallenge.title} (${challengeLang})`);
    }
  };

  /* ---------- Timed Mock Test State ---------- */
  const [mockActive, setMockActive] = useState(false);
  const [mockSubmitted, setMockSubmitted] = useState(false);
  const [mockQuestions, setMockQuestions] = useState<McqQuestion[]>([]);
  const [mockAnswers, setMockAnswers] = useState<Record<string, number>>({});
  const [mockCursor, setMockCursor] = useState(0);
  const [mockSecondsLeft, setMockSecondsLeft] = useState(900); // 15 min

  const startMockTest = () => {
    const qs = getMockTestQuestions(20);
    setMockQuestions(qs);
    setMockAnswers({});
    setMockCursor(0);
    setMockSecondsLeft(900);
    setMockSubmitted(false);
    setMockActive(true);
    onInspect?.('Mock Test Started', '20-question timed placement test');
  };

  const submitMockTest = () => {
    if (mockSubmitted || mockQuestions.length === 0) return;
    setMockSubmitted(true);
    setMockActive(false);

    let correctCount = 0;
    const breakdown: Partial<Record<PlacementTopicId, { attempted: number; correct: number }>> = {};
    for (const q of mockQuestions) {
      const prev = breakdown[q.topicId] ?? { attempted: 0, correct: 0 };
      const chosen = mockAnswers[q.id];
      const ok = chosen === q.correctIndex;
      if (ok) correctCount++;
      breakdown[q.topicId] = {
        attempted: prev.attempted + 1,
        correct: prev.correct + (ok ? 1 : 0),
      };
    }
    const pct = Math.round((correctCount / mockQuestions.length) * 100);
    recordMockTestCompleted(pct, correctCount, mockQuestions.length, breakdown);
    onInspect?.('Mock Test Submitted', `${correctCount}/${mockQuestions.length} (${pct}%)`);
  };

  useEffect(() => {
    if (!mockActive || mockSubmitted) return;
    const timer = window.setInterval(() => {
      setMockSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mockActive, mockSubmitted]);

  useEffect(() => {
    if (mockActive && !mockSubmitted && mockSecondsLeft === 0) {
      submitMockTest();
    }
  });

  /* ---------- Company Prep & Topic Notes ---------- */
  const [selectedCompany, setSelectedCompany] = useState(COMPANY_QUESTIONS[0].company);
  const [selectedNoteTopic, setSelectedNoteTopic] = useState<PlacementTopicId>('arrays');

  const activeCompanyTrack = useMemo(
    () => COMPANY_QUESTIONS.find((c) => c.company === selectedCompany) ?? COMPANY_QUESTIONS[0],
    [selectedCompany],
  );
  const activeNote = TOPIC_NOTES[selectedNoteTopic];
  const activeNoteMeta =
    PLACEMENT_TOPICS.find((t) => t.id === selectedNoteTopic) ?? PLACEMENT_TOPICS[0];
  const activeCsSubject =
    CS_FUNDAMENTALS.find((s) => s.id === selectedCsSubject) ?? CS_FUNDAMENTALS[0];

  const revisionCards = useMemo(() => {
    const cards: { id: string; category: string; title: string; answer: string }[] = [];
    for (const c of CODING_CHALLENGES) {
      if (progress.bookmarkedIds.includes(`challenge:${c.id}`)) {
        cards.push({
          id: `challenge:${c.id}`,
          category: `Bookmarked Challenge · ${c.difficulty}`,
          title: c.title,
          answer: `${c.solutionExplanation} (${c.timeComplexity} Time, ${c.spaceComplexity} Space)`,
        });
      }
    }
    for (const topic of PLACEMENT_TOPICS) {
      if (progress.bookmarkedIds.includes(`note:${topic.id}`)) {
        const note = TOPIC_NOTES[topic.id];
        cards.push({
          id: `note:${topic.id}`,
          category: 'Bookmarked DSA Note',
          title: topic.title,
          answer: `${note.summary} Key pattern: ${note.keyPatterns[0] ?? ''}`,
        });
      }
    }
    for (const subj of CS_FUNDAMENTALS) {
      if (progress.bookmarkedIds.includes(`cs:${subj.id}`)) {
        cards.push({
          id: `cs:${subj.id}`,
          category: 'Bookmarked CS Subject',
          title: subj.title,
          answer: subj.keyPoints.join(' '),
        });
      }
    }
    if (cards.length === 0) {
      for (const subj of CS_FUNDAMENTALS.slice(0, 4)) {
        for (const qa of subj.rapidFireQa) {
          cards.push({
            id: `rf-${subj.id}-${qa.q}`,
            category: `Rapid Fire · ${subj.title}`,
            title: qa.q,
            answer: qa.a,
          });
        }
      }
    }
    return cards;
  }, [progress.bookmarkedIds]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
      {/* Header & Daily Challenge Strip */}
      <div className="rounded-2xl border border-slate-200 dark:border-cyan-500/25 bg-white dark:bg-[#080e1f] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-600 dark:text-cyan-400">
            <Award className="w-4 h-4" />
            <span>Placement Preparation Suite · 1,000 Topic MCQs · Live Code Grader</span>
          </div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
            Crack Technical Interviews & Online Assessments
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Practice 100 curated + algorithmic MCQs per topic, run Java & Python solutions against test suites, and take timed placement mocks.
          </p>
        </div>

        {/* Daily Challenge Card */}
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/8 p-3.5 lg:w-80 shrink-0 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-amber-600 dark:text-amber-400">
              <Calendar className="w-3.5 h-3.5" />
              <span>Daily Challenge · {todayIso}</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
              {dailyChallenge.title}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {dailyChallenge.difficulty} · {isDailyDone ? 'Completed today' : 'Reward: Streak Boost'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openChallenge(dailyChallenge)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors cursor-pointer shrink-0"
          >
            {isDailyDone ? 'Review' : 'Solve'}
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'mcqs' as PrepTab, label: '100 MCQs / Topic', icon: HelpCircle },
          { id: 'challenges' as PrepTab, label: 'Coding Challenges', icon: Code2 },
          { id: 'mock-test' as PrepTab, label: 'Timed Mock Test', icon: Clock },
          { id: 'companies' as PrepTab, label: 'Company Prep', icon: Briefcase },
          { id: 'notes' as PrepTab, label: 'Topic Notes', icon: BookOpen },
          { id: 'cs-core' as PrepTab, label: 'CS Fundamentals', icon: GraduationCap },
          { id: 'bookmarks' as PrepTab, label: `Bookmarks & Revision (${progress.bookmarkedIds.length})`, icon: Layers },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: 100-MCQ BANK ==================== */}
      {activeTab === 'mcqs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Topic Selector */}
          <div className="lg:col-span-4 space-y-2">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
              Select Topic (100 Questions Each)
            </div>
            <div className="space-y-1.5">
              {PLACEMENT_TOPICS.map((t) => {
                const stat = progress.topicStats[t.id];
                const acc = stat.attempted > 0 ? Math.round((stat.correct / stat.attempted) * 100) : 0;
                const active = selectedMcqTopic === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedMcqTopic(t.id);
                      setMcqPage(0);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-cyan-500/12 border-cyan-500/50 text-slate-900 dark:text-white'
                        : 'bg-white dark:bg-[#080e1f] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-cyan-500/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{t.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        100 MCQs · {stat.attempted} answered{stat.attempted > 0 ? ` (${acc}% acc)` : ''}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0 opacity-60" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question Stream */}
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {PLACEMENT_TOPICS.find((t) => t.id === selectedMcqTopic)?.shortLabel} · {topicMcqs.length} Qs
                </span>
                <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => {
                        setMcqDifficulty(diff);
                        setMcqPage(0);
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                        mcqDifficulty === diff
                          ? 'bg-cyan-600 text-white'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pagination */}
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  disabled={mcqPage === 0}
                  onClick={() => setMcqPage((p) => Math.max(0, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                  aria-label="Previous MCQ page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  Page {mcqPage + 1} / {totalMcqPages}
                </span>
                <button
                  type="button"
                  disabled={mcqPage >= totalMcqPages - 1}
                  onClick={() => setMcqPage((p) => Math.min(totalMcqPages - 1, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                  aria-label="Next MCQ page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {pagedMcqs.map((q, idx) => {
                const chosen = mcqAnswers[q.id];
                const answered = chosen !== undefined;
                const numLabel = mcqPage * MCQS_PER_PAGE + idx + 1;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                        <span className="font-mono text-cyan-600 dark:text-cyan-400 mr-2">
                          Q{numLabel}.
                        </span>
                        {q.question}
                      </div>
                      <span
                        className={`text-[11px] font-mono font-semibold shrink-0 ${
                          q.difficulty === 'Easy'
                            ? 'text-emerald-500'
                            : q.difficulty === 'Medium'
                              ? 'text-amber-500'
                              : 'text-rose-500'
                        }`}
                      >
                        {q.difficulty}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const isChosen = chosen === oIdx;
                        const isCorrect = q.correctIndex === oIdx;
                        let style =
                          'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-cyan-500/40';
                        if (answered) {
                          if (isCorrect) {
                            style =
                              'border-emerald-500/60 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
                          } else if (isChosen) {
                            style =
                              'border-rose-500/60 bg-rose-500/12 text-rose-700 dark:text-rose-300';
                          }
                        }
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={answered}
                            onClick={() => handleSelectMcqOption(q, oIdx)}
                            className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${style}`}
                          >
                            <span>
                              <strong className="font-mono mr-1.5">
                                {String.fromCharCode(65 + oIdx)}.
                              </strong>
                              {opt}
                            </span>
                            {answered && isCorrect && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            )}
                            {answered && isChosen && !isCorrect && (
                              <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {answered && (
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-semibold text-cyan-600 dark:text-cyan-400">
                          Explanation:{' '}
                        </span>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: CODING CHALLENGES ==================== */}
      {activeTab === 'challenges' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Problem List */}
          <div className="xl:col-span-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Coding Challenges ({filteredChallenges.length})
              </span>
              <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {(['All', 'Easy', 'Medium', 'Hard'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setChallengeDiffFilter(d)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                      challengeDiffFilter === d
                        ? 'bg-cyan-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
              {filteredChallenges.map((c) => {
                const solved = progress.solvedChallengeIds.includes(c.id);
                const selected = c.id === activeChallenge.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openChallenge(c)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                      selected
                        ? 'bg-cyan-500/12 border-cyan-500/50'
                        : 'bg-white dark:bg-[#080e1f] border-slate-200 dark:border-slate-800 hover:border-cyan-500/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {c.title}
                      </span>
                      {solved && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span
                        className={`font-mono font-semibold ${
                          c.difficulty === 'Easy'
                            ? 'text-emerald-500'
                            : c.difficulty === 'Medium'
                              ? 'text-amber-500'
                              : 'text-rose-500'
                        }`}
                      >
                        {c.difficulty}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 truncate max-w-[170px]">
                        {c.companies.slice(0, 3).join(' · ')}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Problem Statement + Test Runner */}
          <div className="xl:col-span-8 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span
                      className={`font-semibold ${
                        activeChallenge.difficulty === 'Easy'
                          ? 'text-emerald-500'
                          : activeChallenge.difficulty === 'Medium'
                            ? 'text-amber-500'
                            : 'text-rose-500'
                      }`}
                    >
                      {activeChallenge.difficulty}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Asked at: {activeChallenge.companies.join(', ')}
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mt-1">
                    {activeChallenge.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleBookmark(`challenge:${activeChallenge.id}`)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      progress.bookmarkedIds.includes(`challenge:${activeChallenge.id}`)
                        ? 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>
                      {progress.bookmarkedIds.includes(`challenge:${activeChallenge.id}`)
                        ? 'Bookmarked'
                        : 'Bookmark'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSolution((s) => !s)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-purple-500/40 bg-purple-500/10 text-purple-600 dark:text-purple-300 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{showSolution ? 'Hide Explanation' : 'Solution & Complexity'}</span>
                  </button>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeChallenge.statement}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="font-semibold text-slate-700 dark:text-slate-200">Input / Output</div>
                  <pre className="font-mono text-[11px] text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                    {activeChallenge.inputFormat}
                    {'\n'}Output: {activeChallenge.outputFormat}
                  </pre>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="font-semibold text-slate-700 dark:text-slate-200">Sample Case</div>
                  <pre className="font-mono text-[11px] text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                    In: {activeChallenge.examples[0]?.input}
                    {'\n'}Out: {activeChallenge.examples[0]?.output}
                  </pre>
                </div>
              </div>

              {showSolution && (
                <div className="p-3.5 rounded-xl border border-purple-500/35 bg-purple-500/8 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-purple-600 dark:text-purple-300">
                      Optimal Approach ({activeChallenge.timeComplexity} Time · {activeChallenge.spaceComplexity} Space)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setChallengeCode(
                          challengeLang === 'python'
                            ? activeChallenge.solutionPython
                            : activeChallenge.solutionJava,
                        )
                      }
                      className="px-2.5 py-1 rounded-md bg-purple-600 text-white font-semibold cursor-pointer"
                    >
                      Load Reference Solution
                    </button>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {activeChallenge.solutionExplanation}
                  </p>
                </div>
              )}

              {/* Editor Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  {(['python', 'java'] as CodeLanguage[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => handleSwitchChallengeLang(lang)}
                      className={`px-3 py-1 rounded-md text-xs font-mono font-semibold cursor-pointer ${
                        challengeLang === lang
                          ? 'bg-cyan-600 text-white'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {lang === 'python' ? 'Python 3' : 'Java'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setChallengeCode(
                        challengeLang === 'python'
                          ? activeChallenge.starterPython
                          : activeChallenge.starterJava,
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={runChallengeTests}
                    disabled={runningTests}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-white disabled:opacity-60 cursor-pointer"
                  >
                    {runningTests ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>Run & Grade Test Cases</span>
                  </button>
                </div>
              </div>

              <textarea
                value={challengeCode}
                onChange={(e) => setChallengeCode(e.target.value)}
                spellCheck={false}
                rows={13}
                aria-label="Challenge code editor"
                className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#050814] text-slate-100 font-mono text-xs leading-relaxed focus:outline-none focus:border-cyan-500"
              />

              {/* Test Case Results */}
              {testResults && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>
                      Test Results:{' '}
                      {testResults.filter((t) => t.passed).length} / {testResults.length} Passed
                    </span>
                    {testResults.every((t) => t.passed) && (
                      <span className="text-emerald-500 inline-flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5" /> All test cases passed — Solution Recorded!
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {testResults.map((res, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl border text-xs space-y-1 ${
                          res.passed
                            ? 'border-emerald-500/40 bg-emerald-500/8'
                            : 'border-rose-500/40 bg-rose-500/8'
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span className="truncate">{res.label}</span>
                          {res.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          Expected: <span className="text-slate-900 dark:text-slate-100">{res.expected}</span>
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          Output: <span className="text-slate-900 dark:text-slate-100">{res.actual}</span>
                        </div>
                        {res.error && (
                          <div className="text-[11px] text-rose-500 font-mono truncate">{res.error}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: TIMED MOCK TEST ==================== */}
      {activeTab === 'mock-test' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 space-y-5">
          {!mockActive && !mockSubmitted && (
            <div className="max-w-xl mx-auto py-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-500 flex items-center justify-center mx-auto">
                <Clock className="w-6 h-6" />
              </div>
              <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                20-Question Timed Placement Mock Test
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Covers 2 questions from every one of the 10 DSA modules (Arrays, Stacks/Queues, Linked Lists, Trees, Graphs, Heaps, Hashing, Tries, Recursion, and DP/Greedy) in 15 minutes.
              </p>
              <div className="flex items-center justify-center gap-6 text-xs font-mono text-slate-500 dark:text-slate-400">
                <span>Mocks Taken: {progress.mockTestsTaken}</span>
                <span>Best Score: {progress.bestMockScore}%</span>
              </div>
              <button
                type="button"
                onClick={startMockTest}
                className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 text-white cursor-pointer"
              >
                Start 15-Minute Mock Test
              </button>
            </div>
          )}

          {mockActive && !mockSubmitted && mockQuestions[mockCursor] && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Question {mockCursor + 1} of {mockQuestions.length} · Topic:{' '}
                  <span className="text-cyan-500 font-semibold">
                    {mockQuestions[mockCursor].topicId}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-3 py-1 rounded-lg font-mono text-xs font-bold tabular-nums border ${
                      mockSecondsLeft < 120
                        ? 'border-rose-500/50 bg-rose-500/15 text-rose-500'
                        : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-500'
                    }`}
                  >
                    {formatTimer(mockSecondsLeft)}
                  </span>
                  <button
                    type="button"
                    onClick={submitMockTest}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                  >
                    Submit Test
                  </button>
                </div>
              </div>

              {/* Navigator pills */}
              <div className="flex flex-wrap gap-1.5">
                {mockQuestions.map((mq, idx) => {
                  const answered = mockAnswers[mq.id] !== undefined;
                  const current = idx === mockCursor;
                  return (
                    <button
                      key={mq.id}
                      type="button"
                      onClick={() => setMockCursor(idx)}
                      className={`w-8 h-8 rounded-lg font-mono text-xs font-semibold border cursor-pointer ${
                        current
                          ? 'border-cyan-400 bg-cyan-500 text-white'
                          : answered
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Current Question */}
              {(() => {
                const q = mockQuestions[mockCursor];
                return (
                  <div className="space-y-4">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-relaxed">
                      {q.question}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {q.options.map((opt, oIdx) => {
                        const chosen = mockAnswers[q.id] === oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() =>
                              setMockAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                            }
                            className={`text-left p-3.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                              chosen
                                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-200 font-semibold'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:border-cyan-500/40'
                            }`}
                          >
                            <strong className="font-mono mr-2">
                              {String.fromCharCode(65 + oIdx)}.
                            </strong>
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        disabled={mockCursor === 0}
                        onClick={() => setMockCursor((c) => Math.max(0, c - 1))}
                        className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={mockCursor >= mockQuestions.length - 1}
                        onClick={() =>
                          setMockCursor((c) => Math.min(mockQuestions.length - 1, c + 1))
                        }
                        className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-600 text-white disabled:opacity-40 cursor-pointer"
                      >
                        Next Question
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {mockSubmitted && (
            <div className="space-y-5">
              {(() => {
                const correct = mockQuestions.filter(
                  (q) => mockAnswers[q.id] === q.correctIndex,
                ).length;
                const pct = Math.round((correct / mockQuestions.length) * 100);
                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/35">
                      <div>
                        <div className="text-xs font-mono text-cyan-500">Mock Test Completed</div>
                        <div className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-0.5">
                          Score: {correct} / {mockQuestions.length} ({pct}%)
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={startMockTest}
                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
                      >
                        Retake New Mock Test
                      </button>
                    </div>

                    <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                      {mockQuestions.map((q, idx) => {
                        const chosen = mockAnswers[q.id];
                        const ok = chosen === q.correctIndex;
                        return (
                          <div
                            key={q.id}
                            className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                              ok
                                ? 'border-emerald-500/40 bg-emerald-500/6'
                                : 'border-rose-500/40 bg-rose-500/6'
                            }`}
                          >
                            <div className="font-semibold text-slate-900 dark:text-white">
                              Q{idx + 1}. {q.question}
                            </div>
                            <div className="text-slate-600 dark:text-slate-300">
                              Your answer:{' '}
                              <strong>
                                {chosen !== undefined ? q.options[chosen] : 'Unanswered'}
                              </strong>{' '}
                              · Correct: <strong className="text-emerald-500">{q.options[q.correctIndex]}</strong>
                            </div>
                            <div className="text-slate-500 dark:text-slate-400">{q.explanation}</div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: COMPANY-WISE PREP ==================== */}
      {activeTab === 'companies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-2">
            {COMPANY_QUESTIONS.map((track) => (
              <button
                key={track.company}
                type="button"
                onClick={() => setSelectedCompany(track.company)}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  selectedCompany === track.company
                    ? 'bg-cyan-500/12 border-cyan-500/50'
                    : 'bg-white dark:bg-[#080e1f] border-slate-200 dark:border-slate-800 hover:border-cyan-500/35'
                }`}
              >
                <div className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  {track.company}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {track.focus}
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 space-y-4">
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                {activeCompanyTrack.company} Interview Roadmap
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Core focus areas: {activeCompanyTrack.focus}
              </p>
            </div>

            <div className="space-y-3">
              {activeCompanyTrack.questions.map((item, i) => {
                const topicMeta = PLACEMENT_TOPICS.find((t) => t.id === item.topicId);
                const linkedChallenge = CODING_CHALLENGES.find((c) => c.id === item.challengeId);
                return (
                  <div
                    key={i}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.title}
                        </span>
                        <span
                          className={`text-[11px] font-mono font-semibold ${
                            item.difficulty === 'Easy'
                              ? 'text-emerald-500'
                              : item.difficulty === 'Medium'
                                ? 'text-amber-500'
                                : 'text-rose-500'
                          }`}
                        >
                          {item.difficulty}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Pattern: <span className="text-cyan-600 dark:text-cyan-400">{item.pattern}</span> · Frequency:{' '}
                        {item.frequency}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {topicMeta && (
                        <button
                          type="button"
                          onClick={() => onNavigateModule(topicMeta.moduleId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>3D Lab</span>
                        </button>
                      )}
                      {linkedChallenge && (
                        <button
                          type="button"
                          onClick={() => openChallenge(linkedChallenge)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
                        >
                          Solve Code
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 5: TOPIC NOTES ==================== */}
      {activeTab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-1.5">
            {PLACEMENT_TOPICS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedNoteTopic(t.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  selectedNoteTopic === t.id
                    ? 'bg-cyan-500/12 border-cyan-500/50 text-cyan-700 dark:text-cyan-300'
                    : 'bg-white dark:bg-[#080e1f] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {t.title}
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  {activeNoteMeta.title} Revision Sheet
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {activeNoteMeta.tagline}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleBookmark(`note:${activeNoteMeta.id}`)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    progress.bookmarkedIds.includes(`note:${activeNoteMeta.id}`)
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{progress.bookmarkedIds.includes(`note:${activeNoteMeta.id}`) ? 'Saved' : 'Save Note'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModule(activeNoteMeta.moduleId)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Open 3D Visualizer</span>
                </button>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeNote.summary}
            </p>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                Core Interview Patterns
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {activeNote.keyPatterns.map((pat, i) => (
                  <li key={i} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                    {pat}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                Complexity Cheat Table
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-medium">Operation</th>
                      <th className="px-3 py-2 font-medium">Time</th>
                      <th className="px-3 py-2 font-medium">Space</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
                    {activeNote.complexityTable.map((row, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-sans text-slate-800 dark:text-slate-200">{row.operation}</td>
                        <td className="px-3 py-2 text-cyan-600 dark:text-cyan-400">{row.time}</td>
                        <td className="px-3 py-2 text-purple-600 dark:text-purple-400">{row.space}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-rose-500">Common Pitfalls to Avoid</h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {activeNote.interviewPitfalls.map((pit, i) => (
                  <li key={i}>{pit}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 6: CS FUNDAMENTALS ==================== */}
      {activeTab === 'cs-core' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-1.5">
            {CS_FUNDAMENTALS.map((subj) => (
              <button
                key={subj.id}
                type="button"
                onClick={() => setSelectedCsSubject(subj.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  selectedCsSubject === subj.id
                    ? 'bg-cyan-500/12 border-cyan-500/50 text-slate-900 dark:text-white'
                    : 'bg-white dark:bg-[#080e1f] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="text-xs font-bold">{subj.title}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {subj.tagline}
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  {activeCsSubject.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{activeCsSubject.tagline}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleBookmark(`cs:${activeCsSubject.id}`)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  progress.bookmarkedIds.includes(`cs:${activeCsSubject.id}`)
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{progress.bookmarkedIds.includes(`cs:${activeCsSubject.id}`) ? 'Saved' : 'Bookmark'}</span>
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-cyan-600 dark:text-cyan-400">Core Revision Notes</h3>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {activeCsSubject.keyPoints.map((pt, i) => (
                  <li key={i} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                    {pt}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-purple-600 dark:text-purple-400">Rapid-Fire Interview Q&A</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {activeCsSubject.rapidFireQa.map((qa, i) => (
                  <div key={i} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs space-y-1">
                    <p className="font-semibold text-slate-900 dark:text-white">{qa.q}</p>
                    <p className="text-slate-600 dark:text-slate-300">{qa.a}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Subject Practice MCQs</h3>
              {activeCsSubject.mcqs.map((q, idx) => {
                const chosen = csAnswers[q.id];
                const answered = chosen !== undefined;
                return (
                  <div key={q.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Q{idx + 1}. {q.question}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const isCorrect = oIdx === q.correctIndex;
                        const isPicked = chosen === oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={answered}
                            onClick={() => setCsAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                            className={`text-left p-2.5 rounded-lg border cursor-pointer disabled:cursor-default ${
                              answered
                                ? isCorrect
                                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : isPicked
                                    ? 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                    : 'border-slate-200 dark:border-slate-800 opacity-60'
                                : 'border-slate-200 dark:border-slate-800 hover:border-cyan-500/40'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <p className="text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/70 p-2 rounded-lg">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 7: BOOKMARKS & REVISION MODE ==================== */}
      {activeTab === 'bookmarks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 space-y-3">
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Saved Bookmarks ({progress.bookmarkedIds.length})
            </h2>
            {progress.bookmarkedIds.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click Bookmark on any Coding Challenge, DSA Note, or CS Fundamentals topic to build your personal revision deck.
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto">
                {progress.bookmarkedIds.map((bid) => {
                  const [kind, id] = bid.split(':');
                  const title =
                    kind === 'challenge'
                      ? CODING_CHALLENGES.find((c) => c.id === id)?.title || id
                      : kind === 'note'
                        ? PLACEMENT_TOPICS.find((t) => t.id === id)?.title || id
                        : CS_FUNDAMENTALS.find((s) => s.id === id)?.title || id;
                  return (
                    <div
                      key={bid}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono uppercase text-cyan-500">{kind}</span>
                        <p className="font-semibold text-slate-900 dark:text-white truncate">{title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(bid)}
                        className="px-2.5 py-1 rounded-lg border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Interactive Flashcard Revision Mode */}
          <div className="lg:col-span-7 rounded-2xl border border-cyan-500/25 bg-white dark:bg-[#080e1f] p-6 flex flex-col justify-between gap-4 min-h-[320px]">
            {revisionCards[revIdx % Math.max(1, revisionCards.length)] && (() => {
              const safeIdx = revIdx % revisionCards.length;
              const card = revisionCards[safeIdx];
              return (
                <>
                  <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                    <span>{card.category}</span>
                    <span>
                      Card {safeIdx + 1} / {revisionCards.length}
                    </span>
                  </div>

                  <div className="py-6 text-center space-y-4">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{card.title}</h3>
                    {revReveal ? (
                      <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed text-left">
                        {card.answer}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRevReveal(true)}
                        className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
                      >
                        Reveal Answer / Summary
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setRevIdx((i) => (i - 1 + revisionCards.length) % revisionCards.length);
                        setRevReveal(false);
                      }}
                      className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      Previous Card
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRevIdx((i) => (i + 1) % revisionCards.length);
                        setRevReveal(false);
                      }}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white cursor-pointer"
                    >
                      Next Card
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
