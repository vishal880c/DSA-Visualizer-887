import React, { useMemo } from 'react';
import {
  Award,
  Bookmark,
  CheckCircle2,
  Code2,
  Flame,
  LogIn,
  Medal,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  User,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useProgress } from '../../contexts/ProgressContext';
import { useToast } from '../common/ToastContext';
import { BADGE_DEFINITIONS, CERTIFICATE_TRACKS, computeLevelFromXp } from '../../data/gamificationData';
import { CODING_CHALLENGES, PLACEMENT_TOPICS } from '../../data/placementData';
import { CS_FUNDAMENTALS } from '../../data/csFundamentalsBank';
import type { DSAModuleId } from '../../dsa/types';

interface ProfileViewProps {
  onNavigate: (moduleId: DSAModuleId) => void;
  onInspect?: (action: string, details: string) => void;
}

function resolveBookmarkMeta(itemId: string): { title: string; category: string; targetModule: DSAModuleId } {
  const challenge = CODING_CHALLENGES.find((c) => c.id === itemId);
  if (challenge) {
    return {
      title: challenge.title,
      category: `Challenge · ${challenge.difficulty}`,
      targetModule: 'placement',
    };
  }
  if (itemId.startsWith('note-')) {
    const topicId = itemId.replace('note-', '');
    const topic = PLACEMENT_TOPICS.find((t) => t.id === topicId);
    return {
      title: topic ? `${topic.title} Notes` : `Revision Note (${topicId})`,
      category: 'Topic Notes',
      targetModule: 'placement',
    };
  }
  if (itemId.startsWith('cs-')) {
    const csId = itemId.replace('cs-', '');
    const subject = CS_FUNDAMENTALS.find((s) => s.id === csId);
    return {
      title: subject ? subject.title : `CS Subject (${csId})`,
      category: 'CS Fundamentals',
      targetModule: 'placement',
    };
  }
  return {
    title: itemId,
    category: 'Saved Item',
    targetModule: 'placement',
  };
}

export const ProfileView: React.FC<ProfileViewProps> = ({ onNavigate }) => {
  const { user, profile, isAdmin, authBusy, loginWithGoogle } = useAuth();
  const { progress, toggleBookmark } = useProgress();
  const { showToast } = useToast();

  const levelInfo = useMemo(() => computeLevelFromXp(progress.xp), [progress.xp]);
  const unlockedBadges = useMemo(
    () => BADGE_DEFINITIONS.filter((b) => b.checkUnlocked(progress)),
    [progress],
  );
  const unlockedCertsCount = useMemo(
    () => CERTIFICATE_TRACKS.filter((c) => c.progressRatio(progress) >= 1).length,
    [progress],
  );

  const displayName =
    profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Local DSA Learner';

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 pb-10">
      {/* User Identity Hero Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border-2 border-cyan-500/50 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-500 shrink-0">
                <User className="w-8 h-8" />
              </div>
            )}

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  {displayName}
                </h1>
                <span className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-300 border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 rounded-md">
                  Lv.{levelInfo.level} · {levelInfo.title}
                </span>
                {isAdmin && (
                  <span className="text-xs font-mono font-bold text-purple-600 dark:text-purple-300 border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 rounded-md">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {user?.email ? `${user.email} · Synced to Cloud` : 'Guest session · Progress saved locally on this device'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!user && (
              <button
                type="button"
                onClick={loginWithGoogle}
                disabled={authBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 px-4 py-2 text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in with Google to Sync</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('gamification')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-cyan-500/40 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span>Ranks & Certificates</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('student-dashboard')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-cyan-500/40 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-500" />
              <span>Full Analytics</span>
            </button>
          </div>
        </div>

        {/* XP Bar */}
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-white/10">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Experience Points ({progress.xp.toLocaleString()} XP)
            </span>
            <span className="font-mono text-cyan-600 dark:text-cyan-300 tabular-nums">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to Lv.{levelInfo.level + 1}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 transition-all"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Solved Challenges', value: progress.problemsSolved, icon: CheckCircle2, color: 'text-emerald-500' },
          { label: 'Code Submissions', value: progress.submissionsCount, icon: Code2, color: 'text-cyan-500' },
          { label: 'Current Streak', value: `${progress.streakDays}d`, icon: Flame, color: 'text-amber-500' },
          { label: 'Badges Earned', value: `${unlockedBadges.length}/${BADGE_DEFINITIONS.length}`, icon: Medal, color: 'text-purple-500' },
          { label: 'Battles Won', value: `${progress.battlesWon}/${progress.battlesPlayed}`, icon: Swords, color: 'text-pink-500' },
          { label: 'Certificates', value: `${unlockedCertsCount}/${CERTIFICATE_TRACKS.length}`, icon: Award, color: 'text-blue-500' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-4"
            >
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>{stat.label}</span>
                <Icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <div className="mt-1.5 text-xl font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {stat.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Badges & Bookmarks Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Unlocked Badges */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Medal className="w-4 h-4 text-cyan-500" />
              Earned Achievement Badges
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('gamification')}
              className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          {unlockedBadges.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              No badges unlocked yet. Visit 3 visualizers or solve your first challenge to unlock Bronze badges!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {unlockedBadges.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3 flex items-start gap-2.5"
                >
                  <Medal className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{b.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{b.tier} · +{b.xpBonus} XP</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved Bookmarks */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-amber-500" />
              Saved Revision Bookmarks ({progress.bookmarkedIds.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('placement')}
              className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              Open Placement Prep
            </button>
          </div>

          {progress.bookmarkedIds.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              Bookmark challenges, topic notes, or CS fundamentals inside Placement Prep for quick last-minute revision.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {progress.bookmarkedIds.map((id) => {
                const meta = resolveBookmarkMeta(id);
                return (
                  <div
                    key={id}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(meta.targetModule)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {meta.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{meta.category}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        toggleBookmark(id);
                        showToast('Bookmark removed', meta.title, 'info');
                      }}
                      aria-label={`Remove bookmark ${meta.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Submission History Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#080e1f]/90 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Code2 className="w-4 h-4 text-purple-500" />
            Recent Code Submission History
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Showing latest {progress.submissionHistory.length} runs
          </span>
        </div>

        {progress.submissionHistory.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
            No code submissions recorded yet. Run code in the Playground, Placement Challenges, Debug Arena, or Battle Mode.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 font-semibold">Problem / Script</th>
                  <th className="py-2.5 px-3 font-semibold">Source</th>
                  <th className="py-2.5 px-3 font-semibold">Language</th>
                  <th className="py-2.5 px-3 font-semibold">Tests</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/5">
                {progress.submissionHistory.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">{sub.title}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-500 dark:text-slate-400 uppercase">
                      {sub.source}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-cyan-600 dark:text-cyan-300 uppercase">
                      {sub.language}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {sub.totalTests ? `${sub.passedTests ?? 0}/${sub.totalTests}` : '—'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`font-semibold ${
                          sub.status === 'Accepted'
                            ? 'text-emerald-500'
                            : sub.status === 'Failed'
                              ? 'text-rose-500'
                              : 'text-cyan-500'
                        }`}
                      >
                        {sub.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {new Date(sub.timestamp).toLocaleString([], {
                        month: 'short',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
