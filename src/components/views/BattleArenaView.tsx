import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Clock,
  Copy,
  Play,
  RotateCcw,
  ShieldAlert,
  Swords,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useProgress } from '../../contexts/ProgressContext';
import { useToast } from '../common/ToastContext';
import { CODING_CHALLENGES, type CodingChallenge } from '../../data/placementData';
import { runJavaSubset } from '../../playground/javaRunner';
import type { CodeLanguage } from '../../dsa/types';

interface BattleArenaViewProps {
  defaultLanguage: CodeLanguage;
  onInspect?: (action: string, details: string) => void;
}

interface BattleRoomDoc {
  roomCode: string;
  problemId: string;
  problemTitle: string;
  hostUid: string;
  hostName: string;
  hostProgress: number;
  hostScore: number;
  hostSubmitted: boolean;
  guestUid: string | null;
  guestName: string | null;
  guestProgress: number;
  guestScore: number;
  guestSubmitted: boolean;
  status: 'waiting' | 'active' | 'finished';
  winnerUid: string | null;
  winnerName: string | null;
}

const BATTLE_CHALLENGE_IDS = [
  'ch-two-sum',
  'ch-kadane',
  'ch-binary-search',
  'ch-valid-parens',
  'ch-nge',
  'ch-coin-change',
];

const BATTLE_STARTER_PYTHON: Record<string, string> = {
  'ch-two-sum': `import sys
data = list(map(int, sys.stdin.read().split()))
n, target = data[0], data[1]
nums = data[2:2+n]

# TODO: Print two 0-based indices i j such that nums[i] + nums[j] == target
`,
  'ch-kadane': `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]
nums = data[1:1+n]

# TODO: Print maximum contiguous subarray sum
`,
  'ch-binary-search': `import sys
data = list(map(int, sys.stdin.read().split()))
n, target = data[0], data[1]
nums = data[2:2+n]

# TODO: Print first 0-based index of target or -1
`,
  'ch-valid-parens': `import sys
s = sys.stdin.read().strip()

# TODO: Print "true" if bracket string is valid, else "false"
`,
  'ch-nge': `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]
nums = data[1:1+n]

# TODO: Print space-separated next greater elements (-1 if none)
`,
  'ch-coin-change': `import sys
data = list(map(int, sys.stdin.read().split()))
n, amount = data[0], data[1]
coins = data[2:2+n]

# TODO: Print minimum coins needed for amount, or -1
`,
};

const BATTLE_STARTER_JAVA: Record<string, string> = {
  'ch-two-sum': `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int target = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();

        // TODO: Print i + " " + j where nums[i] + nums[j] == target
    }
}`,
  'ch-kadane': `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();

        // TODO: Print maximum contiguous subarray sum
    }
}`,
  'ch-binary-search': `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int target = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();

        // TODO: Print first index of target or -1
    }
}`,
  'ch-valid-parens': `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.hasNext() ? sc.next() : "";

        // TODO: Print "true" if valid brackets, else "false"
    }
}`,
  'ch-nge': `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();

        // TODO: Print space-separated next greater elements
    }
}`,
  'ch-coin-change': `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int amount = sc.nextInt();
        int[] coins = new int[n];
        for (int i = 0; i < n; i++) coins[i] = sc.nextInt();

        // TODO: Print minimum coins needed, or -1
    }
}`,
};

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function normalizeOutput(text: string): string {
  return text.trim().replace(/\r\n/g, '\n').replace(/\s+/g, ' ');
}

