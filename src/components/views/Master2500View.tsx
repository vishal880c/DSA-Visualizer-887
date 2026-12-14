import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Code2,
  Compass,
  Copy,
  Flame,
  Search,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import type { DSAModuleId } from '../../dsa/types';
import {
  MASTER_2500_QUESTIONS,
  MASTER_BATCH_OPTIONS,
  MASTER_CATEGORIES_SORTED,
  MASTER_COMPANIES,
  MASTER_PATTERNS_COUNT,
  MASTER_TIER_COUNTS,
  getMaster2500Detail,
  type Master2500Question,
  type MasterSnippetLang,
  type MasterStageFilter,
} from '../../data/master2500Sheet';
import type { MasterDifficulty } from '../../data/master2500Catalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../common/ToastContext';

interface Master2500ViewProps {
  onNavigateModule: (moduleId: DSAModuleId, topicTitle?: string) => void;
  onInspect?: (action: string, details: string) => void;
}

const PAGE_SIZE = 50;

const STAGE_CARDS: {
  id: MasterStageFilter;
  range: string;
  label: string;
  count: number;
}[] = [
  {
    id: 'all',
    range: 'Q1 - Q2500',
    label: 'All Questions',
    count: MASTER_TIER_COUNTS.all,
  },
  {
    id: 'easy',
    range: 'Q1 - Q650',
    label: 'Easy Core',
    count: MASTER_TIER_COUNTS.easy,
  },
  {
    id: 'medium',
    range: 'Q651 - Q1500',
    label: 'Medium Essentials',
    count: MASTER_TIER_COUNTS.medium,
  },
  {
    id: 'hard',
    range: 'Q1501 - Q2100',
    label: 'Hard Placement',
    count: MASTER_TIER_COUNTS.hard,
  },
  {
    id: 'boss',
    range: 'Q2101 - Q2500',
    label: 'Advanced Boss CP',
    count: MASTER_TIER_COUNTS.boss,
  },
];

const DIFF_BADGE: Record<MasterDifficulty, string> = {
  EASY: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  MEDIUM: 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  HARD: 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300',
  BOSS: 'border-purple-500/40 bg-purple-500/15 text-purple-700 dark:text-purple-300',
};

const CODE_TABS: { id: MasterSnippetLang; label: string }[] = [
  { id: 'java', label: 'JAVA' },
  { id: 'python', label: 'PYTHON' },
  { id: 'cpp', label: 'C++' },
  { id: 'javascript', label: 'JAVASCRIPT' },
];

const FOUR_TIER_STAGES = [
  {
    tier: 'easy' as const,
    stage: 'Stage 1 · Easy Core (Q1 – Q650)',
    focus: 'Linear Scan, Two Pointers, Basic Hashing, Linked Lists, Stacks, Queues, Tree DFS/BFS & Math Fundamentals',
    goal: 'Build fast implementation fluency and zero off-by-one bugs.',
  },
  {
    tier: 'medium' as const,
    stage: 'Stage 2 · Medium Essentials (Q651 – Q1500)',
    focus: 'Sliding Window, Monotonic Stack, Binary Search on Answer, Topo Sort, Dijkstra, Heaps, Tries & 1D/2D DP',
    goal: 'Master 90% of product-company technical screening rounds.',
  },
  {
    tier: 'hard' as const,
    stage: 'Stage 3 · Hard Placement (Q1501 – Q2100)',
    focus: 'Tarjan Bridges/SCC, Bidirectional BFS, Interval & Bitmask DP, Dual Heaps, Hard Trees & Constraint Search',
    goal: 'Crack top-tier FAANG, quant, and staff/SDE-2 coding interviews.',
  },
  {
    tier: 'boss' as const,
    stage: 'Stage 4 · Advanced Boss CP (Q2101 – Q2500)',
    focus: 'Persistent SegTree/Treap, HLD, Link-Cut Trees, Suffix Automaton, Dinic Flow, 2-SAT, NTT/FFT, CHT & Geometry',
    goal: 'Command Grandmaster competitive programming & hybrid engines.',
  },
];

