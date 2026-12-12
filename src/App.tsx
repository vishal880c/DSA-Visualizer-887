import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import type { CodeLanguage, DSAModuleId } from './dsa/types';
import { useAuth } from './contexts/AuthContext';
import { useProgress } from './contexts/ProgressContext';
import { TopNav } from './components/layout/TopNav';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardView } from './components/views/DashboardView';
import { StudentDashboardView } from './components/views/StudentDashboardView';
import { CodePlaygroundView } from './components/views/CodePlaygroundView';
import { PlacementPrepView } from './components/views/PlacementPrepView';
import { SettingsView } from './components/views/SettingsView';
import { AdminDashboardView } from './components/views/AdminDashboardView';
import { ArrayWorkspace } from './components/workspace/ArrayWorkspace';
import { StackWorkspace } from './components/workspace/StackWorkspace';
import { QueueWorkspace } from './components/workspace/QueueWorkspace';
import { LinkedListWorkspace } from './components/workspace/LinkedListWorkspace';
import { TreeWorkspace } from './components/workspace/TreeWorkspace';
import { GraphWorkspace } from './components/workspace/GraphWorkspace';
import { HeapWorkspace } from './components/workspace/HeapWorkspace';
import { HashingWorkspace } from './components/workspace/HashingWorkspace';
import { TrieWorkspace } from './components/workspace/TrieWorkspace';
import { SortingWorkspace } from './components/workspace/SortingWorkspace';
import { SearchingWorkspace } from './components/workspace/SearchingWorkspace';
import { RecursionWorkspace } from './components/workspace/RecursionWorkspace';
import { DpWorkspace } from './components/workspace/DpWorkspace';
import { GreedyWorkspace } from './components/workspace/GreedyWorkspace';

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
  'stack',
  'queue',
  'linked-list',
  'trees',
  'graphs',
  'heap',
  'hashing',
  'trie',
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

export default function App() {
  const { user, isAdmin, authError, clearAuthError, logInspection } = useAuth();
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
        if (user) {
          void logInspection(
            id as Exclude<DSAModuleId, 'admin'>,
            'Open Module',
            topicTitle ? `Opened ${id} via ${topicTitle}` : `Opened ${id} visualizer`,
          );
        }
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

  return (
    <div className="min-h-screen xl:h-screen flex flex-col bg-slate-50 dark:bg-[#040711] text-slate-900 dark:text-slate-100 xl:overflow-hidden">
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
        <div className="px-4 py-2 bg-rose-500/15 border-b border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-3">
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

      <div className="flex-1 flex min-h-0">
        <Sidebar
          activeModule={activeModule}
          onSelectModule={(mod) => handleSelectModule(mod)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          isAdmin={isAdmin}
        />

        <main className="flex-1 flex flex-col min-w-0 min-h-0">
          {activeModule === 'dashboard' && (
            <DashboardView onNavigate={(mod) => handleSelectModule(mod)} stats={stats} />
          )}
          {activeModule === 'student-dashboard' && (
            <StudentDashboardView onNavigate={(mod) => handleSelectModule(mod)} />
          )}
          {activeModule === 'arrays' && <ArrayWorkspace {...workspaceProps} />}
          {activeModule === 'stack' && <StackWorkspace {...workspaceProps} />}
          {activeModule === 'queue' && <QueueWorkspace {...workspaceProps} />}
          {activeModule === 'linked-list' && <LinkedListWorkspace {...workspaceProps} />}
          {activeModule === 'trees' && <TreeWorkspace {...workspaceProps} />}
          {activeModule === 'graphs' && <GraphWorkspace {...workspaceProps} />}
          {activeModule === 'heap' && <HeapWorkspace {...workspaceProps} />}
          {activeModule === 'hashing' && <HashingWorkspace {...workspaceProps} />}
          {activeModule === 'trie' && <TrieWorkspace {...workspaceProps} />}
          {activeModule === 'sorting' && <SortingWorkspace {...workspaceProps} />}
          {activeModule === 'searching' && <SearchingWorkspace {...workspaceProps} />}
          {activeModule === 'recursion' && <RecursionWorkspace {...workspaceProps} />}
          {activeModule === 'dp' && <DpWorkspace {...workspaceProps} />}
          {activeModule === 'greedy' && <GreedyWorkspace {...workspaceProps} />}
          {activeModule === 'playground' && (
            <CodePlaygroundView defaultLanguage={prefs.language} onInspect={handleInspect} />
          )}
          {activeModule === 'placement' && (
            <PlacementPrepView
              defaultLanguage={prefs.language}
              onNavigateModule={(mod) => handleSelectModule(mod)}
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
        </main>
      </div>
    </div>
  );
}
