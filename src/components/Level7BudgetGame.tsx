import { MutableRefObject, useEffect, useState } from 'react';
import { Minus, Plus, CheckCircle2, RotateCcw } from 'lucide-react';
import { ASSETS, TARGET_BUDGET, TOTAL_GRANT } from '../data/content';
import { BudgetSplit } from '../types';
import { useHeroSprite } from '../utils/heroSprite';
import { sfxBump, sfxClick, sfxCollect } from '../utils/audio';
import { InputState } from './CanvasGameEngine';

interface Level7BudgetGameProps {
  durationSec: number;
  runKey: number;
  playing: boolean;
  inputRef: MutableRefObject<InputState>;
  onHudUpdate: (timeLeft: number, score: number, statusText: string) => void;
  onWin: (finalScore: number, timeLeft: number) => void;
  onLose: (finalScore: number) => void;
}

const BUCKETS: { key: keyof BudgetSplit; label: string; target: number; accent: string }[] = [
  { key: 'app', label: 'აპი', target: TARGET_BUDGET.app, accent: '#f97316' },
  { key: 'cafes', label: 'კაფეების ჩართვა', target: TARGET_BUDGET.cafes, accent: '#16a34a' },
  { key: 'marketing', label: 'მარკეტინგი', target: TARGET_BUDGET.marketing, accent: '#ea580c' },
];

