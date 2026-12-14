import React, { useState } from 'react';
import { Play, RotateCcw, Share2 } from 'lucide-react';
import { GRAPH_PRESETS, buildGraphSteps, makeGraphIdleStep } from '../../dsa/graphEngine';
import { CODE_CATALOG } from '../../dsa/codeCatalog';
import type { CodeLanguage, GraphAlgorithm, GraphStepState } from '../../dsa/types';
import { useStepPlayback } from '../../hooks/useStepPlayback';
import { useProgress } from '../../contexts/ProgressContext';
import { VisualizerCanvas } from '../three/VisualizerCanvas';
import { GraphScene3D } from '../three/GraphScene3D';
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

const ALG_OPTIONS: { id: GraphAlgorithm; label: string; opKey: string }[] = [
  { id: 'bfs', label: 'BFS', opKey: 'graph-bfs' },
  { id: 'dfs', label: 'DFS', opKey: 'graph-dfs' },
  { id: 'dijkstra', label: 'Dijkstra', opKey: 'graph-dijkstra' },
  { id: 'bellman-ford', label: 'Bellman-Ford', opKey: 'graph-bellman-ford' },
  { id: 'floyd-warshall', label: 'Floyd-Warshall', opKey: 'graph-floyd-warshall' },
  { id: 'prim', label: "Prim's MST", opKey: 'graph-prim' },
  { id: 'kruskal', label: "Kruskal's MST", opKey: 'graph-kruskal' },
];

export const GraphWorkspace: React.FC<WorkspaceSharedProps> = ({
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
  const [presetIdx, setPresetIdx] = useState(0);
  const [algorithm, setAlgorithm] = useState<GraphAlgorithm>('bfs');
  const [startNode, setStartNode] = useState('A');
  const [targetNode, setTargetNode] = useState('F');

  const preset = GRAPH_PRESETS[presetIdx];

  const playback = useStepPlayback<GraphStepState>(
    [makeGraphIdleStep(preset.nodes, preset.edges, preset.directed, 'bfs')],
    defaultSpeed,
    autoPlay,
    onStepAdvance,
  );

  function handlePresetChange(idx: number) {
    setPresetIdx(idx);
    const p = GRAPH_PRESETS[idx];
    setStartNode(p.nodes[0].id);
    setTargetNode(p.nodes[p.nodes.length - 1].id);
    playback.loadSteps([makeGraphIdleStep(p.nodes, p.edges, p.directed, algorithm)], false);
  }

  function handleRun(nextAlg: GraphAlgorithm = algorithm) {
    setAlgorithm(nextAlg);
    const steps = buildGraphSteps(
      preset.nodes,
      preset.edges,
      preset.directed,
      nextAlg,
      startNode,
      targetNode,
    );
    playback.loadSteps(steps);
    const label = ALG_OPTIONS.find((a) => a.id === nextAlg)?.label ?? nextAlg;
    onInspect?.(`Graph ${label}`, `${preset.name} (${startNode} → ${targetNode})`);
    recordVisualizationOp('graphs', `Ran Graph ${label} on ${preset.name}`);
  }

  function handleReset() {
    playback.loadSteps([makeGraphIdleStep(preset.nodes, preset.edges, preset.directed, algorithm)], false);
  }

  const opKey = ALG_OPTIONS.find((a) => a.id === algorithm)?.opKey ?? 'graph-bfs';
  const snippet = CODE_CATALOG[opKey];
  const curr = playback.currentStep;

  return (
    <div className="flex-1 flex flex-col xl:flex-row gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
      <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-[540px] xl:min-h-0">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {ALG_OPTIONS.map((alg) => (
                <button
                  key={alg.id}
                  type="button"
                  onClick={() => handleRun(alg.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    algorithm === alg.id
                      ? 'bg-cyan-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-cyan-500'
                  }`}
                >
                  {alg.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={presetIdx}
                onChange={(e) => handlePresetChange(Number(e.target.value))}
                aria-label="Graph preset"
                className="max-w-full min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
              >
                {GRAPH_PRESETS.map((p, idx) => (
                  <option key={p.id} value={idx}>
                    {p.name}
                  </option>
                ))}
              </select>

              <label className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <span>Start</span>
                <select
                  value={startNode}
                  onChange={(e) => setStartNode(e.target.value)}
                  className="px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                >
                  {preset.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </label>

              {(algorithm === 'dijkstra' || algorithm === 'bellman-ford') && (
                <label className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <span>Target</span>
                  <select
                    value={targetNode}
                    onChange={(e) => setTargetNode(e.target.value)}
                    className="px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  >
                    {preset.nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <button
                type="button"
                onClick={() => handleRun(algorithm)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white cursor-pointer whitespace-nowrap"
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
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800/80">
            <span className="inline-flex items-center gap-1">
              <Share2 className="w-3.5 h-3.5 text-cyan-500" />
              {preset.directed ? 'Directed Graph' : 'Undirected Weighted Graph'}
            </span>
            <span>Cyan: Active</span>
            <span>Emerald: Path / MST</span>
            <span>Rose: Cycle Rejected</span>
          </div>
        </div>

        {curr.state.matrix && (
          <div className="p-2.5 rounded-xl border border-cyan-500/25 bg-white/95 dark:bg-[#080e1f]/95 overflow-x-auto">
            <div className="text-[11px] font-semibold text-cyan-500 mb-1.5">
              Floyd-Warshall All-Pairs Distance Matrix
            </div>
            <table className="text-xs font-mono border-collapse">
              <thead>
                <tr>
                  <th className="px-2 py-1 text-slate-400 border border-slate-200 dark:border-slate-800">↓ / →</th>
                  {preset.nodes.map((n) => (
                    <th key={n.id} className="px-2.5 py-1 text-cyan-400 border border-slate-200 dark:border-slate-800">
                      {n.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {curr.state.matrix.map((row, ri) => (
                  <tr key={`fw-r-${ri}`}>
                    <td className="px-2 py-1 font-bold text-cyan-400 border border-slate-200 dark:border-slate-800">
                      {preset.nodes[ri]?.label}
                    </td>
                    {row.map((cell, ci) => (
                      <td
                        key={`fw-c-${ri}-${ci}`}
                        className={`px-2.5 py-1 text-center border border-slate-200 dark:border-slate-800 ${
                          ri === ci ? 'text-slate-500' : 'text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex-1 min-h-[340px]">
          <VisualizerCanvas
            isDark={isDark}
            cameraPosition={[0, 1.8, 10.6]}
            cameraTarget={[0, 0.8, 0]}
            caption={curr.description}
          >
            <GraphScene3D state={curr.state} />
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
        moduleName="Graphs"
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
