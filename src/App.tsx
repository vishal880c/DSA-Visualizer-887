import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import type { CodeLanguage, DSAModuleId } from './dsa/types';
import { useAuth } from './contexts/AuthContext';
import { useProgress } from './contexts/ProgressContext';
import { TopNav } from './components/layout/TopNav';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardView } from './components/views/DashboardView';
import { LoginGate } from './components/auth/LoginGate';
import { AiChatbotWidget } from './components/common/AiChatbotWidget';

// Lazy-load workspaces and ecosystem views for fast initial load and clean code splitting
const StudentDashboardView = lazy(() =>
  import('./components/views/StudentDashboardView').then((m) => ({ default: m.StudentDashboardView })),
);
const CodePlaygroundView = lazy(() =>
  import('./components/views/CodePlaygroundView').then((m) => ({ default: m.CodePlaygroundView })),
);
const TopicLibraryView = lazy(() =>
  import('./components/views/TopicLibraryView').then((m) => ({ default: m.TopicLibraryView })),
);
const Master2500View = lazy(() =>
  import('./components/views/Master2500View').then((m) => ({ default: m.Master2500View })),
);
const PlacementPrepView = lazy(() =>
  import('./components/views/PlacementPrepView').then((m) => ({ default: m.PlacementPrepView })),
);
const SettingsView = lazy(() =>
  import('./components/views/SettingsView').then((m) => ({ default: m.SettingsView })),
);
const AdminDashboardView = lazy(() =>
  import('./components/views/AdminDashboardView').then((m) => ({ default: m.AdminDashboardView })),
);
const MemoryLabView = lazy(() =>
  import('./components/views/MemoryLabView').then((m) => ({ default: m.MemoryLabView })),
);
const RaceArenaView = lazy(() =>
  import('./components/views/RaceArenaView').then((m) => ({ default: m.RaceArenaView })),
);
const DryRunView = lazy(() =>
  import('./components/views/DryRunView').then((m) => ({ default: m.DryRunView })),
);
const DebugArenaView = lazy(() =>
  import('./components/views/DebugArenaView').then((m) => ({ default: m.DebugArenaView })),
);
const PuzzleArenaView = lazy(() =>
  import('./components/views/PuzzleArenaView').then((m) => ({ default: m.PuzzleArenaView })),
);
const AiHubView = lazy(() =>
  import('./components/views/AiHubView').then((m) => ({ default: m.AiHubView })),
);
const MockInterviewView = lazy(() =>
  import('./components/views/MockInterviewView').then((m) => ({ default: m.MockInterviewView })),
);
const CommunicationHubView = lazy(() =>
  import('./components/views/CommunicationHubView').then((m) => ({ default: m.CommunicationHubView })),
);
const RoadmapView = lazy(() =>
  import('./components/views/RoadmapView').then((m) => ({ default: m.RoadmapView })),
);
const GamificationView = lazy(() =>
  import('./components/views/GamificationView').then((m) => ({ default: m.GamificationView })),
);
const BattleArenaView = lazy(() =>
  import('./components/views/BattleArenaView').then((m) => ({ default: m.BattleArenaView })),
);
const ProfileView = lazy(() =>
  import('./components/views/ProfileView').then((m) => ({ default: m.ProfileView })),
);

