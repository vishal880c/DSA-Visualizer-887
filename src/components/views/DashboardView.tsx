import React from 'react';
import {
  Grid3x3,
  Layers,
  ArrowLeftRight,
  Link2,
  GitFork,
  BarChart3,
  Search,
  Share2,
  Pyramid,
  Hash,
  Network,
  Table2,
  Zap,
  ArrowRight,
  Sparkles,
  Code2,
  Box,
  LogIn,
  ShieldCheck,
  Terminal,
  Award,
  GraduationCap,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { DSAModuleId } from '../../dsa/types';
import { useAuth } from '../../contexts/AuthContext';

interface DashboardViewProps {
  onNavigate: (moduleId: DSAModuleId) => void;
  stats: {
    stepsExecuted: number;
    quizzesCompleted: number;
    visitedModules: DSAModuleId[];
  };
}

const MODULES: {
  id: DSAModuleId;
  title: string;
  subtitle: string;
  operations: string;
  complexity: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    id: 'arrays',
    title: 'Arrays',
    subtitle: 'Contiguous indexed memory blocks with real element shifting.',
    operations: 'Create · Insert · Delete · Update · Search',
    complexity: 'Access O(1) · Insert/Delete O(n)',
    icon: Grid3x3,
    accent: 'from-cyan-500/20 to-blue-600/10 border-cyan-500/30 text-cyan-400',
  },
  {
    id: 'stack',
    title: 'Stack (LIFO)',
    subtitle: 'Vertical 3D chamber tracking the TOP pointer on every push and pop.',
    operations: 'Push · Pop · Peek',
    complexity: 'Push O(1) · Pop O(1) · Peek O(1)',
    icon: Layers,
    accent: 'from-blue-500/20 to-indigo-600/10 border-blue-500/30 text-blue-400',
  },
  {
    id: 'queue',
    title: 'Queue (FIFO)',
    subtitle: 'Dual-rail conveyor visualizing FRONT and REAR pointer movement.',
    operations: 'Enqueue · Dequeue',
    complexity: 'Enqueue O(1) · Dequeue O(1)',
    icon: ArrowLeftRight,
    accent: 'from-purple-500/20 to-fuchsia-600/10 border-purple-500/30 text-purple-400',
  },
  {
    id: 'linked-list',
    title: 'Linked List',
    subtitle: 'Chained data and pointer chambers connected by 3D directional arrows.',
    operations: 'Insert Head/Tail/Pos · Delete · Search',
    complexity: 'Head O(1) · Search/Insert O(n)',
    icon: Link2,
    accent: 'from-cyan-500/20 to-teal-600/10 border-teal-500/30 text-teal-400',
  },
  {
    id: 'trees',
    title: 'Binary Trees & BST',
    subtitle: 'Hierarchical node graphs with BST rules and recursive traversals.',
    operations: 'Insert · Search · Delete · In/Pre/Postorder',
    complexity: 'BST Avg O(log n) · Traversal O(n)',
    icon: GitFork,
    accent: 'from-emerald-500/20 to-cyan-600/10 border-emerald-500/30 text-emerald-400',
  },
  {
    id: 'graphs',
    title: 'Graphs & Shortest Paths',
    subtitle: 'Weighted 3D networks with live frontier queues, distances, and MST edges.',
    operations: 'BFS · DFS · Dijkstra · Prim · Kruskal',
    complexity: 'O(V + E) to O(E log V)',
    icon: Share2,
    accent: 'from-sky-500/20 to-indigo-600/10 border-sky-500/30 text-sky-400',
  },
  {
    id: 'heap',
    title: 'Heap & Priority Queue',
    subtitle: 'Dual 3D binary heap tree and index-mapped array with Floyd heapify.',
    operations: 'Min/Max Heap · Push · Extract · Build-Heap',
    complexity: 'Push/Pop O(log n) · Build O(n)',
    icon: Pyramid,
    accent: 'from-orange-500/20 to-amber-600/10 border-orange-500/30 text-orange-400',
  },
  {
    id: 'hashing',
    title: 'HashMap & HashSet',
    subtitle: 'Bucket chains and open-addressing probe trails with TOMBSTONE slots.',
    operations: 'Put · Get · Delete · Chaining · Linear Probing',
    complexity: 'Avg O(1) · Worst O(n)',
    icon: Hash,
    accent: 'from-pink-500/20 to-purple-600/10 border-pink-500/30 text-pink-400',
  },
  {
    id: 'trie',
    title: 'Trie (Prefix Tree)',
    subtitle: '3D character prefix tree with end-of-word markers and bottom-up pruning.',
    operations: 'Insert · Exact Search · StartsWith · Delete',
    complexity: 'O(L) per word length L',
    icon: Network,
    accent: 'from-teal-500/20 to-emerald-600/10 border-teal-500/30 text-teal-400',
  },
  {
    id: 'sorting',
    title: 'Sorting Algorithms',
    subtitle: 'Proportional 3D columns animating comparisons, swaps, and merges.',
    operations: 'Bubble · Selection · Insertion · Merge Sort',
    complexity: 'O(n²) to O(n log n)',
    icon: BarChart3,
    accent: 'from-amber-500/20 to-orange-600/10 border-amber-500/30 text-amber-400',
  },
  {
    id: 'searching',
    title: 'Searching Algorithms',
    subtitle: 'Scan sequentially or watch Binary Search halve the search interval.',
    operations: 'Linear Search · Binary Search',
    complexity: 'Linear O(n) · Binary O(log n)',
    icon: Search,
    accent: 'from-violet-500/20 to-purple-600/10 border-violet-500/30 text-violet-400',
  },
  {
    id: 'recursion',
    title: 'Recursion & Backtracking',
    subtitle: 'Explore call stacks, chessboard N-Queens pruning, subsets, and permutations.',
    operations: 'N-Queens · Subsets · Permutations',
    complexity: 'O(2^n) to O(N!)',
    icon: Sparkles,
    accent: 'from-fuchsia-500/20 to-purple-600/10 border-fuchsia-500/30 text-fuchsia-400',
  },
  {
    id: 'dp',
    title: 'Dynamic Programming',
    subtitle: '3D DP memoization grids showing dependency cells and optimal traceback.',
    operations: 'Fibonacci · 0/1 Knapsack · LCS · Coin Change',
    complexity: 'O(n) to O(n · W)',
    icon: Table2,
    accent: 'from-indigo-500/20 to-blue-600/10 border-indigo-500/30 text-indigo-400',
  },
  {
    id: 'greedy',
    title: 'Greedy Algorithms',
    subtitle: 'Real-time interval bars, knapsack ratio bars, and Huffman tree merges.',
    operations: 'Activity Selection · Fractional Knapsack · Huffman',
    complexity: 'O(n log n)',
    icon: Zap,
    accent: 'from-lime-500/20 to-emerald-600/10 border-lime-500/30 text-lime-400',
  },
];

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate, stats }) => {
  const { user, isAdmin, authBusy, loginWithGoogle } = useAuth();
  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-8">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-slate-200 dark:border-cyan-500/25 bg-white dark:bg-[#080e1f] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
            Interactive 3D DSA Platform · Java & Python Playground · AI Tutor · 1,000+ MCQs
          </p>
          <h1 className="font-display font-bold text-2xl sm:text-4xl text-slate-900 dark:text-white tracking-tight text-balance">
            Master Data Structures & Algorithms in Real-Time 3D
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Step through 14 authentic 3D algorithm labs with live variable memory inspection, run Java & Python in the split-screen playground, get AI explanations in English or Hinglish, and drill placement tests.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('graphs')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-[0_0_20px_-4px_rgba(6,182,212,0.6)] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Launch 3D Graph Lab</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('playground')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Terminal className="w-4 h-4 text-cyan-500" />
              <span>Code Playground</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('placement')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-purple-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Award className="w-4 h-4 text-purple-500" />
              <span>Placement Prep</span>
            </button>
            {!user && (
              <button
                type="button"
                onClick={loginWithGoogle}
                disabled={authBusy}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign in with Google</span>
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-purple-500/40 bg-purple-500/12 text-purple-700 dark:text-purple-300 hover:bg-purple-500/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Dashboard</span>
              </button>
            )}
          </div>
        </div>

        {/* Session Stats Summary */}
        <div className="grid grid-cols-3 lg:grid-cols-1 gap-3 lg:w-56 shrink-0">
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70">
            <div className="text-xs text-slate-500 dark:text-slate-400">Modules Explored</div>
            <div className="text-xl font-mono font-bold text-cyan-600 dark:text-cyan-400 mt-0.5 tabular-nums">
              {stats.visitedModules.length} / 14
            </div>
          </div>
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70">
            <div className="text-xs text-slate-500 dark:text-slate-400">Steps Executed</div>
            <div className="text-xl font-mono font-bold text-blue-600 dark:text-blue-400 mt-0.5 tabular-nums">
              {stats.stepsExecuted}
            </div>
          </div>
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70">
            <div className="text-xs text-slate-500 dark:text-slate-400">Quiz Answers Correct</div>
            <div className="text-xl font-mono font-bold text-purple-600 dark:text-purple-400 mt-0.5 tabular-nums">
              {stats.quizzesCompleted}
            </div>
          </div>
        </div>
      </section>

      {/* Quick Launch Feature Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('student-dashboard')}
          className="text-left p-5 rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/10 to-blue-600/5 hover:border-cyan-400 transition-all cursor-pointer flex items-start justify-between gap-3"
        >
          <div>
            <div className="flex items-center gap-2 text-cyan-500 text-xs font-mono font-semibold">
              <GraduationCap className="w-4 h-4" />
              <span>Student Dashboard</span>
            </div>
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white mt-1.5">
              Skill Radar & Weak Topics
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Inspect streak, solved challenges, topic accuracy, and personalized practice cues.
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-cyan-500 shrink-0 mt-1" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('playground')}
          className="text-left p-5 rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-500/10 to-indigo-600/5 hover:border-purple-400 transition-all cursor-pointer flex items-start justify-between gap-3"
        >
          <div>
            <div className="flex items-center gap-2 text-purple-500 text-xs font-mono font-semibold">
              <Terminal className="w-4 h-4" />
              <span>Code Playground</span>
            </div>
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white mt-1.5">
              Split-Screen Java & Python IDE
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Run algorithms with custom stdin, syntax highlighting, and an AI code mentor.
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-purple-500 shrink-0 mt-1" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('placement')}
          className="text-left p-5 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-teal-600/5 hover:border-emerald-400 transition-all cursor-pointer flex items-start justify-between gap-3"
        >
          <div>
            <div className="flex items-center gap-2 text-emerald-500 text-xs font-mono font-semibold">
              <Award className="w-4 h-4" />
              <span>Placement Prep</span>
            </div>
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white mt-1.5">
              1,000 MCQs & Timed Mock Tests
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              100 MCQs per topic, live coding challenges, company roadmaps, and revision notes.
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
        </button>
      </section>

      {/* Module Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
            Interactive 3D Visualizers
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            14 Modules · Real Algorithm Engines
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {MODULES.map((mod, idx) => {
            const Icon = mod.icon;
            const visited = stats.visitedModules.includes(mod.id);
            return (
              <motion.button
                key={mod.id}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.02 }}
                onClick={() => onNavigate(mod.id)}
                className="group text-left p-5 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#080e1f] hover:border-cyan-500/50 transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br border flex items-center justify-center ${mod.accent}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {visited ? 'Visited' : 'Ready'}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white group-hover:text-cyan-500 transition-colors">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {mod.subtitle}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-1 text-xs">
                  <div className="text-slate-700 dark:text-slate-300 font-medium truncate">
                    {mod.operations}
                  </div>
                  <div className="font-mono text-cyan-700 dark:text-cyan-400/90 flex items-center justify-between">
                    <span>{mod.complexity}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all" />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Platform Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#080e1f] flex items-start gap-3">
          <Box className="w-5 h-5 text-cyan-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              3D Spatial Memory Inspection
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              Fullscreen 3D orbit view with live variable states and clickable execution history.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#080e1f] flex items-start gap-3">
          <Code2 className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Synchronized Java & Python
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              Every animation step highlights the corresponding line of Java or Python code.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#080e1f] flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-purple-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              AI Tutor (English & Hinglish)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              Get line-by-line breakdowns, bug detection, hints, and quizzes powered by Gemini.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
