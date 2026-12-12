import React, { useState } from 'react';
import { Plus, Search, Trash2, Sparkles, RotateCcw } from 'lucide-react';
import {
  buildTrieDeleteSteps,
  buildTrieInsertSteps,
  buildTrieSearchSteps,
  createInitialTrie,
  makeTrieIdleStep,
} from '../../dsa/trieEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { CodeLanguage, TrieStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { TrieScene3D } from '../three/TrieScene3D';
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

const DEFAULT_WORDS = ['cat', 'car', 'card', 'dog', 'door', 'tree'];

export const TrieWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const initialTrie = React.useMemo(() => createInitialTrie(DEFAULT_WORDS), []);
  const [wordInput, setWordInput] = useState('cart');
  const [opKey, setOpKey] = useState<'trie-insert' | 'trie-search' | 'trie-delete'>('trie-insert');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const playback = useStepPlayback<TrieStepState>(
    [makeTrieIdleStep(initialTrie.nodes, initialTrie.rootId)],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  const latest = playback.steps[playback.steps.length - 1]?.state;
  const latestNodes = latest?.nodes ?? initialTrie.nodes;
  const latestRootId = latest?.rootId ?? initialTrie.rootId;

  function cleanWord(): string | null {
    const w = wordInput.trim().toLowerCase().replace(/[^a-z]/g, '');
    if (!w || w.length > 8) {
      setErrorMsg('Enter 1–8 English letters (a–z).');
      return null;
    }
    setErrorMsg(null);
    return w;
  }

  function handleInsert() {
    const w = cleanWord();
    if (!w) return;
    setOpKey('trie-insert');
    playback.loadSteps(buildTrieInsertSteps(latestNodes, latestRootId, w));
    onInspect?.('Trie Insert', `Inserted "${w}"`);
    recordVisualizationOp('trie', `Inserted word "${w}" into Trie`);
  }

  function handleSearch(prefixOnly: boolean) {
    const w = cleanWord();
    if (!w) return;
    setOpKey('trie-search');
    playback.loadSteps(buildTrieSearchSteps(latestNodes, latestRootId, w, prefixOnly));
    onInspect?.(prefixOnly ? 'Trie Prefix' : 'Trie Search', `${prefixOnly ? 'startsWith' : 'search'}("${w}")`);
    recordVisualizationOp('trie', `${prefixOnly ? 'Prefix search' : 'Exact search'} for "${w}"`);
  }

  function handleDelete() {
    const w = cleanWord();
    if (!w) return;
    setOpKey('trie-delete');
    playback.loadSteps(buildTrieDeleteSteps(latestNodes, latestRootId, w));
    onInspect?.('Trie Delete', `Deleted "${w}"`);
    recordVisualizationOp('trie', `Deleted word "${w}" from Trie`);
  }

  function handleReset() {
    setErrorMsg(null);
    const fresh = createInitialTrie(DEFAULT_WORDS);
    playback.loadSteps([makeTrieIdleStep(fresh.nodes, fresh.rootId)], false);
  }

  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={wordInput}
                onChange={(e) => setWordInput(e.target.value)}
                placeholder="word or prefix"
                aria-label="Trie word"
                className="w-32 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleInsert}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Insert</span>
              </button>
              <button
                type="button"
                onClick={() => handleSearch(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Exact Search</span>
              </button>
              <button
                type="button"
                onClick={() => handleSearch(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>StartsWith</span>
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Default Words</span>
            </button>
          </div>

          {curr.state.matchedWords.length > 0 && (
            <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              Words: {curr.state.matchedWords.join(' · ')}
            </div>
          )}
          {errorMsg && <p className="text-xs text-rose-500 font-medium">{errorMsg}</p>}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 1.0, 11.4]}
            cameraTarget={[0, 0.2, 0]}
            caption={curr.description}
          >
            <TrieScene3D state={curr.state} />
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
        moduleName="Trie (Prefix Tree)"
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