const ArrayWorkspace = lazy(() =>
  import('./components/workspace/ArrayWorkspace').then((m) => ({ default: m.ArrayWorkspace })),
);
const StringWorkspace = lazy(() =>
  import('./components/workspace/StringWorkspace').then((m) => ({ default: m.StringWorkspace })),
);
const StackWorkspace = lazy(() =>
  import('./components/workspace/StackWorkspace').then((m) => ({ default: m.StackWorkspace })),
);
const QueueWorkspace = lazy(() =>
  import('./components/workspace/QueueWorkspace').then((m) => ({ default: m.QueueWorkspace })),
);
const LinkedListWorkspace = lazy(() =>
  import('./components/workspace/LinkedListWorkspace').then((m) => ({ default: m.LinkedListWorkspace })),
);
const TreeWorkspace = lazy(() =>
  import('./components/workspace/TreeWorkspace').then((m) => ({ default: m.TreeWorkspace })),
);
const GraphWorkspace = lazy(() =>
  import('./components/workspace/GraphWorkspace').then((m) => ({ default: m.GraphWorkspace })),
);
const HeapWorkspace = lazy(() =>
  import('./components/workspace/HeapWorkspace').then((m) => ({ default: m.HeapWorkspace })),
);
const HashingWorkspace = lazy(() =>
  import('./components/workspace/HashingWorkspace').then((m) => ({ default: m.HashingWorkspace })),
);
const TrieWorkspace = lazy(() =>
  import('./components/workspace/TrieWorkspace').then((m) => ({ default: m.TrieWorkspace })),
);
const SegmentTreeWorkspace = lazy(() =>
  import('./components/workspace/SegmentTreeWorkspace').then((m) => ({ default: m.SegmentTreeWorkspace })),
);
const FenwickWorkspace = lazy(() =>
  import('./components/workspace/FenwickWorkspace').then((m) => ({ default: m.FenwickWorkspace })),
);
const DsuWorkspace = lazy(() =>
  import('./components/workspace/DsuWorkspace').then((m) => ({ default: m.DsuWorkspace })),
);
const SortingWorkspace = lazy(() =>
  import('./components/workspace/SortingWorkspace').then((m) => ({ default: m.SortingWorkspace })),
);
const SearchingWorkspace = lazy(() =>
  import('./components/workspace/SearchingWorkspace').then((m) => ({ default: m.SearchingWorkspace })),
);
const RecursionWorkspace = lazy(() =>
  import('./components/workspace/RecursionWorkspace').then((m) => ({ default: m.RecursionWorkspace })),
);
const DpWorkspace = lazy(() =>
  import('./components/workspace/DpWorkspace').then((m) => ({ default: m.DpWorkspace })),
);
const GreedyWorkspace = lazy(() =>
  import('./components/workspace/GreedyWorkspace').then((m) => ({ default: m.GreedyWorkspace })),
);

interface StoredPrefs {
  isDark: boolean;
  language: CodeLanguage;
  speed: number;
  autoPlay: boolean;
}

interface StoredStats {
  stepsExecuted: number;
  quizzesCompleted: number;
  visitedModules: DSAModuleId[];
}

const PREFS_KEY = 'neon_dsa_prefs_v1';
const STATS_KEY = 'neon_dsa_stats_v1';

const DSA_MODULE_SET = new Set<DSAModuleId>([
  'arrays',
  'strings',
  'stack',
  'queue',
  'linked-list',
  'trees',
  'graphs',
  'heap',
  'hashing',
  'trie',
  'segment-tree',
  'fenwick-tree',
  'dsu',
  'sorting',
  'searching',
  'recursion',
  'dp',
  'greedy',
]);

function loadPrefs(): StoredPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        isDark: typeof parsed.isDark === 'boolean' ? parsed.isDark : true,
        language: parsed.language === 'python' ? 'python' : 'java',
        speed: typeof parsed.speed === 'number' ? parsed.speed : 1,
        autoPlay: typeof parsed.autoPlay === 'boolean' ? parsed.autoPlay : true,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { isDark: true, language: 'java', speed: 1, autoPlay: true };
}

function loadStats(): StoredStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        stepsExecuted: Number(parsed.stepsExecuted) || 0,
        quizzesCompleted: Number(parsed.quizzesCompleted) || 0,
        visitedModules: Array.isArray(parsed.visitedModules) ? parsed.visitedModules : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return { stepsExecuted: 0, quizzesCompleted: 0, visitedModules: [] };
}

const ModuleLoadingSkeleton = () => (
  <div className="flex-1 p-6 space-y-4 animate-pulse">
    <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50" />
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 h-80 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50" />
      <div className="h-80 rounded-2xl bg-slate-200/70 dark:bg-slate-800/50" />
    </div>
  </div>
);

