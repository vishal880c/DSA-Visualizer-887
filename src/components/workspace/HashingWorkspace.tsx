import React, { useState } from 'react';
import { Plus, Search, Trash2, RotateCcw } from 'lucide-react';
import {
  buildHashDeleteSteps,
  buildHashGetSteps,
  buildHashPutSteps,
  createInitialHashState,
  makeHashIdleStep,
} from '../../dsa/hashingEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type {
  CodeLanguage,
  HashCollisionMode,
  HashStepState,
  HashStructureMode,
} from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { HashingScene3D } from '../three/HashingScene3D';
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

export const HashingWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const [structureMode, setStructureMode] = useState<HashStructureMode>('hashmap');
  const [collisionMode, setCollisionMode] = useState<HashCollisionMode>('chaining');
  const [keyInput, setKeyInput] = useState('29');
  const [valInput, setValInput] = useState('500');
  const [opKey, setOpKey] = useState<'hash-put' | 'hash-get' | 'hash-delete'>('hash-put');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const initialState = React.useMemo(() => createInitialHashState('hashmap', 'chaining', 7), []);
  const playback = useStepPlayback<HashStepState>(
    [makeHashIdleStep(initialState)],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const latestState = playback.steps[playback.steps.length - 1]?.state ?? initialState;

  function resetWithModes(nextStruct: HashStructureMode, nextColl: HashCollisionMode) {
    setStructureMode(nextStruct);
    setCollisionMode(nextColl);
    setErrorMsg(null);
    const fresh = createInitialHashState(nextStruct, nextColl, 7);
    playback.loadSteps([makeHashIdleStep(fresh)], false);
  }

  function handlePut() {
    const k = keyInput.trim();
    if (!k) {
      setErrorMsg('Enter a key (e.g. 29 or "cat").');
      return;
    }
    const v = structureMode === 'hashmap' ? Number(valInput.trim() || 0) : null;
    if (structureMode === 'hashmap' && !Number.isFinite(v)) {
      setErrorMsg('Enter a numeric value for HashMap.');
      return;
    }
    setErrorMsg(null);
    setOpKey('hash-put');
    playback.loadSteps(buildHashPutSteps(latestState, k, v));
    onInspect?.('Hash Put', `${structureMode} (${collisionMode}) put key=${k}`);
    recordVisualizationOp('hashing', `Inserted "${k}" into ${structureMode}`);
  }

  function handleGet() {
    const k = keyInput.trim();
    if (!k) {
      setErrorMsg('Enter a key to search.');
      return;
    }
    setErrorMsg(null);
    setOpKey('hash-get');
    playback.loadSteps(buildHashGetSteps(latestState, k));
    onInspect?.('Hash Get', `${structureMode} (${collisionMode}) get key=${k}`);
    recordVisualizationOp('hashing', `Searched "${k}" in ${structureMode}`);
  }

  function handleDelete() {
    const k = keyInput.trim();
    if (!k) {
      setErrorMsg('Enter a key to delete.');
      return;
    }
    setErrorMsg(null);
    setOpKey('hash-delete');
    playback.loadSteps(buildHashDeleteSteps(latestState, k));
    onInspect?.('Hash Delete', `${structureMode} (${collisionMode}) delete key=${k}`);
    recordVisualizationOp('hashing', `Deleted "${k}" from ${structureMode}`);
  }

  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => resetWithModes('hashmap', collisionMode)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    structureMode === 'hashmap' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  HashMap
                </button>
                <button
                  type="button"
                  onClick={() => resetWithModes('hashset', collisionMode)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    structureMode === 'hashset' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  HashSet
                </button>
              </div>

              <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => resetWithModes(structureMode, 'chaining')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    collisionMode === 'chaining' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Chaining
                </button>
                <button
                  type="button"
                  onClick={() => resetWithModes(structureMode, 'probing')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    collisionMode === 'probing' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Linear Probing
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="Key"
                aria-label="Hash key"
                className="w-20 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              {structureMode === 'hashmap' && (
                <input
                  type="number"
                  value={valInput}
                  onChange={(e) => setValInput(e.target.value)}
                  placeholder="Val"
                  aria-label="HashMap value"
                  className="w-20 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              )}
              <button
                type="button"
                onClick={handlePut}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Put</span>
              </button>
              <button
                type="button"
                onClick={handleGet}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Get</span>
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
              <button
                type="button"
                onClick={() => resetWithModes(structureMode, collisionMode)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400">
            {curr.state.lastHashFormula}
          </div>
          {errorMsg && <p className="text-xs text-rose-500 font-medium">{errorMsg}</p>}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 1.8, 10.6]}
            cameraTarget={[0, 0.2, 0]}
            caption={curr.description}
          >
            <HashingScene3D state={curr.state} />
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
        moduleName="HashMap & HashSet"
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
