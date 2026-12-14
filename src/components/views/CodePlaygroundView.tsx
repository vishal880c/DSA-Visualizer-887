import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Wand2,
  CheckCircle2,
  XCircle,
  Plus,
  History,
  FlaskConical,
  Code2,
} from 'lucide-react';
import type { CodeLanguage } from '../../dsa/types';
import { PLAIN_STARTERS, PLAYGROUND_TEMPLATES } from '../../playground/templates';
import { runJavaSubset } from '../../playground/javaRunner';
import { useProgress } from '../../contexts/ProgressContext';
import { useToast } from '../common/ToastContext';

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

function formatCodeSnippet(source: string, lang: CodeLanguage): string {
  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  if (lang === 'python') {
    return rawLines
      .map((line) => line.replace(/\t/g, '    ').replace(/\s+$/g, ''))
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd();
  }

  let indent = 0;
  const formatted: string[] = [];
  for (const raw of rawLines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      formatted.push('');
      continue;
    }
    if (trimmed.startsWith('}') || trimmed.startsWith(']')) {
      indent = Math.max(0, indent - 1);
    }
    formatted.push(`${'    '.repeat(indent)}${trimmed}`);
    const opens = (trimmed.match(/\{/g) ?? []).length;
    const closes = (trimmed.match(/\}/g) ?? []).length;
    const adjustedDelta = trimmed.startsWith('}') ? opens - Math.max(0, closes - 1) : opens - closes;
    indent = Math.max(0, indent + adjustedDelta);
  }
  return formatted.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
}

interface PlaygroundTestCase {
  id: string;
  label: string;
  stdin: string;
  expectedOutput: string;
  status?: 'idle' | 'pass' | 'fail';
  actualOutput?: string;
}

interface LocalRunSnapshot {
  id: string;
  title: string;
  language: CodeLanguage;
  code: string;
  stdin: string;
  status: 'Accepted' | 'Failed' | 'Executed';
  timestamp: number;
}

function buildDefaultTestsForTemplate(templateId: string, defaultStdin: string): PlaygroundTestCase[] {
  if (templateId === 'py-two-sum') {
    return [
      {
        id: 'tc-1',
        label: 'Case 1',
        stdin: '2 7 11 15\n9',
        expectedOutput: 'Indices: [0, 1] -> 2 + 7 = 9',
      },
      {
        id: 'tc-2',
        label: 'Case 2',
        stdin: '3 2 4\n6',
        expectedOutput: 'Indices: [1, 2] -> 2 + 4 = 6',
      },
    ];
  }
  if (templateId === 'java-binary-search') {
    return [
      {
        id: 'tc-1',
        label: 'Found Target',
        stdin: '6\n10 22 35 47 58 72\n47',
        expectedOutput: 'Found 47 at index: 3',
      },
      {
        id: 'tc-2',
        label: 'Missing Target',
        stdin: '5\n4 8 15 16 23\n99',
        expectedOutput: 'Found 99 at index: -1',
      },
    ];
  }
  return [
    {
      id: 'tc-1',
      label: 'Case 1',
      stdin: defaultStdin,
      expectedOutput: '',
    },
  ];
}

interface CodePlaygroundViewProps {
  defaultLanguage: CodeLanguage;
  initialMode?: 'full' | 'plain';
  onInspect?: (action: string, details: string) => void;
}

interface PreloadedQuestion {
  title: string;
  java: string;
  python: string;
}

