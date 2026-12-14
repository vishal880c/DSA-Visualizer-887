import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Download,
  Flame,
  Lock,
  Medal,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useProgress } from '../../contexts/ProgressContext';
import { useToast } from '../common/ToastContext';
import {
  BADGE_DEFINITIONS,
  CERTIFICATE_TRACKS,
  DAILY_MISSIONS,
  computeLevelFromXp,
  type CertificateTrack,
} from '../../data/gamificationData';

interface GamificationViewProps {
  onInspect?: (action: string, details: string) => void;
}

interface LeaderboardEntry {
  uid: string;
  displayName: string;
  xp: number;
  level: number;
  problemsSolved: number;
  streakDays: number;
  badgesCount: number;
  battlesWon: number;
}

const TIER_STYLES: Record<'Bronze' | 'Silver' | 'Gold' | 'Platinum', string> = {
  Bronze: 'text-amber-600 dark:text-amber-300 border-amber-500/40 bg-amber-500/10',
  Silver: 'text-slate-600 dark:text-slate-200 border-slate-400/40 bg-slate-400/10',
  Gold: 'text-yellow-600 dark:text-yellow-300 border-yellow-500/40 bg-yellow-500/10',
  Platinum: 'text-cyan-600 dark:text-cyan-300 border-cyan-400/50 bg-cyan-500/15',
};

function generateCertificatePng(
  learnerName: string,
  track: CertificateTrack,
  verificationId: string,
  xp: number,
  level: number,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Deep navy background
  const bg = ctx.createLinearGradient(0, 0, 1200, 800);
  bg.addColorStop(0, '#040918');
  bg.addColorStop(0.5, '#09152e');
  bg.addColorStop(1, '#050b1c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 800);

  // Subtle decorative grid
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 40; x < 1200; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 800);
    ctx.stroke();
  }
  for (let y = 40; y < 800; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1200, y);
    ctx.stroke();
  }

  // Outer neon border
  const borderGrad = ctx.createLinearGradient(36, 36, 1164, 764);
  borderGrad.addColorStop(0, '#22d3ee');
  borderGrad.addColorStop(0.5, '#6366f1');
  borderGrad.addColorStop(1, '#a855f7');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 1128, 728);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(52, 52, 1096, 696);

  // Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 20px Inter, system-ui, sans-serif';
  ctx.fillText('DSA VISUALIZER ECOSYSTEM · VERIFIED CREDENTIAL', 600, 130);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px Inter, system-ui, sans-serif';
  ctx.fillText('CERTIFICATE OF MASTERY', 600, 195);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '22px Inter, system-ui, sans-serif';
  ctx.fillText('This certifies that', 600, 270);

  // Learner Name
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(learnerName, 600, 345);

  // Underline
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(320, 368);
  ctx.lineTo(880, 368);
  ctx.stroke();

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '21px Inter, system-ui, sans-serif';
  ctx.fillText('has successfully fulfilled all algorithmic & hands-on assessment requirements for', 600, 425);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 32px Inter, system-ui, sans-serif';
  ctx.fillText(track.title, 600, 485);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '19px Inter, system-ui, sans-serif';
  ctx.fillText(track.subtitle, 600, 525);

  // Footer metadata
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '16px Inter, system-ui, sans-serif';
  ctx.fillText(`ISSUED ON: ${dateStr}`, 110, 650);
  ctx.fillText(`CREDENTIAL ID: ${verificationId}`, 110, 680);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 18px Inter, system-ui, sans-serif';
  ctx.fillText(`Level ${level} · ${xp.toLocaleString()} XP`, 1090, 650);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '16px Inter, system-ui, sans-serif';
  ctx.fillText('DSA Visualizer Platform Engine', 1090, 680);

  return canvas.toDataURL('image/png');
}

