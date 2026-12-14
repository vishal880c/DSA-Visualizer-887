import React, { useState } from 'react';
import {
  Sparkles,
  Code2,
  MessageSquareMore,
  Clock,
  Wand2,
  Zap,
  GitCompareArrows,
  Compass,
  Loader2,
  AlertTriangle,
  Play,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { CodeLanguage } from '../../dsa/types';
import { runJavaSubset } from '../../playground/javaRunner';
import { useToast } from '../common/ToastContext';

type AiTabMode =
  | 'review'
  | 'doubt'
  | 'complexity'
  | 'generate-question'
  | 'optimize'
  | 'compare-lang'
  | 'roadmap';

interface GeneratedProblem {
  title: string;
  difficulty: string;
  topic: string;
  statement: string;
  constraints: string;
  sampleStdin: string;
  expectedStdout: string;
  starterPython: string;
  starterJava: string;
  hint: string;
}

interface AiHubViewProps {
  defaultLanguage: CodeLanguage;
  onInspect?: (action: string, details: string) => void;
}

const TABS: { id: AiTabMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'review', label: 'Code Reviewer', icon: Code2 },
  { id: 'doubt', label: 'Doubt Solver', icon: MessageSquareMore },
  { id: 'complexity', label: 'Complexity Analyzer', icon: Clock },
  { id: 'generate-question', label: 'Problem Generator', icon: Wand2 },
  { id: 'optimize', label: 'Optimization Advisor', icon: Zap },
  { id: 'compare-lang', label: 'Java vs Python', icon: GitCompareArrows },
  { id: 'roadmap', label: 'AI Study Plan', icon: Compass },
];

