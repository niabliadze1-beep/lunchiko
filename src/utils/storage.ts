import { GameProgress, UserProfile } from '../types';
import { SLIDES_COPY } from '../data/content';

const KEYS = {
  user: 'lunchiko_user_v1',
  prompt: 'lunchiko_best_prompt_v1',
  beforeImg: 'lunchiko_before_img_v1',
  afterImg: 'lunchiko_after_img_v1',
  game: 'lunchiko_game_progress_v1',
} as const;

export const DEFAULT_GAME_PROGRESS: GameProgress = {
  currentLevel: 1,
  totalScore: 0,
  bestScores: {},
  completedLevels: [],
  finalUnlocked: false,
};

export function loadUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(KEYS.user);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    if (typeof parsed?.name === 'string' && parsed.name.trim()) {
      return { name: parsed.name.trim(), isGuest: Boolean(parsed.isGuest) };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveUser(user: UserProfile | null): void {
  try {
    if (!user) {
      localStorage.removeItem(KEYS.user);
      return;
    }
    localStorage.setItem(KEYS.user, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPrompt(): string {
  try {
    const raw = localStorage.getItem(KEYS.prompt);
    return raw !== null ? raw : SLIDES_COPY[2].defaultPrompt;
  } catch {
    return SLIDES_COPY[2].defaultPrompt;
  }
}

export function savePrompt(text: string): void {
  try {
    localStorage.setItem(KEYS.prompt, text);
  } catch {
    // Ignore storage errors
  }
}

export function loadSlideImage(slot: 'before' | 'after'): string | null {
  try {
    const key = slot === 'before' ? KEYS.beforeImg : KEYS.afterImg;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function saveSlideImage(slot: 'before' | 'after', dataUrl: string | null): boolean {
  try {
    const key = slot === 'before' ? KEYS.beforeImg : KEYS.afterImg;
    if (!dataUrl) {
      localStorage.removeItem(key);
      return true;
    }
    localStorage.setItem(key, dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function loadGameProgress(): GameProgress {
  try {
    const raw = localStorage.getItem(KEYS.game);
    if (!raw) return DEFAULT_GAME_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<GameProgress>;
    const bestScores = parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {};
    const completedLevels = Array.isArray(parsed.completedLevels)
      ? parsed.completedLevels.filter((n) => typeof n === 'number' && n >= 1 && n <= 7)
      : [];
    const currentLevel =
      typeof parsed.currentLevel === 'number' && parsed.currentLevel >= 1 && parsed.currentLevel <= 7
        ? parsed.currentLevel
        : 1;
    const totalScore = Object.values(bestScores).reduce(
      (sum, value) => sum + (typeof value === 'number' ? value : 0),
      0
    );
    return {
      currentLevel,
      totalScore,
      bestScores,
      completedLevels,
      finalUnlocked: Boolean(parsed.finalUnlocked) || completedLevels.includes(7),
    };
  } catch {
    return DEFAULT_GAME_PROGRESS;
  }
}

export function saveGameProgress(progress: GameProgress): void {
  try {
    localStorage.setItem(KEYS.game, JSON.stringify(progress));
  } catch {
    // Ignore storage errors
  }
}
