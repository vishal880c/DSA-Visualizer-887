import React from 'react';
import { Trash2 } from 'lucide-react';
import type { CodeLanguage } from '../../dsa/types';

interface SettingsViewProps {
  isDark: boolean;
  onToggleTheme: (dark: boolean) => void;
  defaultLanguage: CodeLanguage;
  onChangeDefaultLanguage: (lang: CodeLanguage) => void;
  defaultSpeed: number;
  onChangeDefaultSpeed: (speed: number) => void;
  autoPlayOnOperation: boolean;
  onChangeAutoPlay: (val: boolean) => void;
  onResetProgress: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  isDark,
  onToggleTheme,
  defaultLanguage,
  onChangeDefaultLanguage,
  defaultSpeed,
  onChangeDefaultSpeed,
  autoPlayOnOperation,
  onChangeAutoPlay,
  onResetProgress,
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Workspace Settings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Customize your visualization defaults, code language, and playback preferences.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] divide-y divide-slate-200 dark:divide-slate-800">
          {/* Theme */}
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Color Theme
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Switch between Dark Neon and Light Slate surfaces.
              </p>
            </div>
            <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onToggleTheme(true)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  isDark ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Dark Neon
              </button>
              <button
                type="button"
                onClick={() => onToggleTheme(false)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  !isDark ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Light Slate
              </button>
            </div>
          </div>

          {/* Default Language */}
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Default Code Language
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Choose which language appears first in the synchronized code inspector.
              </p>
            </div>
            <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onChangeDefaultLanguage('java')}
                className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium cursor-pointer ${
                  defaultLanguage === 'java' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Java
              </button>
              <button
                type="button"
                onClick={() => onChangeDefaultLanguage('python')}
                className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium cursor-pointer ${
                  defaultLanguage === 'python' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Python
              </button>
            </div>
          </div>

          {/* Default Speed */}
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Default Animation Speed
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Base step cadence when playing algorithm animations.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0.25}
                max={3}
                step={0.25}
                value={defaultSpeed}
                onChange={(e) => onChangeDefaultSpeed(Number(e.target.value))}
                aria-label="Default animation speed"
                className="w-28 accent-cyan-500 cursor-pointer"
              />
              <span className="text-xs font-mono font-semibold text-cyan-600 dark:text-cyan-400 tabular-nums w-12 text-right">
                {defaultSpeed.toFixed(2)}x
              </span>
            </div>
          </div>

          {/* Auto-play */}
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Auto-Play Operations
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Automatically animate steps immediately after triggering an operation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeAutoPlay(!autoPlayOnOperation)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                autoPlayOnOperation
                  ? 'bg-cyan-600 border-cyan-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {autoPlayOnOperation ? 'Enabled' : 'Manual Step'}
            </button>
          </div>

          {/* Clear progress */}
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Reset Learning Session Stats
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Clear your locally stored steps count, visited modules, and quiz score.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetProgress}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Stats</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
