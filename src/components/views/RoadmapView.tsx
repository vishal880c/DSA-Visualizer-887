import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  Compass,
  Flame,
  Layers,
  Lock,
  Sparkles,
  Target,
  AlertTriangle,
} from 'lucide-react';
import { useProgress } from '../../contexts/ProgressContext';
import { useToast } from '../common/ToastContext';
import { PLACEMENT_TOPICS } from '../../data/placementData';
import type { DSAModuleId, PlacementTopicId } from '../../dsa/types';

interface RoadmapViewProps {
  onNavigateModule: (moduleId: DSAModuleId) => void;
  onInspect?: (action: string, details: string) => void;
}

interface RoadmapNode {
  id: string;
  title: string;
  moduleId: DSAModuleId;
  topicId?: PlacementTopicId;
  tier: 'Beginner' | 'Intermediate' | 'Advanced' | 'Competitive';
  hours: number;
  prereqs: string[];
  summary: string;
  keySkills: string[];
}

const ROADMAP_NODES: RoadmapNode[] = [
  // Beginner
  {
    id: 'rm-arrays',
    title: 'Arrays & Prefix Sums',
    moduleId: 'arrays',
    topicId: 'arrays',
    tier: 'Beginner',
    hours: 4,
    prereqs: [],
    summary: 'Contiguous memory indexing, insertion shifts, two pointers, and Kadane/sliding window foundations.',
    keySkills: ['Index O(1)', 'Two Pointers', 'Sliding Window'],
  },
  {
    id: 'rm-strings',
    title: 'Strings, KMP & Rabin-Karp',
    moduleId: 'strings',
    topicId: 'arrays',
    tier: 'Beginner',
    hours: 4,
    prereqs: ['rm-arrays'],
    summary: 'Character arrays, LPS failure table construction, rolling hashes, and palindrome checks.',
    keySkills: ['LPS Table', 'Rolling Hash', 'Pattern Matching'],
  },
  {
    id: 'rm-searching',
    title: 'Linear & Binary Search',
    moduleId: 'searching',
    topicId: 'arrays',
    tier: 'Beginner',
    hours: 3,
    prereqs: ['rm-arrays'],
    summary: 'Monotonic search space halving, lower/upper bounds, and binary search on answer.',
    keySkills: ['O(log n)', 'Lower Bound', 'Search Space'],
  },
  {
    id: 'rm-stack',
    title: 'Stacks & Monotonic Parsing',
    moduleId: 'stack',
    topicId: 'stack-queue',
    tier: 'Beginner',
    hours: 3,
    prereqs: ['rm-arrays'],
    summary: 'LIFO push/pop/peek mechanics, balanced parentheses, and next-greater monotonic stacks.',
    keySkills: ['LIFO', 'Expression Eval', 'Monotonic Stack'],
  },
  {
    id: 'rm-queue',
    title: 'Queues & Circular Buffers',
    moduleId: 'queue',
    topicId: 'stack-queue',
    tier: 'Beginner',
    hours: 3,
    prereqs: ['rm-stack'],
    summary: 'FIFO linear scheduling and wrap-around modulo indexing in fixed-capacity circular queues.',
    keySkills: ['FIFO', 'Modulo Wrap', 'BFS Backbone'],
  },

  // Intermediate
  {
    id: 'rm-linked-list',
    title: 'Linked Lists (Singly, Doubly, Circular)',
    moduleId: 'linked-list',
    topicId: 'linked-list',
    tier: 'Intermediate',
    hours: 5,
    prereqs: ['rm-arrays', 'rm-stack'],
    summary: 'Dynamic pointer rewiring, doubly prev/next links, circular rings, and fast-slow cycle detection.',
    keySkills: ['Pointer Rewiring', 'Doubly Links', 'Floyd Cycle'],
  },
  {
    id: 'rm-sorting',
    title: 'Sorting Suite (8 Algorithms)',
    moduleId: 'sorting',
    topicId: 'arrays',
    tier: 'Intermediate',
    hours: 6,
    prereqs: ['rm-searching'],
    summary: 'Compare quadratic, divide-and-conquer (Merge/Quick/Heap), and linear non-comparison sorts (Counting/Radix).',
    keySkills: ['Partitioning', 'Divide & Conquer', 'Radix Buckets'],
  },
  {
    id: 'rm-recursion',
    title: 'Recursion & Backtracking',
    moduleId: 'recursion',
    topicId: 'recursion',
    tier: 'Intermediate',
    hours: 6,
    prereqs: ['rm-stack'],
    summary: 'Call stack frame activation, state-space pruning, N-Queens, subsets, and permutations.',
    keySkills: ['Call Stack', 'Pruning', 'State Space Tree'],
  },
  {
    id: 'rm-hashing',
    title: 'HashMaps & HashSets',
    moduleId: 'hashing',
    topicId: 'hashing',
    tier: 'Intermediate',
    hours: 4,
    prereqs: ['rm-arrays'],
    summary: 'Hash functions, separate chaining vs open addressing linear probing, and O(1) complement lookups.',
    keySkills: ['Chaining', 'Linear Probing', 'O(1) Lookup'],
  },
  {
    id: 'rm-heap',
    title: 'Heaps & Priority Queues',
    moduleId: 'heap',
    topicId: 'heap',
    tier: 'Intermediate',
    hours: 5,
    prereqs: ['rm-sorting'],
    summary: 'Complete binary tree array representation, sift-up/sift-down, top-K streams, and heap sort.',
    keySkills: ['Min/Max Heap', 'Top-K', 'O(n) Heapify'],
  },

  // Advanced
  {
    id: 'rm-trees',
    title: 'Binary Trees, BST & AVL Self-Balancing',
    moduleId: 'trees',
    topicId: 'trees',
    tier: 'Advanced',
    hours: 7,
    prereqs: ['rm-linked-list', 'rm-recursion'],
    summary: 'Traversals, BST ordering invariants, and AVL LL/RR/LR/RL rotations keeping O(log n) height.',
    keySkills: ['DFS/BFS', 'BST Invariant', 'AVL Rotations'],
  },
  {
    id: 'rm-graphs',
    title: 'Graphs, Shortest Paths & MST',
    moduleId: 'graphs',
    topicId: 'graphs',
    tier: 'Advanced',
    hours: 8,
    prereqs: ['rm-queue', 'rm-heap', 'rm-trees'],
    summary: 'BFS, DFS, Dijkstra, Bellman-Ford negative cycles, Floyd-Warshall APSP, Prim & Kruskal.',
    keySkills: ['Dijkstra PQ', 'Bellman-Ford', 'Prim / Kruskal'],
  },
  {
    id: 'rm-trie',
    title: 'Trie & Prefix Autocomplete',
    moduleId: 'trie',
    topicId: 'trie',
    tier: 'Advanced',
    hours: 4,
    prereqs: ['rm-trees', 'rm-strings'],
    summary: 'Multi-way character prefix trees for O(L) dictionary search, prefix counting, and autocomplete.',
    keySkills: ['Prefix Tree', 'Word Pruning', 'Autocomplete'],
  },
  {
    id: 'rm-dp',
    title: 'Dynamic Programming Tabulation',
    moduleId: 'dp',
    topicId: 'dp-greedy',
    tier: 'Advanced',
    hours: 8,
    prereqs: ['rm-recursion'],
    summary: 'Overlapping subproblems, state transitions, 0/1 Knapsack, LCS, Coin Change, and traceback.',
    keySkills: ['Memoization', 'DP Table', 'State Transition'],
  },
  {
    id: 'rm-greedy',
    title: 'Greedy Interval & Huffman Coding',
    moduleId: 'greedy',
    topicId: 'dp-greedy',
    tier: 'Advanced',
    hours: 4,
    prereqs: ['rm-sorting', 'rm-heap'],
    summary: 'Exchange arguments, activity scheduling, fractional knapsack ratios, and optimal prefix codes.',
    keySkills: ['Greedy Choice', 'Activity Sort', 'Huffman Tree'],
  },

  // Competitive & Interview Ready
  {
    id: 'rm-segtree',
    title: 'Segment Tree Range Queries',
    moduleId: 'segment-tree',
    topicId: 'trees',
    tier: 'Competitive',
    hours: 5,
    prereqs: ['rm-trees'],
    summary: 'O(log n) range sum/min queries and point updates over recursive segment intervals.',
    keySkills: ['Range Query', 'Point Update', '4N Heap Layout'],
  },
  {
    id: 'rm-fenwick',
    title: 'Fenwick Tree (Binary Indexed Tree)',
    moduleId: 'fenwick-tree',
    topicId: 'trees',
    tier: 'Competitive',
    hours: 4,
    prereqs: ['rm-segtree'],
    summary: 'Lowbit LSB (i & -i) prefix sums and ultra-compact O(log n) updates in a single array.',
    keySkills: ['i & -i LSB', 'Prefix Sum', 'Compact BIT'],
  },
  {
    id: 'rm-dsu',
    title: 'Disjoint Set Union (Union-Find)',
    moduleId: 'dsu',
    topicId: 'graphs',
    tier: 'Competitive',
    hours: 4,
    prereqs: ['rm-graphs'],
    summary: 'Path compression + union by rank achieving near-constant O(alpha(N)) dynamic connectivity.',
    keySkills: ['Path Compression', 'Union by Rank', 'Connected Components'],
  },
  {
    id: 'rm-debug',
    title: 'Debugging & Dry Run Mastery',
    moduleId: 'debug-arena',
    tier: 'Competitive',
    hours: 4,
    prereqs: ['rm-dp', 'rm-graphs'],
    summary: 'Spot subtle off-by-one bugs, trace memory tables, and validate fixes against live test suites.',
    keySkills: ['Bug Hunting', 'Trace Tables', 'Edge Cases'],
  },
  {
    id: 'rm-interview',
    title: 'AI Mock Interview & Live Battle',
    moduleId: 'mock-interview',
    tier: 'Competitive',
    hours: 5,
    prereqs: ['rm-debug'],
    summary: 'Practice timed AI technical interviews and head-to-head coding battles under real pressure.',
    keySkills: ['Timed Coding', 'System Thinking', 'Communication'],
  },
];

