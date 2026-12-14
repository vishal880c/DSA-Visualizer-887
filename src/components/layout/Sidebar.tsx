import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutDashboard,
  GraduationCap,
  Grid3x3,
  Type,
  Layers,
  ArrowLeftRight,
  Link2,
  GitFork,
  Share2,
  Pyramid,
  Hash,
  Network,
  GitMerge,
  Binary,
  Waypoints,
  BarChart3,
  Search,
  Sparkles,
  Table2,
  Zap,
  Cpu,
  Flag,
  FileSpreadsheet,
  Bug,
  Puzzle,
  Terminal,
  Bot,
  MessageSquareCode,
  Compass,
  Award,
  Trophy,
  Swords,
  User,
  Settings,
  ShieldCheck,
  ChevronDown,
  X,
  BookOpen,
  Flame,
  Globe,
} from 'lucide-react';
import type { DSAModuleId } from '../../dsa/types';

interface SidebarProps {
  activeModule: DSAModuleId;
  onSelectModule: (id: DSAModuleId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  isAdmin: boolean;
}

interface NavGroup {
  group: string;
  items: { id: DSAModuleId; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    group: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'student-dashboard', label: 'Student Analytics', icon: GraduationCap },
    ],
  },
  {
    group: 'Data Structures',
    items: [
      { id: 'arrays', label: 'Arrays', icon: Grid3x3 },
      { id: 'strings', label: 'Strings & KMP', icon: Type },
      { id: 'stack', label: 'Stack', icon: Layers },
      { id: 'queue', label: 'Queue / Circular', icon: ArrowLeftRight },
      { id: 'linked-list', label: 'Linked List (S/D/C)', icon: Link2 },
      { id: 'trees', label: 'Trees / BST / AVL', icon: GitFork },
      { id: 'heap', label: 'Heap & PQ', icon: Pyramid },
      { id: 'hashing', label: 'HashMap & Set', icon: Hash },
      { id: 'graphs', label: 'Graphs', icon: Share2 },
      { id: 'trie', label: 'Trie', icon: Network },
      { id: 'segment-tree', label: 'Segment Tree', icon: GitMerge },
      { id: 'fenwick-tree', label: 'Fenwick Tree (BIT)', icon: Binary },
      { id: 'dsu', label: 'Disjoint Set (DSU)', icon: Waypoints },
    ],
  },
  {
    group: 'Algorithms',
    items: [
      { id: 'sorting', label: 'Sorting (8 Algos)', icon: BarChart3 },
      { id: 'searching', label: 'Searching', icon: Search },
      { id: 'recursion', label: 'Recursion & BT', icon: Sparkles },
      { id: 'dp', label: 'Dynamic Prog.', icon: Table2 },
      { id: 'greedy', label: 'Greedy', icon: Zap },
    ],
  },
  {
    group: 'Interactive Labs',
    items: [
      { id: 'memory-lab', label: 'Memory Lab', icon: Cpu },
      { id: 'race-arena', label: 'Algorithm Race', icon: Flag },
      { id: 'dry-run', label: 'Dry Run Table', icon: FileSpreadsheet },
      { id: 'debug-arena', label: 'Debug Arena', icon: Bug },
      { id: 'puzzle-arena', label: 'DSA Puzzles', icon: Puzzle },
      { id: 'playground', label: 'Code Playground', icon: Terminal },
      { id: 'plain-playground', label: 'Plain Playground', icon: Binary },
    ],
  },
  {
    group: 'AI & Career',
    items: [
      { id: 'topic-library', label: '1000+ Question Bank', icon: BookOpen },
      { id: 'master-2500', label: 'Master 2,500 Sheet', icon: Flame },
      { id: 'ai-hub', label: 'AI Ecosystem Hub', icon: Bot },
      { id: 'mock-interview', label: 'AI Mock Interview', icon: MessageSquareCode },
      { id: 'communication-hub', label: 'Communication Hub', icon: Globe },
      { id: 'roadmap', label: 'Learning Roadmap', icon: Compass },
      { id: 'placement', label: 'Placement Prep', icon: Award },
    ],
  },
  {
    group: 'Compete & Account',
    items: [
      { id: 'gamification', label: 'Ranks & Certificates', icon: Trophy },
      { id: 'battle', label: 'Neon DSA Battle', icon: Swords },
      { id: 'profile', label: 'Profile', icon: User },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  mobileOpen,
  onCloseMobile,
  isAdmin,
}) => {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const groups = isAdmin
    ? [
        ...NAV_GROUPS.slice(0, -1),
        {
          group: NAV_GROUPS[NAV_GROUPS.length - 1].group,
          items: [
            ...NAV_GROUPS[NAV_GROUPS.length - 1].items,
            { id: 'admin' as DSAModuleId, label: 'Admin Dashboard', icon: ShieldCheck },
          ],
        },
      ]
    : NAV_GROUPS;

  const toggleGroup = (name: string) => {
    setCollapsed((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const navContent = (
    <div className="flex flex-col h-full py-3 px-3 gap-1">
      <div className="px-3 pb-3 mb-1 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between lg:hidden">
        <span className="font-display font-bold text-base text-slate-900 dark:text-white">
          Modules
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-3 overflow-y-auto pr-0.5" aria-label="DSA Modules">
        {groups.map((grp) => {
          const isCollapsed = Boolean(collapsed[grp.group]);
          return (
            <div key={grp.group} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(grp.group)}
                className="w-full px-3 pb-1 flex items-center justify-between text-[11px] font-semibold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 tracking-wide cursor-pointer"
              >
                <span>{grp.group}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
                />
              </button>

              <AnimatePresence initial={false}>
                {!isCollapsed && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden space-y-0.5"
                  >
                    {grp.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeModule === item.id;
                      return (
                        <motion.button
                          key={item.id}
                          type="button"
                          whileHover={{ x: 3 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            onSelectModule(item.id);
                            onCloseMobile();
                          }}
                          className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-xl text-xs sm:text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            isActive
                              ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40 shadow-[0_0_18px_-6px_rgba(6,182,212,0.5)]'
                              : 'text-slate-600 dark:text-slate-400 border border-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isActive
                                ? 'text-cyan-600 dark:text-cyan-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </motion.button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </nav>

      <div className="pt-2.5 mt-1 border-t border-slate-200 dark:border-slate-800/80 px-3 space-y-1">
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          18 3D Visualizers · 6 Labs · AI Hub · Battles
        </p>
        <p className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
          made by @Vishal😁
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 flex-col border-r border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#070c1a]/90">
        {navContent}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 w-68 max-w-[82vw] h-full bg-white dark:bg-[#070c1a] border-r border-slate-200 dark:border-slate-800 shadow-2xl"
            >
              {navContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
