import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  createSafeId,
  db,
  handleFirestoreError,
  OperationType,
  sanitizeString,
} from '../firebase';
import { useAuth } from './AuthContext';
import type {
  DSAModuleId,
  PlacementTopicId,
  StudentProgressState,
  StudyActivityItem,
  TopicPerformance,
} from '../dsa/types';

const PROGRESS_STORAGE_KEY = 'dsa_visualizer_progress_v2';

const DEFAULT_TOPIC_STATS: Record<PlacementTopicId, TopicPerformance> = {
  arrays: { attempted: 0, correct: 0, challengesSolved: 0, visualizationsRun: 0 },
  'stack-queue': { attempted: 0, correct: 0, challengesSolved: 0, visualizationsRun: 0 },
  'linked-list': { attempted: 0, correct: 0, challengesSolved: 0, visualizationsRun: 0 },
  trees: { attempted: 0, correct: 0, challengesSolved: 0, visualizationsRun: 0 },
  graphs: { attempted: 0, correct: 0, challengesSolved: 0, visualizationsRun: 0 },
  heap: { attempted: 0, correct: 0, challengesSolved: 0, visualizationsRun: 0 },
  hashing: { attempted: 0, correct: 0, challengesSolved: 0, visualizationsRun: 0 },
  trie: { attempted: 0, correct: 0, challengesSolved: 0, visualizationsRun: 0 },
  recursion: { attempted: 0, correct: 0, challengesSolved: 0, visualizationsRun: 0 },
  'dp-greedy': { attempted: 0, correct: 0, challengesSolved: 0, visualizationsRun: 0 },
};

