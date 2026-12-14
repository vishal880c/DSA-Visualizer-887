import React, { useMemo, useRef, useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Search, Sun, Moon, User, Cpu, LogIn, LogOut, ShieldCheck, Loader2, X } from 'lucide-react';
import type { DSAModuleId, SearchableTopic } from '../../dsa/types';
import { useAuth } from '../../contexts/AuthContext';

export const SEARCHABLE_TOPICS: SearchableTopic[] = [
  { id: 't-student', moduleId: 'student-dashboard', title: 'Student Analytics, Heatmap & Skill Radar', category: 'Analytics' },
  { id: 't-ai-hub', moduleId: 'ai-hub', title: 'AI Ecosystem Hub (Review, Doubt, Complexity, Optimize)', category: 'AI Tutor' },
  { id: 't-mock-int', moduleId: 'mock-interview', title: 'AI Technical Mock Interview & Scorecard', category: 'AI Interview' },
  { id: 't-comm-hub', moduleId: 'communication-hub', title: 'Communication & Language Mastery Hub (PeerUp+ 1-on-1 & AI Coach)', category: 'Communication' },
  { id: 't-roadmap', moduleId: 'roadmap', title: 'DSA Mastery Roadmap (4 Tiers)', category: 'Learning Path' },
  { id: 't-topic-library', moduleId: 'topic-library', title: 'DSA Topic Library & 1000+ Question Bank (Beginner/Intermediate/Advanced)', category: 'Question Bank' },
  { id: 't-master-2500', moduleId: 'master-2500', title: 'Master 2,500 DSA Roadmap & Technical Analysis Sheet (Easy -> Boss CP)', category: '2500 Curriculum' },
  { id: 't-placement', moduleId: 'placement', title: 'Placement Prep · 1,000+ MCQs, CS Notes & Companies', category: 'Interview Prep' },
  { id: 't-gamification', moduleId: 'gamification', title: 'Achievements, Badges, Certificates & Leaderboard', category: 'Gamification' },
  { id: 't-battle', moduleId: 'battle', title: 'Neon DSA Battle Arena (AI & Live PvP)', category: 'Compete' },
  { id: 't-profile', moduleId: 'profile', title: 'Student Profile, Bookmarks & Submissions', category: 'Account' },
  { id: 't-playground', moduleId: 'playground', title: 'Java & Python Interactive Code Playground', category: 'Code Lab' },
  { id: 't-plain-playground', moduleId: 'plain-playground', title: 'Plain Playground (Clean Java & Python Scratchpad)', category: 'Code Lab' },
  { id: 't-mem', moduleId: 'memory-lab', title: 'Memory Visualizer Lab (Stack Frames & Heap)', category: 'Interactive Lab' },
  { id: 't-race', moduleId: 'race-arena', title: 'Algorithm Race Mode (Side-by-Side Sorting)', category: 'Interactive Lab' },
  { id: 't-dry', moduleId: 'dry-run', title: 'Dry Run Trace Table & Variable Stepper', category: 'Interactive Lab' },
  { id: 't-debug', moduleId: 'debug-arena', title: 'Debugging Arena (Find Error & Fix Code)', category: 'Interactive Lab' },
  { id: 't-puzzle', moduleId: 'puzzle-arena', title: 'Interactive DSA Drag & Order Puzzles', category: 'Interactive Lab' },
  { id: 't-arr-ins', moduleId: 'arrays', title: 'Array Insert / Delete / Update / Search', category: 'Linear Structure' },
  { id: 't-str-kmp', moduleId: 'strings', title: 'Strings: KMP LPS, Rabin-Karp & Palindrome', category: 'String Matching' },
  { id: 't-stk', moduleId: 'stack', title: 'Stack Push / Pop / Peek (LIFO)', category: 'Linear Structure' },
  { id: 't-que', moduleId: 'queue', title: 'Queue & Circular Queue (Wrap-Around Modulo)', category: 'Linear Structure' },
  { id: 't-ll', moduleId: 'linked-list', title: 'Linked List (Singly, Doubly & Circular)', category: 'Pointer Structure' },
  { id: 't-bst', moduleId: 'trees', title: 'Binary Tree, BST & AVL Self-Balancing Rotations', category: 'Hierarchical' },
  { id: 't-graphs', moduleId: 'graphs', title: 'Graphs: BFS, DFS, Dijkstra, Bellman-Ford, Floyd-Warshall, Prim, Kruskal', category: 'Graph Algorithms' },
  { id: 't-heap', moduleId: 'heap', title: 'Min-Heap, Max-Heap & Priority Queue', category: 'Priority Queue' },
  { id: 't-hash', moduleId: 'hashing', title: 'HashMap & HashSet (Chaining / Linear Probing)', category: 'Hashing · O(1) avg' },
  { id: 't-trie', moduleId: 'trie', title: 'Trie Prefix Tree (Insert / Search / StartsWith)', category: 'String Structure' },
  { id: 't-segtree', moduleId: 'segment-tree', title: 'Segment Tree (Range Sum/Min Queries & Updates)', category: 'Range Query · O(log n)' },
  { id: 't-fenwick', moduleId: 'fenwick-tree', title: 'Fenwick Tree / Binary Indexed Tree (BIT)', category: 'Prefix Query · O(log n)' },
  { id: 't-dsu', moduleId: 'dsu', title: 'Disjoint Set Union (Path Compression & Union by Rank)', category: 'Connectivity · O(α(N))' },
  { id: 't-sort', moduleId: 'sorting', title: 'Sorting Suite: Bubble, Selection, Insertion, Merge, Quick, Heap, Counting, Radix', category: 'Sorting Algorithms' },
  { id: 't-linear', moduleId: 'searching', title: 'Linear Search & Binary Search', category: 'Searching' },
  { id: 't-rec', moduleId: 'recursion', title: 'Recursion & Backtracking (N-Queens, Subsets, Permutations)', category: 'Backtracking' },
  { id: 't-dp', moduleId: 'dp', title: 'Dynamic Programming (Fibonacci, 0/1 Knapsack, LCS, Coin Change)', category: 'DP Table' },
  { id: 't-greedy', moduleId: 'greedy', title: 'Greedy Algorithms (Activity Selection, Knapsack, Huffman)', category: 'Greedy Choice' },
  { id: 't-settings', moduleId: 'settings', title: 'Workspace Settings', category: 'Preferences' },
];