const TIERS: RoadmapNode['tier'][] = ['Beginner', 'Intermediate', 'Advanced', 'Competitive'];

const TIER_DESCRIPTIONS: Record<RoadmapNode['tier'], { label: string; accent: string; badge: string }> = {
  Beginner: {
    label: 'Tier 1 · Core Foundations',
    accent: 'border-cyan-500/30 bg-cyan-500/5',
    badge: 'text-cyan-600 dark:text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
  },
  Intermediate: {
    label: 'Tier 2 · Pointers, Hashing & Divide-and-Conquer',
    accent: 'border-blue-500/30 bg-blue-500/5',
    badge: 'text-blue-600 dark:text-blue-300 border-blue-500/30 bg-blue-500/10',
  },
  Advanced: {
    label: 'Tier 3 · Trees, Graphs & Dynamic Programming',
    accent: 'border-purple-500/30 bg-purple-500/5',
    badge: 'text-purple-600 dark:text-purple-300 border-purple-500/30 bg-purple-500/10',
  },
  Competitive: {
    label: 'Tier 4 · Competitive Structures & Placement Readiness',
    accent: 'border-amber-500/30 bg-amber-500/5',
    badge: 'text-amber-600 dark:text-amber-300 border-amber-500/30 bg-amber-500/10',
  },
};