export const BattleArenaView: React.FC<BattleArenaViewProps> = ({ defaultLanguage, onInspect }) => {
  const { user } = useAuth();
  const { progress, recordBattleResult } = useProgress();
  const { showToast } = useToast();

  const battleProblems = useMemo(() => {
    const matched = BATTLE_CHALLENGE_IDS.map((id) => CODING_CHALLENGES.find((c) => c.id === id)).filter(
      (x): x is CodingChallenge => Boolean(x),
    );
    return matched.length > 0 ? matched : CODING_CHALLENGES.slice(0, 6);
  }, []);

  const [mode, setMode] = useState<'ai' | 'pvp'>('ai');
  const [selectedProblemId, setSelectedProblemId] = useState<string>(battleProblems[0]?.id || 'ch-two-sum');
  const [language, setLanguage] = useState<CodeLanguage>(defaultLanguage);
  const [code, setCode] = useState<string>('');
  const [battleActive, setBattleActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [running, setRunning] = useState(false);
  const [testResults, setTestResults] = useState<{ label: string; passed: boolean; output: string; expected: string }[]>([]);
  const [playerScore, setPlayerScore] = useState<number | null>(null);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiFinishedScore, setAiFinishedScore] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<'won' | 'lost' | 'draw' | null>(null);

  // Live PvP Room state
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [roomData, setRoomData] = useState<BattleRoomDoc | null>(null);
  const [roomBusy, setRoomBusy] = useState(false);

  const recordedBattleRef = useRef(false);

  const problem = useMemo(
    () => battleProblems.find((c) => c.id === selectedProblemId) || battleProblems[0],
    [battleProblems, selectedProblemId],
  );

  // Reset editor code when problem or language changes
  useEffect(() => {
    if (!problem) return;
    const starter =
      language === 'python'
        ? BATTLE_STARTER_PYTHON[problem.id] || problem.starterPython
        : BATTLE_STARTER_JAVA[problem.id] || problem.starterJava;
    setCode(starter);
    setTestResults([]);
  }, [problem, language]);

  // Countdown timer
  useEffect(() => {
    if (!battleActive || outcome) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setBattleActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [battleActive, outcome]);

  // AI Rival simulated progress in Solo vs AI mode
  useEffect(() => {
    if (mode !== 'ai' || !battleActive || outcome) return;
    const stepMs = problem?.difficulty === 'Hard' ? 5000 : problem?.difficulty === 'Medium' ? 4000 : 3200;
    const id = window.setInterval(() => {
      setAiProgress((prev) => {
        const next = Math.min(100, prev + Math.floor(Math.random() * 14) + 6);
        if (next >= 100 && aiFinishedScore === null) {
          const rivalScore = problem?.difficulty === 'Hard' ? 85 : 92;
          setAiFinishedScore(rivalScore);
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [mode, battleActive, outcome, problem, aiFinishedScore]);

  // Resolve AI battle if timer hits 0 or AI finishes first and player hasn't won yet
  useEffect(() => {
    if (mode !== 'ai' || outcome || recordedBattleRef.current) return;
    if (secondsLeft === 0) {
      const pScore = playerScore ?? 0;
      const rScore = aiFinishedScore ?? 70;
      const res = pScore > rScore ? 'won' : pScore === rScore ? 'draw' : 'lost';
      setOutcome(res);
      setBattleActive(false);
      recordedBattleRef.current = true;
      recordBattleResult(res === 'won', problem?.title || 'DSA Battle', pScore);
    }
  }, [mode, secondsLeft, outcome, playerScore, aiFinishedScore, problem, recordBattleResult]);

  // Subscribe to Firestore PvP battle room
  useEffect(() => {
    if (mode !== 'pvp' || !roomCode) {
      setRoomData(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'battles', roomCode),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as BattleRoomDoc;
        setRoomData(data);
        if (data.problemId && data.problemId !== selectedProblemId) {
          setSelectedProblemId(data.problemId);
        }
        if (data.status === 'active' && !battleActive && data.guestUid) {
          setBattleActive(true);
          setSecondsLeft(600);
        }
        if (data.status === 'finished' && !outcome && !recordedBattleRef.current && user) {
          const won = data.winnerUid === user.uid;
          const myScore = data.hostUid === user.uid ? data.hostScore : data.guestScore;
          setOutcome(won ? 'won' : data.winnerUid ? 'lost' : 'draw');
          setBattleActive(false);
          recordedBattleRef.current = true;
          recordBattleResult(won, data.problemTitle, myScore);
        }
      },
      (err) => {
        console.error('Battle room listener error:', err);
      },
    );
    return () => unsub();
  }, [mode, roomCode, selectedProblemId, battleActive, outcome, user, recordBattleResult]);

  const startAiBattle = () => {
    recordedBattleRef.current = false;
    setAiProgress(8);
    setAiFinishedScore(null);
    setPlayerScore(null);
    setOutcome(null);
    setSecondsLeft(600);
    setTestResults([]);
    setBattleActive(true);
    onInspect?.('DSA Battle', `Started Solo vs AI battle on ${problem.title}`);
    showToast('Battle started', `Race against NeonBot on ${problem.title}.`, 'info');
  };

  const handleCreateRoom = async () => {
    if (!user || !user.emailVerified) {
      showToast('Sign-in required', 'Please sign in with Google to host a live PvP room.', 'warning');
      return;
    }
    setRoomBusy(true);
    try {
      const codeGenerated = generateRoomCode();
      const hostName = user.displayName || user.email?.split('@')[0] || 'Host';
      const payload: BattleRoomDoc = {
        roomCode: codeGenerated,
        problemId: problem.id,
        problemTitle: problem.title,
        hostUid: user.uid,
        hostName,
        hostProgress: 0,
        hostScore: 0,
        hostSubmitted: false,
        guestUid: null,
        guestName: null,
        guestProgress: 0,
        guestScore: 0,
        guestSubmitted: false,
        status: 'waiting',
        winnerUid: null,
        winnerName: null,
      };
      await setDoc(doc(db, 'battles', codeGenerated), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      recordedBattleRef.current = false;
      setOutcome(null);
      setPlayerScore(null);
      setRoomCode(codeGenerated);
      setBattleActive(false);
      onInspect?.('Battle Room Created', `Room ${codeGenerated} (${problem.title})`);
      showToast('Room created', `Share room code ${codeGenerated} with an opponent.`, 'success');
    } catch (err) {
      showToast(
        'Could not create room',
        err instanceof Error ? err.message : 'Firestore write rejected.',
        'error',
      );
    } finally {
      setRoomBusy(false);
    }
  };

  const handleJoinRoom = async () => {
    const clean = joinCodeInput.trim().toUpperCase();
    if (!clean) return;
    if (!user || !user.emailVerified) {
      showToast('Sign-in required', 'Please sign in with Google to join a PvP battle room.', 'warning');
      return;
    }
    setRoomBusy(true);
    try {
      const ref = doc(db, 'battles', clean);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        showToast('Room not found', `No active battle found for code ${clean}.`, 'error');
        return;
      }
      const data = snap.data() as BattleRoomDoc;
      if (data.hostUid !== user.uid && data.guestUid && data.guestUid !== user.uid) {
        showToast('Room full', 'Two players have already joined this room.', 'warning');
        return;
      }
      if (data.hostUid !== user.uid && !data.guestUid) {
        const guestName = user.displayName || user.email?.split('@')[0] || 'Challenger';
        await updateDoc(ref, {
          guestUid: user.uid,
          guestName,
          status: 'active',
          updatedAt: serverTimestamp(),
        });
      }
      recordedBattleRef.current = false;
      setOutcome(null);
      setPlayerScore(null);
      setRoomCode(clean);
      setBattleActive(true);
      setSecondsLeft(600);
      showToast('Joined room', `Entered PvP room ${clean}.`, 'success');
    } catch (err) {
      showToast(
        'Join failed',
        err instanceof Error ? err.message : 'Unable to join room.',
        'error',
      );
    } finally {
      setRoomBusy(false);
    }
  };

  const executeSingleCase = async (stdin: string): Promise<{ ok: boolean; stdout: string; stderr: string }> => {
    if (language === 'java') {
      return runJavaSubset(code, stdin);
    }
    const resp = await fetch('/api/playground/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: 'python', code, stdin }),
    });
    const data = (await resp.json()) as { ok?: boolean; stdout?: string; stderr?: string };
    return {
      ok: Boolean(data.ok),
      stdout: String(data.stdout ?? ''),
      stderr: String(data.stderr ?? ''),
    };
  };

  const handleSubmitBattle = async () => {
    if (!problem || running) return;
    setRunning(true);
    try {
      const results: { label: string; passed: boolean; output: string; expected: string }[] = [];
      for (const tc of problem.testCases) {
        const res = await executeSingleCase(tc.stdin);
        const actual = normalizeOutput(res.stdout);
        const expected = normalizeOutput(tc.expectedOutput);
        const passed = res.ok && actual === expected;
        results.push({
          label: tc.label,
          passed,
          output: res.ok ? res.stdout.trim() || '(empty)' : res.stderr.trim() || 'Runtime Error',
          expected: tc.expectedOutput.trim(),
        });
      }

      setTestResults(results);
      const passedCount = results.filter((r) => r.passed).length;
      const total = Math.max(1, results.length);
      const accuracyPct = Math.round((passedCount / total) * 100);
      const speedBonus = passedCount === total ? Math.min(25, Math.round(secondsLeft / 30)) : 0;
      const totalScore = Math.min(125, accuracyPct + speedBonus);
      setPlayerScore(totalScore);

      if (mode === 'ai') {
        if (passedCount === total) {
          const won = aiFinishedScore === null || totalScore >= aiFinishedScore;
          const resOutcome = won ? 'won' : 'lost';
          setOutcome(resOutcome);
          setBattleActive(false);
          if (!recordedBattleRef.current) {
            recordedBattleRef.current = true;
            recordBattleResult(resOutcome === 'won', problem.title, totalScore);
          }
          onInspect?.('Battle Submission', `${resOutcome.toUpperCase()} vs AI (${totalScore} pts)`);
          showToast(
            resOutcome === 'won' ? 'Victory! +100 XP' : 'Battle Completed (+35 XP)',
            `Passed ${passedCount}/${total} tests · Score: ${totalScore}`,
            resOutcome === 'won' ? 'success' : 'info',
          );
        } else {
          showToast('Partial Pass', `Passed ${passedCount}/${total} test cases. Fix failing cases to win!`, 'warning');
        }
      } else if (mode === 'pvp' && roomCode && roomData && user) {
        const isHost = roomData.hostUid === user.uid;
        const progressPct = Math.round((passedCount / total) * 100);
        const updatePayload: Record<string, unknown> = isHost
          ? {
              hostProgress: progressPct,
              hostScore: totalScore,
              hostSubmitted: passedCount === total,
              updatedAt: serverTimestamp(),
            }
          : {
              guestProgress: progressPct,
              guestScore: totalScore,
              guestSubmitted: passedCount === total,
              updatedAt: serverTimestamp(),
            };

        if (passedCount === total && !roomData.winnerUid) {
          updatePayload.status = 'finished';
          updatePayload.winnerUid = user.uid;
          updatePayload.winnerName = user.displayName || user.email?.split('@')[0] || 'Player';
        }
        await updateDoc(doc(db, 'battles', roomCode), updatePayload);
        showToast(
          passedCount === total ? 'All tests passed!' : 'Progress synced',
          `Passed ${passedCount}/${total} cases.`,
          passedCount === total ? 'success' : 'info',
        );
      }
    } catch (err) {
      showToast('Submission failed', err instanceof Error ? err.message : 'Execution error.', 'error');
    } finally {
      setRunning(false);
    }
  };

  const formattedTimer = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`;
  const passedTotal = testResults.filter((r) => r.passed).length;
  const playerPct = testResults.length > 0 ? Math.round((passedTotal / testResults.length) * 100) : 0;

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Mode Switch */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-600 dark:text-purple-400">
              <Swords className="w-4 h-4" />
              <span>Timed Coding Competition</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              Neon DSA Battle Arena
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Battle record: {progress.battlesWon} wins / {progress.battlesPlayed} matches played
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('ai');
                setRoomCode(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'ai'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
              }`}
            >
              <Bot className="w-4 h-4" />
              <span>Solo vs AI Rival</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('pvp')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'pvp'
                  ? 'bg-purple-500 text-white border-purple-400'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Live PvP Room</span>
            </button>
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-900 px-3 py-2 text-xs font-bold tabular-nums text-slate-900 dark:text-white">
              <Clock className="w-3.5 h-3.5 text-cyan-500" />
              <span>{formattedTimer}</span>
            </div>
          </div>
        </div>

        {/* Setup Controls */}
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0">
            <label className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 w-full sm:w-auto min-w-0">
              <span>Challenge:</span>
              <select
                value={selectedProblemId}
                disabled={Boolean(roomCode)}
                onChange={(e) => setSelectedProblemId(e.target.value)}
                className="w-full sm:w-auto max-w-full min-w-0 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-white"
              >
                {battleProblems.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.difficulty})
                  </option>
                ))}
              </select>
            </label>

            <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 overflow-hidden">
              {(['python', 'java'] as CodeLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-3 py-1.5 text-xs font-semibold uppercase cursor-pointer ${
                    language === lang
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {mode === 'ai' ? (
            <button
              type="button"
              onClick={startAiBattle}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 px-4 py-2 text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{battleActive ? 'Restart AI Match' : 'Start 10-Min Battle'}</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={roomBusy}
                onClick={handleCreateRoom}
                className="rounded-xl bg-purple-500 hover:bg-purple-400 px-3.5 py-2 text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                Create PvP Room
              </button>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="ROOM CODE"
                  maxLength={8}
                  className="w-28 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono uppercase text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  disabled={roomBusy || !joinCodeInput.trim()}
                  onClick={handleJoinRoom}
                  className="rounded-xl border border-purple-500/40 bg-purple-500/15 hover:bg-purple-500/25 px-3 py-1.5 text-xs font-bold text-purple-600 dark:text-purple-300 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  Join
                </button>
              </div>
              {roomCode && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(roomCode);
                    showToast('Room code copied', roomCode, 'info');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-mono font-bold text-cyan-600 dark:text-cyan-300 cursor-pointer"
                >
                  <span>{roomCode}</span>
                  <Copy className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Live Duel Progress Track */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-900 dark:text-white">
              {mode === 'pvp' && roomData
                ? `${roomData.hostName} (Host)`
                : user?.displayName || 'You'}
            </span>
            <span className="text-cyan-600 dark:text-cyan-300 tabular-nums">
              {mode === 'pvp' && roomData ? `${roomData.hostProgress}%` : `${playerPct}%`}
            </span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-cyan-500 transition-all duration-300"
              style={{ width: `${mode === 'pvp' && roomData ? roomData.hostProgress : playerPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-3.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-900 dark:text-white">
              {mode === 'pvp'
                ? roomData?.guestName
                  ? `${roomData.guestName} (Challenger)`
                  : 'Waiting for opponent...'
                : 'NeonBot Rival (AI)'}
            </span>
            <span className="text-purple-600 dark:text-purple-300 tabular-nums">
              {mode === 'pvp' && roomData ? `${roomData.guestProgress}%` : `${aiProgress}%`}
            </span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-purple-500 transition-all duration-300"
              style={{ width: `${mode === 'pvp' && roomData ? roomData.guestProgress : aiProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Outcome Banner */}
      {outcome && (
        <div
          className={`rounded-2xl border p-4 flex items-center justify-between gap-4 ${
            outcome === 'won'
              ? 'border-emerald-500/40 bg-emerald-500/10'
              : 'border-amber-500/40 bg-amber-500/10'
          }`}
        >
          <div className="flex items-center gap-3">
            <Trophy className={`w-6 h-6 ${outcome === 'won' ? 'text-emerald-500' : 'text-amber-500'}`} />
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {outcome === 'won'
                  ? 'Battle Victory! (+100 XP awarded)'
                  : outcome === 'draw'
                    ? 'Draw Match (+35 XP awarded)'
                    : 'Opponent Finished First (+35 XP awarded)'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                Your Score: {playerScore ?? 0} pts {aiFinishedScore !== null ? `· AI Score: ${aiFinishedScore} pts` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (mode === 'ai') startAiBattle();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Rematch</span>
          </button>
        </div>
      )}

      {/* Split Workspace: Problem Brief + Live Code Editor */}
      {problem && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Problem Card */}
          <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{problem.title}</h3>
              <span className="text-xs font-bold px-2.5 py-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300">
                {problem.difficulty}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {problem.statement}
            </p>
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/70 p-3 text-xs space-y-2">
              <div>
                <p className="font-semibold text-slate-700 dark:text-slate-200">Input Format</p>
                <pre className="mt-0.5 text-slate-600 dark:text-slate-300 font-mono whitespace-pre-wrap">
                  {problem.inputFormat}
                </pre>
              </div>
              <div>
                <p className="font-semibold text-slate-700 dark:text-slate-200">Output Format</p>
                <pre className="mt-0.5 text-slate-600 dark:text-slate-300 font-mono whitespace-pre-wrap">
                  {problem.outputFormat}
                </pre>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Examples</p>
              {problem.examples.map((ex, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/70 p-3 text-xs font-mono space-y-1"
                >
                  <p className="text-slate-500 dark:text-slate-400">Input:</p>
                  <pre className="text-slate-900 dark:text-slate-100 whitespace-pre-wrap">{ex.input}</pre>
                  <p className="text-slate-500 dark:text-slate-400 pt-1">Output:</p>
                  <pre className="text-emerald-600 dark:text-emerald-300 whitespace-pre-wrap">{ex.output}</pre>
                </div>
              ))}
            </div>
          </div>

          {/* Code & Verdict Card */}
          <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                {language === 'python' ? 'Python 3 Sandbox' : 'Java Runner'} · Battle Solution
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCode(
                      language === 'python'
                        ? BATTLE_STARTER_PYTHON[problem.id] || problem.starterPython
                        : BATTLE_STARTER_JAVA[problem.id] || problem.starterJava,
                    )
                  }
                  className="rounded-lg border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-cyan-500/40 cursor-pointer"
                >
                  Reset Starter
                </button>
                <button
                  type="button"
                  onClick={handleSubmitBattle}
                  disabled={running}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{running ? 'Running Tests...' : 'Submit & Grade'}</span>
                </button>
              </div>
            </div>

            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              rows={15}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-950 text-slate-100 font-mono text-xs p-3.5 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 resize-y"
            />

            {!user?.emailVerified && mode === 'pvp' && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Sign in with Google to create or join live PvP battle rooms.</span>
              </div>
            )}

            {testResults.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Test Results ({passedTotal}/{testResults.length} Passed)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {testResults.map((tr, i) => (
                    <div
                      key={i}
                      className={`rounded-xl border p-3 text-xs ${
                        tr.passed
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : 'border-rose-500/40 bg-rose-500/10'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-slate-900 dark:text-white">{tr.label}</span>
                        {tr.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-500" />
                        )}
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        Got: {tr.output} | Expected: {tr.expected}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
