import React, { useMemo, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Trash2,
  Terminal,
  Sparkles,
  Loader2,
  AlertTriangle,
  GripVertical,
  Clock,
  Lightbulb,
  Bug,
  ListOrdered,
} from 'lucide-react';
import type { CodeLanguage } from '../../dsa/types';
import { PLAYGROUND_TEMPLATES } from '../../playground/templates';
import { runJavaSubset } from '../../playground/javaRunner';
import { useProgress } from '../../contexts/ProgressContext';

const JAVA_KEYWORDS = new Set([
  'public', 'private', 'protected', 'static', 'void', 'class', 'return', 'if', 'else',
  'for', 'while', 'break', 'continue', 'new', 'import', 'true', 'false', 'null',
  'int', 'long', 'double', 'float', 'boolean', 'char', 'String', 'Scanner', 'Arrays',
  'Collections', 'List', 'ArrayList', 'Map', 'HashMap', 'Set', 'HashSet', 'Stack', 'Queue', 'PriorityQueue',
]);

const PYTHON_KEYWORDS = new Set([
  'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'break', 'continue', 'in',
  'not', 'and', 'or', 'import', 'from', 'as', 'class', 'True', 'False', 'None',
  'len', 'range', 'enumerate', 'print', 'int', 'float', 'str', 'list', 'dict', 'set', 'tuple', 'min', 'max', 'sum', 'sorted',
]);

function highlightLine(line: string, lang: CodeLanguage): React.ReactNode[] {
  const kw = lang === 'java' ? JAVA_KEYWORDS : PYTHON_KEYWORDS;
  const tokenRegex = /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<span key={key++}>{line.slice(lastIndex, match.index)}</span>);
    }
    const tok = match[0];
    if ((lang === 'java' && tok.startsWith('//')) || (lang === 'python' && tok.startsWith('#'))) {
      parts.push(<span key={key++} className="text-slate-500 italic">{tok}</span>);
    } else if (tok.startsWith('"') || tok.startsWith("'")) {
      parts.push(<span key={key++} className="text-emerald-400">{tok}</span>);
    } else if (/^\d/.test(tok)) {
      parts.push(<span key={key++} className="text-amber-300">{tok}</span>);
    } else if (kw.has(tok)) {
      parts.push(<span key={key++} className="text-cyan-400 font-semibold">{tok}</span>);
    } else {
      parts.push(<span key={key++} className="text-slate-100">{tok}</span>);
    }
    lastIndex = match.index + tok.length;
  }

  if (lastIndex < line.length) {
    parts.push(<span key={key++}>{line.slice(lastIndex)}</span>);
  }
  return parts.length > 0 ? parts : [<span key={0}> </span>];
}

interface CodePlaygroundViewProps {
  defaultLanguage: CodeLanguage;
  onInspect?: (action: string, details: string) => void;
}