export const Master2500View: React.FC<Master2500ViewProps> = ({
  onNavigateModule,
  onInspect,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const solvedStorageKey = `dsa_2500_practiced_${user?.uid ?? 'guest'}`;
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

  const [heroTab, setHeroTab] = useState<'sheet' | 'stages'>('sheet');
  const [stageFilter, setStageFilter] = useState<MasterStageFilter>('all');
  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [companyFilter, setCompanyFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);

  // Default first question expanded matching screenshot
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    'm-1': true,
  });
  const [codeLangById, setCodeLangById] = useState<Record<string, MasterSnippetLang>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const practicedSet = useMemo(() => new Set(practicedIds), [practicedIds]);

  const togglePracticed = (q: Master2500Question) => {
    setPracticedIds((prev) => {
      const exists = prev.includes(q.id);
      const next = exists ? prev.filter((id) => id !== q.id) : [...prev, q.id];
      try {
        localStorage.setItem(solvedStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      if (!exists) {
        onInspect?.('2500 Sheet Solved', `#${q.number} ${q.title}`);
      }
      return next;
    });
  };

  const filteredQuestions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const activeBatch =
      batchFilter !== 'all'
        ? MASTER_BATCH_OPTIONS.find((b) => b.id === batchFilter) ?? null
        : null;

    return MASTER_2500_QUESTIONS.filter((item) => {
      if (stageFilter !== 'all' && item.tier !== stageFilter) return false;
      if (activeBatch && (item.number < activeBatch.start || item.number > activeBatch.end)) {
        return false;
      }
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (companyFilter !== 'all' && !item.companies.includes(companyFilter)) return false;

      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.pattern.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        `q${item.number}` === query ||
        `#${item.number}` === query ||
        String(item.number) === query ||
        item.companies.some((c) => c.toLowerCase().includes(query))
      );
    });
  }, [stageFilter, batchFilter, categoryFilter, companyFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pagedQuestions = useMemo(
    () => filteredQuestions.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [filteredQuestions, safePage],
  );

  const handleToggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyText = async (text: string, key: string, toastLabel: string) => {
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
      setCopiedKey(key);
      showToast('Copied', toastLabel, 'success');
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      showToast('Copy Failed', 'Clipboard permission blocked by browser', 'error');
    }
  };

  const handleSolveInPlayground = (q: Master2500Question, javaCode: string, pythonCode: string) => {
    try {
      sessionStorage.setItem(
        'dsa_playground_preload',
        JSON.stringify({
          title: `Q${q.number}. ${q.title}`,
          java: javaCode,
          python: pythonCode,
        }),
      );
    } catch {
      // ignore storage errors
    }
    onInspect?.('Open 2500 Problem in Playground', `Q${q.number} ${q.title}`);
    onNavigateModule('plain-playground', q.title);
  };

  const resetAllFilters = () => {
    setStageFilter('all');
    setBatchFilter('all');
    setCategoryFilter('all');
    setCompanyFilter('all');
    setSearchQuery('');
    setPage(0);
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-5">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-gradient-to-br dark:from-[#080e1f] dark:via-[#0b1128] dark:to-[#120b27] p-5 sm:p-7 space-y-5 shadow-sm">
        <div className="space-y-3 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-500/35 bg-cyan-500/10 text-xs font-medium text-cyan-700 dark:text-cyan-300">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Complete 2,500 DSA Master Curriculum</span>
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
            Master 2,500 DSA Roadmap &amp; Technical Analysis Sheet
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            From Two Pointers &amp; Tree Traversals to Segment Trees, Persistent Treaps, Suffix Automata, Dinic Flow, 2-SAT, Geometry, Number Theoretic Transform, and Grandmaster Final Boss Hybrid Systems. Includes 5-point breakdowns and multi-language solutions.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-200 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setHeroTab('sheet')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                heroTab === 'sheet'
                  ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_-4px_rgba(6,182,212,0.75)]'
                  : 'border border-slate-200 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:border-cyan-500/50'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span>Master 2,500 Sheet ({MASTER_2500_QUESTIONS.length} Questions)</span>
            </button>

            <button
              type="button"
              onClick={() => setHeroTab((prev) => (prev === 'stages' ? 'sheet' : 'stages'))}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                heroTab === 'stages'
                  ? 'bg-indigo-600 text-white shadow-[0_0_20px_-4px_rgba(99,102,241,0.7)]'
                  : 'border border-slate-200 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:border-indigo-500/50'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>4-Tier DSA Learning Stages</span>
            </button>
          </div>

          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {practicedIds.length} / {MASTER_2500_QUESTIONS.length} Completed
          </span>
        </div>

        {/* Optional 4-Tier Learning Stages Drawer */}
        {heroTab === 'stages' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {FOUR_TIER_STAGES.map((item) => (
              <button
                key={item.tier}
                type="button"
                onClick={() => {
                  setStageFilter(item.tier);
                  setBatchFilter('all');
                  setPage(0);
                  setHeroTab('sheet');
                }}
                className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#060b18] hover:border-cyan-500/60 transition-colors cursor-pointer space-y-1.5"
              >
                <div className="font-display font-bold text-sm text-cyan-700 dark:text-cyan-300">
                  {item.stage}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.focus}
                </p>
                <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                  Target: {item.goal}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 5 Stage Filter Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {STAGE_CARDS.map((card) => {
          const active = stageFilter === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                setStageFilter(card.id);
                setBatchFilter('all');
                setPage(0);
              }}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
                active
                  ? 'border-cyan-400 bg-cyan-50/70 dark:bg-[#09162b] shadow-[0_0_24px_-8px_rgba(34,211,238,0.65)]'
                  : 'border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#080e1f] hover:border-cyan-500/50'
              }`}
            >
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 block">
                {card.range}
              </span>
              <span className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white block">
                {card.label}
              </span>
              <span className="text-xs font-mono text-slate-600 dark:text-slate-300 block tabular-nums">
                {card.count} Problems
              </span>
            </button>
          );
        })}
      </section>

      {/* Search + Batch + Category + Company Strip */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#080e1f] p-4 space-y-3.5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search Q1..Q2500, topic, pattern, or company..."
              aria-label="Search 2500 DSA questions"
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#050914] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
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

          {/* Batch Dropdown */}
          <div className="flex items-center gap-2 w-full lg:w-auto min-w-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">Batch:</span>
            <select
              value={batchFilter}
              onChange={(e) => {
                setBatchFilter(e.target.value);
                setPage(0);
              }}
              aria-label="Select question batch"
              className="w-full lg:w-auto min-w-0 flex-1 px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#050914] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="all">All Batches (Q1 – Q2500)</option>
              {MASTER_BATCH_OPTIONS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>

          {/* Category Dropdown */}
          <div className="flex items-center gap-2 w-full lg:w-auto min-w-0">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(0);
              }}
              aria-label="Select DSA category"
              className="w-full lg:w-auto min-w-0 flex-1 px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#050914] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="all">
                All Categories ({MASTER_CATEGORIES_SORTED.length} · {MASTER_PATTERNS_COUNT} Patterns)
              </option>
              {MASTER_CATEGORIES_SORTED.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.count})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Company Filter Chips Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5">
          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 shrink-0 pr-1">
            <Building2 className="w-4 h-4" />
          </span>

          <button
            type="button"
            onClick={() => {
              setCompanyFilter('all');
              setPage(0);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              companyFilter === 'all'
                ? 'bg-cyan-500 border-cyan-400 text-slate-950 shadow-[0_0_16px_-4px_rgba(34,211,238,0.65)]'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050914] text-slate-700 dark:text-slate-300 hover:border-cyan-500/50'
            }`}
          >
            All Companies
          </button>

          {MASTER_COMPANIES.map((company) => {
            const active = companyFilter === company;
            return (
              <button
                key={company}
                type="button"
                onClick={() => {
                  setCompanyFilter(company);
                  setPage(0);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-cyan-500 border-cyan-400 text-slate-950 font-semibold'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050914] text-slate-700 dark:text-slate-300 hover:border-cyan-500/50'
                }`}
              >
                {company}
              </button>
            );
          })}
        </div>
      </section>

      {/* Results Header & Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-600 dark:text-slate-300">
        <span>
          Showing {pagedQuestions.length} of {filteredQuestions.length} Questions
        </span>

        <div className="flex items-center gap-2">
          {(stageFilter !== 'all' ||
            batchFilter !== 'all' ||
            categoryFilter !== 'all' ||
            companyFilter !== 'all' ||
            searchQuery) && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-cyan-500/50 cursor-pointer"
            >
              Reset Filters
            </button>
          )}

          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            aria-label="Previous page"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="tabular-nums px-1">
            Page {safePage + 1} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={safePage >= totalPages - 1}
            aria-label="Next page"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Accordion Question Cards */}
      {pagedQuestions.length === 0 ? (
        <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            No matching questions in this filter combination.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500 text-slate-950 cursor-pointer"
          >
            Show All 2,500 Questions
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {pagedQuestions.map((q) => {
            const isExpanded = Boolean(expandedIds[q.id]);
            const isPracticed = practicedSet.has(q.id);
            const activeLang: MasterSnippetLang = codeLangById[q.id] ?? 'java';
            const detail = isExpanded ? getMaster2500Detail(q) : null;
            const formulaCopied = copiedKey === `formula-${q.id}`;
            const codeCopied = copiedKey === `code-${q.id}-${activeLang}`;

            return (
              <article
                key={q.id}
                className={`rounded-2xl border transition-all bg-white dark:bg-[#080e1f] ${
                  isExpanded
                    ? 'border-cyan-500/45 shadow-[0_0_24px_-10px_rgba(6,182,212,0.5)]'
                    : 'border-slate-200 dark:border-slate-800/90 hover:border-cyan-500/40'
                }`}
              >
                {/* Accordion Header */}
                <div
                  onClick={() => handleToggleExpand(q.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToggleExpand(q.id);
                    }
                  }}
                  className="p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                    <span className="w-10 h-10 rounded-xl border border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 font-mono font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                      #{q.number}
                    </span>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                          {q.title}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${DIFF_BADGE[q.difficulty]}`}
                        >
                          {q.difficulty}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
                          {q.category}
                        </span>
                        {isPracticed && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                          {q.pattern}
                        </span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-500 dark:text-slate-400 font-mono">
                          {q.companies.join(', ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-auto">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspect?.('Launch 3D Model', `Q${q.number} ${q.title}`);
                        onNavigateModule(q.visualizerModuleId, q.title);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>3D Model</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePracticed(q);
                      }}
                      aria-label={isPracticed ? 'Unmark completed' : 'Mark completed'}
                      title={isPracticed ? 'Completed' : 'Mark Done'}
                      className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                        isPracticed
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                          : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:text-emerald-400'
                      }`}
                    >
                      {isPracticed ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>

                    <span className="p-1.5 text-slate-400">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </div>
                </div>

                {/* Expanded Technical Analysis & Multi-Language Body */}
                <AnimatePresence initial={false}>
                  {isExpanded && detail && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 sm:px-5 pb-5 space-y-4 border-t border-slate-200 dark:border-slate-800/80 pt-4">
                    {/* Interactive 3D Simulation Banner */}
                    <div className="rounded-xl border border-indigo-500/30 bg-indigo-50/70 dark:bg-[#0d142e] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
                          <Sparkles className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-display font-bold text-slate-900 dark:text-white">
                            Interactive 3D Algorithm Simulation
                          </p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                            Simulate {q.pattern} in WebGL 3D Engine
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleSolveInPlayground(q, detail.code.java, detail.code.python)
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-500/20 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>Solve in Playground</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onInspect?.('Launch 3D Visualizer Studio', `Q${q.number} ${q.title}`);
                            onNavigateModule(q.visualizerModuleId, q.title);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_18px_-4px_rgba(34,211,238,0.8)] cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Launch 3D Visualizer Studio</span>
                        </button>
                      </div>
                    </div>

                    {/* CORE INTUITION & TRICK */}
                    <div className="rounded-xl border border-amber-500/40 bg-amber-50/70 dark:bg-amber-500/[0.05] p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>CORE INTUITION &amp; TRICK</span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              q.invariantFormula,
                              `formula-${q.id}`,
                              `Invariant formula copied for Q${q.number}`,
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-700 dark:text-amber-300 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {formulaCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span className="text-emerald-500">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Formula</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        {q.summary}
                      </p>

                      <div className="rounded-lg border border-amber-500/25 bg-slate-900 dark:bg-[#050914] px-3.5 py-2.5 overflow-x-auto">
                        <code className="text-xs font-mono text-cyan-400 whitespace-pre">
                          {q.invariantFormula}
                        </code>
                      </div>
                    </div>

                    {/* 5-Point Technical Breakdown Grid */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#050914] p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {/* Left Column: 1 & 2 */}
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                            <Target className="w-3.5 h-3.5 shrink-0" />
                            <span>1. GENERAL APPROACH &amp; LOGIC</span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                            {detail.generalApproach}
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                            <Zap className="w-3.5 h-3.5 shrink-0" />
                            <span>2. BRUTE FORCE METHOD</span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                            {detail.bruteForce}
                          </p>
                        </div>
                      </div>

                      {/* Right Column: 3, 4 & 5 */}
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>3. OPTIMAL INTERVIEW PATTERN</span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                            {detail.optimalPattern}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                          <div className="space-y-1">
                            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 block">
                              4. Time Complexity
                            </span>
                            <p className="text-xs sm:text-sm font-mono font-bold text-cyan-600 dark:text-cyan-400 leading-snug">
                              {detail.timeComplexity}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 block">
                              5. Space Complexity
                            </span>
                            <p className="text-xs sm:text-sm font-mono font-bold text-indigo-600 dark:text-indigo-400 leading-snug">
                              {detail.spaceComplexity}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Multi-Language Solution Code Block */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-[#050914] overflow-hidden">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-950/60">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {CODE_TABS.map((tab) => {
                            const active = activeLang === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() =>
                                  setCodeLangById((prev) => ({ ...prev, [q.id]: tab.id }))
                                }
                                className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                  active
                                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                                    : 'bg-slate-800/80 text-slate-300 hover:text-white'
                                }`}
                              >
                                {tab.label}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              detail.code[activeLang],
                              `code-${q.id}-${activeLang}`,
                              `Copied ${activeLang.toUpperCase()} code for Q${q.number}`,
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border border-slate-700 bg-slate-800/80 text-slate-200 hover:border-cyan-500/50 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {codeCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-300">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Code</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="p-4 overflow-x-auto">
                        <pre className="text-xs sm:text-[13px] font-mono leading-relaxed text-cyan-300 whitespace-pre">
                          <code>{detail.code[activeLang]}</code>
                        </pre>
                      </div>
                    </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </article>
            );
          })}
        </div>
      )}

      {/* Bottom Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pb-6">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev 50</span>
          </button>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 px-2 tabular-nums">
            Page {safePage + 1} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={safePage >= totalPages - 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
          >
            <span>Next 50</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