export const GamificationView: React.FC<GamificationViewProps> = ({ onInspect }) => {
  const { user } = useAuth();
  const { progress } = useProgress();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'overview' | 'badges' | 'certificates' | 'leaderboard'>('overview');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(false);

  const levelInfo = useMemo(() => computeLevelFromXp(progress.xp), [progress.xp]);
  const unlockedBadges = useMemo(
    () => BADGE_DEFINITIONS.filter((b) => b.checkUnlocked(progress)),
    [progress],
  );

  const fetchLeaderboard = async () => {
    setLoadingBoard(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'leaderboard'), orderBy('xp', 'desc'), limit(20)),
      );
      const rows: LeaderboardEntry[] = snap.docs.map((d) => {
        const data = d.data() as Partial<LeaderboardEntry>;
        return {
          uid: data.uid || d.id,
          displayName: data.displayName || 'Learner',
          xp: Number(data.xp) || 0,
          level: Number(data.level) || 1,
          problemsSolved: Number(data.problemsSolved) || 0,
          streakDays: Number(data.streakDays) || 1,
          badgesCount: Number(data.badgesCount) || 0,
          battlesWon: Number(data.battlesWon) || 0,
        };
      });
      setLeaderboard(rows);
    } catch {
      // Fallback to local snapshot if unauthenticated or offline
      setLeaderboard([]);
    } finally {
      setLoadingBoard(false);
    }
  };

  useEffect(() => {
    void fetchLeaderboard();
  }, []);

  const mergedLeaderboard = useMemo(() => {
    const localUid = user?.uid || 'local-learner';
    const localEntry: LeaderboardEntry = {
      uid: localUid,
      displayName: user?.displayName || user?.email?.split('@')[0] || 'You (Local)',
      xp: progress.xp,
      level: levelInfo.level,
      problemsSolved: progress.problemsSolved,
      streakDays: progress.streakDays,
      badgesCount: unlockedBadges.length,
      battlesWon: progress.battlesWon,
    };

    const existing = leaderboard.filter((r) => r.uid !== localUid);
    return [localEntry, ...existing].sort((a, b) => b.xp - a.xp).slice(0, 20);
  }, [leaderboard, user, progress, levelInfo.level, unlockedBadges.length]);

  const handleDownloadCertificate = (track: CertificateTrack, forcePreview = false) => {
    const ratio = track.progressRatio(progress);
    if (ratio < 1 && !forcePreview) {
      showToast(
        'Certificate still locked',
        `Complete ${Math.round(ratio * 100)}% -> 100% of requirements first.`,
        'warning',
      );
      return;
    }
    const learnerName = user?.displayName || user?.email?.split('@')[0] || 'DSA Learner';
    const verificationId = `DSA-${(user?.uid || 'LOCAL').slice(0, 6).toUpperCase()}-${track.id.slice(-5).toUpperCase()}`;
    const dataUrl = generateCertificatePng(
      learnerName,
      track,
      verificationId,
      progress.xp,
      levelInfo.level,
    );
    if (!dataUrl) {
      showToast('Export failed', 'Unable to initialize certificate canvas.', 'error');
      return;
    }
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${track.id}-${learnerName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    onInspect?.('Certificate Download', `Downloaded PNG for ${track.title}`);
    showToast('Certificate downloaded', `${track.title} saved as PNG.`, 'success');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Level Hero Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-cyan-400/40 flex flex-col items-center justify-center shrink-0">
              <span className="text-[10px] font-bold uppercase text-cyan-600 dark:text-cyan-300">LVL</span>
              <span className="text-xl font-black text-slate-900 dark:text-white tabular-nums leading-none">
                {levelInfo.level}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                <Trophy className="w-4 h-4" />
                <span>Achievements, Ranks & Certificates</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                {levelInfo.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                {progress.xp.toLocaleString()} Total XP · {unlockedBadges.length}/{BADGE_DEFINITIONS.length} Badges ·{' '}
                {progress.battlesWon} Battle Wins
              </p>
            </div>
          </div>

          <div className="w-full lg:w-80 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Progress to Level {levelInfo.level + 1}
              </span>
              <span className="font-bold text-cyan-600 dark:text-cyan-300 tabular-nums">
                {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp} XP ({levelInfo.progressPct}%)
              </span>
            </div>
            <div className="mt-2 h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 transition-all duration-300"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200 dark:border-white/10 pt-4">
          {[
            { id: 'overview', label: 'Daily Missions', icon: Zap },
            { id: 'badges', label: `Badges (${unlockedBadges.length}/${BADGE_DEFINITIONS.length})`, icon: Medal },
            { id: 'certificates', label: 'Certificates (PNG)', icon: Award },
            { id: 'leaderboard', label: 'Global Leaderboard', icon: Crown },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm shadow-cyan-500/25'
                    : 'bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-cyan-500/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Daily Missions + Quick Summary */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-500" />
                Active Daily & Milestone Missions
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {DAILY_MISSIONS.filter((m) => m.current(progress) >= m.target).length}/{DAILY_MISSIONS.length} Done
              </span>
            </div>

            <div className="space-y-3">
              {DAILY_MISSIONS.map((mission) => {
                const cur = mission.current(progress);
                const pct = Math.min(100, Math.round((cur / mission.target) * 100));
                const done = cur >= mission.target;
                return (
                  <div
                    key={mission.id}
                    className={`rounded-xl border p-3.5 ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-500/5'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                        {done && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                        {mission.title}
                      </span>
                      <span className="font-bold text-cyan-600 dark:text-cyan-300 tabular-nums shrink-0">
                        +{mission.xpReward} XP
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            done ? 'bg-emerald-500' : 'bg-cyan-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        {cur}/{mission.target}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* XP Breakdown & Top Badges */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" />
              How to Earn XP & Ranks
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                { label: 'Explore New 3D Lab', value: '+15 XP' },
                { label: 'Run Visualizer Operation', value: '+10 XP' },
                { label: 'Answer MCQ Correctly', value: '+12 XP' },
                { label: 'Solve Coding Challenge', value: '+45–120 XP' },
                { label: 'Fix Bug in Debug Arena', value: '+50 XP' },
                { label: 'Solve DSA Puzzle', value: '+45 XP' },
                { label: 'Complete AI Mock Interview', value: '+40–100 XP' },
                { label: 'Win Neon DSA Battle', value: '+100 XP' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 px-3 py-2.5"
                >
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{row.label}</span>
                  <span className="font-bold text-cyan-600 dark:text-cyan-300 tabular-nums">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Badges */}
      {tab === 'badges' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = badge.checkUnlocked(progress);
            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                  unlocked
                    ? 'border-cyan-500/40 bg-white dark:bg-[#080e1f]/90 shadow-sm'
                    : 'border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-slate-950/60 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                        unlocked
                          ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-500'
                          : 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-white/10 text-slate-400'
                      }`}
                    >
                      {unlocked ? <Medal className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{badge.title}</h4>
                      <span
                        className={`inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded border ${TIER_STYLES[badge.tier]}`}
                      >
                        {badge.tier} · +{badge.xpBonus} XP
                      </span>
                    </div>
                  </div>
                  {unlocked && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{badge.description}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: Certificates */}
      {tab === 'certificates' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {CERTIFICATE_TRACKS.map((track) => {
            const ratio = track.progressRatio(progress);
            const pct = Math.round(ratio * 100);
            const unlocked = ratio >= 1;

            return (
              <div
                key={track.id}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 flex flex-col justify-between gap-4 shadow-sm"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-500">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg border tabular-nums ${
                        unlocked
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {unlocked ? 'Unlocked' : `${pct}% Complete`}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{track.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{track.subtitle}</p>
                  <p className="text-[11px] font-medium text-cyan-600 dark:text-cyan-300">
                    Requirement: {track.requirementLabel}
                  </p>

                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        unlocked ? 'bg-emerald-500' : 'bg-gradient-to-r from-cyan-400 to-purple-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadCertificate(track, false)}
                  disabled={!unlocked}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition whitespace-nowrap shrink-0 ${
                    unlocked
                      ? 'bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white cursor-pointer shadow-lg shadow-cyan-500/20'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-400 border border-slate-200 dark:border-white/10 cursor-not-allowed'
                  }`}
                >
                  <Download className="w-4 h-4" />
                  <span>{unlocked ? 'Download Certificate (PNG)' : `Complete ${100 - pct}% More to Unlock`}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 4: Global Leaderboard */}
      {tab === 'leaderboard' && (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                Top 20 Algorithm Learners
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sign in with Google to publish your XP, level, solved problems, and battle wins to the live leaderboard.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchLeaderboard}
              disabled={loadingBoard}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-cyan-500/40 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingBoard ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 font-semibold">Rank</th>
                  <th className="py-2.5 px-3 font-semibold">Learner</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Level</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Solved</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Streak</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Battles Won</th>
                  <th className="py-2.5 px-3 font-semibold text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5">
                {mergedLeaderboard.map((row, idx) => {
                  const isMe = row.uid === (user?.uid || 'local-learner');
                  return (
                    <tr
                      key={row.uid}
                      className={
                        isMe
                          ? 'bg-cyan-500/10 text-slate-900 dark:text-white font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                      }
                    >
                      <td className="py-2.5 px-3 tabular-nums font-bold">
                        {idx === 0 ? '#1' : idx === 1 ? '#2' : idx === 2 ? '#3' : `#${idx + 1}`}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex items-center gap-2">
                          <span>{row.displayName}</span>
                          {isMe && (
                            <span className="text-[10px] font-bold uppercase text-cyan-600 dark:text-cyan-300">
                              (You)
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">Lv.{row.level}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{row.problemsSolved}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{row.streakDays}d</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{row.battlesWon}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-bold text-cyan-600 dark:text-cyan-300">
                        {row.xp.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