function createEmptyTopicStats(): Record<PlacementTopicId, TopicPerformance> {
  return {
    arrays: { ...DEFAULT_TOPIC_STATS.arrays },
    'stack-queue': { ...DEFAULT_TOPIC_STATS['stack-queue'] },
    'linked-list': { ...DEFAULT_TOPIC_STATS['linked-list'] },
    trees: { ...DEFAULT_TOPIC_STATS.trees },
    graphs: { ...DEFAULT_TOPIC_STATS.graphs },
    heap: { ...DEFAULT_TOPIC_STATS.heap },
    hashing: { ...DEFAULT_TOPIC_STATS.hashing },
    trie: { ...DEFAULT_TOPIC_STATS.trie },
    recursion: { ...DEFAULT_TOPIC_STATS.recursion },
    'dp-greedy': { ...DEFAULT_TOPIC_STATS['dp-greedy'] },
  };
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayIsoDate(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function createInitialProgress(): StudentProgressState {
  return {
    problemsSolved: 0,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    solvedChallengeIds: [],
    dailyCompletedDates: [],
    streakDays: 1,
    lastActiveDate: getTodayIsoDate(),
    learningMinutes: 1,
    mcqsAttempted: 0,
    mcqsCorrect: 0,
    mockTestsTaken: 0,
    bestMockScore: 0,
    visitedModules: [],
    stepsExecuted: 0,
    topicStats: createEmptyTopicStats(),
    recentActivities: [],
  };
}

function loadLocalProgress(): StudentProgressState {
  const fallback = createInitialProgress();
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StudentProgressState>;
    const mergedTopics = createEmptyTopicStats();
    if (parsed.topicStats && typeof parsed.topicStats === 'object') {
      for (const key of Object.keys(mergedTopics) as PlacementTopicId[]) {
        const entry = parsed.topicStats[key];
        if (entry) {
          mergedTopics[key] = {
            attempted: Number(entry.attempted) || 0,
            correct: Number(entry.correct) || 0,
            challengesSolved: Number(entry.challengesSolved) || 0,
            visualizationsRun: Number(entry.visualizationsRun) || 0,
          };
        }
      }
    }
    return {
      problemsSolved: Number(parsed.problemsSolved) || 0,
      easySolved: Number(parsed.easySolved) || 0,
      mediumSolved: Number(parsed.mediumSolved) || 0,
      hardSolved: Number(parsed.hardSolved) || 0,
      solvedChallengeIds: Array.isArray(parsed.solvedChallengeIds) ? parsed.solvedChallengeIds : [],
      dailyCompletedDates: Array.isArray(parsed.dailyCompletedDates) ? parsed.dailyCompletedDates : [],
      streakDays: Number(parsed.streakDays) || 1,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : getTodayIsoDate(),
      learningMinutes: Number(parsed.learningMinutes) || 1,
      mcqsAttempted: Number(parsed.mcqsAttempted) || 0,
      mcqsCorrect: Number(parsed.mcqsCorrect) || 0,
      mockTestsTaken: Number(parsed.mockTestsTaken) || 0,
      bestMockScore: Number(parsed.bestMockScore) || 0,
      visitedModules: Array.isArray(parsed.visitedModules) ? parsed.visitedModules : [],
      stepsExecuted: Number(parsed.stepsExecuted) || 0,
      topicStats: mergedTopics,
      recentActivities: Array.isArray(parsed.recentActivities) ? parsed.recentActivities.slice(0, 25) : [],
    };
  } catch {
    return fallback;
  }
}

function applyStreakBump(prev: StudentProgressState): { streakDays: number; lastActiveDate: string } {
  const today = getTodayIsoDate();
  if (prev.lastActiveDate === today) {
    return { streakDays: Math.max(1, prev.streakDays), lastActiveDate: today };
  }
  if (prev.lastActiveDate === getYesterdayIsoDate()) {
    return { streakDays: prev.streakDays + 1, lastActiveDate: today };
  }
  return { streakDays: 1, lastActiveDate: today };
}

export function moduleToTopic(moduleId: DSAModuleId): PlacementTopicId | null {
  switch (moduleId) {
    case 'arrays':
    case 'sorting':
    case 'searching':
      return 'arrays';
    case 'stack':
    case 'queue':
      return 'stack-queue';
    case 'linked-list':
      return 'linked-list';
    case 'trees':
      return 'trees';
    case 'graphs':
      return 'graphs';
    case 'heap':
      return 'heap';
    case 'hashing':
      return 'hashing';
    case 'trie':
      return 'trie';
    case 'recursion':
      return 'recursion';
    case 'dp':
    case 'greedy':
      return 'dp-greedy';
    default:
      return null;
  }
}

interface ProgressContextValue {
  progress: StudentProgressState;
  syncing: boolean;
  recordModuleVisit: (moduleId: DSAModuleId) => void;
  recordStepAdvance: () => void;
  recordVisualizationOp: (moduleId: DSAModuleId, title: string) => void;
  recordMcqAttempt: (topicId: PlacementTopicId, isCorrect: boolean, title?: string) => void;
  recordChallengeSolved: (
    challengeId: string,
    topicId: PlacementTopicId,
    difficulty: 'Easy' | 'Medium' | 'Hard',
    title: string,
    isDaily?: boolean,
  ) => void;
  recordMockTestCompleted: (
    scorePercent: number,
    correctCount: number,
    totalCount: number,
    topicBreakdown: Partial<Record<PlacementTopicId, { attempted: number; correct: number }>>,
  ) => void;
  recordPlaygroundRun: (language: string, title?: string) => void;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authReady, user } = useAuth();
  const [progress, setProgress] = useState<StudentProgressState>(loadLocalProgress);
  const [syncing, setSyncing] = useState(false);
  const saveTimerRef = useRef<number | null>(null);
  const loadedRemoteForUidRef = useRef<string | null>(null);

  const buildFirestorePayload = useCallback((uid: string, state: StudentProgressState) => {
    const topicStatsJson = JSON.stringify(state.topicStats).slice(0, 4000);
    return {
      uid,
      problemsSolved: Math.min(5000, Math.max(0, Math.round(state.problemsSolved))),
      easySolved: Math.min(5000, Math.max(0, Math.round(state.easySolved))),
      mediumSolved: Math.min(5000, Math.max(0, Math.round(state.mediumSolved))),
      hardSolved: Math.min(5000, Math.max(0, Math.round(state.hardSolved))),
      solvedChallengeIds: state.solvedChallengeIds.slice(0, 150).map((s) => sanitizeString(s, 64, 'c')),
      dailyCompletedDates: state.dailyCompletedDates.slice(0, 120).map((s) => sanitizeString(s, 20, '2026-01-01')),
      streakDays: Math.min(3650, Math.max(0, Math.round(state.streakDays))),
      lastActiveDate: sanitizeString(state.lastActiveDate, 20, getTodayIsoDate()),
      learningMinutes: Math.min(1000000, Math.max(0, Math.round(state.learningMinutes))),
      mcqsAttempted: Math.min(100000, Math.max(0, Math.round(state.mcqsAttempted))),
      mcqsCorrect: Math.min(100000, Math.max(0, Math.round(state.mcqsCorrect))),
      mockTestsTaken: Math.min(5000, Math.max(0, Math.round(state.mockTestsTaken))),
      bestMockScore: Math.min(100, Math.max(0, Math.round(state.bestMockScore))),
      visitedModules: state.visitedModules.slice(0, 30).map((s) => sanitizeString(s, 32, 'arrays')),
      stepsExecuted: Math.min(10000000, Math.max(0, Math.round(state.stepsExecuted))),
      topicStatsJson,
      updatedAt: serverTimestamp(),
    };
  }, []);

  const persistProgressSoon = useCallback(
    (nextState: StudentProgressState, newActivity?: StudyActivityItem) => {
      try {
        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(nextState));
      } catch {
        // ignore quota errors
      }

      if (!user || !user.emailVerified) return;
      const uid = user.uid;

      if (newActivity) {
        const actId = createSafeId('act');
        const batch = writeBatch(db);
        batch.set(doc(db, 'userProgress', uid), buildFirestorePayload(uid, nextState), { merge: true });
        batch.set(doc(db, 'userProgress', uid, 'activities', actId), {
          uid,
          type: newActivity.type,
          topic: sanitizeString(newActivity.topic, 60, 'DSA'),
          title: sanitizeString(newActivity.title, 140, 'Completed study activity'),
          ...(newActivity.scoreLabel ? { scoreLabel: sanitizeString(newActivity.scoreLabel, 40) } : {}),
          createdAt: serverTimestamp(),
        });
        batch.commit().catch((err) => {
          handleFirestoreError(err, OperationType.WRITE, `userProgress/${uid}/activities/${actId}`);
        });
        return;
      }

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        setDoc(doc(db, 'userProgress', uid), buildFirestorePayload(uid, nextState), { merge: true }).catch(
          (err) => {
            handleFirestoreError(err, OperationType.WRITE, `userProgress/${uid}`);
          },
        );
      }, 2000);
    },
    [user, buildFirestorePayload],
  );

  // One-time load from Firestore when authenticated user changes
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      loadedRemoteForUidRef.current = null;
      return;
    }
    if (loadedRemoteForUidRef.current === user.uid) return;
    loadedRemoteForUidRef.current = user.uid;

    let cancelled = false;
    setSyncing(true);

    (async () => {
      try {
        const [progSnap, actSnap] = await Promise.all([
          getDoc(doc(db, 'userProgress', user.uid)),
          getDocs(
            query(
              collection(db, 'userProgress', user.uid, 'activities'),
              orderBy('createdAt', 'desc'),
              limit(20),
            ),
          ),
        ]);

        if (cancelled) return;

        const remoteActivities: StudyActivityItem[] = actSnap.docs.map((d) => {
          const data = d.data() as {
            type: StudyActivityItem['type'];
            topic: string;
            title: string;
            scoreLabel?: string;
            createdAt?: Timestamp | null;
          };
          return {
            id: d.id,
            type: data.type,
            topic: data.topic,
            title: data.title,
            scoreLabel: data.scoreLabel,
            timestamp: data.createdAt ? data.createdAt.toMillis() : Date.now(),
          };
        });

        if (progSnap.exists()) {
          const remote = progSnap.data() as Record<string, unknown>;
          let parsedRemoteTopics: Partial<Record<PlacementTopicId, TopicPerformance>> = {};
          if (typeof remote.topicStatsJson === 'string') {
            try {
              parsedRemoteTopics = JSON.parse(remote.topicStatsJson);
            } catch {
              parsedRemoteTopics = {};
            }
          }

          setProgress((local) => {
            const mergedTopics = createEmptyTopicStats();
            for (const key of Object.keys(mergedTopics) as PlacementTopicId[]) {
              const l = local.topicStats[key];
              const r = parsedRemoteTopics[key];
              mergedTopics[key] = {
                attempted: Math.max(l.attempted, r?.attempted ?? 0),
                correct: Math.max(l.correct, r?.correct ?? 0),
                challengesSolved: Math.max(l.challengesSolved, r?.challengesSolved ?? 0),
                visualizationsRun: Math.max(l.visualizationsRun, r?.visualizationsRun ?? 0),
              };
            }

            const remoteSolved = Array.isArray(remote.solvedChallengeIds)
              ? (remote.solvedChallengeIds as string[])
              : [];
            const remoteDates = Array.isArray(remote.dailyCompletedDates)
              ? (remote.dailyCompletedDates as string[])
              : [];
            const remoteVisited = Array.isArray(remote.visitedModules)
              ? (remote.visitedModules as DSAModuleId[])
              : [];

            const merged: StudentProgressState = {
              problemsSolved: Math.max(local.problemsSolved, Number(remote.problemsSolved) || 0),
              easySolved: Math.max(local.easySolved, Number(remote.easySolved) || 0),
              mediumSolved: Math.max(local.mediumSolved, Number(remote.mediumSolved) || 0),
              hardSolved: Math.max(local.hardSolved, Number(remote.hardSolved) || 0),
              solvedChallengeIds: Array.from(new Set([...local.solvedChallengeIds, ...remoteSolved])),
              dailyCompletedDates: Array.from(new Set([...local.dailyCompletedDates, ...remoteDates])),
              streakDays: Math.max(local.streakDays, Number(remote.streakDays) || 1),
              lastActiveDate:
                typeof remote.lastActiveDate === 'string' && remote.lastActiveDate > local.lastActiveDate
                  ? remote.lastActiveDate
                  : local.lastActiveDate,
              learningMinutes: Math.max(local.learningMinutes, Number(remote.learningMinutes) || 1),
              mcqsAttempted: Math.max(local.mcqsAttempted, Number(remote.mcqsAttempted) || 0),
              mcqsCorrect: Math.max(local.mcqsCorrect, Number(remote.mcqsCorrect) || 0),
              mockTestsTaken: Math.max(local.mockTestsTaken, Number(remote.mockTestsTaken) || 0),
              bestMockScore: Math.max(local.bestMockScore, Number(remote.bestMockScore) || 0),
              visitedModules: Array.from(new Set([...local.visitedModules, ...remoteVisited])),
              stepsExecuted: Math.max(local.stepsExecuted, Number(remote.stepsExecuted) || 0),
              topicStats: mergedTopics,
              recentActivities:
                remoteActivities.length > 0 ? remoteActivities : local.recentActivities,
            };

            try {
              localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(merged));
            } catch {
              // ignore
            }
            return merged;
          });
        } else {
          // Initialize Firestore document with current local progress
          setProgress((current) => {
            setDoc(doc(db, 'userProgress', user.uid), buildFirestorePayload(user.uid, current)).catch(
              (err) => handleFirestoreError(err, OperationType.CREATE, `userProgress/${user.uid}`),
            );
            return current;
          });
        }
      } catch (err) {
        console.error('Failed loading user progress:', err);
      } finally {
        if (!cancelled) setSyncing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, buildFirestorePayload]);

  // Track active learning minutes once per 60s when visible
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setProgress((prev) => {
        const next: StudentProgressState = {
          ...prev,
          learningMinutes: prev.learningMinutes + 1,
        };
        try {
          localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }, 60000);
    return () => window.clearInterval(interval);
  }, []);

  const recordModuleVisit = useCallback(
    (moduleId: DSAModuleId) => {
      setProgress((prev) => {
        if (prev.visitedModules.includes(moduleId)) return prev;
        const streak = applyStreakBump(prev);
        const next: StudentProgressState = {
          ...prev,
          ...streak,
          visitedModules: [...prev.visitedModules, moduleId],
        };
        persistProgressSoon(next);
        return next;
      });
    },
    [persistProgressSoon],
  );

  const recordStepAdvance = useCallback(() => {
    setProgress((prev) => {
      const next: StudentProgressState = {
        ...prev,
        stepsExecuted: prev.stepsExecuted + 1,
      };
      try {
        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const recordVisualizationOp = useCallback(
    (moduleId: DSAModuleId, title: string) => {
      const topicId = moduleToTopic(moduleId);
      setProgress((prev) => {
        const streak = applyStreakBump(prev);
        const nextTopics = { ...prev.topicStats };
        if (topicId) {
          nextTopics[topicId] = {
            ...nextTopics[topicId],
            visualizationsRun: nextTopics[topicId].visualizationsRun + 1,
          };
        }
        const activity: StudyActivityItem = {
          id: createSafeId('act'),
          type: 'visualizer',
          topic: moduleId,
          title,
          timestamp: Date.now(),
        };
        const next: StudentProgressState = {
          ...prev,
          ...streak,
          topicStats: nextTopics,
          recentActivities: [activity, ...prev.recentActivities].slice(0, 25),
        };
        persistProgressSoon(next, activity);
        return next;
      });
    },
    [persistProgressSoon],
  );

  const recordMcqAttempt = useCallback(
    (topicId: PlacementTopicId, isCorrect: boolean, title?: string) => {
      setProgress((prev) => {
        const streak = applyStreakBump(prev);
        const nextTopics = { ...prev.topicStats };
        nextTopics[topicId] = {
          ...nextTopics[topicId],
          attempted: nextTopics[topicId].attempted + 1,
          correct: nextTopics[topicId].correct + (isCorrect ? 1 : 0),
        };
        const activity: StudyActivityItem | undefined = title
          ? {
              id: createSafeId('act'),
              type: 'mcq',
              topic: topicId,
              title,
              scoreLabel: isCorrect ? 'Correct' : 'Reviewed',
              timestamp: Date.now(),
            }
          : undefined;
        const next: StudentProgressState = {
          ...prev,
          ...streak,
          mcqsAttempted: prev.mcqsAttempted + 1,
          mcqsCorrect: prev.mcqsCorrect + (isCorrect ? 1 : 0),
          topicStats: nextTopics,
          recentActivities: activity
            ? [activity, ...prev.recentActivities].slice(0, 25)
            : prev.recentActivities,
        };
        persistProgressSoon(next, activity);
        return next;
      });
    },
    [persistProgressSoon],
  );

  const recordChallengeSolved = useCallback(
    (
      challengeId: string,
      topicId: PlacementTopicId,
      difficulty: 'Easy' | 'Medium' | 'Hard',
      title: string,
      isDaily = false,
    ) => {
      setProgress((prev) => {
        const streak = applyStreakBump(prev);
        const alreadySolved = prev.solvedChallengeIds.includes(challengeId);
        const today = getTodayIsoDate();
        const nextTopics = { ...prev.topicStats };
        if (!alreadySolved) {
          nextTopics[topicId] = {
            ...nextTopics[topicId],
            challengesSolved: nextTopics[topicId].challengesSolved + 1,
          };
        }
        const activity: StudyActivityItem = {
          id: createSafeId('act'),
          type: 'challenge',
          topic: topicId,
          title: isDaily ? `Daily Challenge: ${title}` : `Solved ${title}`,
          scoreLabel: difficulty,
          timestamp: Date.now(),
        };
        const next: StudentProgressState = {
          ...prev,
          ...streak,
          problemsSolved: alreadySolved ? prev.problemsSolved : prev.problemsSolved + 1,
          easySolved: !alreadySolved && difficulty === 'Easy' ? prev.easySolved + 1 : prev.easySolved,
          mediumSolved:
            !alreadySolved && difficulty === 'Medium' ? prev.mediumSolved + 1 : prev.mediumSolved,
          hardSolved: !alreadySolved && difficulty === 'Hard' ? prev.hardSolved + 1 : prev.hardSolved,
          solvedChallengeIds: alreadySolved
            ? prev.solvedChallengeIds
            : [challengeId, ...prev.solvedChallengeIds],
          dailyCompletedDates:
            isDaily && !prev.dailyCompletedDates.includes(today)
              ? [today, ...prev.dailyCompletedDates]
              : prev.dailyCompletedDates,
          topicStats: nextTopics,
          recentActivities: [activity, ...prev.recentActivities].slice(0, 25),
        };
        persistProgressSoon(next, activity);
        return next;
      });
    },
    [persistProgressSoon],
  );

  const recordMockTestCompleted = useCallback(
    (
      scorePercent: number,
      correctCount: number,
      totalCount: number,
      topicBreakdown: Partial<Record<PlacementTopicId, { attempted: number; correct: number }>>,
    ) => {
      setProgress((prev) => {
        const streak = applyStreakBump(prev);
        const nextTopics = { ...prev.topicStats };
        for (const [k, delta] of Object.entries(topicBreakdown) as [
          PlacementTopicId,
          { attempted: number; correct: number },
        ][]) {
          if (nextTopics[k] && delta) {
            nextTopics[k] = {
              ...nextTopics[k],
              attempted: nextTopics[k].attempted + delta.attempted,
              correct: nextTopics[k].correct + delta.correct,
            };
          }
        }
        const activity: StudyActivityItem = {
          id: createSafeId('act'),
          type: 'mock-test',
          topic: 'placement',
          title: `Completed Placement Mock Test`,
          scoreLabel: `${correctCount}/${totalCount} (${scorePercent}%)`,
          timestamp: Date.now(),
        };
        const next: StudentProgressState = {
          ...prev,
          ...streak,
          mcqsAttempted: prev.mcqsAttempted + totalCount,
          mcqsCorrect: prev.mcqsCorrect + correctCount,
          mockTestsTaken: prev.mockTestsTaken + 1,
          bestMockScore: Math.max(prev.bestMockScore, scorePercent),
          topicStats: nextTopics,
          recentActivities: [activity, ...prev.recentActivities].slice(0, 25),
        };
        persistProgressSoon(next, activity);
        return next;
      });
    },
    [persistProgressSoon],
  );

  const recordPlaygroundRun = useCallback(
    (language: string, title = 'Executed Code in Playground') => {
      setProgress((prev) => {
        const streak = applyStreakBump(prev);
        const activity: StudyActivityItem = {
          id: createSafeId('act'),
          type: 'playground',
          topic: language,
          title,
          timestamp: Date.now(),
        };
        const next: StudentProgressState = {
          ...prev,
          ...streak,
          recentActivities: [activity, ...prev.recentActivities].slice(0, 25),
        };
        persistProgressSoon(next, activity);
        return next;
      });
    },
    [persistProgressSoon],
  );

  const resetProgress = useCallback(() => {
    const fresh = createInitialProgress();
    setProgress(fresh);
    persistProgressSoon(fresh);
  }, [persistProgressSoon]);

  return (
    <ProgressContext.Provider
      value={{
        progress,
        syncing,
        recordModuleVisit,
        recordStepAdvance,
        recordVisualizationOp,
        recordMcqAttempt,
        recordChallengeSolved,
        recordMockTestCompleted,
        recordPlaygroundRun,
        resetProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
};

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used inside a ProgressProvider.');
  }
  return ctx;
}
