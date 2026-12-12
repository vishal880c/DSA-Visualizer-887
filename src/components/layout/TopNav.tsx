import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Menu, Search, Sun, Moon, User, Cpu, LogIn, LogOut, ShieldCheck, Loader2 } from 'lucide-react';
import type { DSAModuleId, SearchableTopic } from '../../dsa/types';
import { useAuth } from '../../contexts/AuthContext';

export const SEARCHABLE_TOPICS: SearchableTopic[] = [
  { id: 't-student', moduleId: 'student-dashboard', title: 'Student Progress & Skill Radar Dashboard', category: 'Analytics' },
  { id: 't-playground', moduleId: 'playground', title: 'Java & Python Interactive Code Playground', category: 'Code Lab' },
  { id: 't-placement', moduleId: 'placement', title: 'Placement Prep · 100 MCQs / Topic & Mock Tests', category: 'Interview Prep' },
  { id: 't-arr-ins', moduleId: 'arrays', title: 'Array Insert / Delete / Update / Search', category: 'Linear Structure' },
  { id: 't-stk', moduleId: 'stack', title: 'Stack Push / Pop / Peek (LIFO)', category: 'Linear Structure' },
  { id: 't-que', moduleId: 'queue', title: 'Queue Enqueue / Dequeue (FIFO)', category: 'Linear Structure' },
  { id: 't-ll', moduleId: 'linked-list', title: 'Linked List Head / Tail / Position', category: 'Pointer Structure' },
  { id: 't-bst', moduleId: 'trees', title: 'Binary Tree & Binary Search Tree', category: 'Hierarchical' },
  { id: 't-trav', moduleId: 'trees', title: 'Inorder / Preorder / Postorder Traversal', category: 'Tree Traversal' },
  { id: 't-graphs', moduleId: 'graphs', title: 'Graphs: BFS, DFS, Dijkstra, Prim, Kruskal MST', category: 'Graph Algorithms' },
  { id: 't-heap', moduleId: 'heap', title: 'Min-Heap, Max-Heap & Priority Queue (Floyd Build)', category: 'Priority Queue' },
  { id: 't-hash', moduleId: 'hashing', title: 'HashMap & HashSet (Separate Chaining / Probing)', category: 'Hashing · O(1) avg' },
  { id: 't-trie', moduleId: 'trie', title: 'Trie Prefix Tree (Insert / Search / StartsWith)', category: 'String Structure' },
  { id: 't-rec', moduleId: 'recursion', title: 'Recursion & Backtracking (N-Queens, Subsets, Permutations)', category: 'Backtracking' },
  { id: 't-dp', moduleId: 'dp', title: 'Dynamic Programming (Fibonacci, 0/1 Knapsack, LCS, Coin Change)', category: 'DP Table' },
  { id: 't-greedy', moduleId: 'greedy', title: 'Greedy Algorithms (Activity Selection, Knapsack, Huffman)', category: 'Greedy Choice' },
  { id: 't-bubble', moduleId: 'sorting', title: 'Bubble Sort', category: 'Sorting · O(n²)' },
  { id: 't-select', moduleId: 'sorting', title: 'Selection Sort', category: 'Sorting · O(n²)' },
  { id: 't-insert', moduleId: 'sorting', title: 'Insertion Sort', category: 'Sorting · O(n²)' },
  { id: 't-merge', moduleId: 'sorting', title: 'Merge Sort', category: 'Sorting · O(n log n)' },
  { id: 't-linear', moduleId: 'searching', title: 'Linear Search', category: 'Searching · O(n)' },
  { id: 't-binary', moduleId: 'searching', title: 'Binary Search', category: 'Searching · O(log n)' },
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
  const [profileOpen, setProfileOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = isAdmin
      ? [...SEARCHABLE_TOPICS, { id: 't-admin', moduleId: 'admin' as DSAModuleId, title: 'Admin Audit & Inspection Dashboard', category: 'Administration' }]
      : SEARCHABLE_TOPICS;
    if (!q) return list.slice(0, 6);
    return list.filter(
      (t) => t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q),
    );
  }, [query, isAdmin]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="h-14 shrink-0 px-4 lg:px-6 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#070c1a]/95 flex items-center justify-between gap-4 z-30">
      {/* Zone 1: Brand Logo */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open sidebar navigation"
          className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 via-blue-600 to-purple-600 flex items-center justify-center text-white shadow-[0_0_14px_rgba(6,182,212,0.45)]">
            <Cpu className="w-4 h-4" />
          </span>
          <span className="font-display font-bold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white">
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
            placeholder="Search structures or algorithms..."
            aria-label="Search DSA topics"
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-900/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        {searchFocused && (
          <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-200 dark:border-cyan-500/30 bg-white dark:bg-[#0b1224] shadow-xl overflow-hidden z-50">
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
          </div>
        )}
      </div>

      {/* Zone 3: Theme, Auth & Profile */}
      <div className="flex items-center gap-2 shrink-0">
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
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700/80 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
          <span className="hidden md:inline">{isDark ? 'Dark' : 'Light'}</span>
        </button>

        {!user ? (
          <button
            type="button"
            onClick={loginWithGoogle}
            disabled={authBusy}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {authBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogIn className="w-3.5 h-3.5" />}
            <span>Sign in with Google</span>
          </button>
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

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 dark:border-cyan-500/30 bg-white dark:bg-[#0b1224] shadow-xl p-4 z-50 space-y-3">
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

                {authError && (
                  <p className="text-xs text-rose-500">{authError}</p>
                )}

                <div className="flex flex-col gap-2 pt-1">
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
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
