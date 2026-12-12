import React from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  Grid3x3,
  Layers,
  ArrowLeftRight,
  Link2,
  GitFork,
  Share2,
  Pyramid,
  Hash,
  Network,
  BarChart3,
  Search,
  Sparkles,
  Table2,
  Zap,
  Terminal,
  Award,
  Settings,
  ShieldCheck,
  X,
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
      { id: 'student-dashboard', label: 'Student Progress', icon: GraduationCap },
    ],
  },
  {
    group: 'Linear & Lists',
    items: [
      { id: 'arrays', label: 'Arrays', icon: Grid3x3 },
      { id: 'stack', label: 'Stack', icon: Layers },
      { id: 'queue', label: 'Queue', icon: ArrowLeftRight },
      { id: 'linked-list', label: 'Linked List', icon: Link2 },
    ],
  },
  {
    group: 'Trees, Graphs & Hashing',
    items: [
      { id: 'trees', label: 'Trees & BST', icon: GitFork },
      { id: 'graphs', label: 'Graphs', icon: Share2 },
      { id: 'heap', label: 'Heap & PQ', icon: Pyramid },
      { id: 'hashing', label: 'HashMap & Set', icon: Hash },
      { id: 'trie', label: 'Trie', icon: Network },
    ],
  },
  {
    group: 'Algorithms',
    items: [
      { id: 'sorting', label: 'Sorting', icon: BarChart3 },
      { id: 'searching', label: 'Searching', icon: Search },
      { id: 'recursion', label: 'Recursion & BT', icon: Sparkles },
      { id: 'dp', label: 'Dynamic Prog.', icon: Table2 },
      { id: 'greedy', label: 'Greedy', icon: Zap },
    ],
  },
  {
    group: 'Practice & Tools',
    items: [
      { id: 'playground', label: 'Code Playground', icon: Terminal },
      { id: 'placement', label: 'Placement Prep', icon: Award },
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

      <nav className="flex-1 space-y-4 overflow-y-auto pr-0.5" aria-label="DSA Modules">
        {groups.map((grp) => (
          <div key={grp.group} className="space-y-0.5">
            <div className="px-3 pb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 tracking-wide">
              {grp.group}
            </div>
            {grp.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectModule(item.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40 shadow-[0_0_18px_-6px_rgba(6,182,212,0.5)]'
                      : 'text-slate-600 dark:text-slate-400 border border-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="pt-2.5 mt-1 border-t border-slate-200 dark:border-slate-800/80 px-3">
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          14 3D Visualizers · Playground · 1,000 MCQs
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex lg:w-60 lg:shrink-0 flex-col border-r border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#070c1a]/90">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full bg-white dark:bg-[#070c1a] border-r border-slate-200 dark:border-slate-800">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
