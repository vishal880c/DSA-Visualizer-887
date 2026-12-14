import React from 'react';
import {
  Grid3x3,
  Type,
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
  GitMerge,
  Binary,
  Waypoints,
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
  Bot,
  MessageSquareCode,
  Swords,
  Compass,
  Trophy,
  Cpu,
  BookOpen,
  Flame,
  Globe,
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
    id: 'strings',
    title: 'Strings & Pattern Matching',
    subtitle: '3D character sliding windows with live KMP LPS table & Rabin-Karp hashing.',
    operations: 'KMP · Rabin-Karp Rolling Hash · Palindrome',
    complexity: 'KMP O(N + M) · Rabin-Karp Avg O(N + M)',
    icon: Type,
    accent: 'from-sky-500/20 to-cyan-600/10 border-sky-500/30 text-sky-400',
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
    title: 'Queue & Circular Queue',
    subtitle: 'Switch between linear rail FIFO and wrap-around modulo circular rings.',
    operations: 'Enqueue · Dequeue · Circular Wrap-Around',
    complexity: 'Enqueue O(1) · Dequeue O(1)',
    icon: ArrowLeftRight,
    accent: 'from-purple-500/20 to-fuchsia-600/10 border-purple-500/30 text-purple-400',
  },
  {
    id: 'linked-list',
    title: 'Linked List (Singly/Doubly/Circular)',
    subtitle: 'Chained data and pointer chambers with forward/prev/ring arrows.',
    operations: 'Singly · Doubly · Circular · Head/Tail/Pos',
    complexity: 'Head O(1) · Search/Insert O(n)',
    icon: Link2,
    accent: 'from-cyan-500/20 to-teal-600/10 border-teal-500/30 text-teal-400',
  },
  {
    id: 'trees',
    title: 'Binary Trees, BST & AVL',
    subtitle: 'Hierarchical node graphs with BST rules, traversals, and live AVL rotations.',
    operations: 'BST · Binary · AVL (LL/RR/LR/RL Rotations)',
    complexity: 'AVL/BST Avg O(log n) · Traversal O(n)',
    icon: GitFork,
    accent: 'from-emerald-500/20 to-cyan-600/10 border-emerald-500/30 text-emerald-400',
  },
  {
    id: 'graphs',
    title: 'Graphs & Shortest Paths',
    subtitle: 'Weighted 3D networks with live frontier queues, distances, matrices, and MSTs.',
    operations: 'BFS · DFS · Dijkstra · Bellman-Ford · Floyd-Warshall · Prim · Kruskal',
    complexity: 'O(V + E) to O(V³)',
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
    id: 'segment-tree',
    title: 'Segment Tree',
    subtitle: 'Binary interval tree answering range sum/min queries and point updates.',
    operations: 'Build · Range Sum · Range Min · Point Update',
    complexity: 'Build O(n) · Query/Update O(log n)',
    icon: GitMerge,
    accent: 'from-cyan-500/20 to-emerald-600/10 border-cyan-500/30 text-cyan-400',
  },
  {
    id: 'fenwick-tree',
    title: 'Fenwick Tree (BIT)',
    subtitle: 'Binary Indexed Tree visualizing LSB (i & -i) prefix sums and point updates.',
    operations: 'Build · Prefix Sum · Point Add (i & -i)',
    complexity: 'Prefix Query & Update O(log n)',
    icon: Binary,
    accent: 'from-blue-500/20 to-purple-600/10 border-blue-500/30 text-blue-400',
  },
  {
    id: 'dsu',
    title: 'Disjoint Set Union (DSU)',
    subtitle: 'Connected forest clusters with union by rank and path compression.',
    operations: 'Union by Rank · Find with Path Compression',
    complexity: 'Amortized O(α(N)) ≈ O(1)',
    icon: Waypoints,
    accent: 'from-violet-500/20 to-fuchsia-600/10 border-violet-500/30 text-violet-400',
  },
  {
    id: 'sorting',
    title: 'Sorting Suite (8 Algorithms)',
    subtitle: 'Proportional 3D columns animating comparisons, pivots, heaps, and radix buckets.',
    operations: 'Bubble · Selection · Insertion · Merge · Quick · Heap · Counting · Radix',
    complexity: 'O(n + k) to O(n²)',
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
    <div className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8 space-y-6 sm:space-y-8">
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl border border-slate-200 dark:border-cyan-500/25 bg-white/95 dark:bg-[#080e1f]/95 backdrop-blur-sm p-4 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6 shadow-sm"
      >
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
            18 3D DSA Labs · 6 Interactive Arenas · AI Mock Interview · 1,000+ MCQs
          </p>
          <h1 className="font-display font-bold text-2xl sm:text-4xl text-slate-900 dark:text-white tracking-tight text-balance">
            Complete AI-Powered DSA Learning & Placement Ecosystem
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Step through 18 real-time 3D algorithm labs, debug & race algorithms, run Java & Python with unit tests, practice live AI mock interviews, and compete in Neon DSA Battles.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate('roadmap')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-cyan-500 via-blue-600 to-cyan-500 animate-gradient-flow text-white shadow-[0_0_20px_-4px_rgba(6,182,212,0.6)] transition-all cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-4 h-4" />
              <span>Start Guided Roadmap</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
            <button
              type="button"
              onClick={() => onNavigate('topic-library')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-indigo-500/40 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              <span>1,000+ Question Bank</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('master-2500')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-cyan-500/40 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Flame className="w-4 h-4" />
              <span>Master 2,500 Sheet</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai-hub')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Bot className="w-4 h-4 text-cyan-500" />
              <span>AI Hub</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('communication-hub')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-4 h-4" />
              <span>Communication Hub</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('battle')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-purple-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Swords className="w-4 h-4 text-purple-500" />
              <span>Battle Arena</span>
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
                <span>Admin Panel</span>
              </button>
            )}
          </div>
        </div>

        {/* Session Stats Summary */}
        <div className="grid grid-cols-3 lg:grid-cols-1 gap-2 sm:gap-3 lg:w-56 shrink-0">
          <motion.div
            whileHover={{ scale: 1.03 }}
            className="p-2.5 sm:p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 transition-colors hover:border-cyan-500/40"
          >
            <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Labs Explored</div>
            <div className="text-lg sm:text-xl font-mono font-bold text-cyan-600 dark:text-cyan-400 mt-0.5 tabular-nums">
              {stats.visitedModules.length} / 18
            </div>
          </motion.div>
          <motion.div
            whileHover={{ scale: 1.03 }}
            className="p-2.5 sm:p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 transition-colors hover:border-blue-500/40"
          >
            <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Steps Executed</div>
            <div className="text-lg sm:text-xl font-mono font-bold text-blue-600 dark:text-blue-400 mt-0.5 tabular-nums">
              {stats.stepsExecuted}
            </div>
          </motion.div>
          <motion.div
            whileHover={{ scale: 1.03 }}
            className="p-2.5 sm:p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 transition-colors hover:border-purple-500/40"
          >
            <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Quiz Correct</div>
            <div className="text-lg sm:text-xl font-mono font-bold text-purple-600 dark:text-purple-400 mt-0.5 tabular-nums">
              {stats.quizzesCompleted}
            </div>
          </motion.div>
        </div>
      </motion.section>

      {/* Quick Launch Ecosystem Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[
          {
            id: 'student-dashboard' as DSAModuleId,
            tag: 'Student Analytics',
            title: 'Heatmap, Skill Radar & Weak Topics',
            desc: 'Track 12-week study consistency, submissions, daily goals, and weak topics.',
            icon: GraduationCap,
            border: 'border-cyan-500/30 from-cyan-500/10 to-blue-600/5 hover:border-cyan-400',
            textColor: 'text-cyan-500',
          },
          {
            id: 'ai-hub' as DSAModuleId,
            tag: 'AI Ecosystem Hub',
            title: 'Code Review, Complexity & Roadmaps',
            desc: '7 AI tools in English & Hinglish: bug analysis, Big-O audit, optimizer & generator.',
            icon: Bot,
            border: 'border-purple-500/30 from-purple-500/10 to-indigo-600/5 hover:border-purple-400',
            textColor: 'text-purple-500',
          },
          {
            id: 'mock-interview' as DSAModuleId,
            tag: 'AI Mock Interview',
            title: 'Timed Technical Round + Scorecard',
            desc: '20-minute interactive interview with follow-up probing and coding scratchpad.',
            icon: MessageSquareCode,
            border: 'border-blue-500/30 from-blue-500/10 to-cyan-600/5 hover:border-blue-400',
            textColor: 'text-blue-500',
          },
          {
            id: 'memory-lab' as DSAModuleId,
            tag: 'Interactive Labs',
            title: 'Memory, Race, Dry Run & Debug Arenas',
            desc: 'Inspect stack/heap frames, race 8 sorting algos, trace tables, and squash bugs.',
            icon: Cpu,
            border: 'border-amber-500/30 from-amber-500/10 to-orange-600/5 hover:border-amber-400',
            textColor: 'text-amber-500',
          },
          {
            id: 'placement' as DSAModuleId,
            tag: 'Placement Prep',
            title: '1,000+ MCQs, CS Core & Companies',
            desc: 'Drill OS/DBMS/CN/SQL/OOPs, top company tracks, mocks, and bookmarked flashcards.',
            icon: Award,
            border: 'border-emerald-500/30 from-emerald-500/10 to-teal-600/5 hover:border-emerald-400',
            textColor: 'text-emerald-500',
          },
          {
            id: 'gamification' as DSAModuleId,
            tag: 'Compete & Earn',
            title: 'XP Levels, PNG Certificates & PvP',
            desc: 'Unlock 12 badges, download Canvas PNG certificates, and climb the leaderboard.',
            icon: Trophy,
            border: 'border-pink-500/30 from-pink-500/10 to-purple-600/5 hover:border-pink-400',
            textColor: 'text-pink-500',
          },
        ].map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.button
              key={card.id}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4, scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              onClick={() => onNavigate(card.id)}
              className={`group text-left p-5 rounded-2xl border bg-gradient-to-br transition-all cursor-pointer flex items-start justify-between gap-3 ${card.border}`}
            >
              <div>
                <div className={`flex items-center gap-2 text-xs font-mono font-semibold ${card.textColor}`}>
                  <Icon className="w-4 h-4 transition-transform group-hover:scale-110" />
                  <span>{card.tag}</span>
                </div>
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white mt-1.5">
                  {card.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{card.desc}</p>
              </div>
              <ArrowRight className={`w-4 h-4 shrink-0 mt-1 transition-transform group-hover:translate-x-1 ${card.textColor}`} />
            </motion.button>
          );
        })}
      </section>

      {/* Module Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
            Interactive 3D Visualizers
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            18 Modules · Real Algorithm Engines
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
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.02, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -4, scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => onNavigate(mod.id)}
                className="group text-left p-5 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#080e1f] hover:border-cyan-500/50 hover:shadow-[0_12px_30px_-14px_rgba(6,182,212,0.45)] transition-all cursor-pointer flex flex-col justify-between gap-4"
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
                    <span className="truncate pr-2">{mod.complexity}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all shrink-0" />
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
          <Terminal className="w-5 h-5 text-purple-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Live Execution & Automated Grading
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              Test code in Python 3 or Java across Playground, Debug Arena, Placement, and PvP Battles.
            </p>
          </div>
        </div>
      </section>

      <footer className="pt-1 pb-2 text-center text-xs font-medium text-cyan-600 dark:text-cyan-400">
        made by @Vishal😁
      </footer>
    </div>
  );
};