export function Level7BudgetGame({
  durationSec,
  runKey,
  playing,
  inputRef,
  onHudUpdate,
  onWin,
  onLose,
}: Level7BudgetGameProps) {
  const [split, setSplit] = useState<BudgetSplit>({ app: 0, cafes: 0, marketing: 0 });
  const [activeBucket, setActiveBucket] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(durationSec);
  const [feedback, setFeedback] = useState<string>('');
  const [finished, setFinished] = useState<boolean>(false);
  const sprite = useHeroSprite();

  const allocated = split.app + split.cafes + split.marketing;
  const remaining = TOTAL_GRANT - allocated;
  const isExact =
    split.app === TARGET_BUDGET.app &&
    split.cafes === TARGET_BUDGET.cafes &&
    split.marketing === TARGET_BUDGET.marketing;

  useEffect(() => {
    setSplit({ app: 0, cafes: 0, marketing: 0 });
    setActiveBucket(0);
    setTimeLeft(durationSec);
    setFeedback('');
    setFinished(false);
  }, [runKey, durationSec]);

  // Timer tick (calls parent callbacks outside state updater)
  useEffect(() => {
    if (!playing || finished) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 0.1));
    }, 100);
    return () => window.clearInterval(id);
  }, [playing, finished]);

  useEffect(() => {
    if (!playing || finished) return;
    onHudUpdate(
      timeLeft,
      isExact ? 200 : Math.round((allocated / TOTAL_GRANT) * 100),
      `დარჩა: ${remaining} ₾`
    );
    if (timeLeft <= 0) {
      setFinished(true);
      onLose(Math.round((allocated / TOTAL_GRANT) * 100));
    }
  }, [timeLeft, playing, finished, allocated, remaining, isExact, onHudUpdate, onLose]);

  const adjustBucket = (key: keyof BudgetSplit, delta: number) => {
    if (!playing || finished) return;
    const nextVal = split[key] + delta;
    if (nextVal < 0) return;
    if (delta > 0 && allocated + delta > TOTAL_GRANT) {
      sfxBump();
      setFeedback('ჯამი არ უნდა აღემატებოდეს 3000 ლარს');
      return;
    }
    setFeedback('');
    sfxCollect();
    setSplit((prev) => {
      const currentTotal = prev.app + prev.cafes + prev.marketing;
      const targetVal = prev[key] + delta;
      if (targetVal < 0 || (delta > 0 && currentTotal + delta > TOTAL_GRANT)) return prev;
      return { ...prev, [key]: targetVal };
    });
  };

  // Keyboard/touch arrow navigation between the 3 buckets + adjust
  useEffect(() => {
    if (!playing || finished) return;
    let lastMove = 0;
    const id = window.setInterval(() => {
      const now = performance.now();
      if (now - lastMove < 200) return;
      const inp = inputRef.current;
      if (inp.left) {
        lastMove = now;
        sfxClick();
        setActiveBucket((b) => Math.max(0, b - 1));
      } else if (inp.right) {
        lastMove = now;
        sfxClick();
        setActiveBucket((b) => Math.min(2, b + 1));
      } else if (inp.up) {
        lastMove = now;
        const key = BUCKETS[activeBucket].key;
        adjustBucket(key, 200);
      } else if (inp.down) {
        lastMove = now;
        const key = BUCKETS[activeBucket].key;
        adjustBucket(key, -200);
      }
    }, 60);
    return () => window.clearInterval(id);
  });

  const handleConfirm = () => {
    if (!playing || finished) return;
    if (isExact) {
      setFinished(true);
      const score = 200 + Math.round(timeLeft * 8);
      onWin(score, timeLeft);
      return;
    }
    sfxBump();
    setFeedback(
      'სწორი გადანაწილება: აპი 1000 ₾, კაფეების ჩართვა 800 ₾, მარკეტინგი 1200 ₾'
    );
  };

  const handleResetSplit = () => {
    sfxClick();
    setSplit({ app: 0, cafes: 0, marketing: 0 });
    setFeedback('');
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-[#c7dac2] bg-[#f7faf4] p-4 sm:p-6">
      <img
        src={ASSETS.background}
        alt="კამპუსის ფონი"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
      />

      <div className="relative z-10 flex flex-col gap-5">
        {/* Remaining Grant Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#dce8d8] bg-white px-5 py-4">
          <div>
            <p className="text-xs font-bold text-[#436153]">გასანაწილებელი გრანტი</p>
            <p className="text-2xl font-extrabold tabular-nums text-[#14532d]">
              {allocated} / {TOTAL_GRANT} ₾
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold text-[#436153]">დარჩენილი</p>
            <p
              className={`text-2xl font-extrabold tabular-nums ${
                remaining === 0 ? 'text-[#15803d]' : 'text-[#ea580c]'
              }`}
            >
              {remaining} ₾
            </p>
          </div>
        </div>

        {/* 3 Interactive Budget Buckets with Hero Indicator */}
        <div className="grid gap-4 md:grid-cols-3">
          {BUCKETS.map((bucket, idx) => {
            const val = split[bucket.key];
            const isActive = activeBucket === idx;
            const matches = val === bucket.target;
            const pct = Math.min(100, (val / Math.max(bucket.target, 1)) * 100);

            return (
              <div
                key={bucket.key}
                onClick={() => setActiveBucket(idx)}
                className={`relative flex cursor-pointer flex-col justify-between rounded-2xl border-2 bg-white p-4 transition-all ${
                  isActive
                    ? 'border-[#f97316] shadow-[0_6px_0_rgba(249,115,22,0.18)]'
                    : matches
                    ? 'border-[#16a34a]'
                    : 'border-[#dce8d8]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-lg font-extrabold text-[#162920]">{bucket.label}</p>
                      <p className="text-xs font-bold text-[#436153]">
                        მიზანი: {bucket.target} ₾
                      </p>
                    </div>
                    {isActive && (
                      <img
                        src={sprite.dataUrl || ASSETS.character}
                        alt="გმირი"
                        referrerPolicy="no-referrer"
                        className="h-14 w-auto object-contain"
                      />
                    )}
                  </div>

                  <p className="mt-3 text-3xl font-extrabold tabular-nums text-[#14532d]">
                    {val} ₾
                  </p>

                  <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-[#e6efe2]">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: matches ? '#16a34a' : bucket.accent,
                      }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveBucket(idx);
                      adjustBucket(bucket.key, -200);
                    }}
                    disabled={val <= 0}
                    className="btn-2d-white flex h-11 flex-1 items-center justify-center gap-1 rounded-xl text-sm font-extrabold disabled:opacity-40"
                    aria-label={`${bucket.label} -200`}
                  >
                    <Minus className="h-4 w-4" />
                    <span>200</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveBucket(idx);
                      adjustBucket(bucket.key, 200);
                    }}
                    disabled={remaining < 200}
                    className="btn-2d-green flex h-11 flex-1 items-center justify-center gap-1 rounded-xl text-sm font-extrabold disabled:opacity-40"
                    aria-label={`${bucket.label} +200`}
                  >
                    <Plus className="h-4 w-4" />
                    <span>200</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {feedback && (
          <p className="rounded-xl border border-[#fdba74] bg-[#fff7ed] px-4 py-2.5 text-sm font-bold text-[#9a3412]">
            {feedback}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetSplit}
            className="btn-2d-white flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
          >
            <RotateCcw className="h-4 w-4" />
            <span>განულება</span>
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            className={`flex items-center gap-2 rounded-xl px-7 py-3.5 text-base font-extrabold whitespace-nowrap ${
              isExact ? 'btn-2d-green' : 'btn-2d-orange'
            }`}
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>დადასტურება</span>
          </button>
        </div>
      </div>
    </div>
  );
}