function readPreloadedQuestion(): PreloadedQuestion | null {
  try {
    const raw = sessionStorage.getItem('dsa_playground_preload');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.title === 'string' &&
      typeof parsed.java === 'string' &&
      typeof parsed.python === 'string'
    ) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export const CodePlaygroundView: React.FC<CodePlaygroundViewProps> = ({
  defaultLanguage,
  initialMode = 'full',
  onInspect,
}) => {
  const { progress, recordPlaygroundRun, recordSubmission } = useProgress();
  const { showToast } = useToast();

  const initialTemplate = useMemo(
    () => PLAYGROUND_TEMPLATES.find((t) => t.language === defaultLanguage) ?? PLAYGROUND_TEMPLATES[0],
    [defaultLanguage],
  );

  const [preloadedQuestion, setPreloadedQuestion] = useState<PreloadedQuestion | null>(() =>
    readPreloadedQuestion(),
  );

  const [mode, setMode] = useState<'full' | 'plain'>(() =>
    preloadedQuestion ? 'plain' : initialMode,
  );
  const [language, setLanguage] = useState<CodeLanguage>(
    initialMode === 'plain' || preloadedQuestion ? defaultLanguage : initialTemplate.language,
  );
  const [templateId, setTemplateId] = useState(initialTemplate.id);
  const [code, setCode] = useState(() => {
    if (preloadedQuestion) {
      return defaultLanguage === 'java' ? preloadedQuestion.java : preloadedQuestion.python;
    }
    return initialMode === 'plain' ? PLAIN_STARTERS[defaultLanguage].code : initialTemplate.code;
  });
  const [stdin, setStdin] = useState(() => {
    if (preloadedQuestion) return '';
    return initialMode === 'plain' ? PLAIN_STARTERS[defaultLanguage].stdin : initialTemplate.stdin;
  });
  const [running, setRunning] = useState(false);
  const [runningTests, setRunningTests] = useState(false);
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [runtimeMs, setRuntimeMs] = useState<number | null>(null);

  const [rightTab, setRightTab] = useState<'console' | 'tests' | 'history'>('console');
  const [testCases, setTestCases] = useState<PlaygroundTestCase[]>(() =>
    buildDefaultTestsForTemplate(initialTemplate.id, initialTemplate.stdin),
  );
  const [sessionRuns, setSessionRuns] = useState<LocalRunSnapshot[]>([]);

  // Resizable split state (%)
  const [splitPct, setSplitPct] = useState(56);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const highlightRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  // AI Tutor inside Playground
  const [aiLang, setAiLang] = useState<'english' | 'hinglish'>('english');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    const incoming = readPreloadedQuestion();
    if (incoming) {
      setPreloadedQuestion(incoming);
      setMode('plain');
      setCode(language === 'java' ? incoming.java : incoming.python);
      setStdin('');
      setStdout('');
      setStderr('');
      setRuntimeMs(null);
      const timer = window.setTimeout(() => {
        try {
          sessionStorage.removeItem('dsa_playground_preload');
        } catch {
          // ignore
        }
      }, 200);
      return () => window.clearTimeout(timer);
    }
    setMode(initialMode);
    return undefined;
  }, [initialMode]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const lines = useMemo(() => code.split('\n'), [code]);

  function switchMode(nextMode: 'full' | 'plain') {
    if (nextMode === mode) return;
    setMode(nextMode);
    if (nextMode === 'plain') {
      const isTemplateCode = PLAYGROUND_TEMPLATES.some((t) => t.code === code);
      if (isTemplateCode) {
        setCode(PLAIN_STARTERS[language].code);
        setStdin('');
        setStdout('');
        setStderr('');
        setRuntimeMs(null);
      }
      setRightTab('console');
    } else {
      const isPlainCode = code === PLAIN_STARTERS.python.code || code === PLAIN_STARTERS.java.code;
      if (isPlainCode) {
        const tpl = PLAYGROUND_TEMPLATES.find((t) => t.language === language) ?? PLAYGROUND_TEMPLATES[0];
        setTemplateId(tpl.id);
        setCode(tpl.code);
        setStdin(tpl.stdin);
        setTestCases(buildDefaultTestsForTemplate(tpl.id, tpl.stdin));
        setStdout('');
        setStderr('');
        setRuntimeMs(null);
      }
    }
  }

  function switchLanguage(nextLang: CodeLanguage) {
    setLanguage(nextLang);
    if (preloadedQuestion && mode === 'plain') {
      setCode(nextLang === 'java' ? preloadedQuestion.java : preloadedQuestion.python);
      setStdin('');
    } else if (mode === 'plain') {
      setCode(PLAIN_STARTERS[nextLang].code);
      setStdin(PLAIN_STARTERS[nextLang].stdin);
    } else {
      const tpl = PLAYGROUND_TEMPLATES.find((t) => t.language === nextLang) ?? PLAYGROUND_TEMPLATES[0];
      setTemplateId(tpl.id);
      setCode(tpl.code);
      setStdin(tpl.stdin);
      setTestCases(buildDefaultTestsForTemplate(tpl.id, tpl.stdin));
    }
    setStdout('');
    setStderr('');
    setRuntimeMs(null);
  }

  function applyTemplate(id: string) {
    const tpl = PLAYGROUND_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setPreloadedQuestion(null);
    setTemplateId(tpl.id);
    setLanguage(tpl.language);
    setCode(tpl.code);
    setStdin(tpl.stdin);
    setTestCases(buildDefaultTestsForTemplate(tpl.id, tpl.stdin));
    setStdout('');
    setStderr('');
    setRuntimeMs(null);
  }

  function handleReset() {
    if (mode === 'plain' && preloadedQuestion) {
      setCode(language === 'java' ? preloadedQuestion.java : preloadedQuestion.python);
      setStdin('');
      setStdout('');
      setStderr('');
      setRuntimeMs(null);
      showToast('Code Reset', `Restored starter for ${preloadedQuestion.title}`, 'info');
      return;
    }
    if (mode === 'plain') {
      setCode(PLAIN_STARTERS[language].code);
      setStdin(PLAIN_STARTERS[language].stdin);
      setStdout('');
      setStderr('');
      setRuntimeMs(null);
      showToast('Scratchpad Reset', `Restored plain ${language === 'java' ? 'Java' : 'Python 3'} starter`, 'info');
      return;
    }
    const tpl = PLAYGROUND_TEMPLATES.find((t) => t.id === templateId) ?? initialTemplate;
    setCode(tpl.code);
    setStdin(tpl.stdin);
    setTestCases(buildDefaultTestsForTemplate(tpl.id, tpl.stdin));
    setStdout('');
    setStderr('');
    setRuntimeMs(null);
    showToast('Code Reset', `Restored ${tpl.title}`, 'info');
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

  function handleFormatCode() {
    if (!code.trim()) return;
    const formatted = formatCodeSnippet(code, language);
    setCode(formatted);
    showToast('Formatted', `Cleaned ${language === 'java' ? 'Java' : 'Python'} indentation`, 'success');
  }

  async function executeOnce(
    targetCode: string,
    targetStdin: string,
    targetLang: CodeLanguage,
  ): Promise<{ ok: boolean; stdout: string; stderr: string; runtimeMs: number | null }> {
    if (targetLang === 'java') {
      const res = runJavaSubset(targetCode, targetStdin);
      return { ok: res.ok, stdout: res.stdout, stderr: res.stderr, runtimeMs: res.runtimeMs };
    }
    const res = await fetch('/api/playground/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: 'python', code: targetCode, stdin: targetStdin }),
    });
    const data = await res.json();
    const out = String(data.stdout ?? '');
    const err = String(data.stderr ?? (res.ok ? '' : 'Execution failed.'));
    return {
      ok: Boolean(res.ok && !err),
      stdout: out,
      stderr: err,
      runtimeMs: typeof data.runtimeMs === 'number' ? data.runtimeMs : null,
    };
  }

  async function handleRun() {
    if (!code.trim()) {
      setStderr('Write or paste code before running.');
      return;
    }
    setRunning(true);
    setRightTab('console');
    setStdout('');
    setStderr('');
    onInspect?.(
      mode === 'plain' ? 'Plain Playground Run' : 'Playground Run',
      `${language.toUpperCase()} execution`,
    );

    const tplTitle =
      mode === 'plain'
        ? `Plain ${language === 'java' ? 'Java' : 'Python 3'} Snippet`
        : PLAYGROUND_TEMPLATES.find((t) => t.id === templateId)?.title || 'Custom Snippet';

    try {
      const result = await executeOnce(code, stdin, language);
      setStdout(result.stdout);
      setStderr(result.stderr);
      setRuntimeMs(result.runtimeMs);
      recordPlaygroundRun(language, `Ran ${tplTitle}`, result.ok);
      setSessionRuns((prev) =>
        [
          {
            id: `run-${Date.now()}`,
            title: tplTitle,
            language,
            code,
            stdin,
            status: result.ok ? ('Executed' as const) : ('Failed' as const),
            timestamp: Date.now(),
          },
          ...prev,
        ].slice(0, 15),
      );
    } catch (err) {
      setStderr(err instanceof Error ? err.message : 'Unable to execute code.');
      recordPlaygroundRun(language, `Failed ${tplTitle}`, false);
    } finally {
      setRunning(false);
    }
  }

  async function handleRunAllTests() {
    if (!code.trim() || testCases.length === 0) return;
    setRunningTests(true);
    setRightTab('tests');
    onInspect?.('Playground Test Suite', `${language.toUpperCase()} · ${testCases.length} test cases`);

    let passed = 0;
    const updated: PlaygroundTestCase[] = [];

    for (const tc of testCases) {
      try {
        const res = await executeOnce(code, tc.stdin, language);
        const actual = res.stdout.trim();
        const expected = tc.expectedOutput.trim();
        const isPass = res.ok && (!expected || actual === expected);
        if (isPass) passed += 1;
        updated.push({
          ...tc,
          status: isPass ? 'pass' : 'fail',
          actualOutput: res.stderr ? `ERR: ${res.stderr}` : res.stdout || '(no output)',
        });
      } catch (err) {
        updated.push({
          ...tc,
          status: 'fail',
          actualOutput: err instanceof Error ? err.message : 'Execution failed',
        });
      }
    }

    setTestCases(updated);
    setRunningTests(false);
    const tplTitle = PLAYGROUND_TEMPLATES.find((t) => t.id === templateId)?.title || 'Custom Code';
    recordSubmission({
      title: tplTitle,
      language,
      status: passed === updated.length ? 'Accepted' : 'Failed',
      source: 'playground',
      passedTests: passed,
      totalTests: updated.length,
    });
    showToast(
      `Tests Finished: ${passed}/${updated.length} Passed`,
      passed === updated.length ? 'All sample cases matched expected output.' : 'Review failing case output below.',
      passed === updated.length ? 'success' : 'warning',
    );
  }

  function addTestCase() {
    setTestCases((prev) => [
      ...prev,
      {
        id: `tc-${Date.now()}`,
        label: `Case ${prev.length + 1}`,
        stdin: '',
        expectedOutput: '',
        status: 'idle',
      },
    ]);
  }

  function updateTestCase(id: string, patch: Partial<PlaygroundTestCase>) {
    setTestCases((prev) => prev.map((tc) => (tc.id === id ? { ...tc, ...patch, status: 'idle' } : tc)));
  }

  function removeTestCase(id: string) {
    setTestCases((prev) => (prev.length > 1 ? prev.filter((tc) => tc.id !== id) : prev));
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

  function handleEditorKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;

    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!running) void handleRun();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const updated = code.slice(0, start) + '    ' + code.slice(end);
      setCode(updated);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 4;
      });
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const lineStart = code.lastIndexOf('\n', start - 1) + 1;
      const currentLine = code.slice(lineStart, start);
      const baseIndentMatch = currentLine.match(/^\s*/);
      const baseIndent = baseIndentMatch ? baseIndentMatch[0] : '';
      const trimmedRight = currentLine.trimEnd();
      const shouldIncrease =
        (language === 'java' && trimmedRight.endsWith('{')) ||
        (language === 'python' && trimmedRight.endsWith(':'));
      const extraIndent = shouldIncrease ? '    ' : '';
      const insertion = `\n${baseIndent}${extraIndent}`;
      const updated = code.slice(0, start) + insertion + code.slice(end);
      setCode(updated);
      requestAnimationFrame(() => {
        const nextPos = start + insertion.length;
        el.selectionStart = el.selectionEnd = nextPos;
      });
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 p-2.5 sm:p-4 gap-3 overflow-y-auto xl:overflow-hidden">
      {/* Top Toolbar */}
      <div className="p-3 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => switchLanguage('python')}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                language === 'python' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Python 3
            </button>
            <button
              type="button"
              onClick={() => switchLanguage('java')}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                language === 'java' ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Java
            </button>
          </div>

          <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => switchMode('plain')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'plain' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Plain</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('full')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'full' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Full IDE</span>
            </button>
          </div>

          {mode === 'plain' && preloadedQuestion && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 text-xs font-medium text-cyan-700 dark:text-cyan-300 max-w-xs truncate">
              <span className="truncate">{preloadedQuestion.title}</span>
              <button
                type="button"
                onClick={() => {
                  setPreloadedQuestion(null);
                  setCode(PLAIN_STARTERS[language].code);
                  setStdin(PLAIN_STARTERS[language].stdin);
                }}
                aria-label="Clear loaded question"
                className="text-cyan-500 hover:text-cyan-200 cursor-pointer shrink-0"
              >
                ×
              </button>
            </div>
          )}

          {mode === 'full' && (
            <select
              value={templateId}
              onChange={(e) => applyTemplate(e.target.value)}
              aria-label="Starter code template"
              className="w-full sm:w-auto max-w-full min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
            >
              {PLAYGROUND_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.language.toUpperCase()} · {t.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-400 hover:to-cyan-500 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>Run Code</span>
          </button>
          {mode === 'full' && (
            <button
              type="button"
              onClick={handleRunAllTests}
              disabled={runningTests}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {runningTests ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FlaskConical className="w-3.5 h-3.5" />}
              <span>Run Tests</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleFormatCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Format</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Resizable Split-Screen Workspace */}
      <div
        ref={containerRef}
        className="flex-1 flex flex-col lg:flex-row min-h-0 gap-3 lg:gap-0"
      >
        {/* Left Pane: Syntax-Highlighted Code Editor */}
        <div
          style={isDesktop ? { flexBasis: `${splitPct}%` } : undefined}
          className="flex flex-col min-w-0 h-[330px] sm:h-[390px] lg:h-auto lg:min-h-[320px] rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-slate-950 overflow-hidden"
        >
          <div className="px-3.5 py-2 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>
              {mode === 'plain' ? 'Plain Scratchpad · ' : ''}
              {language === 'python' ? 'main.py' : 'Main.java'}
            </span>
            <span className="tabular-nums">{lines.length} lines · Ctrl+Enter to run</span>
          </div>

          <div className="relative flex-1 flex min-h-0 overflow-hidden font-mono text-xs leading-6">
            <div
              ref={gutterRef}
              className="w-11 shrink-0 py-3 pr-2 text-right text-slate-500 bg-slate-900/50 border-r border-slate-800/80 select-none overflow-hidden tabular-nums"
            >
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>

            <div className="relative flex-1 min-w-0 overflow-hidden">
              {!code && (
                <div className="absolute top-3 left-3 pointer-events-none text-slate-500 font-mono text-xs">
                  {language === 'python'
                    ? '# Write Python 3 code here and click Run Code...'
                    : '// Write Java (public class Main) here and click Run Code...'}
                </div>
              )}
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
                onKeyDown={handleEditorKeyDown}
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

        {/* Right Pane */}
        <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-0 overflow-y-auto">
          {mode === 'plain' ? (
            <div className="flex-1 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 flex flex-col gap-4 min-h-0">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-white">
                  <Terminal className="w-4 h-4 text-cyan-500" />
                  <span>Input & Output Console</span>
                </span>
                {runtimeMs !== null && (
                  <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {runtimeMs} ms
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="plain-pg-stdin" className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                  Input (stdin)
                </label>
                <textarea
                  id="plain-pg-stdin"
                  rows={4}
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  placeholder="Optional standard input lines..."
                  className="w-full p-2.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 resize-y"
                />
              </div>

              <div className="flex-1 flex flex-col min-h-[180px] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Output (stdout / stderr)</span>
                  {(stdout || stderr) && (
                    <button
                      type="button"
                      onClick={() => {
                        setStdout('');
                        setStderr('');
                        setRuntimeMs(null);
                      }}
                      className="text-[11px] font-medium text-slate-500 hover:text-cyan-500 cursor-pointer"
                    >
                      Clear Output
                    </button>
                  )}
                </div>

                {stdout && (
                  <pre className="flex-1 p-3 rounded-lg bg-slate-950 text-emerald-300 font-mono text-xs whitespace-pre-wrap overflow-y-auto border border-emerald-500/25">
                    {stdout}
                  </pre>
                )}
                {stderr && (
                  <pre className="p-3 rounded-lg bg-rose-950/70 text-rose-300 font-mono text-xs whitespace-pre-wrap max-h-56 overflow-y-auto border border-rose-500/40">
                    {stderr}
                  </pre>
                )}
                {!stdout && !stderr && (
                  <div className="flex-1 p-4 rounded-lg bg-slate-100 dark:bg-slate-900/70 text-xs text-slate-500 dark:text-slate-400 font-mono flex items-center justify-center text-center">
                    Clean scratchpad ready. Write code on the left and press Run Code (or Ctrl+Enter).
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-3 space-y-3">
                {/* Sub-navigation Tabs */}
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setRightTab('console')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  rightTab === 'console'
                    ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Console</span>
              </button>
              <button
                type="button"
                onClick={() => setRightTab('tests')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  rightTab === 'tests'
                    ? 'bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Tests ({testCases.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setRightTab('history')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  rightTab === 'history'
                    ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>History</span>
              </button>
            </div>

            {rightTab === 'console' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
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

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Output & Diagnostics</span>
                    {runtimeMs !== null && (
                      <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {runtimeMs} ms
                      </span>
                    )}
                  </div>
                  {stdout && (
                    <pre className="p-2.5 rounded-lg bg-slate-950 text-emerald-300 font-mono text-xs whitespace-pre-wrap max-h-40 overflow-y-auto border border-emerald-500/25">
                      {stdout}
                    </pre>
                  )}
                  {stderr && (
                    <pre className="p-2.5 rounded-lg bg-rose-950/70 text-rose-300 font-mono text-xs whitespace-pre-wrap max-h-40 overflow-y-auto border border-rose-500/40">
                      {stderr}
                    </pre>
                  )}
                  {!stdout && !stderr && (
                    <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900/70 text-xs text-slate-500 dark:text-slate-400 font-mono">
                      Click Run Code to execute against your custom stdin.
                    </div>
                  )}
                </div>
              </div>
            )}

            {rightTab === 'tests' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Sample Test Suite
                  </span>
                  <button
                    type="button"
                    onClick={addTestCase}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Case</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {testCases.map((tc) => (
                    <div
                      key={tc.id}
                      className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{tc.label}</span>
                        <div className="flex items-center gap-2">
                          {tc.status === 'pass' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Passed
                            </span>
                          )}
                          {tc.status === 'fail' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                              <XCircle className="w-3.5 h-3.5" />
                              Failed
                            </span>
                          )}
                          {testCases.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeTestCase(tc.id)}
                              className="text-[11px] text-slate-400 hover:text-rose-400 cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <span className="text-[11px] text-slate-500 block mb-0.5">stdin</span>
                          <textarea
                            rows={2}
                            value={tc.stdin}
                            onChange={(e) => updateTestCase(tc.id, { stdin: e.target.value })}
                            className="w-full p-1.5 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 block mb-0.5">Expected stdout</span>
                          <textarea
                            rows={2}
                            value={tc.expectedOutput}
                            onChange={(e) => updateTestCase(tc.id, { expectedOutput: e.target.value })}
                            placeholder="Leave blank to accept any non-error output"
                            className="w-full p-1.5 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100"
                          />
                        </div>
                      </div>
                      {tc.actualOutput && (
                        <pre className="p-2 rounded bg-slate-950 text-slate-200 font-mono text-[11px] whitespace-pre-wrap max-h-24 overflow-y-auto">
                          Actual: {tc.actualOutput}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {rightTab === 'history' && (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {sessionRuns.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400 block">
                      Session Snapshots (click to restore code)
                    </span>
                    {sessionRuns.map((run) => (
                      <button
                        key={run.id}
                        type="button"
                        onClick={() => {
                          setLanguage(run.language);
                          setCode(run.code);
                          setStdin(run.stdin);
                          setRightTab('console');
                          showToast('Snapshot Restored', `Loaded ${run.title}`, 'info');
                        }}
                        className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 bg-slate-50 dark:bg-slate-900/70 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {run.title}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {run.language.toUpperCase()} · {new Date(run.timestamp).toLocaleTimeString()}
                          </p>
                        </div>
                        <span
                          className={`text-[11px] font-semibold ${
                            run.status === 'Failed' ? 'text-rose-500' : 'text-emerald-500'
                          }`}
                        >
                          {run.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block pt-1">
                  Recorded Submissions ({progress.submissionHistory.length})
                </span>
                {progress.submissionHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">
                    Run code or execute test suites to build your submission history.
                  </p>
                ) : (
                  progress.submissionHistory.slice(0, 10).map((sub) => (
                    <div
                      key={sub.id}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{sub.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {sub.language.toUpperCase()} · {sub.source}
                          {typeof sub.passedTests === 'number' ? ` · ${sub.passedTests}/${sub.totalTests} tests` : ''}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${
                          sub.status === 'Failed' ? 'text-rose-500' : 'text-emerald-500'
                        }`}
                      >
                        {sub.status}
                      </span>
                    </div>
                  ))
                )}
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
            </>
          )}
        </div>
      </div>
    </div>
  );
};

