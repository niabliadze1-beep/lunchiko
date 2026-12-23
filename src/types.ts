export type AppView = 'slides' | 'website' | 'game';

export interface UserProfile {
  name: string;
  isGuest: boolean;
}

export interface GameProgress {
  currentLevel: number;
  totalScore: number;
  bestScores: Record<number, number>;
  completedLevels: number[];
  finalUnlocked: boolean;
}

export interface LevelDefinition {
  id: number;
  durationSec: number;
  shortTitle: string;
  goalLabel: string;
  thesis: string;
  controlsHint: string;
}

export interface BudgetSplit {
  app: number;
  cafes: number;
  marketing: number;
}