export const RoadmapView: React.FC<RoadmapViewProps> = ({ onNavigateModule, onInspect }) => {
  const { progress, toggleRoadmapNode, setDailyGoalTarget } = useProgress();
  const { showToast } = useToast();
  const [selectedTier, setSelectedTier] = useState<'All' | RoadmapNode['tier']>('All');

  const todayKey = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const todayActions = progress.activityByDate[todayKey] || 0;
  const dailyGoalPct = Math.min(100, Math.round((todayActions / Math.max(1, progress.dailyGoalTarget)) * 100));

  const completedCount = progress.roadmapCompletedIds.length;
  const totalCount = ROADMAP_NODES.length;
  const overallPct = Math.round((completedCount / totalCount) * 100);
  const completedHours = ROADMAP_NODES.filter((n) => progress.roadmapCompletedIds.includes(n.id)).reduce(
    (acc, n) => acc + n.hours,
    0,
  );
  const totalHours = ROADMAP_NODES.reduce((acc, n) => acc + n.hours, 0);

  const weakTopics = useMemo(() => {
    return PLACEMENT_TOPICS.map((meta) => {
      const stats = progress.topicStats[meta.id];
      const accuracy = stats.attempted > 0 ? Math.round((stats.correct / stats.attempted) * 100) : null;
      return { meta, stats, accuracy };
    }).filter((item) => item.accuracy !== null && item.stats.attempted >= 2 && item.accuracy < 65);
  }, [progress.topicStats]);

  const nextRecommendedNode = useMemo(() => {
    return (
      ROADMAP_NODES.find(
        (n) =>
          !progress.roadmapCompletedIds.includes(n.id) &&
          n.prereqs.every((p) => progress.roadmapCompletedIds.includes(p)),
      ) ?? ROADMAP_NODES.find((n) => !progress.roadmapCompletedIds.includes(n.id))
    );
  }, [progress.roadmapCompletedIds]);

  const handleToggleNode = (node: RoadmapNode) => {
    const wasCompleted = progress.roadmapCompletedIds.includes(node.id);
    toggleRoadmapNode(node.id);
    onInspect?.('Roadmap Milestone', `${wasCompleted ? 'Unmarked' : 'Completed'} ${node.title}`);
    showToast(
      wasCompleted ? 'Milestone unchecked' : 'Milestone completed (+25 XP)',
      node.title,
      wasCompleted ? 'info' : 'success',
    );
  };

  const visibleTiers = selectedTier === 'All' ? TIERS : [selectedTier];

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Overall Mastery */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
              <Compass className="w-4 h-4" />
              <span>Structured DSA Learning Path</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Interactive DSA Mastery Roadmap
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Follow prerequisite-ordered milestones from core arrays to competitive segment trees, AI interviews, and live battles.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {nextRecommendedNode && (
              <button
                type="button"
                onClick={() => {
                  onInspect?.('Roadmap Launch', `Opened ${nextRecommendedNode.title}`);
                  onNavigateModule(nextRecommendedNode.moduleId);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>Next: {nextRecommendedNode.title}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Summary Metrics & Daily Goal */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium">Roadmap Completion</span>
              <span className="font-bold text-cyan-600 dark:text-cyan-300 tabular-nums">
                {completedCount}/{totalCount} ({overallPct}%)
              </span>
            </div>
            <div className="mt-2.5 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-300"
                style={{ width: `${overallPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {completedHours} / {totalHours} estimated study hours completed
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Target className="w-3.5 h-3.5 text-emerald-500" />
                Daily Activity Goal
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-300 tabular-nums">
                {todayActions}/{progress.dailyGoalTarget} actions
              </span>
            </div>
            <div className="mt-2.5 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
                style={{ width: `${dailyGoalPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Daily target:</span>
              <div className="flex items-center gap-1">
                {[3, 5, 8, 12].map((target) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() => setDailyGoalTarget(target)}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold tabular-nums cursor-pointer transition ${
                      progress.dailyGoalTarget === target
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {target}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Labs Explored & Streak</p>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                {progress.visitedModules.length} Labs · {progress.streakDays}d Streak
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Total XP: {progress.xp.toLocaleString()}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
              <Flame className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Weak Topics Diagnostic */}
      {weakTopics.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Targeted Revision Recommended
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                Accuracy is below 65% in{' '}
                {weakTopics.map((w) => `${w.meta.shortLabel} (${w.accuracy}%)`).join(', ')}. Revisit their 3D visualizers before advancing tiers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateModule(weakTopics[0].meta.moduleId)}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Practice {weakTopics[0].meta.shortLabel}
          </button>
        </div>
      )}

      {/* Tier Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(['All', ...TIERS] as const).map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => setSelectedTier(tier)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
              selectedTier === tier
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm shadow-cyan-500/30'
                : 'bg-white dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-cyan-500/40'
            }`}
          >
            {tier === 'All' ? 'All Tiers (20 Milestones)' : `${tier} Tier`}
          </button>
        ))}
      </div>

      {/* Tier Sections */}
      <div className="space-y-6">
        {visibleTiers.map((tier) => {
          const nodes = ROADMAP_NODES.filter((n) => n.tier === tier);
          const tierDone = nodes.filter((n) => progress.roadmapCompletedIds.includes(n.id)).length;
          const tierPct = Math.round((tierDone / nodes.length) * 100);
          const meta = TIER_DESCRIPTIONS[tier];

          return (
            <section
              key={tier}
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <Layers className="w-4 h-4 text-cyan-500" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{meta.label}</h3>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className={`px-2.5 py-1 rounded-md border font-semibold tabular-nums ${meta.badge}`}>
                    {tierDone}/{nodes.length} Completed · {tierPct}%
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {nodes.map((node) => {
                  const isDone = progress.roadmapCompletedIds.includes(node.id);
                  const isVisited = progress.visitedModules.includes(node.moduleId);
                  const unmetPrereqs = node.prereqs.filter(
                    (pid) => !progress.roadmapCompletedIds.includes(pid),
                  );
                  const unlocked = unmetPrereqs.length === 0;
                  const prereqTitles = unmetPrereqs
                    .map((pid) => ROADMAP_NODES.find((x) => x.id === pid)?.title || pid)
                    .join(', ');

                  return (
                    <div
                      key={node.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition ${
                        isDone
                          ? 'border-emerald-500/40 bg-emerald-500/5'
                          : unlocked
                            ? 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/60 hover:border-cyan-500/40'
                            : 'border-slate-200/80 dark:border-white/5 bg-slate-100/60 dark:bg-slate-950/60 opacity-85'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleNode(node)}
                            className="inline-flex items-start gap-2 text-left cursor-pointer group"
                            title={isDone ? 'Mark as incomplete' : 'Mark milestone complete (+25 XP)'}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                            ) : unlocked ? (
                              <Circle className="w-5 h-5 text-cyan-500 group-hover:text-cyan-400 shrink-0 mt-0.5" />
                            ) : (
                              <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                            )}
                            <span className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                              {node.title}
                            </span>
                          </button>

                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            ~{node.hours}h
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {node.summary}
                        </p>

                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {node.keySkills.join(' · ')}
                        </div>

                        {unmetPrereqs.length > 0 && !isDone && (
                          <p className="text-[11px] text-amber-600 dark:text-amber-300">
                            Prereq: {prereqTitles}
                          </p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                          <Award className="w-3.5 h-3.5 text-cyan-500" />
                          {isDone ? 'Mastered' : isVisited ? 'Explored in Lab' : 'Not visited yet'}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleNode(node)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                              isDone
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                : 'border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-cyan-500/40'
                            }`}
                          >
                            {isDone ? 'Completed' : 'Mark Done'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onInspect?.('Roadmap Launch', `Launched ${node.title} (${node.moduleId})`);
                              onNavigateModule(node.moduleId);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <span>Launch</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
