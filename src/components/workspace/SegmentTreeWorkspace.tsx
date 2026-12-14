import React, { useState } from 'react';
import { Hammer, Search, Edit3, RotateCcw } from 'lucide-react';
import {
  buildSegmentTreeBuildSteps,
  buildSegmentTreeQuerySteps,
  buildSegmentTreeUpdateSteps,
  makeSegmentTreeIdleStep,
} from '../../dsa/segmentTreeEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { CodeLanguage, SegmentTreeStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { SegmentTreeScene3D } from '../three/SegmentTreeScene3D';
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

export const SegmentTreeWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const initialArr = React.useMemo(() => [2, 5, 1, 4, 9, 3, 7, 6], []);
  const [ql, setQl] = useState('1');
  const [qr, setQr] = useState('5');
  const [updIdx, setUpdIdx] = useState('3');
  const [updVal, setUpdVal] = useState('10');
  const [opKey, setOpKey] = useState<'segtree-build' | 'segtree-query' | 'segtree-update'>('segtree-query');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const playback = useStepPlayback<SegmentTreeStepState>(
    [makeSegmentTreeIdleStep(initialArr)],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const currentArr = playback.steps[playback.steps.length - 1]?.state.baseArray ?? initialArr;

  function handleBuild() {
    setErrorMsg(null);
    setOpKey('segtree-build');
    playback.loadSteps(buildSegmentTreeBuildSteps(currentArr));
    onInspect?.('Segment Tree Build', `Built range-sum tree for [${currentArr.join(', ')}]`);
    recordVisualizationOp('segment-tree', 'Segment Tree Build');
  }

  function handleQuery() {
    const l = Number(ql);
    const r = Number(qr);
    if (!Number.isInteger(l) || !Number.isInteger(r) || l < 0 || r >= currentArr.length || l > r) {
      setErrorMsg(`Query range [L, R] must satisfy 0 <= L <= R <= ${currentArr.length - 1}.`);
      return;
    }
    setErrorMsg(null);
    setOpKey('segtree-query');
    playback.loadSteps(buildSegmentTreeQuerySteps(currentArr, l, r));
    onInspect?.('Segment Tree Query', `Range Sum Query [${l}..${r}]`);
    recordVisualizationOp('segment-tree', `Segment Tree Query [${l}..${r}]`);
  }

  function handleUpdate() {
    const idx = Number(updIdx);
    const val = Number(updVal);
    if (!Number.isInteger(idx) || idx < 0 || idx >= currentArr.length || !Number.isInteger(val)) {
      setErrorMsg(`Index must be 0..${currentArr.length - 1} and Value an integer.`);
      return;
    }
    setErrorMsg(null);
    setOpKey('segtree-update');
    playback.loadSteps(buildSegmentTreeUpdateSteps(currentArr, idx, val));
    onInspect?.('Segment Tree Update', `Updated arr[${idx}] = ${val}`);
    recordVisualizationOp('segment-tree', `Segment Tree Update [${idx}]=${val}`);
  }

  function handleReset() {
    setErrorMsg(null);
    playback.loadSteps([makeSegmentTreeIdleStep(initialArr)], false);
  }

  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleBuild}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
              >
                <Hammer className="w-3.5 h-3.5" />
                <span>Build Tree</span>
              </button>

              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-700">
                <span className="text-xs text-slate-500">L</span>
                <input
                  type="number"
                  value={ql}
                  onChange={(e) => setQl(e.target.value)}
                  className="w-12 px-2 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
                <span className="text-xs text-slate-500">R</span>
                <input
                  type="number"
                  value={qr}
                  onChange={(e) => setQr(e.target.value)}
                  className="w-12 px-2 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={handleQuery}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Query Sum</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-700">
                <span className="text-xs text-slate-500">Idx</span>
                <input
                  type="number"
                  value={updIdx}
                  onChange={(e) => setUpdIdx(e.target.value)}
                  className="w-12 px-2 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
                <span className="text-xs text-slate-500">Val</span>
                <input
                  type="number"
                  value={updVal}
                  onChange={(e) => setUpdVal(e.target.value)}
                  className="w-14 px-2 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={handleUpdate}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Point Update</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Default</span>
            </button>
          </div>
          {errorMsg && <p className="text-xs text-rose-500">{errorMsg}</p>}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 1.2, 11.8]}
            caption={curr.description}
          >
            <SegmentTreeScene3D state={curr.state} />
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
        moduleName="Segment Tree"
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
