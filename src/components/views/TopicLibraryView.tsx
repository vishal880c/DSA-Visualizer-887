import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Code2,
  Compass,
  Copy,
  Filter,
  Layers,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { DSAModuleId } from '../../dsa/types';
import {
  DSA_BANK_CATEGORIES,
  DSA_BANK_CATEGORY_COUNTS,
  DSA_BANK_LEVEL_COUNTS,
  DSA_QUESTION_BANK,
  type DsaBankCategory,
  type DsaBankLevel,
  type DsaQuestionEntry,
} from '../../data/dsaQuestionBank1000';
import {
  getEnrichedQuestionDetail,
  type SnippetLang,
} from '../../data/dsaQuestionEnricher';
import { useProgress } from '../../contexts/ProgressContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../common/ToastContext';

interface TopicLibraryViewProps {
  onNavigateModule: (moduleId: DSAModuleId, topicTitle?: string) => void;
  onInspect?: (action: string, details: string) => void;
}

type LevelFilter = 'All' | DsaBankLevel | 'Core' | 'Bookmarked';

const PAGE_SIZE = 40;

const FEATURED_ORDER_TITLES = new Set([
  'Bubble Sort',
  'Binary Search',
  'Peak Index in a Mountain Array',
  "Kadane's Algorithm (Maximum Subarray)",
  'Trapping Rain Water',
  'Dutch National Flag (Sort Colors)',
]);

const LEVEL_STYLES: Record<DsaBankLevel, string> = {
  Beginner:
    'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  Intermediate:
    'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300',
  Advanced:
    'border-purple-500/40 bg-purple-500/12 text-purple-700 dark:text-purple-300',
};

const CODE_LANG_TABS: { id: SnippetLang; label: string }[] = [
  { id: 'java', label: 'Java' },
  { id: 'python', label: 'Python' },
  { id: 'cpp', label: 'C++' },
  { id: 'javascript', label: 'JavaScript' },
];

