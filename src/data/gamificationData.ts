import type { StudentProgressState } from '../dsa/types';

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
  xpBonus: number;
  checkUnlocked: (p: StudentProgressState) => boolean;
}

export interface CertificateTrack {
  id: string;
  title: string;
  subtitle: string;
  requirementLabel: string;
  progressRatio: (p: StudentProgressState) => number;
}

export interface DailyMission {
  id: string;
  title: string;
  target: number;
  current: (p: StudentProgressState) => number;
  xpReward: number;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'badge-first-step',
    title: '3D Explorer',
    description: 'Visit at least 3 different 3D DSA visualizers.',
    tier: 'Bronze',
    xpBonus: 50,
    checkUnlocked: (p) => p.visitedModules.length >= 3,
  },
  {
    id: 'badge-all-labs',
    title: 'Architect of Structures',
    description: 'Explore 12 or more DSA visualization labs.',
    tier: 'Gold',
    xpBonus: 250,
    checkUnlocked: (p) => p.visitedModules.length >= 12,
  },
  {
    id: 'badge-first-solve',
    title: 'First Blood',
    description: 'Solve your first coding challenge.',
    tier: 'Bronze',
    xpBonus: 60,
    checkUnlocked: (p) => p.problemsSolved >= 1,
  },
  {
    id: 'badge-problem-crusher',
    title: 'Algorithm Crusher',
    description: 'Solve 5 or more coding challenges.',
    tier: 'Silver',
    xpBonus: 180,
    checkUnlocked: (p) => p.problemsSolved >= 5,
  },
  {
    id: 'badge-hard-slayer',
    title: 'Hard Mode Slayer',
    description: 'Solve at least 1 Hard difficulty coding challenge.',
    tier: 'Gold',
    xpBonus: 220,
    checkUnlocked: (p) => p.hardSolved >= 1,
  },
  {
    id: 'badge-mcq-scholar',
    title: 'Concept Scholar',
    description: 'Answer 25+ MCQs accurately.',
    tier: 'Silver',
    xpBonus: 120,
    checkUnlocked: (p) => p.mcqsCorrect >= 25,
  },
  {
    id: 'badge-mock-ace',
    title: 'Mock Test Ace',
    description: 'Score 75%+ on a timed Placement Mock Test.',
    tier: 'Gold',
    xpBonus: 200,
    checkUnlocked: (p) => p.bestMockScore >= 75,
  },
  {
    id: 'badge-bug-hunter',
    title: 'Bug Hunter',
    description: 'Fix 3 or more challenges in the Debugging Arena.',
    tier: 'Silver',
    xpBonus: 150,
    checkUnlocked: (p) => p.debugSolvedIds.length >= 3,
  },
  {
    id: 'badge-puzzle-master',
    title: 'Puzzle Tactician',
    description: 'Solve 4 or more interactive DSA Puzzles.',
    tier: 'Silver',
    xpBonus: 150,
    checkUnlocked: (p) => p.puzzlesSolvedIds.length >= 4,
  },
  {
    id: 'badge-streak-3',
    title: 'Consistent Coder',
    description: 'Maintain a 3+ day learning streak.',
    tier: 'Bronze',
    xpBonus: 100,
    checkUnlocked: (p) => p.streakDays >= 3,
  },
  {
    id: 'badge-battle-victor',
    title: 'Arena Champion',
    description: 'Win a Neon DSA Coding Battle.',
    tier: 'Platinum',
    xpBonus: 300,
    checkUnlocked: (p) => p.battlesWon >= 1,
  },
  {
    id: 'badge-interview-ready',
    title: 'Interview Ready',
    description: 'Complete an AI Mock Interview session.',
    tier: 'Gold',
    xpBonus: 200,
    checkUnlocked: (p) => p.mockInterviewsTaken >= 1,
  },
];

export const CERTIFICATE_TRACKS: CertificateTrack[] = [
  {
    id: 'cert-dsa-foundations',
    title: 'Data Structures & 3D Visualization Mastery',
    subtitle: 'Arrays, Strings, Linked Lists, Stacks, Queues, Trees & Graphs',
    requirementLabel: 'Explore 8+ 3D labs & solve 25+ MCQs',
    progressRatio: (p) =>
      Math.min(1, (Math.min(8, p.visitedModules.length) / 8) * 0.5 + (Math.min(25, p.mcqsCorrect) / 25) * 0.5),
  },
  {
    id: 'cert-coding-interview',
    title: 'Technical Coding & Placement Readiness',
    subtitle: 'Coding Challenges, Mock Tests & AI Technical Interview',
    requirementLabel: 'Solve 5 challenges, score 70%+ in mock test & complete 1 AI interview',
    progressRatio: (p) =>
      Math.min(
        1,
        (Math.min(5, p.problemsSolved) / 5) * 0.45 +
          (Math.min(70, p.bestMockScore) / 70) * 0.3 +
          (p.mockInterviewsTaken >= 1 ? 0.25 : 0),
      ),
  },
  {
    id: 'cert-problem-solver',
    title: 'DSA Debugging, Puzzles & Battle Grandmaster',
    subtitle: 'Debugging Arena, Puzzle Tactician & Competitive Coding Battles',
    requirementLabel: 'Solve 3 debug bugs, 4 puzzles & play 1 battle',
    progressRatio: (p) =>
      Math.min(
        1,
        (Math.min(3, p.debugSolvedIds.length) / 3) * 0.4 +
          (Math.min(4, p.puzzlesSolvedIds.length) / 4) * 0.4 +
          (p.battlesPlayed >= 1 ? 0.2 : 0),
      ),
  },
];

export const DAILY_MISSIONS: DailyMission[] = [
  {
    id: 'mission-steps',
    title: 'Step through 15+ visualization steps',
    target: 15,
    current: (p) => Math.min(15, p.stepsExecuted),
    xpReward: 40,
  },
  {
    id: 'mission-mcq',
    title: 'Answer 10 MCQs accurately',
    target: 10,
    current: (p) => Math.min(10, p.mcqsCorrect),
    xpReward: 60,
  },
  {
    id: 'mission-code',
    title: 'Run or submit 2 coding executions',
    target: 2,
    current: (p) => Math.min(2, p.submissionsCount),
    xpReward: 50,
  },
  {
    id: 'mission-debug',
    title: 'Solve 1 Debugging or Puzzle challenge',
    target: 1,
    current: (p) => Math.min(1, p.debugSolvedIds.length + p.puzzlesSolvedIds.length),
    xpReward: 70,
  },
];

export function computeLevelFromXp(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.round(xp));
  const level = Math.floor(Math.sqrt(safeXp / 60)) + 1;
  const currentFloor = Math.pow(level - 1, 2) * 60;
  const nextFloor = Math.pow(level, 2) * 60;
  const span = Math.max(1, nextFloor - currentFloor);
  const progressPct = Math.min(100, Math.max(0, Math.round(((safeXp - currentFloor) / span) * 100)));

  const titles = [
    'Code Apprentice',
    'Pointer Scout',
    'Stack Strategist',
    'Tree Architect',
    'Graph Navigator',
    'DP Tactician',
    'Algorithm Master',
    'Neon Grandmaster',
  ];
  const title = titles[Math.min(titles.length - 1, Math.floor((level - 1) / 2))];

  return {
    level,
    title,
    currentLevelXp: safeXp - currentFloor,
    nextLevelXp: span,
    progressPct,
  };
}
