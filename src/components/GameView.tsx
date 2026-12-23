import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Check,
  ChevronRight,
  Sparkles,
  Play,
} from 'lucide-react';
import { APP_COPY, ASSETS, LEVELS } from '../data/content';
import { GameProgress } from '../types';
import { getAudioMuted, setAudioMuted, sfxClick, sfxLose, sfxWin } from '../utils/audio';
import { useHeroSprite } from '../utils/heroSprite';
import { CanvasGameEngine, HudSnapshot, InputState } from './CanvasGameEngine';
import { Level7BudgetGame } from './Level7BudgetGame';

type RoundState = 'READY' | 'PLAYING' | 'WIN' | 'LOSE' | 'FINAL';

interface GameViewProps {
  progress: GameProgress;
  onUpdateProgress: (next: GameProgress) => void;
  onGoWebsite: () => void;
  onGoSlides: () => void;
}

export function GameView({
  progress,
  onUpdateProgress,
  onGoWebsite,
  onGoSlides,
}: GameViewProps) {
  const [selectedLevel, setSelectedLevel] = useState<number>(progress.currentLevel || 1);
  const [roundState, setRoundState] = useState<RoundState>('READY');
  const [runKey, setRunKey] = useState<number>(1);
  const [muted, setMuted] = useState<boolean>(() => getAudioMuted());
  const [hud, setHud] = useState<HudSnapshot>({
    timeLeft: LEVELS[(progress.currentLevel || 1) - 1]?.durationSec ?? 20,
    score: 0,
    statusText: '',
  });
  const [lastRoundScore, setLastRoundScore] = useState<number>(0);

  const inputRef = useRef<InputState>({
    up: false,
    down: false,
    left: false,
    right: false,
    action: false,
  });

  const sprite = useHeroSprite();
  const level = LEVELS[selectedLevel - 1] || LEVELS[0];

  // Clear stuck inputs when changing level or state
  const clearInputs = useCallback(() => {
    inputRef.current.up = false;
    inputRef.current.down = false;
    inputRef.current.left = false;
    inputRef.current.right = false;
    inputRef.current.action = false;
  }, []);

  // Keyboard bindings (Arrows & WASD)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (roundState === 'PLAYING') {
          e.preventDefault();
        }
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') inputRef.current.up = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') inputRef.current.down = true;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') inputRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') inputRef.current.right = true;
      if (e.key === ' ') inputRef.current.action = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') inputRef.current.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') inputRef.current.down = false;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') inputRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') inputRef.current.right = false;
      if (e.key === ' ') inputRef.current.action = false;
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
    };
  }, [roundState, clearInputs]);

  const switchToLevel = (lvlId: number) => {
    sfxClick();
    clearInputs();
    setSelectedLevel(lvlId);
    setRoundState('READY');
    setRunKey((k) => k + 1);
    const target = LEVELS[lvlId - 1];
    setHud({
      timeLeft: target.durationSec,
      score: 0,
      statusText: '',
    });
    onUpdateProgress({
      ...progress,
      currentLevel: lvlId,
    });
  };

  const startLevel = () => {
    sfxClick();
    clearInputs();
    setRunKey((k) => k + 1);
    setHud({
      timeLeft: level.durationSec,
      score: 0,
      statusText: '',
    });
    setRoundState('PLAYING');
  };

  const handleWin = useCallback(
    (finalScore: number, _timeLeft: number) => {
      clearInputs();
      sfxWin();
      setLastRoundScore(finalScore);

      const nextBestScores = { ...progress.bestScores };
      if ((nextBestScores[selectedLevel] || 0) < finalScore) {
        nextBestScores[selectedLevel] = finalScore;
      }
      const nextCompleted = progress.completedLevels.includes(selectedLevel)
        ? progress.completedLevels
        : [...progress.completedLevels, selectedLevel];
      const totalScore = Object.values(nextBestScores).reduce((a, b) => a + b, 0);
      const finalUnlocked = progress.finalUnlocked || selectedLevel === 7;

      onUpdateProgress({
        currentLevel: selectedLevel,
        bestScores: nextBestScores,
        completedLevels: nextCompleted,
        totalScore,
        finalUnlocked,
      });

      setRoundState(selectedLevel === 7 ? 'FINAL' : 'WIN');
    },
    [clearInputs, progress, selectedLevel, onUpdateProgress]
  );

  const handleLose = useCallback(
    (finalScore: number) => {
      clearInputs();
      sfxLose();
      setLastRoundScore(finalScore);
      setRoundState('LOSE');
    },
    [clearInputs]
  );

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setAudioMuted(next);
  };

  const handleCanvasHud = useCallback((snapshot: HudSnapshot) => {
    setHud(snapshot);
  }, []);

  const handleLevel7Hud = useCallback((timeLeft: number, score: number, statusText: string) => {
    setHud({ timeLeft, score, statusText });
  }, []);

  const bindDirButton = (dir: keyof InputState) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      inputRef.current[dir] = true;
    },
    onPointerUp: () => {
      inputRef.current[dir] = false;
    },
    onPointerLeave: () => {
      inputRef.current[dir] = false;
    },
    onPointerCancel: () => {
      inputRef.current[dir] = false;
    },
  });

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-5 sm:px-6 sm:py-7">
      {/* Top Level Selector Row (Buttons 1-7) */}
      <div className="card-2d flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" aria-label="დონეების გადამრთველი 1-7">
          <span className="mr-1 text-sm font-extrabold text-[#14532d]">დონე:</span>
          {LEVELS.map((lvl) => {
            const active = selectedLevel === lvl.id && roundState !== 'FINAL';
            const done = progress.completedLevels.includes(lvl.id);
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => switchToLevel(lvl.id)}
                aria-label={`დონე ${lvl.id}: ${lvl.shortTitle}`}
                className={`relative flex h-11 w-11 items-center justify-center rounded-xl text-base font-extrabold tabular-nums transition-all ${
                  active
                    ? 'bg-[#f97316] text-white shadow-[0_3px_0_#c2410c]'
                    : done
                    ? 'border-2 border-[#16a34a] bg-[#ecfdf5] text-[#14532d]'
                    : 'border-2 border-[#d7e4d3] bg-white text-[#162920] hover:border-[#f97316]'
                }`}
              >
                {lvl.id}
                {done && !active && (
                  <Check
                    className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#16a34a] p-0.5 text-white"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}

          {progress.finalUnlocked && (
            <button
              type="button"
              onClick={() => {
                sfxWin();
                setRoundState('FINAL');
              }}
              className={`ml-1 flex h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-extrabold whitespace-nowrap ${
                roundState === 'FINAL' ? 'btn-2d-green' : 'btn-2d-white'
              }`}
            >
              <Trophy className="h-4 w-4" />
              <span>ფინალი</span>
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="text-sm font-bold text-[#436153]">
            <span>სულ ქულა: </span>
            <span className="text-base font-extrabold tabular-nums text-[#14532d]">
              {progress.totalScore}
            </span>
          </div>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'ხმის ჩართვა' : 'ხმის გამორთვა'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#d7e4d3] bg-white text-[#14532d] hover:border-[#16a34a]"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* FINAL UNLOCKED SCREEN */}
      {roundState === 'FINAL' ? (
        <div className="card-2d fade-slide-in relative overflow-hidden rounded-3xl">
          <img
            src={ASSETS.background}
            alt="ლანჩიკოს გამარჯვების ეზო"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#113624]/92 via-[#113624]/80 to-[#113624]/45" />

          <div className="relative z-10 grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-3 inline-flex items-center gap-2 text-base font-extrabold text-[#fed7aa]">
                <Trophy className="h-6 w-6" />
                <span>ყველა ეტაპი გახსნილია</span>
              </div>
              <h2 className="text-3xl leading-tight font-extrabold text-white sm:text-4xl lg:text-[2.6rem]">
                {APP_COPY.finalThesis}
              </h2>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/20 bg-white/15 p-4 backdrop-blur-xs">
                  <p className="text-xs font-bold text-[#fed7aa]">აპი</p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-white">1000 ₾</p>
                </div>
                <div className="rounded-2xl border border-white/20 bg-white/15 p-4 backdrop-blur-xs">
                  <p className="text-xs font-bold text-[#bbf7d0]">კაფეების ჩართვა</p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-white">800 ₾</p>
                </div>
                <div className="rounded-2xl border border-white/20 bg-white/15 p-4 backdrop-blur-xs">
                  <p className="text-xs font-bold text-[#fed7aa]">მარკეტინგი</p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-white">1200 ₾</p>
                </div>
              </div>

              <p className="mt-5 text-base font-bold text-[#dcfce7]">
                საერთო შედეგი: <span className="tabular-nums text-white">{progress.totalScore} ქულა</span>
                <span aria-hidden="true"> · </span>
                დასრულებული დონეები: <span className="tabular-nums text-white">{progress.completedLevels.length}/7</span>
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => switchToLevel(1)}
                  className="btn-2d-orange flex items-center gap-2 rounded-xl px-6 py-3.5 text-base font-extrabold whitespace-nowrap"
                >
                  <RotateCcw className="h-5 w-5" />
                  <span>თავიდან თამაში</span>
                </button>
                <button
                  type="button"
                  onClick={onGoWebsite}
                  className="btn-2d-white rounded-xl px-6 py-3.5 text-base font-bold whitespace-nowrap"
                >
                  საიტზე დაბრუნება
                </button>
                <button
                  type="button"
                  onClick={onGoSlides}
                  className="rounded-xl border-2 border-white/30 bg-white/10 px-6 py-3.5 text-base font-bold text-white hover:bg-white/20 whitespace-nowrap"
                >
                  პრეზენტაცია
                </button>
              </div>
            </div>

            <div className="flex justify-center lg:col-span-5 lg:justify-end">
              <img
                src={sprite.dataUrl || ASSETS.character}
                alt="ლანჩიკოს გამარჯვებული გმირი"
                referrerPolicy="no-referrer"
                className="hero-float h-64 w-auto object-contain drop-shadow-[0_16px_26px_rgba(0,0,0,0.4)] sm:h-80 lg:h-[360px]"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="card-2d rounded-3xl p-4 sm:p-6">
          {/* HUD Bar: Timer, Score, Thesis */}
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#ea580c]">
                <span>დონე {level.id} / 7</span>
                <span aria-hidden="true">·</span>
                <span>{level.shortTitle}</span>
                {progress.bestScores[level.id] ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#15803d] tabular-nums">
                      საუკეთესო: {progress.bestScores[level.id]}
                    </span>
                  </>
                ) : null}
              </div>
              <h2 className="mt-1 text-xl font-extrabold text-[#14532d] sm:text-2xl">
                {level.thesis}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <div
                className={`rounded-xl border-2 px-4 py-2 text-center ${
                  hud.timeLeft <= 5 && roundState === 'PLAYING'
                    ? 'border-[#dc2626] bg-[#fef2f2] text-[#b91c1c]'
                    : 'border-[#fed7aa] bg-[#fff7ed] text-[#9a3412]'
                }`}
              >
                <p className="text-xs font-bold">დრო</p>
                <p className="text-xl font-extrabold tabular-nums">
                  {Math.ceil(hud.timeLeft)} წმ
                </p>
              </div>
              <div className="rounded-xl border-2 border-[#bbf7d0] bg-[#ecfdf5] px-4 py-2 text-center text-[#14532d]">
                <p className="text-xs font-bold">ქულა</p>
                <p className="text-xl font-extrabold tabular-nums">{hud.score}</p>
              </div>
            </div>
          </div>

          {/* Stage Wrapper */}
          <div className="relative">
            {selectedLevel <= 6 ? (
              <CanvasGameEngine
                levelId={selectedLevel}
                durationSec={level.durationSec}
                runKey={runKey}
                playing={roundState === 'PLAYING'}
                inputRef={inputRef}
                onHudUpdate={handleCanvasHud}
                onWin={handleWin}
                onLose={handleLose}
              />
            ) : (
              <Level7BudgetGame
                durationSec={level.durationSec}
                runKey={runKey}
                playing={roundState === 'PLAYING'}
                inputRef={inputRef}
                onHudUpdate={handleLevel7Hud}
                onWin={handleWin}
                onLose={handleLose}
              />
            )}

            {/* READY Overlay */}
            {roundState === 'READY' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[#113624]/65 p-4 backdrop-blur-[2px]">
                <div className="card-2d fade-slide-in flex max-w-lg flex-col items-center rounded-3xl bg-white p-6 text-center sm:p-7">
                  <img
                    src={sprite.dataUrl || ASSETS.character}
                    alt="ლანჩიკოს გმირი"
                    referrerPolicy="no-referrer"
                    className="mb-3 h-24 w-auto object-contain sm:h-28"
                  />
                  <p className="text-sm font-bold text-[#ea580c]">
                    დონე {level.id} · {level.durationSec} წამი
                  </p>
                  <h3 className="mt-1 text-xl font-extrabold text-[#14532d] sm:text-2xl">
                    {level.goalLabel}
                  </h3>
                  <p className="mt-2 text-sm text-[#436153]">{level.controlsHint}</p>
                  <button
                    type="button"
                    onClick={startLevel}
                    className="btn-2d-orange mt-5 flex items-center gap-2 rounded-xl px-8 py-3.5 text-base font-extrabold whitespace-nowrap"
                  >
                    <Play className="h-5 w-5" />
                    <span>დაწყება</span>
                  </button>
                </div>
              </div>
            )}

            {/* WIN Overlay */}
            {roundState === 'WIN' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[#113624]/70 p-4 backdrop-blur-[2px]">
                <div className="card-2d fade-slide-in flex max-w-lg flex-col items-center rounded-3xl bg-white p-6 text-center sm:p-7">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ecfdf5] text-[#15803d]">
                    <Sparkles className="h-8 w-8" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-[#14532d]">გამარჯვება!</h3>
                  <p className="mt-2 text-base font-bold text-[#162920]">{level.thesis}</p>
                  <p className="mt-3 text-sm font-extrabold tabular-nums text-[#ea580c]">
                    მოპოვებული ქულა: {lastRoundScore}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={startLevel}
                      className="btn-2d-white flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold whitespace-nowrap"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>თავიდან</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchToLevel(Math.min(7, selectedLevel + 1))}
                      className="btn-2d-green flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold whitespace-nowrap"
                    >
                      <span>შემდეგი დონე</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* LOSE Overlay */}
            {roundState === 'LOSE' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[#450a0a]/60 p-4 backdrop-blur-[2px]">
                <div className="card-2d fade-slide-in flex max-w-lg flex-col items-center rounded-3xl bg-white p-6 text-center sm:p-7">
                  <h3 className="text-2xl font-extrabold text-[#b91c1c]">დრო ამოიწურა</h3>
                  <p className="mt-2 text-base font-bold text-[#162920]">{level.thesis}</p>
                  <p className="mt-3 text-sm font-bold tabular-nums text-[#436153]">
                    ქულა: {lastRoundScore}
                  </p>
                  <button
                    type="button"
                    onClick={startLevel}
                    className="btn-2d-orange mt-5 flex items-center gap-2 rounded-xl px-7 py-3.5 text-base font-extrabold whitespace-nowrap"
                  >
                    <RotateCcw className="h-5 w-5" />
                    <span>ხელახლა ცდა</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Controls Bar: Touch D-Pad + Retry */}
          <div className="mt-5 flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-3 text-sm text-[#436153]">
              <span className="font-semibold">
                {hud.statusText || level.controlsHint}
              </span>
            </div>

            <div className="flex items-center gap-4">
              {/* Touch / Click Arrow Controls */}
              <div className="flex items-center gap-2" aria-label="სენსორული ისრები">
                <button
                  type="button"
                  {...bindDirButton('left')}
                  aria-label="მარცხნივ"
                  className="btn-2d-white flex h-12 w-12 items-center justify-center rounded-xl active:bg-[#fff7ed]"
                >
                  <ArrowLeft className="h-6 w-6 text-[#14532d]" />
                </button>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    {...bindDirButton('up')}
                    aria-label="ზემოთ"
                    className="btn-2d-white flex h-12 w-12 items-center justify-center rounded-xl active:bg-[#fff7ed]"
                  >
                    <ArrowUp className="h-6 w-6 text-[#14532d]" />
                  </button>
                  <button
                    type="button"
                    {...bindDirButton('down')}
                    aria-label="ქვემოთ"
                    className="btn-2d-white flex h-12 w-12 items-center justify-center rounded-xl active:bg-[#fff7ed]"
                  >
                    <ArrowDown className="h-6 w-6 text-[#14532d]" />
                  </button>
                </div>
                <button
                  type="button"
                  {...bindDirButton('right')}
                  aria-label="მარჯვნივ"
                  className="btn-2d-white flex h-12 w-12 items-center justify-center rounded-xl active:bg-[#fff7ed]"
                >
                  <ArrowRight className="h-6 w-6 text-[#14532d]" />
                </button>
              </div>

              <button
                type="button"
                onClick={startLevel}
                className="btn-2d-white flex h-12 items-center gap-2 rounded-xl px-4 text-sm font-bold whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>თავიდან</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