interface TopNavProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onNavigate: (moduleId: DSAModuleId, topicTitle?: string) => void;
  stats: {
    stepsExecuted: number;
    quizzesCompleted: number;
    modulesVisited: number;
  };
  onOpenSettings: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  isDark,
  onToggleTheme,
  onOpenMobileMenu,
  onNavigate,
  stats,
  onOpenSettings,
}) => {
  const { user, profile, isAdmin, authBusy, authError, loginWithGoogle, logout, clearAuthError } = useAuth();
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = isAdmin
      ? [...SEARCHABLE_TOPICS, { id: 't-admin', moduleId: 'admin' as DSAModuleId, title: 'Admin Audit, Analytics & CMS', category: 'Administration' }]
      : SEARCHABLE_TOPICS;
    if (!q) return list.slice(0, 8);
    return list.filter(
      (t) => t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q),
    );
  }, [query, isAdmin]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(target) &&
        (!mobileSearchRef.current || !mobileSearchRef.current.contains(target))
      ) {
        setSearchFocused(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className="shrink-0 z-30 relative">
      <header className="h-14 px-3 sm:px-4 lg:px-6 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#070c1a]/95 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Brand Logo */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open sidebar navigation"
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2 sm:gap-2.5 text-left cursor-pointer whitespace-nowrap min-w-0"
          >
            <motion.span
              whileHover={{ rotate: 12, scale: 1.08 }}
              className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 via-blue-600 to-purple-600 animate-gradient-flow flex items-center justify-center text-white shadow-[0_0_14px_rgba(6,182,212,0.45)] shrink-0"
            >
              <Cpu className="w-4 h-4" />
            </motion.span>
            <span className="font-display font-bold text-sm sm:text-lg tracking-tight text-slate-900 dark:text-white truncate">
              DSA Visualizer
            </span>
          </button>
        </div>

      {/* Zone 2: Live Algorithm Search */}
      <div ref={searchBoxRef} className="relative flex-1 max-w-md hidden sm:block">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchFocused(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filteredTopics.length > 0) {
                onNavigate(filteredTopics[0].moduleId, filteredTopics[0].title);
                setSearchFocused(false);
                setQuery('');
              }
            }}
            placeholder="Search structures, labs, AI tools..."
            aria-label="Search DSA topics"
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        <AnimatePresence>
          {searchFocused && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-200 dark:border-cyan-500/30 bg-white dark:bg-[#0b1224] shadow-xl overflow-hidden z-50"
            >
              {filteredTopics.length === 0 ? (
                <p className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                  No matching modules found.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-72 overflow-y-auto">
                  {filteredTopics.map((topic) => (
                    <li key={topic.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(topic.moduleId, topic.title);
                          setSearchFocused(false);
                          setQuery('');
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-cyan-500/10 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                      >
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                          {topic.title}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-cyan-400/80 whitespace-nowrap shrink-0">
                          {topic.category}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Zone 3: Search (mobile), Theme, Auth & Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setMobileSearchOpen((o) => !o);
            setSearchFocused(true);
          }}
          aria-label={mobileSearchOpen ? 'Close search' : 'Search modules'}
          className="sm:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer"
        >
          {mobileSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-purple-500/40 bg-purple-500/12 text-purple-700 dark:text-purple-300 hover:bg-purple-500/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
          <span className="hidden md:inline">{isDark ? 'Dark' : 'Light'}</span>
        </button>

        {!user ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <User className="w-3.5 h-3.5 text-cyan-500" />
              <span>Profile</span>
            </button>
            <button
              type="button"
              onClick={loginWithGoogle}
              disabled={authBusy}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {authBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogIn className="w-3.5 h-3.5" />}
              <span>Sign in with Google</span>
            </button>
          </div>
        ) : (
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => {
                clearAuthError();
                setProfileOpen((p) => !p);
              }}
              aria-label="Account profile"
              className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200 dark:border-cyan-500/30 bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-cyan-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User avatar'}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <User className="w-3.5 h-3.5 text-cyan-500" />
              )}
              <span className="hidden sm:inline max-w-[110px] truncate">
                {profile?.displayName || user.displayName || 'Account'}
              </span>
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] max-w-xs sm:w-72 rounded-xl border border-slate-200 dark:border-cyan-500/30 bg-white dark:bg-[#0b1224] shadow-xl p-4 z-50 space-y-3"
                >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {profile?.displayName || user.displayName}
                    </p>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                      {user.email}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono font-semibold text-cyan-600 dark:text-cyan-400 shrink-0">
                    {isAdmin ? 'Admin' : 'Learner'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-center">
                  <div>
                    <p className="text-base font-mono font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
                      {profile?.loginCount ?? 1}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Logins</p>
                  </div>
                  <div>
                    <p className="text-base font-mono font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                      {profile?.inspectionCount ?? stats.stepsExecuted}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Inspected</p>
                  </div>
                  <div>
                    <p className="text-base font-mono font-bold text-purple-600 dark:text-purple-400 tabular-nums">
                      {stats.quizzesCompleted}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Quizzes</p>
                  </div>
                </div>

                {authError && <p className="text-xs text-rose-500">{authError}</p>}

                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('profile');
                    }}
                    className="w-full py-2 px-3 rounded-lg text-xs font-semibold border border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>My Profile & Bookmarks</span>
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate('admin');
                      }}
                      className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Open Admin Dashboard</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onOpenSettings();
                    }}
                    className="w-full py-2 px-3 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer"
                  >
                    Workspace Settings
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setProfileOpen(false);
                      await logout();
                    }}
                    disabled={authBusy}
                    className="w-full py-2 px-3 rounded-lg text-xs font-semibold border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </header>

      {/* Expandable Phone Search Drawer */}
      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div
            ref={mobileSearchRef}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="sm:hidden px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070c1a] space-y-2 relative z-40 overflow-hidden"
          >
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              autoFocus
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchFocused(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filteredTopics.length > 0) {
                  onNavigate(filteredTopics[0].moduleId, filteredTopics[0].title);
                  setSearchFocused(false);
                  setMobileSearchOpen(false);
                  setQuery('');
                }
              }}
              placeholder="Search DSA, 2500 sheet, labs, PeerUp+..."
              aria-label="Mobile search DSA topics"
              className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear mobile search"
                className="absolute right-2.5 text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {searchFocused && (
            <div className="rounded-xl border border-slate-200 dark:border-cyan-500/30 bg-white dark:bg-[#0b1224] shadow-xl overflow-hidden">
              {filteredTopics.length === 0 ? (
                <p className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                  No matching modules found.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-64 overflow-y-auto">
                  {filteredTopics.map((topic) => (
                    <li key={topic.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(topic.moduleId, topic.title);
                          setSearchFocused(false);
                          setMobileSearchOpen(false);
                          setQuery('');
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-cyan-500/10 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                          {topic.title}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-cyan-400/80 whitespace-nowrap shrink-0">
                          {topic.category}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
};