export const AiHubView: React.FC<AiHubViewProps> = ({ defaultLanguage, onInspect }) => {
  const { showToast } = useToast();

  const [mode, setMode] = useState<AiTabMode>('review');
  const [languageMode, setLanguageMode] = useState<'english' | 'hinglish'>('english');
  const [codeLanguage, setCodeLanguage] = useState<CodeLanguage>(defaultLanguage);
  const [topic, setTopic] = useState('Dynamic Programming & Graphs');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [question, setQuestion] = useState('');
  const [code, setCode] = useState(
    defaultLanguage === 'python'
      ? `def fib(n):\n    if n <= 1:\n        return n\n    return fib(n-1) + fib(n-2)\nprint(fib(10))`
      : `public class Main {\n    static int fib(int n) {\n        if (n <= 1) return n;\n        return fib(n-1) + fib(n-2);\n    }\n    public static void main(String[] args) {\n        System.out.println(fib(10));\n    }\n}`,
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [generatedProblem, setGeneratedProblem] = useState<GeneratedProblem | null>(null);
  const [genCode, setGenCode] = useState('');
  const [genTestResult, setGenTestResult] = useState<{
    passed: boolean;
    actual: string;
  } | null>(null);
  const [runningGen, setRunningGen] = useState(false);

  async function handleAskAi() {
    setLoading(true);
    setError(null);
    onInspect?.('AI Ecosystem Query', `${mode} · ${topic}`);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          languageMode,
          codeLanguage,
          topic,
          difficulty,
          code,
          question,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI request failed.');

      if (mode === 'generate-question' && data.problem) {
        setGeneratedProblem(data.problem);
        setGenCode(
          codeLanguage === 'python' ? data.problem.starterPython : data.problem.starterJava,
        );
        setGenTestResult(null);
        setAnswer(null);
      } else {
        setAnswer(data.answer ?? 'No response returned.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRunGenerated() {
    if (!generatedProblem) return;
    setRunningGen(true);
    setGenTestResult(null);
    try {
      let stdout = '';
      let stderr = '';
      if (codeLanguage === 'java') {
        const res = runJavaSubset(genCode, generatedProblem.sampleStdin);
        stdout = res.stdout.trim();
        stderr = res.stderr;
      } else {
        const resp = await fetch('/api/playground/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: 'python',
            code: genCode,
            stdin: generatedProblem.sampleStdin,
          }),
        });
        const data = await resp.json();
        stdout = String(data.stdout ?? '').trim();
        stderr = String(data.stderr ?? '');
      }
      const passed = !stderr && stdout === generatedProblem.expectedStdout.trim();
      setGenTestResult({
        passed,
        actual: stderr ? `ERR: ${stderr}` : stdout || '(no output)',
      });
      showToast(
        passed ? 'Sample Test Passed!' : 'Output Mismatch',
        passed ? 'Your solution matched the expected output.' : 'Review sample output below.',
        passed ? 'success' : 'warning',
      );
    } catch (err) {
      setGenTestResult({
        passed: false,
        actual: err instanceof Error ? err.message : 'Execution failed.',
      });
    } finally {
      setRunningGen(false);
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-purple-500/25 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              AI DSA Ecosystem Hub
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Senior code review, doubt solver, complexity audit, optimization coach, and on-demand practice generator.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setLanguageMode('english')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                languageMode === 'english' ? 'bg-cyan-600 text-white' : 'text-slate-500'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguageMode('hinglish')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                languageMode === 'hinglish' ? 'bg-purple-600 text-white' : 'text-slate-500'
              }`}
            >
              Hinglish
            </button>
          </div>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = mode === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id);
                setError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'bg-gradient-to-r from-cyan-600 to-purple-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Input Form & Output Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Request Builder */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                Topic / Pattern
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Sliding Window, Dijkstra, AVL Tree"
                className="w-full px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                {mode === 'generate-question' ? 'Difficulty' : 'Language'}
              </label>
              {mode === 'generate-question' ? (
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
                  className="w-full px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              ) : (
                <select
                  value={codeLanguage}
                  onChange={(e) => setCodeLanguage(e.target.value as CodeLanguage)}
                  className="w-full px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  <option value="python">Python 3</option>
                  <option value="java">Java</option>
                </select>
              )}
            </div>
          </div>

          {(mode === 'doubt' || mode === 'compare-lang' || mode === 'roadmap' || mode === 'complexity') && (
            <div>
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                {mode === 'roadmap' ? 'Your Goal & Current Weak Areas' : 'Question / Prompt'}
              </label>
              <textarea
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={
                  mode === 'roadmap'
                    ? 'e.g. Preparing for product interviews in 4 weeks; weak at Trees & DP.'
                    : 'Ask your doubt in English or Hinglish...'
                }
                className="w-full p-2.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          )}

          {mode !== 'generate-question' && mode !== 'roadmap' && (
            <div>
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                Code Snippet (optional for Doubt/Compare, required for Review/Optimize)
              </label>
              <textarea
                rows={9}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                spellCheck={false}
                className="w-full p-3 rounded-lg text-xs font-mono leading-5 border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleAskAi}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>
              {mode === 'generate-question'
                ? 'Generate Practice Challenge'
                : 'Analyze with AI Mentor'}
            </span>
          </button>
        </div>

        {/* Right: AI Response or Generated Interactive Challenge */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 flex flex-col gap-3">
          {loading && (
            <div className="p-6 rounded-xl border border-cyan-500/20 bg-slate-100/70 dark:bg-slate-900/70 space-y-3 animate-pulse">
              <div className="h-3 w-40 bg-slate-300 dark:bg-slate-700 rounded" />
              <div className="h-2.5 w-full bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-2.5 w-5/6 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-2.5 w-2/3 bg-slate-200 dark:bg-slate-800 rounded" />
            </div>
          )}

          {error && !loading && (
            <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'generate-question' && generatedProblem && !loading ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {generatedProblem.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {generatedProblem.difficulty} · {generatedProblem.topic}
                  </p>
                </div>

                <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setCodeLanguage('python');
                      setGenCode(generatedProblem.starterPython);
                      setGenTestResult(null);
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      codeLanguage === 'python' ? 'bg-cyan-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    Python
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCodeLanguage('java');
                      setGenCode(generatedProblem.starterJava);
                      setGenTestResult(null);
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      codeLanguage === 'java' ? 'bg-cyan-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    Java
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                {generatedProblem.statement}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-500 block">Sample stdin</span>
                  <pre className="whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                    {generatedProblem.sampleStdin}
                  </pre>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-500 block">Expected stdout</span>
                  <pre className="whitespace-pre-wrap text-emerald-600 dark:text-emerald-300">
                    {generatedProblem.expectedStdout}
                  </pre>
                </div>
              </div>

              <textarea
                rows={9}
                value={genCode}
                onChange={(e) => setGenCode(e.target.value)}
                spellCheck={false}
                className="w-full p-3 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs border border-slate-800"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-amber-600 dark:text-amber-300">
                  Hint: {generatedProblem.hint}
                </span>
                <button
                  type="button"
                  onClick={handleRunGenerated}
                  disabled={runningGen}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                >
                  {runningGen ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  <span>Run Against Sample</span>
                </button>
              </div>

              {genTestResult && (
                <div
                  className={`p-3 rounded-lg border text-xs font-mono flex items-start gap-2 ${
                    genTestResult.passed
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-200'
                  }`}
                >
                  {genTestResult.passed ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-semibold">
                      {genTestResult.passed ? 'Sample Passed!' : 'Sample Output Mismatch'}
                    </p>
                    <p className="mt-0.5">Actual: {genTestResult.actual}</p>
                  </div>
                </div>
              )}
            </div>
          ) : answer && !loading ? (
            <div className="p-4 rounded-xl border border-cyan-500/20 bg-slate-50 dark:bg-slate-950/80 text-xs text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed overflow-y-auto max-h-[520px]">
              {answer}
            </div>
          ) : !loading ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-500 dark:text-slate-400">
              <Sparkles className="w-8 h-8 text-purple-500/70 mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                AI Ecosystem Ready
              </p>
              <p className="text-xs mt-1 max-w-md">
                Choose a tool tab, enter your code or doubt, pick English or Hinglish, and click Analyze.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
