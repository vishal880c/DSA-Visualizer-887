import React, { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { buildStringSteps, makeStringIdleStep } from '../../dsa/stringEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { AlgorithmStep, CodeLanguage, StringAlgorithm, StringStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { StringScene3D } from '../three/StringScene3D';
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

export const StringWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const [algorithm, setAlgorithm] = useState<StringAlgorithm>('kmp');
  const [textInput, setTextInput] = useState('ABABDABACDABABCABAB');
  const [patternInput, setPatternInput] = useState('ABABCABAB');

  const playback = useStepPlayback<StringStepState>(
    [makeStringIdleStep('ABABDABACDABABCABAB', 'ABABCABAB', 'kmp')],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  function handleSelectAlg(alg: StringAlgorithm) {
    setAlgorithm(alg);
    const nextText = alg === 'palindrome' ? 'RACECAR' : textInput;
    if (alg === 'palindrome') setTextInput('RACECAR');
    playback.loadSteps([makeStringIdleStep(nextText, patternInput, alg)], false);
  }

  function handleRun() {
    const cleanText = textInput.trim().slice(0, 22) || 'ABABABCAB';
    const cleanPat = patternInput.trim().slice(0, 10) || 'ABABC';
    const steps: AlgorithmStep<StringStepState>[] = buildStringSteps(cleanText, cleanPat, algorithm);
    playback.loadSteps(steps);
    onInspect?.(`String ${algorithm.toUpperCase()}`, `Text="${cleanText}", Pattern="${cleanPat}"`);
    recordVisualizationOp('strings', `Ran ${algorithm.toUpperCase()} on "${cleanText}"`);
  }

  function handleReset() {
    const t = algorithm === 'palindrome' ? 'RACECAR' : 'ABABDABACDABABCABAB';
    const p = 'ABABCABAB';
    setTextInput(t);
    setPatternInput(p);
    playback.loadSteps([makeStringIdleStep(t, p, algorithm)], false);
  }

  const opKey =
    algorithm === 'kmp' ? 'str-kmp' : algorithm === 'rabin-karp' ? 'str-rabin-karp' : 'str-palindrome';
  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-900">
              {(
                [
                  { id: 'kmp', label: 'KMP Search' },
                  { id: 'rabin-karp', label: 'Rabin-Karp' },
                  { id: 'palindrome', label: 'Palindrome' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectAlg(opt.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    algorithm === opt.id
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-cyan-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={textInput}
                maxLength={22}
                onChange={(e) => setTextInput(e.target.value.toUpperCase())}
                aria-label="Text string"
                placeholder="Text"
                className="w-44 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              {algorithm !== 'palindrome' && (
                <input
                  type="text"
                  value={patternInput}
                  maxLength={10}
                  onChange={(e) => setPatternInput(e.target.value.toUpperCase())}
                  aria-label="Pattern string"
                  placeholder="Pattern"
                  className="w-32 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              )}
              <button
                type="button"
                onClick={handleRun}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Default</span>
              </button>
            </div>
          </div>

          {algorithm === 'kmp' && curr.state.lpsTable.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-mono">
              <span className="text-slate-500 dark:text-slate-400 mr-1">LPS Table:</span>
              {curr.state.lpsTable.map((val, idx) => (
                <span
                  key={`lps-${idx}`}
                  className={`px-2 py-0.5 rounded border ${
                    curr.state.patternIndex === idx
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300 font-bold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {curr.state.pattern[idx]}:{val}
                </span>
              ))}
            </div>
          )}

          {algorithm === 'rabin-karp' && curr.state.patternHash !== null && (
            <div className="flex items-center gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-mono">
              <span className="text-cyan-400">Pattern Hash = {curr.state.patternHash}</span>
              <span className="text-purple-400">Window Hash = {curr.state.textHash}</span>
            </div>
          )}
        </div>

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 1.4, 12.2]}
            caption={curr.description}
          >
            <StringScene3D state={curr.state} />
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
        moduleName="Strings & Pattern Matching"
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
