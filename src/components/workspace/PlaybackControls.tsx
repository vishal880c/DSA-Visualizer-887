import React from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw, Gauge } from 'lucide-react';

interface PlaybackControlsProps {
  isPlaying: boolean;
  currentStepIndex: number;
  totalSteps: number;
  speed: number;
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onReset: () => void;
  onSeek: (index: number) => void;
  onSpeedChange: (speed: number) => void;
}

export const PlaybackControls: React.FC<PlaybackControlsProps> = ({
  isPlaying,
  currentStepIndex,
  totalSteps,
  speed,
  onPlay,
  onPause,
  onNext,
  onPrev,
  onReset,
  onSeek,
  onSpeedChange,
}) => {
  const hasSteps = totalSteps > 0;
  const atStart = currentStepIndex <= 0;
  const atEnd = currentStepIndex >= totalSteps - 1;

  return (
    <div className="shrink-0 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
      {/* Primary transport controls */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onReset}
          disabled={!hasSteps}
          title="Reset to first step"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>

        <button
          type="button"
          onClick={onPrev}
          disabled={!hasSteps || atStart}
          title="Previous step"
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <SkipBack className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {isPlaying ? (
          <button
            type="button"
            onClick={onPause}
            disabled={!hasSteps}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>Pause</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onPlay}
            disabled={!hasSteps || totalSteps <= 1}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_0_16px_-4px_rgba(6,182,212,0.7)]"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Play</span>
          </button>
        )}

        <button
          type="button"
          onClick={onNext}
          disabled={!hasSteps || atEnd}
          title="Next step"
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="hidden sm:inline">Next</span>
          <SkipForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Step progress scrubber */}
      <div className="flex items-center gap-3 flex-1 min-w-[140px] max-w-md">
        <input
          type="range"
          min={0}
          max={Math.max(0, totalSteps - 1)}
          value={Math.min(currentStepIndex, Math.max(0, totalSteps - 1))}
          onChange={(e) => onSeek(Number(e.target.value))}
          disabled={totalSteps <= 1}
          aria-label="Algorithm step scrubber"
          className="w-full accent-cyan-500 cursor-pointer"
        />
        <span className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap shrink-0">
          {hasSteps ? `Step ${currentStepIndex + 1} / ${totalSteps}` : 'Step 0 / 0'}
        </span>
      </div>

      {/* Speed multiplier */}
      <div className="flex items-center gap-2 shrink-0">
        <Gauge className="w-4 h-4 text-purple-500 dark:text-purple-400" />
        <label htmlFor="speed-slider" className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
          Speed
        </label>
        <input
          id="speed-slider"
          type="range"
          min={0.25}
          max={3}
          step={0.25}
          value={speed}
          onChange={(e) => onSpeedChange(Number(e.target.value))}
          className="w-20 accent-purple-500 cursor-pointer"
        />
        <span className="text-xs font-mono font-semibold text-purple-600 dark:text-purple-300 tabular-nums w-11 text-right">
          {speed.toFixed(2)}x
        </span>
      </div>
    </div>
  );
};
