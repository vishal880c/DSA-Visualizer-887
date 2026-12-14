import React, { useState } from 'react';
import {
  Bug,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Play,
  Loader2,
  MousePointerClick,
  HelpCircle,
  Wrench,
} from 'lucide-react';
import { DEBUG_CHALLENGES, type DebugChallenge } from '../../data/debugChallenges';
import { runJavaSubset } from '../../playground/javaRunner';
import { useProgress } from '../../contexts/ProgressContext';
import { useToast } from '../common/ToastContext';

interface DebugArenaViewProps {
  onInspect?: (action: string, details: string) => void;
}

export const DebugArenaView: React.FC<DebugArenaViewProps> = ({ onInspect }) => {
  const { progress, recordDebugSolved } = useProgress();
  const { showToast } = useToast();

  const [selectedId, setSelectedId] = useState(DEBUG_CHALLENGES[0].id);
  const [mode, setMode] = useState<'find-line' | 'predict' | 'fix'>('find-line');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');

  // Interactive per-mode state
  const [clickedLine, setClickedLine] = useState<number | null>(null);
  const [lineFeedback, setLineFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [selectedPredict, setSelectedPredict] = useState<number | null>(null);
  const [predictFeedback, setPredictFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [editedCode, setEditedCode] = useState(DEBUG_CHALLENGES[0].buggyCode);
  const [showHint, setShowHint] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [runningFix, setRunningFix] = useState(false);
  const [testResults, setTestResults] = useState<
    { stdin: string; expected: string; actual: string; passed: boolean }[]
  >([]);

  const challenge: DebugChallenge =
    DEBUG_CHALLENGES.find((c) => c.id === selectedId) ?? DEBUG_CHALLENGES[0];

  const filteredList = DEBUG_CHALLENGES.filter(
    (c) => difficultyFilter === 'All' || c.difficulty === difficultyFilter,
  );

  function selectChallenge(next: DebugChallenge) {
    setSelectedId(next.id);
    setClickedLine(null);
    setLineFeedback('idle');
    setSelectedPredict(null);
    setPredictFeedback('idle');
    setEditedCode(next.buggyCode);
    setShowHint(false);
    setShowExplanation(false);
    setTestResults([]);
  }

  function handlePickLine(lineNum: number) {
    setClickedLine(lineNum);
    if (lineNum === challenge.bugLine) {
      setLineFeedback('correct');
      setShowExplanation(true);
      showToast('Bug Line Spotted!', `Line ${lineNum} is the root cause.`, 'success');
      onInspect?.('Debug Bug Line Found', challenge.title);
    } else {
      setLineFeedback('wrong');
    }
  }

  function handleCheckPredict(optionIdx: number) {
    setSelectedPredict(optionIdx);
    if (optionIdx === challenge.correctPredictIndex) {
      setPredictFeedback('correct');
      showToast('Prediction Correct!', 'You accurately traced the buggy behavior.', 'success');
    } else {
      setPredictFeedback('wrong');
    }
  }

  async function handleSubmitFix() {
    setRunningFix(true);
    const results: { stdin: string; expected: string; actual: string; passed: boolean }[] = [];
    let passedAll = true;

    for (const tc of challenge.testCases) {
      try {
        let out = '';
        let err = '';
        if (challenge.language === 'java') {
          const r = runJavaSubset(editedCode, tc.stdin);
          out = r.stdout.trim();
          err = r.stderr;
        } else {
          const resp = await fetch('/api/playground/run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ language: 'python', code: editedCode, stdin: tc.stdin }),
          });
          const data = await resp.json();
          out = String(data.stdout ?? '').trim();
          err = String(data.stderr ?? '');
        }
        const ok = !err && out === tc.expectedOutput.trim();
        if (!ok) passedAll = false;
        results.push({
          stdin: tc.stdin,
          expected: tc.expectedOutput,
          actual: err ? `ERR: ${err}` : out || '(no output)',
          passed: ok,
        });
      } catch (e) {
        passedAll = false;
        results.push({
          stdin: tc.stdin,
          expected: tc.expectedOutput,
          actual: e instanceof Error ? e.message : 'Execution error',
          passed: false,
        });
      }
    }

    setTestResults(results);
    setRunningFix(false);
    onInspect?.('Debug Fix Attempt', `${challenge.title} (${passedAll ? 'PASS' : 'FAIL'})`);

    if (passedAll) {
      setShowExplanation(true);
      recordDebugSolved(challenge.id, challenge.title);
      showToast('Challenge Fixed!', `${challenge.title} passed all test cases (+50 XP).`, 'success');
    } else {
      showToast('Some Tests Failed', 'Check actual vs expected output below.', 'warning');
    }
  }

  const codeLines = challenge.buggyCode.split('\n');
  const isSolved = progress.debugSolvedIds.includes(challenge.id);

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Bug className="w-5 h-5 text-rose-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Debugging Challenge Arena
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Spot the buggy line, predict faulty outputs, and patch live Java/Python solutions against test suites.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
            Solved: {progress.debugSolvedIds.length} / {DEBUG_CHALLENGES.length}
          </span>
          <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficultyFilter(diff)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  difficultyFilter === diff ? 'bg-cyan-600 text-white' : 'text-slate-500'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Challenge Selector List */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-3 space-y-2 max-h-[600px] overflow-y-auto">
          {filteredList.map((item) => {
            const solved = progress.debugSolvedIds.includes(item.id);
            const active = item.id === challenge.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectChallenge(item)}
                className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'border-cyan-500 bg-cyan-500/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-cyan-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {item.title}
                  </span>
                  {solved && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  <span>{item.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono uppercase">{item.language}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Challenge Workspace */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{challenge.title}</span>
                {isSolved && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {challenge.difficulty} · {challenge.topic} · {challenge.language.toUpperCase()}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
            </button>
          </div>

          {showHint && (
            <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200">
              Hint: {challenge.hint}
            </div>
          )}

          {/* Mode Tabs */}
          <div className="flex flex-wrap gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMode('find-line')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'find-line'
                  ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              <span>1. Find Error Line</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('predict')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'predict'
                  ? 'bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>2. Predict Output</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('fix')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'fix'
                  ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>3. Fix & Submit Code</span>
            </button>
          </div>

          {/* Mode 1: Click Buggy Line */}
          {mode === 'find-line' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Click the line containing the logical bug in the snippet below:
              </p>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 font-mono text-xs space-y-0.5 overflow-x-auto">
                {codeLines.map((line, idx) => {
                  const ln = idx + 1;
                  const isPicked = clickedLine === ln;
                  const isRight = isPicked && ln === challenge.bugLine;
                  const isWrong = isPicked && ln !== challenge.bugLine;
                  return (
                    <button
                      key={ln}
                      type="button"
                      onClick={() => handlePickLine(ln)}
                      className={`w-full text-left flex items-start gap-3 px-2 py-1 rounded cursor-pointer transition-colors ${
                        isRight
                          ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/50'
                          : isWrong
                            ? 'bg-rose-500/20 text-rose-200 border border-rose-500/50'
                            : 'hover:bg-slate-800/80 text-slate-200'
                      }`}
                    >
                      <span className="w-5 text-right text-slate-500 select-none shrink-0 tabular-nums">
                        {ln}
                      </span>
                      <span className="whitespace-pre">{line || ' '}</span>
                    </button>
                  );
                })}
              </div>
              {lineFeedback === 'wrong' && (
                <p className="text-xs text-rose-500 font-medium">
                  Line {clickedLine} is valid. Inspect loop bounds, base cases, or equality checks!
                </p>
              )}
              {lineFeedback === 'correct' && (
                <p className="text-xs text-emerald-500 font-semibold">
                  Correct! Bug found on line {challenge.bugLine}. Switch to &quot;Fix & Submit Code&quot; to patch it and earn XP!
                </p>
              )}
            </div>
          )}

          {/* Mode 2: Predict Output */}
          {mode === 'predict' && (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100">
                {challenge.predictPrompt}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {challenge.predictOptions.map((opt, idx) => {
                  const picked = selectedPredict === idx;
                  const isCorrectOpt = idx === challenge.correctPredictIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleCheckPredict(idx)}
                      className={`p-3 rounded-xl border text-left text-xs font-medium cursor-pointer transition-all ${
                        picked
                          ? isCorrectOpt
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                            : 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-200'
                          : 'border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {predictFeedback === 'correct' && (
                <p className="text-xs text-emerald-500 font-semibold">
                  Exact trace! Now head to &quot;Fix & Submit Code&quot; to repair the bug.
                </p>
              )}
            </div>
          )}

          {/* Mode 3: Fix & Submit Code */}
          {mode === 'fix' && (
            <div className="space-y-3">
              <textarea
                rows={12}
                value={editedCode}
                onChange={(e) => setEditedCode(e.target.value)}
                spellCheck={false}
                aria-label="Fix buggy code"
                className="w-full p-3 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs leading-6 border border-slate-800 focus:outline-none focus:border-cyan-500"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setEditedCode(challenge.buggyCode)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  Restore Buggy Code
                </button>
                <button
                  type="button"
                  onClick={handleSubmitFix}
                  disabled={runningFix}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-emerald-500 to-cyan-600 text-white disabled:opacity-50 cursor-pointer"
                >
                  {runningFix ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  <span>Run Tests & Submit Fix</span>
                </button>
              </div>

              {testResults.length > 0 && (
                <div className="space-y-2">
                  {testResults.map((tr, i) => (
                    <div
                      key={i}
                      className={`p-2.5 rounded-lg border text-xs font-mono ${
                        tr.passed
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                          : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-semibold mb-1">
                        {tr.passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        <span>Test Case #{i + 1}</span>
                      </div>
                      <p>Expected: {tr.expected}</p>
                      <p>Actual: {tr.actual}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {showExplanation && (
            <div className="p-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-xs text-slate-800 dark:text-cyan-100 leading-relaxed">
              <strong className="block mb-1">Root Cause & Fix Explanation:</strong>
              {challenge.explanation}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
