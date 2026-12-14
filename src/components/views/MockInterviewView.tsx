import React, { useEffect, useState } from 'react';
import {
  Bot,
  Send,
  Timer,
  Award,
  Play,
  Loader2,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import type { CodeLanguage } from '../../dsa/types';
import { runJavaSubset } from '../../playground/javaRunner';
import { useProgress } from '../../contexts/ProgressContext';
import { useToast } from '../common/ToastContext';

interface InterviewMessage {
  id: string;
  role: 'interviewer' | 'candidate';
  text: string;
}

interface InterviewScorecard {
  overallScore: number;
  problemSolving: number;
  codeQuality: number;
  communication: number;
  complexityAnalysis: number;
  summary: string;
  strengths: string[];
  improvements: string[];
}

interface MockInterviewViewProps {
  defaultLanguage: CodeLanguage;
  onInspect?: (action: string, details: string) => void;
}

export const MockInterviewView: React.FC<MockInterviewViewProps> = ({
  defaultLanguage,
  onInspect,
}) => {
  const { recordMockInterviewCompleted } = useProgress();
  const { showToast } = useToast();

  const [track, setTrack] = useState<'DSA' | 'Java' | 'Python' | 'Mixed'>('DSA');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [languageMode, setLanguageMode] = useState<'english' | 'hinglish'>('english');
  const [codeLang, setCodeLang] = useState<CodeLanguage>(defaultLanguage);

  const [phase, setPhase] = useState<'setup' | 'active' | 'finished'>('setup');
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);
  const [questionTitle, setQuestionTitle] = useState('');
  const [questionPrompt, setQuestionPrompt] = useState('');
  const [messages, setMessages] = useState<InterviewMessage[]>([]);
  const [replyInput, setReplyInput] = useState('');
  const [code, setCode] = useState('');
  const [stdin, setStdin] = useState('');
  const [runOutput, setRunOutput] = useState('');

  const [loadingAi, setLoadingAi] = useState(false);
  const [runningCode, setRunningCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scorecard, setScorecard] = useState<InterviewScorecard | null>(null);

  useEffect(() => {
    if (phase !== 'active') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  function formatTimer(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  async function startInterview() {
    setLoadingAi(true);
    setError(null);
    onInspect?.('AI Mock Interview Started', `${track} (${difficulty})`);

    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          track,
          difficulty,
          languageMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not start interview.');

      setQuestionTitle(data.questionTitle || `${track} Interview Question`);
      setQuestionPrompt(data.questionPrompt || '');
      setMessages([
        {
          id: `msg-${Date.now()}`,
          role: 'interviewer',
          text: data.interviewerReply || data.questionPrompt || 'Let us begin. Explain your approach first.',
        },
      ]);
      setCode(
        codeLang === 'python'
          ? `# Write your ${track} solution here\n`
          : `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        \n    }\n}`,
      );
      setSecondsLeft(20 * 60);
      setScorecard(null);
      setPhase('active');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start AI interview.');
    } finally {
      setLoadingAi(false);
    }
  }

  async function sendCandidateMessage() {
    if (!replyInput.trim() || loadingAi) return;
    const candidateMsg: InterviewMessage = {
      id: `msg-${Date.now()}`,
      role: 'candidate',
      text: replyInput.trim(),
    };
    const nextHistory = [...messages, candidateMsg];
    setMessages(nextHistory);
    setReplyInput('');
    setLoadingAi(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'followup',
          track,
          difficulty,
          languageMode,
          currentQuestion: `${questionTitle}: ${questionPrompt}`,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          code,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Interviewer reply failed.');
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-ai`,
          role: 'interviewer',
          text: data.interviewerReply,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach interviewer.');
    } finally {
      setLoadingAi(false);
    }
  }

  async function finishAndEvaluate() {
    setLoadingAi(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate',
          track,
          difficulty,
          languageMode,
          currentQuestion: `${questionTitle}: ${questionPrompt}`,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          code,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Evaluation failed.');
      const sc: InterviewScorecard = data.scorecard;
      setScorecard(sc);
      setPhase('finished');
      recordMockInterviewCompleted(sc.overallScore, `${track} (${difficulty})`);
      onInspect?.('AI Mock Interview Completed', `${track} · Score ${sc.overallScore}%`);
      showToast('Interview Evaluated', `Overall Score: ${sc.overallScore}%`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate interview.');
    } finally {
      setLoadingAi(false);
    }
  }

  async function runScratchCode() {
    if (!code.trim()) return;
    setRunningCode(true);
    try {
      if (codeLang === 'java') {
        const res = runJavaSubset(code, stdin);
        setRunOutput(res.stderr ? `ERR: ${res.stderr}` : res.stdout || '(no output)');
      } else {
        const resp = await fetch('/api/playground/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language: 'python', code, stdin }),
        });
        const data = await resp.json();
        setRunOutput(data.stderr ? `ERR: ${data.stderr}` : data.stdout || '(no output)');
      }
    } catch (err) {
      setRunOutput(err instanceof Error ? err.message : 'Execution error.');
    } finally {
      setRunningCode(false);
    }
  }

  if (phase === 'setup') {
    return (
      <div className="flex-1 overflow-y-auto p-4 md:p-6 flex items-center justify-center">
        <div className="max-w-xl w-full rounded-2xl border border-slate-200 dark:border-cyan-500/25 bg-white/95 dark:bg-[#080e1f]/95 p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30">
              <Bot className="w-6 h-6 text-purple-500" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                AI Technical Mock Interview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                20-minute interactive round with dynamic follow-up questions, live code pad, and rubric scoring.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-500 block mb-1">Track</label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value as typeof track)}
                className="w-full px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="DSA">DSA Core</option>
                <option value="Java">Java & DSA</option>
                <option value="Python">Python & DSA</option>
                <option value="Mixed">Mixed CS + Coding</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-500 block mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                className="w-full px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-500 block mb-1">Language</label>
              <select
                value={languageMode}
                onChange={(e) => setLanguageMode(e.target.value as 'english' | 'hinglish')}
                className="w-full px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="english">English</option>
                <option value="hinglish">Hinglish</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-500 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={startInterview}
            disabled={loadingAi}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {loadingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
            <span>Start Mock Interview</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
      {/* Top Bar */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">{questionTitle}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {track} · {difficulty} · {languageMode === 'hinglish' ? 'Hinglish' : 'English'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-xs font-semibold tabular-nums">
            <Timer className="w-3.5 h-3.5 text-cyan-500" />
            <span>{formatTimer(secondsLeft)}</span>
          </div>

          {phase === 'active' ? (
            <button
              type="button"
              onClick={finishAndEvaluate}
              disabled={loadingAi}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              <Award className="w-3.5 h-3.5" />
              <span>End & Evaluate</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-cyan-500/40 text-cyan-600 dark:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Session</span>
            </button>
          )}
        </div>
      </div>

      {/* Scorecard Modal/Banner when finished */}
      {phase === 'finished' && scorecard && (
        <div className="p-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Interview Performance Report
              </h3>
            </div>
            <span className="text-lg font-mono font-bold text-emerald-600 dark:text-emerald-300 tabular-nums">
              Overall: {scorecard.overallScore}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center font-mono text-xs tabular-nums">
            {[
              { label: 'Problem Solving', val: scorecard.problemSolving },
              { label: 'Code Quality', val: scorecard.codeQuality },
              { label: 'Communication', val: scorecard.communication },
              { label: 'Complexity', val: scorecard.complexityAnalysis },
            ].map((m) => (
              <div
                key={m.label}
                className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800"
              >
                <span className="text-[11px] text-slate-500 block">{m.label}</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">{m.val}%</span>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
            {scorecard.summary}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-white/70 dark:bg-slate-900/70">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 block mb-1">
                Strengths
              </span>
              <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                {scorecard.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="p-3 rounded-lg bg-white/70 dark:bg-slate-900/70">
              <span className="font-semibold text-amber-600 dark:text-amber-400 block mb-1">
                Areas to Improve
              </span>
              <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                {scorecard.improvements.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Active Split: Interview Chat + Live Code Pad */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 flex flex-col gap-3 min-h-[460px]">
          <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-100 whitespace-pre-line">
            {questionPrompt}
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto max-h-72 pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3 rounded-xl text-xs whitespace-pre-line leading-relaxed ${
                  m.role === 'interviewer'
                    ? 'bg-purple-500/10 border border-purple-500/25 text-slate-800 dark:text-slate-100'
                    : 'bg-cyan-500/10 border border-cyan-500/25 text-slate-900 dark:text-white ml-6'
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-70 block mb-1">
                  {m.role === 'interviewer' ? 'AI Interviewer' : 'You'}
                </span>
                {m.text}
              </div>
            ))}
            {loadingAi && (
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 text-xs text-slate-500 flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Interviewer is reviewing your response...</span>
              </div>
            )}
          </div>

          {error && (
            <div className="p-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-500 text-xs">
              {error}
            </div>
          )}

          {phase === 'active' && (
            <div className="flex gap-2">
              <input
                type="text"
                value={replyInput}
                onChange={(e) => setReplyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') sendCandidateMessage();
                }}
                placeholder="Explain your approach, complexity, or ask clarifying questions..."
                className="flex-1 px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={sendCandidateMessage}
                disabled={loadingAi || !replyInput.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-cyan-500/20 bg-white/95 dark:bg-[#080e1f]/95 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-white">
              Live Interview Code Pad
            </span>
            <div className="flex items-center gap-2">
              <select
                value={codeLang}
                onChange={(e) => setCodeLang(e.target.value as CodeLanguage)}
                className="px-2 py-1 rounded text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="python">Python 3</option>
                <option value="java">Java</option>
              </select>
              <button
                type="button"
                onClick={runScratchCode}
                disabled={runningCode}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
              >
                {runningCode ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                <span>Run</span>
              </button>
            </div>
          </div>

          <textarea
            rows={12}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            className="w-full p-3 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs leading-5 border border-slate-800"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <textarea
              rows={3}
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              placeholder="Optional stdin..."
              className="p-2 rounded-lg text-xs font-mono border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
            />
            <pre className="p-2 rounded-lg text-xs font-mono bg-slate-950 text-emerald-300 border border-slate-800 whitespace-pre-wrap max-h-24 overflow-y-auto">
              {runOutput || 'Run output appears here.'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
