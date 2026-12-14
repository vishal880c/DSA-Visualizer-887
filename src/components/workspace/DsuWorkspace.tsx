import React, { useState } from 'react';
import { GitMerge, Search, RotateCcw } from 'lucide-react';
import {
  buildDsuFindSteps,
  buildDsuUnionSteps,
  createInitialDsuState,
  makeDsuIdleStep,
} from '../../dsa/dsuEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { CodeLanguage, DsuStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { DsuScene3D } from '../three/DsuScene3D';
import { PlaybackControls } from './PlaybackControls';
import { InspectorPanel } from './InspectorPanel';

interface WorkspaceSharedProps {
  isDark: boolean;
  language: CodeLanguage;
  onLanguageChange: (lang: CodeLanguage) => void;
  defaultSpeed: number;
  autoPlay: boolean;
  onStepAdvance: () => void;
  onQuizSolved: () => void;
  onInspect?: (action: string, details: string) => void;
}

export const DsuWorkspace: React.FC<WorkspaceSharedProps> = ({
  isDark,
  language,
  onLanguageChange,
  defaultSpeed,
  autoPlay,
  onStepAdvance,
  onQuizSolved,
  onInspect,
}) => {
  const { recordVisualizationOp } = useProgress();
  const [nodeA, setNodeA] = useState('0');
  const [nodeB, setNodeB] = useState('1');
  const [findX, setFindX] = useState('0');
  const [opKey, setOpKey] = useState<'dsu-union' | 'dsu-find'>('dsu-union');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const playback = useStepPlayback<DsuStepState>(
    [makeDsuIdleStep(createInitialDsuState(8))],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const latestState = playback.steps[playback.steps.length - 1]?.state ?? createInitialDsuState(8);

  function handleUnion() {
    const a = Number(nodeA);
    const b = Number(nodeB);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || a >= 8 || b < 0 || b >= 8) {
      setErrorMsg('Elements must be between 0 and 7.');
      return;
    }
    setErrorMsg(null);
    setOpKey('dsu-union');
    playback.loadSteps(buildDsuUnionSteps(latestState, a, b));
    onInspect?.('DSU Union', `Union(${a}, ${b})`);
    recordVisualizationOp('dsu', `DSU Union(${a}, ${b})`);
  }

  function handleFind() {
    const x = Number(findX);
    if (!Number.isInteger(x) || x < 0 || x >= 8) {
      setErrorMsg('Element must be between 0 and 7.');
      return;
    }
    setErrorMsg(null);
    setOpKey('dsu-find');
    playback.loadSteps(buildDsuFindSteps(latestState, x));
    onInspect?.('DSU Find', `Find(${x}) with Path Compression`);
    recordVisualizationOp('dsu', `DSU Find(${x})`);
  }

  function handleReset() {
    setErrorMsg(null);
    playback.loadSteps([makeDsuIdleStep(createInitialDsuState(8))], false);
  }

  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">A</span>
              <input
                type="number"
                value={nodeA}
                onChange={(e) => setNodeA(e.target.value)}
                className="w-12 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
              <span className="text-xs text-slate-500">B</span>
              <input
                type="number"
                value={nodeB}
                onChange={(e) => setNodeB(e.target.value)}
                className="w-12 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={handleUnion}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
              >
                <GitMerge className="w-3.5 h-3.5" />
                <span>Union(A, B)</span>
              </button>

              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-700">
                <span className="text-xs text-slate-500">X</span>
                <input
                  type="number"
                  value={findX}
                  onChange={(e) => setFindX(e.target.value)}
                  className="w-12 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={handleFind}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Find(X)</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Forest</span>
            </button>
          </div>
          {errorMsg && <p className="text-xs text-rose-500">{errorMsg}</p>}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 1.4, 11.4]}
            caption={curr.description}
          >
            <DsuScene3D state={curr.state} />
          </VisualizerCanvas>
        </div>

        <PlaybackControls
          isPlaying={playback.isPlaying}
          currentStepIndex={playback.currentIndex}
          totalSteps={playback.steps.length}
          speed={playback.speed}
          onPlay={playback.play}
          onPause={playback.pause}
          onNext={playback.next}
          onPrev={playback.prev}
          onReset={playback.reset}
          onSeek={playback.seek}
          onSpeedChange={playback.setSpeed}
        />
      </div>

      <InspectorPanel
        moduleName="Disjoint Set Union (DSU)"
        operationName={snippet.title}
        snippet={snippet}
        language={language}
        onLanguageChange={onLanguageChange}
        activeLineJava={curr.activeLineJava}
        activeLinePython={curr.activeLinePython}
        stepDescription={curr.description}
        stateSummary={curr.stateSummary}
        variables={curr.variables}
        steps={playback.steps}
        currentStepIndex={playback.currentIndex}
        onSeekStep={playback.seek}
        onQuizSolved={onQuizSolved}
        onInspect={onInspect}
      />
    </div>
  );
};
