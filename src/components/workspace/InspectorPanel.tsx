import React, { useState } from 'react';
import {
  Code2,
  Sparkles,
  Clock,
  HelpCircle,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  RefreshCw,
  History,
  Cpu,
  Lightbulb,
  Bug,
  ListOrdered,
  BookOpen,
} from 'lucide-react';
import type {
  AlgorithmStep,
  CodeLanguage,
  CodeSnippet,
  ComplexityInfo,
  PracticeQuestion,
} from '../../dsa/types';

interface InspectorPanelProps {
  moduleName: string;
  operationName: string;
  snippet: CodeSnippet;
  language: CodeLanguage;
  onLanguageChange: (lang: CodeLanguage) => void;
  activeLineJava: number;
  activeLinePython: number;
  stepDescription: string;
  stateSummary: string;
  variables?: Record<string, string | number>;
  steps?: AlgorithmStep<unknown>[];
  currentStepIndex?: number;
  onSeekStep?: (index: number) => void;
  onQuizSolved?: () => void;
  onInspect?: (action: string, details: string) => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  moduleName,
  operationName,
  snippet,
  language,
  onLanguageChange,
  activeLineJava,
  activeLinePython,
  stepDescription,
  stateSummary,
  variables,
  steps,
  currentStepIndex = 0,
  onSeekStep,
  onQuizSolved,
  onInspect,
}) => {
  const [activeTab, setActiveTab] = useState<'code' | 'history' | 'ai'>('code');
  const [aiLang, setAiLang] = useState<'english' | 'hinglish'>('english');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [aiExplanationTitle, setAiExplanationTitle] = useState<string>('');
  const [debugPromptOpen, setDebugPromptOpen] = useState(false);
  const [debugInput, setDebugInput] = useState('');

  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});

  const codeLines = language === 'java' ? snippet.java : snippet.python;
  const activeLine = language === 'java' ? activeLineJava : activeLinePython;
  const complexity: ComplexityInfo = snippet.complexity;

  const varEntries = Object.entries(variables ?? {});

  async function requestAiTutor(
    action: 'step' | 'complexity' | 'explain-algorithm' | 'line-by-line' | 'hint' | 'debug',
    userCode?: string,
  ) {
    const labelMap: Record<typeof action, string> = {
      step: 'Step-by-Step Breakdown',
      complexity: 'Time & Space Complexity Analysis',
      'explain-algorithm': 'Algorithm Overview',
      'line-by-line': `Line-by-Line ${language === 'java' ? 'Java' : 'Python'} Walkthrough`,
      hint: 'Problem-Solving Hint',
      debug: 'Mistake & Edge-Case Review',
    };

    onInspect?.(`AI ${labelMap[action]}`, `${moduleName} · ${operationName} (${aiLang})`);
    setAiLoading(true);
    setAiError(null);
    setAiExplanationTitle(`${labelMap[action]} (${aiLang === 'hinglish' ? 'Hinglish' : 'English'})`);

    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          languageMode: aiLang,
          codeLanguage: language,
          moduleName,
          operationName,
          stepDescription,
          stateSummary,
          complexity,
          code: userCode ?? codeLines.join('\n'),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      setAiExplanation(data.explanation);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach Gemini tutor.');
    } finally {
      setAiLoading(false);
    }
  }

  async function requestPracticeQuiz() {
    onInspect?.('AI Practice Quiz', `${moduleName} · ${operationName} (${difficulty})`);
    setQuizLoading(true);
    setQuizError(null);
    setSelectedAnswers({});
    try {
      const res = await fetch('/api/ai/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleName,
          operationName,
          difficulty,
          languageMode: aiLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      if (!Array.isArray(data.questions)) {
        throw new Error('Received unexpected response format.');
      }
      setQuestions(data.questions);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Unable to generate practice questions.');
    } finally {
      setQuizLoading(false);
    }
  }

  function handleSelectOption(qIdx: number, optIdx: number) {
    if (selectedAnswers[qIdx] !== undefined) return;
    setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
    if (questions[qIdx]?.correctIndex === optIdx) {
      onQuizSolved?.();
    }
  }

  return (
    <aside className="w-full xl:w-[410px] shrink-0 flex flex-col rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 overflow-hidden">
      {/* Segmented Tab Switcher */}
      <div className="p-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 bg-slate-100/70 dark:bg-slate-900/70">
        <button
          type="button"
          onClick={() => setActiveTab('code')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'code'
              ? 'bg-white dark:bg-slate-800 text-cyan-700 dark:text-cyan-300 shadow-sm border border-slate-200 dark:border-cyan-500/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Code & State</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'history'
              ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-sm border border-slate-200 dark:border-blue-500/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>History ({steps ? steps.length : 1})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ai')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'ai'
              ? 'bg-white dark:bg-slate-800 text-purple-700 dark:text-purple-300 shadow-sm border border-slate-200 dark:border-purple-500/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI Tutor</span>
        </button>
      </div>

      {activeTab === 'code' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Code Header + Language Toggle */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {snippet.title}
              </h3>
              <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => onLanguageChange('java')}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                    language === 'java'
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Java
                </button>
                <button
                  type="button"
                  onClick={() => onLanguageChange('python')}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                    language === 'python'
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Python
                </button>
              </div>
            </div>

            {/* Synchronized Code Viewer */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-2.5 overflow-x-auto text-xs font-mono leading-relaxed">
              {codeLines.map((line, i) => {
                const lineNumber = i + 1;
                const isActive = lineNumber === activeLine;
                return (
                  <div
                    key={lineNumber}
                    className={`flex items-start gap-3 px-2 py-0.5 rounded transition-colors ${
                      isActive
                        ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                        : 'text-slate-300'
                    }`}
                  >
                    <span className="w-4 shrink-0 text-right text-slate-500 select-none tabular-nums">
                      {lineNumber}
                    </span>
                    <pre className="whitespace-pre font-mono">{line}</pre>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Variables & Memory States */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Cpu className="w-3.5 h-3.5 text-cyan-500" />
                <span>Variables & Memory State</span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                Step {currentStepIndex + 1}
              </span>
            </div>

            {varEntries.length > 0 ? (
              <div className="grid grid-cols-2 gap-1.5">
                {varEntries.map(([k, v]) => (
                  <div
                    key={k}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-mono text-slate-500 dark:text-slate-400 truncate">{k}</span>
                    <span className="font-mono font-semibold text-cyan-700 dark:text-cyan-300 truncate tabular-nums">
                      {String(v)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-2.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs font-mono text-cyan-700 dark:text-cyan-400 break-words">
                {stateSummary}
              </div>
            )}
          </div>

          {/* Step Explanation */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-1.5">
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Current Step Explanation
            </h4>
            <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
              {stepDescription}
            </p>
            <p className="text-xs font-mono text-cyan-700 dark:text-cyan-400 break-words">
              {stateSummary}
            </p>
          </div>

          {/* Complexity Table */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Clock className="w-3.5 h-3.5 text-purple-500" />
              <span>Time & Space Complexity</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400">Best Time</div>
                <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
                  {complexity.timeBest}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400">Average Time</div>
                <div className="font-mono font-bold text-cyan-600 dark:text-cyan-400 mt-0.5 tabular-nums">
                  {complexity.timeAverage}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400">Worst Time</div>
                <div className="font-mono font-bold text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">
                  {complexity.timeWorst}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400">Auxiliary Space</div>
                <div className="font-mono font-bold text-purple-600 dark:text-purple-400 mt-0.5 tabular-nums">
                  {complexity.space}
                </div>
              </div>
            </div>

            {complexity.note && (
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {complexity.note}
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Algorithm Execution History
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {steps ? `${currentStepIndex + 1} / ${steps.length}` : '1 / 1'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any recorded execution step to jump the 3D scene and code pointer directly to that moment.
          </p>

          {!steps || steps.length === 0 ? (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              Run an operation to inspect its complete step-by-step execution trace.
            </div>
          ) : (
            <div className="space-y-2">
              {steps.map((st, idx) => {
                const isCurrent = idx === currentStepIndex;
                const isPast = idx < currentStepIndex;
                return (
                  <button
                    key={`${st.id}-${idx}`}
                    type="button"
                    onClick={() => onSeekStep?.(idx)}
                    disabled={!onSeekStep}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                      isCurrent
                        ? 'border-cyan-500/60 bg-cyan-500/12 text-slate-900 dark:text-white'
                        : isPast
                          ? 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:border-cyan-500/35'
                          : 'border-slate-200 dark:border-slate-800/70 bg-white dark:bg-slate-950/60 text-slate-600 dark:text-slate-400 hover:border-cyan-500/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className={isCurrent ? 'text-cyan-600 dark:text-cyan-300 font-bold' : 'text-slate-500'}>
                        Step #{idx + 1} · {st.tone.toUpperCase()}
                      </span>
                      <span className="text-slate-400 tabular-nums">
                        L{language === 'java' ? st.activeLineJava : st.activeLinePython}
                      </span>
                    </div>
                    <p className="text-xs leading-snug">{st.description}</p>
                    <p className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400/80 truncate">
                      {st.stateSummary}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'ai' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Header + English / Hinglish Toggle */}
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              AI DSA Tutor
            </h3>
            <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setAiLang('english')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  aiLang === 'english'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setAiLang('hinglish')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  aiLang === 'hinglish'
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Hinglish
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Learn {operationName} in {aiLang === 'hinglish' ? 'simple Hinglish (Hindi + English)' : 'simple English'}.
          </p>

          {/* AI Action Grid */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => requestAiTutor('step')}
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Explain Step</span>
            </button>
            <button
              type="button"
              onClick={() => requestAiTutor('explain-algorithm')}
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Full Algorithm</span>
            </button>
            <button
              type="button"
              onClick={() => requestAiTutor('line-by-line')}
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold border border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>Line-by-Line</span>
            </button>
            <button
              type="button"
              onClick={() => requestAiTutor('complexity')}
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold border border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-300 hover:bg-purple-500/20 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Complexity</span>
            </button>
            <button
              type="button"
              onClick={() => requestAiTutor('hint')}
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Get Hint</span>
            </button>
            <button
              type="button"
              onClick={() => setDebugPromptOpen((v) => !v)}
              disabled={aiLoading}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Bug className="w-3.5 h-3.5" />
              <span>Find Mistakes</span>
            </button>
          </div>

          {debugPromptOpen && (
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-2">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Paste your code or logic attempt (leave blank to inspect common mistakes for {operationName}):
              </label>
              <textarea
                rows={4}
                value={debugInput}
                onChange={(e) => setDebugInput(e.target.value)}
                placeholder={`Paste ${language} snippet here...`}
                className="w-full p-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => requestAiTutor('debug', debugInput.trim() || codeLines.join('\n'))}
                disabled={aiLoading}
                className="w-full py-1.5 px-3 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                Analyze Mistakes & Edge Cases
              </button>
            </div>
          )}

          {/* Skeleton loader while AI responds */}
          {aiLoading && (
            <div className="p-3.5 rounded-xl border border-cyan-500/25 bg-slate-100/80 dark:bg-slate-900/90 space-y-2 animate-pulse">
              <div className="h-3 w-40 rounded bg-slate-300 dark:bg-slate-700" />
              <div className="h-2.5 w-full rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-2.5 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-2.5 w-4/6 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          )}

          {aiError && !aiLoading && (
            <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1.5">
                <p>{aiError}</p>
                <button
                  type="button"
                  onClick={() => requestAiTutor('step')}
                  className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Retry
                </button>
              </div>
            </div>
          )}

          {aiExplanation && !aiError && !aiLoading && (
            <div className="p-3.5 rounded-lg border border-cyan-500/30 bg-slate-100/80 dark:bg-slate-900/90 space-y-1.5">
              <div className="text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                {aiExplanationTitle}
              </div>
              <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                {aiExplanation}
              </p>
            </div>
          )}

          {/* Practice Questions Generator */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-purple-500" />
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  AI Practice Quiz
                </h4>
              </div>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')}
                aria-label="Practice difficulty"
                className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <button
              type="button"
              onClick={requestPracticeQuiz}
              disabled={quizLoading}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold border border-purple-500/40 bg-purple-500/12 text-purple-700 dark:text-purple-300 hover:bg-purple-500/20 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {quizLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{questions.length > 0 ? 'Generate New Questions' : 'Generate 3 Practice Questions'}</span>
            </button>

            {quizError && (
              <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{quizError}</span>
              </div>
            )}

            {questions.length > 0 && (
              <div className="space-y-4">
                {questions.map((q, qIdx) => {
                  const chosen = selectedAnswers[qIdx];
                  const answered = chosen !== undefined;
                  return (
                    <div
                      key={qIdx}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-2"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                        {qIdx + 1}. {q.question}
                      </p>
                      <div className="space-y-1.5">
                        {q.options.map((opt, optIdx) => {
                          const isCorrect = optIdx === q.correctIndex;
                          const isSelected = chosen === optIdx;
                          let style =
                            'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 text-slate-700 dark:text-slate-200 hover:border-cyan-500';
                          if (answered) {
                            if (isCorrect) {
                              style =
                                'border-emerald-500/60 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300';
                            } else if (isSelected) {
                              style =
                                'border-rose-500/60 bg-rose-500/15 text-rose-800 dark:text-rose-300';
                            } else {
                              style =
                                'border-slate-200 dark:border-slate-800 text-slate-400 opacity-65';
                            }
                          }
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={answered}
                              onClick={() => handleSelectOption(qIdx, optIdx)}
                              className={`w-full text-left px-2.5 py-1.5 rounded-md border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${style}`}
                            >
                              <span>{opt}</span>
                              {answered && isCorrect && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              )}
                              {answered && isSelected && !isCorrect && (
                                <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 pt-1 leading-relaxed">
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