export const TopicLibraryView: React.FC<TopicLibraryViewProps> = ({
  onNavigateModule,
  onInspect,
}) => {
  const { user } = useAuth();
  const { progress, toggleBookmark } = useProgress();
  const { showToast } = useToast();

  const solvedStorageKey = `dsa_1000_practiced_${user?.uid ?? 'guest'}`;
  const [practicedIds, setPracticedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(solvedStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [levelFilter, setLevelFilter] = useState<LevelFilter>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | DsaBankCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [codeLang, setCodeLang] = useState<SnippetLang>('java');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const detailPaneRef = useRef<HTMLDivElement>(null);

  const togglePracticed = (q: DsaQuestionEntry) => {
    setPracticedIds((prev) => {
      const exists = prev.includes(q.id);
      const next = exists ? prev.filter((id) => id !== q.id) : [...prev, q.id];
      try {
        localStorage.setItem(solvedStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      if (!exists) {
        onInspect?.('Question Practiced', `${q.title} (${q.level})`);
      }
      return next;
    });
  };

  const practicedSet = useMemo(() => new Set(practicedIds), [practicedIds]);
  const bookmarkSet = useMemo(() => new Set(progress.bookmarkedIds), [progress.bookmarkedIds]);

  const orderedBank = useMemo(() => {
    const featured: DsaQuestionEntry[] = [];
    const rest: DsaQuestionEntry[] = [];
    for (const q of DSA_QUESTION_BANK) {
      if (FEATURED_ORDER_TITLES.has(q.title)) featured.push(q);
      else rest.push(q);
    }
    return [...featured, ...rest];
  }, []);

  const coreCount = useMemo(
    () => orderedBank.filter((q) => q.isCoreTopic).length,
    [orderedBank],
  );

  const bankBookmarkCount = useMemo(
    () => orderedBank.filter((q) => bookmarkSet.has(q.id)).length,
    [orderedBank, bookmarkSet],
  );

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orderedBank.filter((item) => {
      if (levelFilter === 'Core' && !item.isCoreTopic) return false;
      if (levelFilter === 'Bookmarked' && !bookmarkSet.has(item.id)) return false;
      if (
        (levelFilter === 'Beginner' || levelFilter === 'Intermediate' || levelFilter === 'Advanced') &&
        item.level !== levelFilter
      ) {
        return false;
      }
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.level.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.timeComplexity.toLowerCase().includes(q) ||
        item.approach.toLowerCase().includes(q)
      );
    });
  }, [orderedBank, levelFilter, categoryFilter, searchQuery, bookmarkSet]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pagedQuestions = useMemo(
    () => filteredQuestions.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [filteredQuestions, safePage],
  );

  const activeQuestion = useMemo(() => {
    if (selectedId) {
      const found = filteredQuestions.find((item) => item.id === selectedId);
      if (found) return found;
    }
    return pagedQuestions[0] ?? filteredQuestions[0] ?? null;
  }, [selectedId, filteredQuestions, pagedQuestions]);

  const activeDetail = useMemo(
    () => (activeQuestion ? getEnrichedQuestionDetail(activeQuestion) : null),
    [activeQuestion],
  );

  useEffect(() => {
    setCopiedId(null);
  }, [activeQuestion?.id, codeLang]);

  const handleSelectLevel = (next: LevelFilter) => {
    setLevelFilter(next);
    setPage(0);
  };

  const handleSelectCategory = (next: 'All' | DsaBankCategory) => {
    setCategoryFilter(next);
    setPage(0);
  };

  const handleSelectQuestion = (item: DsaQuestionEntry) => {
    setSelectedId(item.id);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        detailPaneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  const handleCopyCode = async () => {
    if (!activeQuestion || !activeDetail) return;
    const text = activeDetail.code[codeLang];
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedId(`${activeQuestion.id}-${codeLang}`);
      showToast('Code Copied', `${activeQuestion.title} (${codeLang.toUpperCase()}) copied`, 'success');
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast('Copy Failed', 'Clipboard permission denied in this browser context', 'error');
    }
  };

  const handleSolveQuestion = () => {
    if (!activeQuestion || !activeDetail) return;
    try {
      sessionStorage.setItem(
        'dsa_playground_preload',
        JSON.stringify({
          title: activeQuestion.title,
          java: activeDetail.code.java,
          python: activeDetail.code.python,
        }),
      );
    } catch {
      // ignore storage errors
    }
    onInspect?.('Open Question in Playground', activeQuestion.title);
    onNavigateModule('plain-playground', activeQuestion.title);
  };

  const handleOpenVisualizer = () => {
    if (!activeQuestion) return;
    onInspect?.('Open 3D Visualizer', `${activeQuestion.title} (${activeQuestion.visualizerModuleId})`);
    onNavigateModule(activeQuestion.visualizerModuleId, activeQuestion.title);
  };

  const isCopied = activeQuestion ? copiedId === `${activeQuestion.id}-${codeLang}` : false;

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-5">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-slate-200 dark:border-cyan-500/25 bg-white dark:bg-[#080e1f] p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-500 dark:text-indigo-300 shrink-0">
                <BookOpen className="w-5 h-5" />
              </span>
              <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white tracking-tight">
                DSA Topic Library &amp; Question Bank
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
                {DSA_QUESTION_BANK.length} Topics
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Complete theoretical, intuitive, and practical guide spanning fundamental data structures, high-frequency interview patterns, and the{' '}
              <span className="text-cyan-600 dark:text-cyan-400 font-medium">
                1,000+ Beginner, Intermediate &amp; Advanced Question Bank
              </span>{' '}
              with 4-language implementations and zero duplicate entries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2 shrink-0 self-start">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Zap className="w-3.5 h-3.5" />
              <span>{DSA_QUESTION_BANK.length} Topics Synced</span>
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Deduplicated</span>
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
              {practicedIds.length} Practiced
            </span>
          </div>
        </div>

        {/* Level Tabs + Search */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/90 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => handleSelectLevel('All')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                levelFilter === 'All'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>All ({DSA_QUESTION_BANK.length})</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectLevel('Beginner')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                levelFilter === 'Beginner'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10'
              }`}
            >
              Beginner ({DSA_BANK_LEVEL_COUNTS.Beginner})
            </button>

            <button
              type="button"
              onClick={() => handleSelectLevel('Intermediate')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                levelFilter === 'Intermediate'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-amber-700 dark:text-amber-300 hover:bg-amber-500/10'
              }`}
            >
              Intermediate ({DSA_BANK_LEVEL_COUNTS.Intermediate})
            </button>

            <button
              type="button"
              onClick={() => handleSelectLevel('Advanced')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                levelFilter === 'Advanced'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-purple-700 dark:text-purple-300 hover:bg-purple-500/10'
              }`}
            >
              Advanced ({DSA_BANK_LEVEL_COUNTS.Advanced})
            </button>

            <button
              type="button"
              onClick={() => handleSelectLevel('Core')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                levelFilter === 'Core'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Core ({coreCount})</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectLevel('Bookmarked')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                levelFilter === 'Bookmarked'
                  ? 'bg-pink-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Saved ({bankBookmarkCount})</span>
            </button>
          </div>

          <div className="relative w-full xl:w-80 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search topics, questions, complexities..."
              aria-label="Search DSA questions"
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPage(0);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Category Filter Bar */}
      <section className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 shrink-0 pr-1">
          <Filter className="w-3.5 h-3.5" />
        </span>
        <button
          type="button"
          onClick={() => handleSelectCategory('All')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
            categoryFilter === 'All'
              ? 'bg-indigo-600 border-indigo-500 text-white shadow-[0_0_16px_-4px_rgba(99,102,241,0.65)]'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] text-slate-700 dark:text-slate-300 hover:border-cyan-500/50'
          }`}
        >
          <span>All</span>
          <span className="px-1.5 py-0.5 rounded bg-black/15 dark:bg-white/10 text-[11px] font-mono tabular-nums">
            {DSA_QUESTION_BANK.length}
          </span>
        </button>

        {DSA_BANK_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-cyan-600 border-cyan-500 text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] text-slate-700 dark:text-slate-300 hover:border-cyan-500/50'
              }`}
            >
              <span>{cat}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {DSA_BANK_CATEGORY_COUNTS[cat] ?? 0}
              </span>
            </button>
          );
        })}
      </section>

      {/* Split-Pane Master-Detail Workspace */}
      {filteredQuestions.length === 0 ? (
        <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            No matching DSA questions found.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Try clearing the search box or switching level and category filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Master Pane: Scrollable Questions List */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-semibold">
                Showing {filteredQuestions.length} Topics
              </span>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={safePage === 0}
                    aria-label="Previous page"
                    className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono px-1.5 tabular-nums text-[11px]">
                    {safePage + 1}/{totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={safePage >= totalPages - 1}
                    aria-label="Next page"
                    className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2.5 lg:max-h-[960px] lg:overflow-y-auto lg:pr-1.5">
              {pagedQuestions.map((item) => {
                const isSelected = activeQuestion?.id === item.id;
                const isPracticed = practicedSet.has(item.id);
                const isSaved = bookmarkSet.has(item.id);
                return (
                  <motion.div
                    key={item.id}
                    whileHover={{ x: 3 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleSelectQuestion(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectQuestion(item);
                      }
                    }}
                    className={`group p-4 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-50/70 dark:bg-[#0d1730] shadow-[0_0_24px_-8px_rgba(6,182,212,0.5)]'
                        : 'border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#080e1f] hover:border-cyan-500/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0 tabular-nums">
                          #{item.number}
                        </span>
                        <h3
                          className={`font-display font-semibold text-sm truncate transition-colors ${
                            isSelected
                              ? 'text-cyan-700 dark:text-cyan-300'
                              : 'text-slate-900 dark:text-white group-hover:text-cyan-500'
                          }`}
                        >
                          {item.title}
                        </h3>
                        {isPracticed && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-label="Practiced" />
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isSaved && (
                          <Bookmark className="w-3.5 h-3.5 text-pink-500 fill-pink-500/30" aria-label="Bookmarked" />
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${LEVEL_STYLES[item.level]}`}
                        >
                          {item.level}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {item.summary}
                    </p>

                    <div className="pt-0.5 flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-slate-500 dark:text-slate-400 truncate">
                        {item.category}
                      </span>
                      <span className="text-cyan-600 dark:text-cyan-400 shrink-0">
                        {item.timeComplexity}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={safePage === 0}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {safePage * PAGE_SIZE + 1}–{Math.min((safePage + 1) * PAGE_SIZE, filteredQuestions.length)} of {filteredQuestions.length}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={safePage >= totalPages - 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Right Detail Pane: Rich Interactive Study & Code View */}
          <AnimatePresence mode="wait">
            {activeQuestion && activeDetail && (
              <motion.div
                key={activeQuestion.id}
                ref={detailPaneRef}
                id="dsa-detail-pane"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-7 xl:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#080e1f] p-5 sm:p-6 space-y-5 shadow-sm"
              >
              {/* Header + Actions */}
              <div className="space-y-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                        #{activeQuestion.number}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${LEVEL_STYLES[activeQuestion.level]}`}
                      >
                        {activeQuestion.level}
                      </span>
                      <span className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                        {activeQuestion.category}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className="lg:hidden px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      ↑ Topics
                    </button>
                  </div>

                  <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white tracking-tight">
                    {activeQuestion.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeQuestion.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleBookmark(activeQuestion.id)}
                    aria-label={bookmarkSet.has(activeQuestion.id) ? 'Remove bookmark' : 'Bookmark question'}
                    title={bookmarkSet.has(activeQuestion.id) ? 'Saved in Bookmarks' : 'Bookmark question'}
                    className={`p-2.5 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                      bookmarkSet.has(activeQuestion.id)
                        ? 'border-pink-500/50 bg-pink-500/15 text-pink-500'
                        : 'border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-slate-900/90 text-slate-500 dark:text-slate-300 hover:border-cyan-500/50 hover:text-cyan-400'
                    }`}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${bookmarkSet.has(activeQuestion.id) ? 'fill-pink-500/40' : ''}`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleSolveQuestion}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-indigo-500/45 bg-indigo-500/12 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-500/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Code2 className="w-4 h-4" />
                    <span>Solve Question</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenVisualizer}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-[0_0_20px_-6px_rgba(6,182,212,0.75)] transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>3D Visualizer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePracticed(activeQuestion)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ml-auto ${
                      practicedSet.has(activeQuestion.id)
                        ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 hover:border-emerald-500/50'
                    }`}
                  >
                    {practicedSet.has(activeQuestion.id) ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                    <span>{practicedSet.has(activeQuestion.id) ? 'Practiced' : 'Mark Practiced'}</span>
                  </button>
                </div>
              </div>

              {/* 4 Complexity Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#050914] p-3.5 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    BEST TIME
                  </span>
                  <span className="text-sm sm:text-base font-mono font-bold text-emerald-600 dark:text-emerald-400 block">
                    {activeDetail.bestTime}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#050914] p-3.5 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    AVERAGE TIME
                  </span>
                  <span className="text-sm sm:text-base font-mono font-bold text-cyan-600 dark:text-cyan-400 block">
                    {activeDetail.averageTime}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#050914] p-3.5 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    WORST TIME
                  </span>
                  <span className="text-sm sm:text-base font-mono font-bold text-rose-600 dark:text-rose-400 block">
                    {activeDetail.worstTime}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#050914] p-3.5 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    SPACE COMPLEXITY
                  </span>
                  <span className="text-sm sm:text-base font-mono font-bold text-purple-600 dark:text-purple-400 block">
                    {activeDetail.spaceComplexity}
                  </span>
                </div>
              </div>

              {/* What Is It & Why Does It Work */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#050914] p-4 sm:p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>WHAT IS IT?</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {activeDetail.whatIsIt}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#050914] p-4 sm:p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    <Layers className="w-4 h-4 shrink-0" />
                    <span>WHY DOES IT WORK?</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {activeDetail.whyDoesItWork}
                  </p>
                </div>
              </div>

              {/* Real-World Mental Model & Analogy */}
              <div className="rounded-2xl border border-amber-500/35 bg-amber-50/80 dark:bg-amber-500/[0.06] p-4 sm:p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>REAL-WORLD MENTAL MODEL &amp; ANALOGY</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {activeDetail.analogy}
                </p>
              </div>

              {/* Step-by-Step Algorithmic Process */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#050914] p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>STEP-BY-STEP ALGORITHMIC PROCESS</span>
                </div>
                <ol className="space-y-2.5">
                  {activeDetail.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="w-5 h-5 rounded-full bg-cyan-500/15 border border-cyan-500/40 text-cyan-700 dark:text-cyan-300 text-[11px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* 4-Language Code Viewer */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-[#050914] overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-950/60">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {CODE_LANG_TABS.map((tab) => {
                      const active = codeLang === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setCodeLang(tab.id)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border border-slate-700 bg-slate-800/80 text-slate-200 hover:border-cyan-500/50 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-4 sm:p-5 overflow-x-auto">
                  <pre className="text-xs sm:text-[13px] font-mono leading-relaxed text-cyan-300 whitespace-pre">
                    <code>{activeDetail.code[codeLang]}</code>
                  </pre>
                </div>
              </div>

              {/* Common Pitfalls & Interview Strategy */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#050914] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>COMMON PITFALLS</span>
                  </div>
                  <ul className="space-y-2">
                    {activeDetail.pitfalls.map((pitfall, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 mt-2" />
                        <span>{pitfall}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#050914] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>INTERVIEW STRATEGY</span>
                  </div>
                  <ul className="space-y-2">
                    {activeDetail.interviewStrategy.map((tip, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-1" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