export default function App() {
  const { authReady, user, isAdmin, authBusy, authError, clearAuthError, loginWithGoogle, logInspection } =
    useAuth();
  const { recordModuleVisit, recordStepAdvance, resetProgress } = useProgress();
  const [prefs, setPrefs] = useState<StoredPrefs>(loadPrefs);
  const [stats, setStats] = useState<StoredStats>(loadStats);
  const [activeModule, setActiveModule] = useState<DSAModuleId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {
      // ignore
    }
  }, [stats]);

  useEffect(() => {
    if (!user) {
      setActiveModule('dashboard');
      setMobileMenuOpen(false);
    }
  }, [user]);

  const handleSelectModule = useCallback(
    (id: DSAModuleId, topicTitle?: string) => {
      setActiveModule(id);
      if (DSA_MODULE_SET.has(id)) {
        recordModuleVisit(id);
        setStats((prev) =>
          prev.visitedModules.includes(id)
            ? prev
            : { ...prev, visitedModules: [...prev.visitedModules, id] },
        );
      }
      if (user && id !== 'admin' && id !== 'dashboard') {
        void logInspection(
          id as Exclude<DSAModuleId, 'admin'>,
          'Open Module',
          topicTitle ? `Opened ${id} via ${topicTitle}` : `Opened ${id} workspace`,
        );
      }
    },
    [user, logInspection, recordModuleVisit],
  );

  const handleInspect = useCallback(
    (action: string, details: string) => {
      if (!user || activeModule === 'admin') return;
      void logInspection(activeModule as Exclude<DSAModuleId, 'admin'>, action, details);
    },
    [user, activeModule, logInspection],
  );

  const handleStepAdvance = useCallback(() => {
    recordStepAdvance();
    setStats((prev) => ({ ...prev, stepsExecuted: prev.stepsExecuted + 1 }));
  }, [recordStepAdvance]);

  const handleQuizSolved = useCallback(() => {
    setStats((prev) => ({ ...prev, quizzesCompleted: prev.quizzesCompleted + 1 }));
  }, []);

  const handleResetProgress = useCallback(() => {
    resetProgress();
    const reset: StoredStats = {
      stepsExecuted: 0,
      quizzesCompleted: 0,
      visitedModules: DSA_MODULE_SET.has(activeModule) ? [activeModule] : [],
    };
    setStats(reset);
  }, [activeModule, resetProgress]);

  const workspaceProps = {
    isDark: prefs.isDark,
    language: prefs.language,
    onLanguageChange: (language: CodeLanguage) => setPrefs((p) => ({ ...p, language })),
    defaultSpeed: prefs.speed,
    autoPlay: prefs.autoPlay,
    onStepAdvance: handleStepAdvance,
    onQuizSolved: handleQuizSolved,
    onInspect: handleInspect,
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-[#040711] text-slate-700 dark:text-slate-200">
        <Loader2 className="w-7 h-7 animate-spin text-cyan-500" />
        <p className="text-sm font-medium">Verifying your session...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginGate
        isDark={prefs.isDark}
        onToggleTheme={() => setPrefs((p) => ({ ...p, isDark: !p.isDark }))}
        onLogin={loginWithGoogle}
        authBusy={authBusy}
        authError={authError}
        onClearError={clearAuthError}
      />
    );
  }

  return (
    <div className="min-h-screen xl:h-screen flex flex-col bg-slate-50 dark:bg-[#040711] text-slate-900 dark:text-slate-100 xl:overflow-hidden relative">
      {/* Subtle Ambient Animated Glow Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-36 left-[12%] w-[420px] h-[260px] rounded-full bg-cyan-500/10 dark:bg-cyan-500/8 blur-3xl animate-ambient-float" />
        <div className="absolute -bottom-32 right-[6%] w-[460px] h-[280px] rounded-full bg-blue-600/10 dark:bg-purple-600/8 blur-3xl animate-ambient-drift" />
      </div>

      <TopNav
        isDark={prefs.isDark}
        onToggleTheme={() => setPrefs((p) => ({ ...p, isDark: !p.isDark }))}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onNavigate={(mod, topicTitle) => handleSelectModule(mod, topicTitle)}
        stats={{
          stepsExecuted: stats.stepsExecuted,
          quizzesCompleted: stats.quizzesCompleted,
          modulesVisited: stats.visitedModules.length,
        }}
        onOpenSettings={() => handleSelectModule('settings')}
      />

      {authError && (
        <div className="px-4 py-2 bg-rose-500/15 border-b border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{authError}</span>
          </div>
          <button
            type="button"
            onClick={clearAuthError}
            aria-label="Dismiss auth message"
            className="p-1 rounded hover:bg-rose-500/20 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex-1 flex min-h-0 relative z-10">
        <Sidebar
          activeModule={activeModule}
          onSelectModule={(mod) => handleSelectModule(mod)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          isAdmin={isAdmin}
        />

        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 flex flex-col min-w-0 min-h-0"
            >
              <Suspense fallback={<ModuleLoadingSkeleton />}>
            {activeModule === 'dashboard' && (
              <DashboardView onNavigate={(mod) => handleSelectModule(mod)} stats={stats} />
            )}
            {activeModule === 'student-dashboard' && (
              <StudentDashboardView onNavigate={(mod) => handleSelectModule(mod)} />
            )}

            {/* 18 Interactive 3D DSA Visualizers */}
            {activeModule === 'arrays' && <ArrayWorkspace {...workspaceProps} />}
            {activeModule === 'strings' && <StringWorkspace {...workspaceProps} />}
            {activeModule === 'stack' && <StackWorkspace {...workspaceProps} />}
            {activeModule === 'queue' && <QueueWorkspace {...workspaceProps} />}
            {activeModule === 'linked-list' && <LinkedListWorkspace {...workspaceProps} />}
            {activeModule === 'trees' && <TreeWorkspace {...workspaceProps} />}
            {activeModule === 'graphs' && <GraphWorkspace {...workspaceProps} />}
            {activeModule === 'heap' && <HeapWorkspace {...workspaceProps} />}
            {activeModule === 'hashing' && <HashingWorkspace {...workspaceProps} />}
            {activeModule === 'trie' && <TrieWorkspace {...workspaceProps} />}
            {activeModule === 'segment-tree' && <SegmentTreeWorkspace {...workspaceProps} />}
            {activeModule === 'fenwick-tree' && <FenwickWorkspace {...workspaceProps} />}
            {activeModule === 'dsu' && <DsuWorkspace {...workspaceProps} />}
            {activeModule === 'sorting' && <SortingWorkspace {...workspaceProps} />}
            {activeModule === 'searching' && <SearchingWorkspace {...workspaceProps} />}
            {activeModule === 'recursion' && <RecursionWorkspace {...workspaceProps} />}
            {activeModule === 'dp' && <DpWorkspace {...workspaceProps} />}
            {activeModule === 'greedy' && <GreedyWorkspace {...workspaceProps} />}

            {/* Interactive Labs & Arenas */}
            {activeModule === 'memory-lab' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <MemoryLabView defaultLanguage={prefs.language} onInspect={handleInspect} />
              </div>
            )}
            {activeModule === 'race-arena' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <RaceArenaView onInspect={handleInspect} />
              </div>
            )}
            {activeModule === 'dry-run' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <DryRunView defaultLanguage={prefs.language} onInspect={handleInspect} />
              </div>
            )}
            {activeModule === 'debug-arena' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <DebugArenaView onInspect={handleInspect} />
              </div>
            )}
            {activeModule === 'puzzle-arena' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <PuzzleArenaView onInspect={handleInspect} />
              </div>
            )}
            {(activeModule === 'playground' || activeModule === 'plain-playground') && (
              <CodePlaygroundView
                key={activeModule}
                defaultLanguage={prefs.language}
                initialMode={activeModule === 'plain-playground' ? 'plain' : 'full'}
                onInspect={handleInspect}
              />
            )}

            {/* AI & Career */}
            {activeModule === 'ai-hub' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <AiHubView defaultLanguage={prefs.language} onInspect={handleInspect} />
              </div>
            )}
            {activeModule === 'mock-interview' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <MockInterviewView defaultLanguage={prefs.language} onInspect={handleInspect} />
              </div>
            )}
            {activeModule === 'communication-hub' && (
              <CommunicationHubView onInspect={handleInspect} />
            )}
            {activeModule === 'roadmap' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <RoadmapView
                  onNavigateModule={(mod) => handleSelectModule(mod)}
                  onInspect={handleInspect}
                />
              </div>
            )}
            {activeModule === 'topic-library' && (
              <TopicLibraryView
                onNavigateModule={(mod, topicTitle) => handleSelectModule(mod, topicTitle)}
                onInspect={handleInspect}
              />
            )}
            {activeModule === 'master-2500' && (
              <Master2500View
                onNavigateModule={(mod, topicTitle) => handleSelectModule(mod, topicTitle)}
                onInspect={handleInspect}
              />
            )}
            {activeModule === 'placement' && (
              <PlacementPrepView
                defaultLanguage={prefs.language}
                onNavigateModule={(mod) => handleSelectModule(mod)}
                onInspect={handleInspect}
              />
            )}

            {/* Compete & Account */}
            {activeModule === 'gamification' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <GamificationView onInspect={handleInspect} />
              </div>
            )}
            {activeModule === 'battle' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <BattleArenaView defaultLanguage={prefs.language} onInspect={handleInspect} />
              </div>
            )}
            {activeModule === 'profile' && (
              <ProfileView
                onNavigate={(mod) => handleSelectModule(mod)}
                onInspect={handleInspect}
              />
            )}
            {activeModule === 'admin' && <AdminDashboardView />}
            {activeModule === 'settings' && (
              <SettingsView
                isDark={prefs.isDark}
                onToggleTheme={(isDark) => setPrefs((p) => ({ ...p, isDark }))}
                defaultLanguage={prefs.language}
                onChangeDefaultLanguage={(language) => setPrefs((p) => ({ ...p, language }))}
                defaultSpeed={prefs.speed}
                onChangeDefaultSpeed={(speed) => setPrefs((p) => ({ ...p, speed }))}
                autoPlayOnOperation={prefs.autoPlay}
                onChangeAutoPlay={(autoPlay) => setPrefs((p) => ({ ...p, autoPlay }))}
                onResetProgress={handleResetProgress}
              />
            )}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <AiChatbotWidget
        activeModule={activeModule}
        userName={user.displayName || user.email?.split('@')[0] || 'Learner'}
      />
    </div>
  );
}
