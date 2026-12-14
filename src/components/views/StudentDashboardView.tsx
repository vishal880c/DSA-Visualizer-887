import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle2,
  Clock,
  Code2,
  Flame,
  GraduationCap,
  Layers,
  Play,
  RefreshCw,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { DSAModuleId, PlacementTopicId } from '../../dsa/types';
import { useAuth } from '../../contexts/AuthContext';
import { useProgress } from '../../contexts/ProgressContext';
import { CODING_CHALLENGES, PLACEMENT_TOPICS } from '../../data/placementData';
import { computeLevelFromXp } from '../../data/gamificationData';

interface StudentDashboardViewProps {
  onNavigate: (moduleId: DSAModuleId) => void;
}

const TOTAL_VISUALIZER_MODULES = 18;

function computeTopicScore(
  stats: { attempted: number; correct: number; challengesSolved: number; visualizationsRun: number },
): number {
  const mcqAccuracy = stats.attempted > 0 ? (stats.correct / stats.attempted) * 55 : 0;
  const visPoints = Math.min(20, stats.visualizationsRun * 5);
  const challengePoints = Math.min(25, stats.challengesSolved * 25);
  return Math.min(100, Math.round(mcqAccuracy + visPoints + challengePoints));
}

export const StudentDashboardView: React.FC<StudentDashboardViewProps> = ({ onNavigate }) => {
  const { user, profile } = useAuth();
  const { progress, syncing, setDailyGoalTarget } = useProgress();

  const levelInfo = useMemo(() => computeLevelFromXp(progress.xp), [progress.xp]);

  const totalEasy = useMemo(
    () => CODING_CHALLENGES.filter((c) => c.difficulty === 'Easy').length,
    [],
  );
  const totalMedium = useMemo(
    () => CODING_CHALLENGES.filter((c) => c.difficulty === 'Medium').length,
    [],
  );
  const totalHard = useMemo(
    () => CODING_CHALLENGES.filter((c) => c.difficulty === 'Hard').length,
    [],
  );

  const mcqAccuracy =
    progress.mcqsAttempted > 0
      ? Math.round((progress.mcqsCorrect / progress.mcqsAttempted) * 100)
      : 0;

  const overallProgress = useMemo(() => {
    const modRatio = Math.min(1, progress.visitedModules.length / TOTAL_VISUALIZER_MODULES);
    const challengeRatio = Math.min(1, progress.problemsSolved / Math.max(1, CODING_CHALLENGES.length));
    const mcqRatio = Math.min(1, progress.mcqsCorrect / 50);
    return Math.round((modRatio * 0.4 + challengeRatio * 0.35 + mcqRatio * 0.25) * 100);
  }, [progress.visitedModules.length, progress.problemsSolved, progress.mcqsCorrect]);

  const learningHoursText = useMemo(() => {
    if (progress.learningMinutes < 60) {
      return `${progress.learningMinutes} min`;
    }
    return `${(progress.learningMinutes / 60).toFixed(1)} hrs`;
  }, [progress.learningMinutes]);

  const radarAxes = useMemo(() => {
    const scoreOf = (id: PlacementTopicId) => computeTopicScore(progress.topicStats[id]);
    return [
      { label: 'Arrays & Search', score: scoreOf('arrays') },
      { label: 'Stacks & Queues', score: scoreOf('stack-queue') },
      { label: 'Trees & Tries', score: Math.round((scoreOf('trees') + scoreOf('trie')) / 2) },
      { label: 'Graphs & Heaps', score: Math.round((scoreOf('graphs') + scoreOf('heap')) / 2) },
      { label: 'Hashing', score: scoreOf('hashing') },
      { label: 'Recursion & DP', score: Math.round((scoreOf('recursion') + scoreOf('dp-greedy')) / 2) },
    ];
  }, [progress.topicStats]);

  const topicRows = useMemo(() => {
    return PLACEMENT_TOPICS.map((meta) => {
      const st = progress.topicStats[meta.id];
      const score = computeTopicScore(st);
      const acc = st.attempted > 0 ? Math.round((st.correct / st.attempted) * 100) : null;
      return { meta, stats: st, score, accuracy: acc };
    });
  }, [progress.topicStats]);

  const weakTopics = useMemo(
    () => [...topicRows].sort((a, b) => a.score - b.score).slice(0, 3),
    [topicRows],
  );

  const strongestTopic = useMemo(
    () => [...topicRows].sort((a, b) => b.score - a.score)[0],
    [topicRows],
  );

  const recommendedChallenge = useMemo(() => {
    const weakTopicId = weakTopics[0]?.meta.id;
    const unsolvedInWeak = CODING_CHALLENGES.find(
      (c) => c.topicId === weakTopicId && !progress.solvedChallengeIds.includes(c.id),
    );
    return (
      unsolvedInWeak ||
      CODING_CHALLENGES.find((c) => !progress.solvedChallengeIds.includes(c.id)) ||
      CODING_CHALLENGES[0]
    );
  }, [weakTopics, progress.solvedChallengeIds]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const dailyCompleted = progress.dailyCompletedDates.includes(todayIso);
  const todayActions = progress.activityByDate[todayIso] || 0;
  const dailyGoalPct = Math.min(100, Math.round((todayActions / Math.max(1, progress.dailyGoalTarget)) * 100));

  // 12-week (84 days) calendar heatmap
  const heatmapDays = useMemo(() => {
    const list: { date: string; count: number }[] = [];
    const base = new Date();
    for (let offset = 83; offset >= 0; offset--) {
      const d = new Date(base);
      d.setUTCDate(d.getUTCDate() - offset);
      const iso = d.toISOString().slice(0, 10);
      list.push({ date: iso, count: progress.activityByDate[iso] || 0 });
    }
    return list;
  }, [progress.activityByDate]);

  // Last 7 days weekly trend
  const weeklyTrend = useMemo(() => {
    const days = heatmapDays.slice(-7);
    const maxVal = Math.max(4, ...days.map((d) => d.count));
    const width = 280;
    const height = 88;
    const points = days
      .map((d, idx) => {
        const x = 14 + (idx / 6) * (width - 28);
        const y = height - 16 - (d.count / maxVal) * (height - 28);
        return { x, y, ...d };
      });
    const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const area = `14,${height - 16} ${polyline} ${width - 14},${height - 16}`;
    return { points, polyline, area, width, height };
  }, [heatmapDays]);

  // SVG Radar Geometry
  const radarSize = 260;
  const cx = radarSize / 2;
  const cy = radarSize / 2;
  const maxR = 88;
  const levels = [0.25, 0.5, 0.75, 1];

  const polarPoint = (angleIdx: number, total: number, ratio: number) => {
    const angle = (Math.PI * 2 * angleIdx) / total - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const radarPolygonPoints = radarAxes
    .map((axis, idx) => {
      const r = Math.max(0.12, axis.score / 100);
      const pt = polarPoint(idx, radarAxes.length, r);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-cyan-500/25 bg-white dark:bg-[#080e1f] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-cyan-600 dark:text-cyan-400">
            <GraduationCap className="w-4 h-4" />
            <span>
              Student Analytics · {user ? profile?.displayName || user.displayName || 'Learner' : 'Local Session'}
            </span>
            <span className="text-purple-500 font-bold">
              · Lv.{levelInfo.level} ({progress.xp.toLocaleString()} XP)
            </span>
            {syncing && (
              <span className="inline-flex items-center gap-1 text-[11px] text-purple-400">
                <RefreshCw className="w-3 h-3 animate-spin" /> Syncing
              </span>
            )}
          </div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
            Learning Progress & Skill Mastery
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Track coding submissions, daily goal streak, 12-week study consistency, weak topics, and interactive 3D practice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('placement')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 text-white cursor-pointer whitespace-nowrap"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Placement Prep</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('gamification')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-500 cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            <span>Badges & Certs</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('playground')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Code Playground</span>
          </button>
        </div>
      </div>

      {/* Top 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Problems Solved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white tabular-nums">
            {progress.problemsSolved}{' '}
            <span className="text-xs font-normal text-slate-500">/ {CODING_CHALLENGES.length}</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
            <div className="text-emerald-500">E: {progress.easySolved}/{totalEasy}</div>
            <div className="text-amber-500">M: {progress.mediumSolved}/{totalMedium}</div>
            <div className="text-rose-500">H: {progress.hardSolved}/{totalHard}</div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.03 }}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Code Submissions</span>
            <Code2 className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="text-2xl font-mono font-bold text-cyan-500 tabular-nums">
            {progress.submissionsCount}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            Debug: {progress.debugSolvedIds.length} · Puzzles: {progress.puzzlesSolvedIds.length}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Learning Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-mono font-bold text-amber-500 tabular-nums">
            {progress.streakDays} {progress.streakDays === 1 ? 'Day' : 'Days'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Daily Challenge: {dailyCompleted ? 'Completed' : 'Pending'}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.09 }}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Overall Mastery</span>
            <TrendingUp className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-mono font-bold text-blue-500 tabular-nums">
            {overallProgress}%
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-purple-500 transition-all"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Time & Accuracy</span>
            <Clock className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-mono font-bold text-purple-500 tabular-nums">
            {learningHoursText}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            MCQ: {mcqAccuracy}% · {progress.stepsExecuted} steps
          </div>
        </motion.div>
      </div>

      {/* Daily Goal + 12-Week Calendar Heatmap + Weekly Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-500" />
                Daily Study Goal
              </h2>
              <span className="text-xs font-mono font-bold text-emerald-500 tabular-nums">
                {todayActions}/{progress.dailyGoalTarget}
              </span>
            </div>

            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all"
                style={{ width: `${dailyGoalPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Target actions/day:</span>
              <div className="flex items-center gap-1">
                {[3, 5, 8, 12].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDailyGoalTarget(val)}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold tabular-nums cursor-pointer ${
                      progress.dailyGoalTarget === val
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Weekly SVG Trend */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              7-Day Activity Trend
            </p>
            <svg
              viewBox={`0 0 ${weeklyTrend.width} ${weeklyTrend.height}`}
              className="w-full h-24 overflow-visible"
              role="img"
              aria-label="Weekly activity trend chart"
            >
              <polygon points={weeklyTrend.area} fill="rgba(6, 182, 212, 0.14)" />
              <polyline
                fill="none"
                stroke="#06b6d4"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={weeklyTrend.polyline}
              />
              {weeklyTrend.points.map((pt) => (
                <g key={pt.date}>
                  <circle cx={pt.x} cy={pt.y} r={3} className="fill-cyan-400" />
                  <text
                    x={pt.x}
                    y={weeklyTrend.height - 2}
                    textAnchor="middle"
                    className="fill-slate-400 text-[8px] font-mono"
                  >
                    {pt.date.slice(8)}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* 12-Week Calendar Heatmap + Next Challenge Recommendation */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-cyan-500" />
                12-Week Learning Heatmap
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Active days & coding momentum
              </span>
            </div>

            <div className="grid grid-cols-12 gap-1.5">
              {Array.from({ length: 12 }).map((_, weekIdx) => (
                <div key={weekIdx} className="grid grid-rows-7 gap-1.5">
                  {heatmapDays.slice(weekIdx * 7, weekIdx * 7 + 7).map((day) => {
                    const tone =
                      day.count === 0
                        ? 'bg-slate-100 dark:bg-slate-800/80'
                        : day.count <= 2
                          ? 'bg-cyan-500/35'
                          : day.count <= 5
                            ? 'bg-cyan-500/70'
                            : 'bg-emerald-400';
                    return (
                      <div
                        key={day.date}
                        title={`${day.date}: ${day.count} actions`}
                        className={`h-3.5 rounded-[3px] ${tone}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs">
              <p className="text-slate-500 dark:text-slate-400">
                Strongest Topic:{' '}
                <span className="font-semibold text-emerald-500">
                  {strongestTopic?.meta.shortLabel} ({strongestTopic?.score}%)
                </span>
                {' · '}
                Recommended Next Challenge:{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {recommendedChallenge.title} ({recommendedChallenge.difficulty})
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('placement')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Solve Next Challenge</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Middle Row: Skill Radar Chart + Weak Topics & Mock Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                DSA Skill Radar
              </h2>
              <span className="text-xs font-mono text-cyan-500">6 Core Domains</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Combines MCQ accuracy, solved problems, and 3D lab runs.
            </p>
          </div>

          <div className="flex items-center justify-center py-3">
            <svg
              width={radarSize}
              height={radarSize}
              viewBox={`0 0 ${radarSize} ${radarSize}`}
              className="overflow-visible"
              role="img"
              aria-label="DSA skill radar chart"
            >
              {levels.map((lvl) => {
                const pts = radarAxes
                  .map((_, idx) => {
                    const p = polarPoint(idx, radarAxes.length, lvl);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={lvl}
                    points={pts}
                    fill="none"
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeWidth={1}
                  />
                );
              })}

              {radarAxes.map((axis, idx) => {
                const outer = polarPoint(idx, radarAxes.length, 1);
                const labelPt = polarPoint(idx, radarAxes.length, 1.24);
                return (
                  <g key={axis.label}>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={outer.x}
                      y2={outer.y}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800"
                      strokeWidth={1}
                    />
                    <text
                      x={labelPt.x}
                      y={labelPt.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-slate-600 dark:fill-slate-300 text-[10px] font-medium"
                    >
                      {axis.label}
                    </text>
                  </g>
                );
              })}

              <polygon
                points={radarPolygonPoints}
                fill="rgba(6, 182, 212, 0.22)"
                stroke="#06b6d4"
                strokeWidth={2}
              />

              {radarAxes.map((axis, idx) => {
                const r = Math.max(0.12, axis.score / 100);
                const pt = polarPoint(idx, radarAxes.length, r);
                return (
                  <circle
                    key={axis.label}
                    cx={pt.x}
                    cy={pt.y}
                    r={3.5}
                    className="fill-purple-500 stroke-white dark:stroke-[#080e1f]"
                    strokeWidth={1.5}
                  />
                );
              })}
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
            {radarAxes.map((a) => (
              <div key={a.label} className="flex items-center justify-between font-mono">
                <span className="text-slate-500 dark:text-slate-400 truncate pr-2">{a.label}</span>
                <span className="text-cyan-600 dark:text-cyan-400 font-semibold tabular-nums">
                  {a.score}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Weak Topics + Mock Test & Interview Metrics */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  Weak Topics & Recommended Focus
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Lowest mastery scores
              </span>
            </div>

            <div className="space-y-3">
              {weakTopics.map(({ meta, stats, score, accuracy }) => (
                <div
                  key={meta.id}
                  className="p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {meta.title}
                      </span>
                      <span className="text-xs font-mono text-amber-500 font-semibold tabular-nums">
                        {score}% mastery
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      MCQs: {stats.attempted} ({accuracy === null ? 'not attempted' : `${accuracy}% acc`}) · Labs run:{' '}
                      {stats.visualizationsRun}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onNavigate(meta.moduleId)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 cursor-pointer whitespace-nowrap"
                    >
                      3D Visualizer
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('placement')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer whitespace-nowrap"
                    >
                      Drill MCQs
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Labs Explored</span>
                <Layers className="w-4 h-4 text-cyan-500" />
              </div>
              <div className="text-xl font-mono font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
                {progress.visitedModules.length} / {TOTAL_VISUALIZER_MODULES}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Mocks & Interviews</span>
                <Target className="w-4 h-4 text-purple-500" />
              </div>
              <div className="text-xl font-mono font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
                {progress.mockTestsTaken} / {progress.mockInterviewsTaken} AI
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Best Mock Score</span>
                <Award className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-xl font-mono font-bold text-emerald-500 mt-2 tabular-nums">
                {progress.bestMockScore}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Topic-wise Performance + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-4">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 space-y-4">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Topic-Wise Performance Breakdown
          </h2>
          <div className="space-y-3">
            {topicRows.map(({ meta, stats, score, accuracy }) => (
              <div key={meta.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {meta.title}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {score}% · {stats.attempted} MCQs{accuracy !== null ? ` (${accuracy}%)` : ''} · {stats.challengesSolved} solved · {stats.visualizationsRun} runs
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 transition-all"
                    style={{ width: `${Math.max(3, score)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Recent Activity
            </h2>
            <Activity className="w-4 h-4 text-cyan-500" />
          </div>

          {progress.recentActivities.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No activities recorded yet. Run any 3D visualizer, solve an MCQ, or execute code in the Playground!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {progress.recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {act.title}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                      {act.type} · {act.topic} ·{' '}
                      {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  {act.scoreLabel && (
                    <span className="text-[11px] font-mono font-semibold text-cyan-600 dark:text-cyan-400 shrink-0">
                      {act.scoreLabel}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