export const CodePlaygroundView: React.FC<CodePlaygroundViewProps> = ({
  defaultLanguage,
  onInspect,
}) => {
  const { recordPlaygroundRun } = useProgress();
  const initialTemplate = useMemo(
    () => PLAYGROUND_TEMPLATES.find((t) => t.language === defaultLanguage) ?? PLAYGROUND_TEMPLATES[0],
    [defaultLanguage],
  );

  const [language, setLanguage] = useState<CodeLanguage>(initialTemplate.language);
  const [templateId, setTemplateId] = useState(initialTemplate.id);
  const [code, setCode] = useState(initialTemplate.code);
  const [stdin, setStdin] = useState(initialTemplate.stdin);
  const [running, setRunning] = useState(false);
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [runtimeMs, setRuntimeMs] = useState<number | null>(null);

  // Resizable split state (%)
  const [splitPct, setSplitPct] = useState(56);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const highlightRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  // AI Tutor inside Playground
  const [aiLang, setAiLang] = useState<'english' | 'hinglish'>('english');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const lines = useMemo(() => code.split('\n'), [code]);

  function switchLanguage(nextLang: CodeLanguage) {
    setLanguage(nextLang);
    const tpl = PLAYGROUND_TEMPLATES.find((t) => t.language === nextLang) ?? PLAYGROUND_TEMPLATES[0];
    setTemplateId(tpl.id);
    setCode(tpl.code);
    setStdin(tpl.stdin);
    setStdout('');
    setStderr('');
    setRuntimeMs(null);
  }

  function applyTemplate(id: string) {
    const tpl = PLAYGROUND_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setTemplateId(tpl.id);
    setLanguage(tpl.language);
    setCode(tpl.code);
    setStdin(tpl.stdin);
    setStdout('');
    setStderr('');
    setRuntimeMs(null);
  }

  function handleReset() {
    const tpl = PLAYGROUND_TEMPLATES.find((t) => t.id === templateId) ?? initialTemplate;
    setCode(tpl.code);
    setStdin(tpl.stdin);
    setStdout('');
    setStderr('');
    setRuntimeMs(null);
  }

  function handleClear() {
    setCode('');
    setStdin('');
    setStdout('');
    setStderr('');
    setRuntimeMs(null);
    setAiText(null);
    setAiError(null);
  }

  async function handleRun() {
    if (!code.trim()) {
      setStderr('Write or paste code before running.');
      return;
    }
    setRunning(true);
    setStdout('');
    setStderr('');
    onInspect?.('Playground Run', `${language.toUpperCase()} execution`);
    recordPlaygroundRun(language, `Executed ${language === 'java' ? 'Java' : 'Python'} code in Playground`);

    try {
      if (language === 'java') {
        const res = runJavaSubset(code, stdin);
        setStdout(res.stdout);
        setStderr(res.stderr);
        setRuntimeMs(res.runtimeMs);
      } else {
        const res = await fetch('/api/playground/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language: 'python', code, stdin }),
        });
        const data = await res.json();
        setStdout(data.stdout ?? '');
        setStderr(data.stderr ?? (res.ok ? '' : 'Execution failed.'));
        setRuntimeMs(typeof data.runtimeMs === 'number' ? data.runtimeMs : null);
      }
    } catch (err) {
      setStderr(err instanceof Error ? err.message : 'Unable to execute code.');
    } finally {
      setRunning(false);
    }
  }

  async function askAi(action: 'line-by-line' | 'hint' | 'debug' | 'complexity') {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          languageMode: aiLang,
          codeLanguage: language,
          moduleName: 'Code Playground',
          operationName: PLAYGROUND_TEMPLATES.find((t) => t.id === templateId)?.title || 'Custom Code',
          code,
          stateSummary: stderr ? `Runtime Error: ${stderr}` : stdout ? `Output: ${stdout}` : 'Ready',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI request failed.');
      setAiText(data.explanation);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI Tutor unavailable.');
    } finally {
      setAiLoading(false);
    }
  }

  function handlePointerDown() {
    draggingRef.current = true;
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.max(32, Math.min(72, pct)));
    };
    const onUp = () => {
      draggingRef.current = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 p-4 gap-3 overflow-y-auto xl:overflow-hidden">
      {/* Top Toolbar */}
      <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => switchLanguage('python')}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold cursor-pointer ${
                language === 'python' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Python 3
            </button>
            <button
              type="button"
              onClick={() => switchLanguage('java')}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold cursor-pointer ${
                language === 'java' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Java
            </button>
          </div>

          <select
            value={templateId}
            onChange={(e) => applyTemplate(e.target.value)}
            aria-label="Starter code template"
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
          >
            {PLAYGROUND_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.language.toUpperCase()} · {t.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-white disabled:opacity-50 cursor-pointer"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>Run Code</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Resizable Split-Screen Workspace */}
      <div
        ref={containerRef}
        className="flex-1 flex flex-col lg:flex-row min-h-[520px] xl:min-h-0 gap-2 lg:gap-0"
      >
        {/* Left Pane: Syntax-Highlighted Code Editor */}
        <div
          style={{ flexBasis: `${splitPct}%` }}
          className="flex flex-col min-w-0 min-h-[320px] rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-slate-950 overflow-hidden"
        >
          <div className="px-3.5 py-2 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>{language === 'python' ? 'main.py' : 'Main.java'}</span>
            <span className="tabular-nums">{lines.length} lines</span>
          </div>

          <div className="relative flex-1 flex min-h-0 overflow-hidden font-mono text-xs leading-6">
            {/* Line Numbers */}
            <div
              ref={gutterRef}
              className="w-11 shrink-0 py-3 pr-2 text-right text-slate-500 bg-slate-900/50 border-r border-slate-800/80 select-none overflow-hidden tabular-nums"
            >
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>

            {/* Layered Highlight + Transparent Textarea */}
            <div className="relative flex-1 min-w-0 overflow-hidden">
              <div
                ref={highlightRef}
                aria-hidden="true"
                className="absolute inset-0 p-3 pointer-events-none overflow-hidden whitespace-pre font-mono text-xs leading-6"
              >
                {lines.map((line, i) => (
                  <div key={i}>{highlightLine(line, language)}</div>
                ))}
              </div>

              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onScroll={(e) => {
                  if (highlightRef.current) {
                    highlightRef.current.scrollTop = e.currentTarget.scrollTop;
                    highlightRef.current.scrollLeft = e.currentTarget.scrollLeft;
                  }
                  if (gutterRef.current) {
                    gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    const el = e.currentTarget;
                    const start = el.selectionStart;
                    const end = el.selectionEnd;
                    const updated = code.slice(0, start) + '    ' + code.slice(end);
                    setCode(updated);
                    requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = start + 4;
                    });
                  }
                }}
                spellCheck={false}
                aria-label="Code editor"
                className="relative z-10 w-full h-full p-3 bg-transparent text-transparent caret-cyan-400 resize-none focus:outline-none whitespace-pre overflow-auto font-mono text-xs leading-6 selection:bg-cyan-500/30"
              />
            </div>
          </div>
        </div>

        {/* Drag Resizer Handle (desktop) */}
        <div
          onPointerDown={handlePointerDown}
          role="separator"
          aria-orientation="vertical"
          title="Drag to resize editor and output panes"
          className="hidden lg:flex w-3 shrink-0 items-center justify-center cursor-col-resize text-slate-400 hover:text-cyan-400 transition-colors"
        >
          <GripVertical className="w-4 h-4" />
        </div>

        {/* Right Pane: Custom Stdin, Output/Errors, and AI Code Review */}
        <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-0 overflow-y-auto">
          {/* Custom Stdin */}
          <div className="rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-3 space-y-2">
            <label htmlFor="pg-stdin" className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
              Custom Input (stdin)
            </label>
            <textarea
              id="pg-stdin"
              rows={3}
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              placeholder="Enter standard input lines here..."
              className="w-full p-2.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 resize-y"
            />
          </div>

          {/* Output & Error Console */}
          <div className="rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                <Terminal className="w-3.5 h-3.5 text-cyan-500" />
                Output & Diagnostics
              </span>
              {runtimeMs !== null && (
                <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {runtimeMs} ms
                </span>
              )}
            </div>

            {stdout && (
              <pre className="p-2.5 rounded-lg bg-slate-950 text-emerald-300 font-mono text-xs whitespace-pre-wrap max-h-44 overflow-y-auto border border-emerald-500/25">
                {stdout}
              </pre>
            )}
            {stderr && (
              <pre className="p-2.5 rounded-lg bg-rose-950/70 text-rose-300 font-mono text-xs whitespace-pre-wrap max-h-44 overflow-y-auto border border-rose-500/40">
                {stderr}
              </pre>
            )}
            {!stdout && !stderr && (
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900/70 text-xs text-slate-500 dark:text-slate-400 font-mono">
                Click Run Code to execute against your custom stdin.
              </div>
            )}
          </div>

          {/* Integrated AI DSA Tutor */}
          <div className="flex-1 rounded-xl border border-slate-200 dark:border-purple-500/25 bg-white/95 dark:bg-[#080e1f]/95 p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-white">
                <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                AI Code Mentor
              </span>
              <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAiLang('english')}
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded cursor-pointer ${
                    aiLang === 'english' ? 'bg-cyan-600 text-white' : 'text-slate-500'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setAiLang('hinglish')}
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded cursor-pointer ${
                    aiLang === 'hinglish' ? 'bg-purple-600 text-white' : 'text-slate-500'
                  }`}
                >
                  Hinglish
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => askAi('line-by-line')}
                disabled={aiLoading}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
              >
                <ListOrdered className="w-3.5 h-3.5" />
                <span>Line-by-Line</span>
              </button>
              <button
                type="button"
                onClick={() => askAi('debug')}
                disabled={aiLoading}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                <Bug className="w-3.5 h-3.5" />
                <span>Find Mistakes</span>
              </button>
              <button
                type="button"
                onClick={() => askAi('hint')}
                disabled={aiLoading}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>Hints</span>
              </button>
              <button
                type="button"
                onClick={() => askAi('complexity')}
                disabled={aiLoading}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold border border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-300 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Complexity</span>
              </button>
            </div>

            {aiLoading && (
              <div className="p-3 rounded-lg border border-cyan-500/20 bg-slate-100/70 dark:bg-slate-900/70 space-y-2 animate-pulse">
                <div className="h-2.5 w-32 bg-slate-300 dark:bg-slate-700 rounded" />
                <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-2 w-4/5 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
            )}

            {aiError && !aiLoading && (
              <div className="p-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{aiError}</span>
              </div>
            )}

            {aiText && !aiError && !aiLoading && (
              <div className="p-3 rounded-lg border border-cyan-500/25 bg-slate-100/80 dark:bg-slate-900/90 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed max-h-52 overflow-y-auto">
                {aiText}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
