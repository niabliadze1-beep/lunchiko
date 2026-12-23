import { MutableRefObject, useEffect, useRef } from 'react';
import { ASSETS } from '../data/content';
import { sfxBump, sfxCollect, sfxStep } from '../utils/audio';
import { loadHeroSprite } from '../utils/heroSprite';

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  action: boolean;
}

export interface HudSnapshot {
  timeLeft: number;
  score: number;
  statusText: string;
}

interface CanvasGameEngineProps {
  levelId: number;
  durationSec: number;
  runKey: number;
  playing: boolean;
  inputRef: MutableRefObject<InputState>;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onWin: (finalScore: number, timeLeft: number) => void;
  onLose: (finalScore: number) => void;
}

const LOGICAL_W = 900;
const LOGICAL_H = 440;

interface RectObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  vx?: number;
  minY?: number;
  maxY?: number;
  label?: string;
  color: string;
  accent: string;
  kind: 'queue' | 'clock' | 'barrier' | 'fee' | 'bench' | 'expense';
  unlocked?: boolean;
  reqStep?: number;
}

interface PickupItem {
  id: number;
  x: number;
  y: number;
  r: number;
  vx?: number;
  vy?: number;
  label: string;
  value: number;
  kind: 'bonus' | 'clue' | 'pass' | 'boost' | 'chat' | 'qr' | 'income' | 'expense';
  collected: boolean;
  step?: number;
  color: string;
  textColor: string;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function circleHitsRect(cx: number, cy: number, cr: number, rect: RectObstacle): boolean {
  const nx = clamp(cx, rect.x, rect.x + rect.w);
  const ny = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < cr * cr;
}

export function CanvasGameEngine({
  levelId,
  durationSec,
  runKey,
  playing,
  inputRef,
  onHudUpdate,
  onWin,
  onLose,
}: CanvasGameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgRef = useRef<HTMLImageElement | null>(null);
  const heroSpriteRef = useRef<HTMLCanvasElement | null>(null);

  const callbacksRef = useRef({ onHudUpdate, onWin, onLose });
  callbacksRef.current = { onHudUpdate, onWin, onLose };

  useEffect(() => {
    const bg = new Image();
    bg.crossOrigin = 'anonymous';
    bg.onload = () => {
      bgRef.current = bg;
    };
    bg.src = ASSETS.background;

    loadHeroSprite().then((res) => {
      heroSpriteRef.current = res.canvas;
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Initialize level world state
    const hero = {
      x: 84,
      y: LOGICAL_H / 2,
      vx: 0,
      vy: 0,
      r: 22,
      facing: 1,
      bumpTimer: 0,
      boostTimer: 0,
      slowTimer: 0,
    };

    let timeLeft = durationSec;
    let score = 0;
    let ended = false;
    let stepProgress = 0; // Level 3
    let cluesCollected = 0; // Level 2
    let studentsCollected = 0; // Level 5
    let income = 0; // Level 6
    let cost = 40; // Level 6 starting baseline so active collection beats costs
    let raceDistance = 0; // Level 4
    let rival1Dist = 0;
    let rival2Dist = 0;
    let spawnTimer = 0;
    let nextId = 100;
    let bobPhase = 0;
    let lastHudPush = 0;
    let statusText = '';

    const obstacles: RectObstacle[] = [];
    const pickups: PickupItem[] = [];
    const floats: FloatingText[] = [];
    const particles: Particle[] = [];

    const addBurst = (x: number, y: number, color: string, count = 10) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 70 + Math.random() * 140;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 4 + Math.random() * 4,
          color,
          life: 0.45 + Math.random() * 0.25,
        });
      }
    };

    const addFloat = (x: number, y: number, text: string, color: string) => {
      floats.push({ x, y, text, color, life: 0.95 });
    };

    const setupLevel = () => {
      obstacles.length = 0;
      pickups.length = 0;
      floats.length = 0;
      particles.length = 0;

      if (levelId === 1) {
        // Long queue walls with shifting openings toward the café counter
        hero.x = 76;
        hero.y = LOGICAL_H / 2;
        const cols = [240, 415, 595];
        cols.forEach((cx, ci) => {
          const dir = ci % 2 === 0 ? 1 : -1;
          const speed = 78 + ci * 16;
          obstacles.push({
            x: cx,
            y: ci === 1 ? 120 : 28,
            w: 44,
            h: 165,
            vy: dir * speed,
            minY: 16,
            maxY: LOGICAL_H - 181,
            label: 'რიგი',
            color: '#475569',
            accent: '#cbd5e1',
            kind: 'queue',
          });
          obstacles.push({
            x: cx,
            y: ci === 1 ? 355 : 275,
            w: 44,
            h: 135,
            vy: -dir * (speed * 0.92),
            minY: 18,
            maxY: LOGICAL_H - 153,
            label: 'რიგი',
            color: '#334155',
            accent: '#94a3b8',
            kind: 'queue',
          });
        });

        pickups.push(
          { id: 1, x: 332, y: 120, r: 20, label: 'ლანჩი', value: 25, kind: 'bonus', collected: false, color: '#f97316', textColor: '#fff' },
          { id: 2, x: 505, y: 315, r: 20, label: 'სალათი', value: 25, kind: 'bonus', collected: false, color: '#16a34a', textColor: '#fff' },
          { id: 3, x: 695, y: 150, r: 20, label: '5 წთ', value: 30, kind: 'bonus', collected: false, color: '#f97316', textColor: '#fff' }
        );
        statusText = 'მიაღწიე კაფეს დახლს';
      } else if (levelId === 2) {
        // Collect 5 campus clues while avoiding moving clock obstacles
        hero.x = 90;
        hero.y = 220;
        const clueData = [
          { x: 250, y: 90, label: 'რიგი' },
          { x: 465, y: 78, label: 'ფასი' },
          { x: 740, y: 120, label: 'დრო' },
          { x: 695, y: 350, label: 'მენიუ' },
          { x: 340, y: 355, label: 'შეკვეთა' },
        ];
        clueData.forEach((c, idx) => {
          pickups.push({
            id: idx + 1,
            x: c.x,
            y: c.y,
            r: 26,
            label: c.label,
            value: 30,
            kind: 'clue',
            collected: false,
            color: '#16a34a',
            textColor: '#ffffff',
          });
        });

        obstacles.push(
          { x: 300, y: 160, w: 54, h: 54, vy: 118, minY: 28, maxY: LOGICAL_H - 82, label: 'ლოდინი', color: '#dc2626', accent: '#fecaca', kind: 'clock' },
          { x: 540, y: 270, w: 54, h: 54, vy: -135, minY: 28, maxY: LOGICAL_H - 82, label: 'ლოდინი', color: '#ea580c', accent: '#fed7aa', kind: 'clock' }
        );
        statusText = 'მინიშნებები: 0 / 5';
      } else if (levelId === 3) {
        // Pre-order 3-step run: unlock Menu -> Pre-Order -> Fast Pickup barriers
        hero.x = 76;
        hero.y = 220;
        const barriers = [
          { x: 275, label: 'მენიუ', step: 1 },
          { x: 485, label: 'შეკვეთა', step: 2 },
          { x: 695, label: 'ურიგოდ', step: 3 },
        ];
        barriers.forEach((b) => {
          obstacles.push({
            x: b.x,
            y: 12,
            w: 36,
            h: LOGICAL_H - 24,
            vy: 0,
            label: b.label,
            color: '#dc2626',
            accent: '#fecaca',
            kind: 'barrier',
            unlocked: false,
            reqStep: b.step,
          });
        });
        pickups.push(
          { id: 1, x: 185, y: 110, r: 28, label: '1. მენიუ', value: 40, kind: 'pass', step: 1, collected: false, color: '#f97316', textColor: '#fff' },
          { id: 2, x: 390, y: 335, r: 28, label: '2. შეკვეთა', value: 40, kind: 'pass', step: 2, collected: false, color: '#16a34a', textColor: '#fff' },
          { id: 3, x: 600, y: 120, r: 28, label: '3. ურიგოდ', value: 40, kind: 'pass', step: 3, collected: false, color: '#f97316', textColor: '#fff' }
        );
        statusText = 'ნაბიჯი 1/3: აირჩიე მენიუ';
      } else if (levelId === 4) {
        // Side-scrolling race vs 2 competitors
        hero.x = 190;
        hero.y = LOGICAL_H / 2;
        raceDistance = 0;
        rival1Dist = 0;
        rival2Dist = 0;
        statusText = 'დისტანცია: 0%';
      } else if (levelId === 5) {
        // Collect 100 students via Group Chats & QR codes
        hero.x = LOGICAL_W / 2;
        hero.y = LOGICAL_H / 2;
        studentsCollected = 0;
        obstacles.push(
          { x: 205, y: 120, w: 66, h: 36, vy: 0, label: 'მაგიდა', color: '#78350f', accent: '#fde68a', kind: 'bench' },
          { x: 625, y: 285, w: 66, h: 36, vy: 0, label: 'მაგიდა', color: '#78350f', accent: '#fde68a', kind: 'bench' }
        );
        const spawnStudentBatch = () => {
          const isQr = Math.random() > 0.48;
          const margin = 65;
          const px = margin + Math.random() * (LOGICAL_W - margin * 2);
          const py = 58 + Math.random() * (LOGICAL_H - 116);
          pickups.push({
            id: nextId++,
            x: px,
            y: py,
            r: isQr ? 26 : 24,
            label: isQr ? 'QR +20' : 'ჩატი +10',
            value: isQr ? 20 : 10,
            kind: isQr ? 'qr' : 'chat',
            collected: false,
            color: isQr ? '#16a34a' : '#f97316',
            textColor: '#fff',
          });
        };
        for (let i = 0; i < 6; i++) spawnStudentBatch();
        statusText = 'სტუდენტები: 0 / 100';
      } else if (levelId === 6) {
        // Catch 10% commissions and dodge costs
        hero.x = LOGICAL_W / 2;
        hero.y = LOGICAL_H - 72;
        income = 0;
        cost = 40;
        statusText = 'შემოსავალი: 0₾ · ხარჯი: 40₾';
      }
    };

    setupLevel();
    callbacksRef.current.onHudUpdate({ timeLeft, score, statusText });

    let rafId = 0;
    let lastTs = performance.now();

    const finishWin = () => {
      if (ended) return;
      ended = true;
      const bonus = Math.round(timeLeft * 5);
      const final = score + bonus;
      score = final;
      callbacksRef.current.onHudUpdate({ timeLeft: Math.max(0, timeLeft), score: final, statusText });
      callbacksRef.current.onWin(final, Math.max(0, timeLeft));
    };

    const finishLose = () => {
      if (ended) return;
      ended = true;
      callbacksRef.current.onHudUpdate({ timeLeft: 0, score, statusText });
      callbacksRef.current.onLose(score);
    };

    const update = (dt: number) => {
      bobPhase += dt * 7;
      if (!playing || ended) return;

      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        if (levelId === 6) {
          if (income > cost && income >= 60) {
            finishWin();
          } else {
            finishLose();
          }
          return;
        }
        finishLose();
        return;
      }

      if (hero.bumpTimer > 0) hero.bumpTimer -= dt;
      if (hero.boostTimer > 0) hero.boostTimer -= dt;
      if (hero.slowTimer > 0) hero.slowTimer -= dt;

      const inp = inputRef.current;
      let dx = 0;
      let dy = 0;
      if (inp.left) dx -= 1;
      if (inp.right) dx += 1;
      if (inp.up) dy -= 1;
      if (inp.down) dy += 1;
      if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
      }
      if (dx > 0) hero.facing = 1;
      if (dx < 0) hero.facing = -1;

      const baseSpeed = levelId === 6 ? 330 : 275;
      const speed = baseSpeed * (hero.boostTimer > 0 ? 1.35 : 1) * (hero.slowTimer > 0 ? 0.65 : 1);

      if (levelId === 4) {
        // Race lane mechanics
        hero.y = clamp(hero.y + dy * 290 * dt, 66, LOGICAL_H - 66);
        hero.x = clamp(hero.x + dx * 150 * dt, 110, 320);

        const raceGoal = 1000;
        const playerSpeed =
          (inp.right ? 98 : 74) * (hero.boostTimer > 0 ? 1.48 : 1) * (hero.slowTimer > 0 ? 0.6 : 1);
        raceDistance = Math.min(raceGoal, raceDistance + playerSpeed * dt);
        rival1Dist = Math.min(raceGoal, rival1Dist + 76 * dt);
        rival2Dist = Math.min(raceGoal, rival2Dist + 68 * dt);

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnTimer = 0.68;
          const lanes = [105, 220, 335];
          const ly = lanes[Math.floor(Math.random() * lanes.length)];
          const isGood = Math.random() > 0.38;
          const goodLabels = ['ურიგოდ', '0₾ მიტანა', 'ახლო კაფე', 'იაფი ფასი'];
          const badLabels = ['+მიტანა', 'შორი კაფე', 'რიგი'];
          pickups.push({
            id: nextId++,
            x: LOGICAL_W + 70,
            y: ly,
            r: 28,
            vx: -290,
            label: isGood
              ? goodLabels[Math.floor(Math.random() * goodLabels.length)]
              : badLabels[Math.floor(Math.random() * badLabels.length)],
            value: isGood ? 30 : -15,
            kind: isGood ? 'boost' : 'expense',
            collected: false,
            color: isGood ? '#16a34a' : '#dc2626',
            textColor: '#fff',
          });
        }

        for (const p of pickups) {
          if (p.collected) continue;
          p.x += (p.vx || -260) * dt;
          const dist = Math.hypot(hero.x - p.x, hero.y - p.y);
          if (dist < hero.r + p.r + 6) {
            p.collected = true;
            if (p.kind === 'boost') {
              hero.boostTimer = 1.6;
              score += 30;
              sfxCollect();
              addBurst(p.x, p.y, '#16a34a', 10);
              addFloat(hero.x, hero.y - 34, `${p.label} +30`, '#15803d');
            } else {
              hero.slowTimer = 1.4;
              score = Math.max(0, score - 10);
              sfxBump();
              addBurst(p.x, p.y, '#dc2626', 8);
              addFloat(hero.x, hero.y - 34, p.label, '#dc2626');
            }
          }
        }
        // Clean offscreen pickups
        for (let i = pickups.length - 1; i >= 0; i--) {
          if (pickups[i].collected || pickups[i].x < -90) pickups.splice(i, 1);
        }

        const pct = Math.round((raceDistance / raceGoal) * 100);
        statusText = `დისტანცია: ${pct}%`;
        if (raceDistance >= raceGoal) {
          if (raceDistance >= rival1Dist && raceDistance >= rival2Dist) {
            score += 80;
            finishWin();
          } else {
            finishLose();
          }
          return;
        }
        if (rival1Dist >= raceGoal && raceDistance < raceGoal) {
          finishLose();
          return;
        }
      } else if (levelId === 6) {
        // Falling 10% commission coins vs costs
        hero.x = clamp(hero.x + dx * speed * dt, 44, LOGICAL_W - 44);
        hero.y = clamp(hero.y + dy * speed * 0.65 * dt, 180, LOGICAL_H - 46);

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnTimer = 0.56;
          const isIncome = Math.random() > 0.36;
          pickups.push({
            id: nextId++,
            x: 68 + Math.random() * (LOGICAL_W - 136),
            y: -28,
            r: isIncome ? 27 : 25,
            vy: isIncome ? 145 + Math.random() * 55 : 155 + Math.random() * 55,
            label: isIncome ? '+10% · 30₾' : 'ხარჯი 20₾',
            value: isIncome ? 30 : 20,
            kind: isIncome ? 'income' : 'expense',
            collected: false,
            color: isIncome ? '#16a34a' : '#dc2626',
            textColor: '#fff',
          });
        }

        for (const p of pickups) {
          if (p.collected) continue;
          p.y += (p.vy || 150) * dt;
          if (Math.hypot(hero.x - p.x, hero.y - p.y) < hero.r + p.r + 8) {
            p.collected = true;
            if (p.kind === 'income') {
              income += p.value;
              score += 30;
              sfxCollect();
              addBurst(p.x, p.y, '#f97316', 10);
              addFloat(hero.x, hero.y - 36, '+30₾ (10%)', '#15803d');
            } else {
              cost += p.value;
              sfxBump();
              addBurst(p.x, p.y, '#dc2626', 8);
              addFloat(hero.x, hero.y - 36, 'ხარჯი +20₾', '#dc2626');
            }
          }
        }
        for (let i = pickups.length - 1; i >= 0; i--) {
          if (pickups[i].collected || pickups[i].y > LOGICAL_H + 50) pickups.splice(i, 1);
        }
        statusText = `შემოსავალი: ${income}₾ · ხარჯი: ${cost}₾`;
      } else {
        // Free 2D courtyard movement (Levels 1, 2, 3, 5)
        const prevX = hero.x;
        const prevY = hero.y;
        hero.x = clamp(hero.x + dx * speed * dt, 34, LOGICAL_W - 34);
        hero.y = clamp(hero.y + dy * speed * dt, 38, LOGICAL_H - 36);

        // Move dynamic obstacles
        for (const ob of obstacles) {
          if (ob.vy !== 0) {
            ob.y += ob.vy * dt;
            if (ob.minY !== undefined && ob.y < ob.minY) {
              ob.y = ob.minY;
              ob.vy = Math.abs(ob.vy);
            }
            if (ob.maxY !== undefined && ob.y > ob.maxY) {
              ob.y = ob.maxY;
              ob.vy = -Math.abs(ob.vy);
            }
          }
        }

        // Collisions with obstacles
        for (const ob of obstacles) {
          if (ob.kind === 'barrier' && ob.unlocked) continue;
          if (circleHitsRect(hero.x, hero.y, hero.r, ob)) {
            if (ob.kind === 'bench' || ob.kind === 'barrier') {
              hero.x = prevX;
              hero.y = prevY;
              if (ob.kind === 'barrier' && hero.bumpTimer <= 0) {
                hero.bumpTimer = 0.5;
                sfxBump();
                addFloat(hero.x, hero.y - 36, `აიღე „${ob.label}“`, '#ea580c');
              }
            } else {
              // Queue or Clock bump pushes back slightly
              hero.x = clamp(prevX - 24, 34, LOGICAL_W - 34);
              hero.y = prevY;
              if (hero.bumpTimer <= 0) {
                hero.bumpTimer = 0.55;
                timeLeft = Math.max(0.5, timeLeft - 0.8);
                sfxBump();
                addBurst(hero.x + 16, hero.y, '#ef4444', 8);
                addFloat(hero.x, hero.y - 36, '-0.8 წმ', '#dc2626');
              }
            }
          }
        }

        // Pickups
        for (const p of pickups) {
          if (p.collected) continue;
          if (Math.hypot(hero.x - p.x, hero.y - p.y) < hero.r + p.r + 6) {
            if (levelId === 3 && p.kind === 'pass') {
              if ((p.step || 1) === stepProgress + 1) {
                p.collected = true;
                stepProgress = p.step || stepProgress + 1;
                score += p.value;
                sfxStep();
                addBurst(p.x, p.y, '#16a34a', 12);
                addFloat(p.x, p.y - 26, `${p.label} +${p.value}`, '#15803d');
                for (const ob of obstacles) {
                  if (ob.kind === 'barrier' && ob.reqStep === stepProgress) {
                    ob.unlocked = true;
                    ob.color = '#16a34a';
                  }
                }
                if (stepProgress === 1) statusText = 'ნაბიჯი 2/3: წინასწარი შეკვეთა';
                if (stepProgress === 2) statusText = 'ნაბიჯი 3/3: ურიგოდ აღება';
                if (stepProgress === 3) statusText = 'მიაღწიე კაფეს დახლს!';
              } else if (hero.bumpTimer <= 0) {
                hero.bumpTimer = 0.45;
                addFloat(p.x, p.y - 26, `ჯერ ნაბიჯი ${stepProgress + 1}`, '#ea580c');
              }
              continue;
            }

            p.collected = true;
            score += p.value;
            sfxCollect();
            addBurst(p.x, p.y, p.color, 10);

            if (levelId === 2 && p.kind === 'clue') {
              cluesCollected += 1;
              statusText = `მინიშნებები: ${cluesCollected} / 5`;
              addFloat(p.x, p.y - 24, `${p.label} +30`, '#15803d');
              if (cluesCollected >= 5) {
                finishWin();
                return;
              }
            } else if (levelId === 5) {
              studentsCollected = Math.min(100, studentsCollected + p.value);
              statusText = `სტუდენტები: ${studentsCollected} / 100`;
              addFloat(p.x, p.y - 24, `+${p.value} სტუდენტი`, '#15803d');
              if (studentsCollected >= 100) {
                finishWin();
                return;
              }
            } else {
              addFloat(p.x, p.y - 24, `+${p.value}`, '#ea580c');
            }
          }
        }

        // Level 5 continuous spawning
        if (levelId === 5) {
          spawnTimer -= dt;
          const activeCount = pickups.filter((p) => !p.collected).length;
          if (spawnTimer <= 0 || activeCount < 3) {
            spawnTimer = 0.9;
            const isQr = Math.random() > 0.45;
            pickups.push({
              id: nextId++,
              x: 68 + Math.random() * (LOGICAL_W - 136),
              y: 58 + Math.random() * (LOGICAL_H - 116),
              r: isQr ? 26 : 24,
              label: isQr ? 'QR +20' : 'ჩატი +10',
              value: isQr ? 20 : 10,
              kind: isQr ? 'qr' : 'chat',
              collected: false,
              color: isQr ? '#16a34a' : '#f97316',
              textColor: '#fff',
            });
          }
        }

        // Goal check for Levels 1 & 3
        if ((levelId === 1 || levelId === 3) && hero.x > LOGICAL_W - 102) {
          if (levelId === 1 || stepProgress >= 3) {
            score += 50;
            finishWin();
            return;
          }
        }
      }

      // Particles & floating texts
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.92;
        pt.vy *= 0.92;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      for (let i = floats.length - 1; i >= 0; i--) {
        const fl = floats[i];
        fl.y -= 42 * dt;
        fl.life -= dt;
        if (fl.life <= 0) floats.splice(i, 1);
      }

      const now = performance.now();
      if (now - lastHudPush > 80) {
        lastHudPush = now;
        callbacksRef.current.onHudUpdate({ timeLeft, score, statusText });
      }
    };

    const draw = () => {
      // Background campus courtyard
      if (bgRef.current) {
        const bg = bgRef.current;
        const imgRatio = bg.width / Math.max(bg.height, 1);
        const canvasRatio = LOGICAL_W / LOGICAL_H;
        let dw = LOGICAL_W;
        let dh = LOGICAL_H;
        let ox = 0;
        let oy = 0;
        if (imgRatio > canvasRatio) {
          dw = LOGICAL_H * imgRatio;
          ox = (LOGICAL_W - dw) / 2;
        } else {
          dh = LOGICAL_W / imgRatio;
          oy = (LOGICAL_H - dh) / 2;
        }
        ctx.drawImage(bg, ox, oy, dw, dh);
      } else {
        ctx.fillStyle = '#e6f2de';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // Subtle light playable overlay for crisp contrast
      ctx.fillStyle = 'rgba(247, 250, 244, 0.42)';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Decorative courtyard playframe border
      ctx.strokeStyle = 'rgba(20, 83, 45, 0.25)';
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, LOGICAL_W - 12, LOGICAL_H - 12);

      // Level-specific floor zones
      if (levelId === 1 || levelId === 3) {
        // Right finish zone: Café pickup
        drawRoundedRect(ctx, LOGICAL_W - 108, 22, 92, LOGICAL_H - 44, 18);
        ctx.fillStyle = 'rgba(22, 163, 74, 0.88)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 15px "Noto Sans Georgian", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('ლანჩის', LOGICAL_W - 62, LOGICAL_H / 2 - 12);
        ctx.fillText('აღება', LOGICAL_W - 62, LOGICAL_H / 2 + 12);
      }

      if (levelId === 4) {
        // 3 Race lanes + top progress track
        [105, 220, 335].forEach((ly) => {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
          drawRoundedRect(ctx, 20, ly - 38, LOGICAL_W - 40, 76, 14);
          ctx.fill();
        });

        // Race progress bar along top
        drawRoundedRect(ctx, 30, 14, LOGICAL_W - 60, 34, 12);
        ctx.fillStyle = 'rgba(20, 83, 45, 0.86)';
        ctx.fill();

        const barX = 48;
        const barW = LOGICAL_W - 110;
        const drawRacer = (dist: number, color: string, label: string, yOff: number) => {
          const px = barX + (dist / 1000) * barW;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px, 31 + yOff, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = '700 11px "Noto Sans Georgian", sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(label, px + 10, 31 + yOff);
        };
        drawRacer(rival2Dist, '#94a3b8', 'კ2', 7);
        drawRacer(rival1Dist, '#f87171', 'კ1', -7);
        drawRacer(raceDistance, '#f97316', 'შენ', 0);

        // Finish flag at right of top bar
        ctx.fillStyle = '#86efac';
        ctx.fillRect(barX + barW, 18, 4, 26);

        // Visual rival runners in world
        const rival1X = clamp(190 + (rival1Dist - raceDistance) * 0.8, 40, LOGICAL_W - 80);
        const rival2X = clamp(190 + (rival2Dist - raceDistance) * 0.8, 40, LOGICAL_W - 80);
        const drawRivalCard = (rx: number, ry: number, title: string, color: string) => {
          drawRoundedRect(ctx, rx - 34, ry - 20, 68, 40, 10);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.font = '700 11px "Noto Sans Georgian", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(title, rx, ry);
        };
        drawRivalCard(rival1X, 105, 'კონკ. 1', '#dc2626');
        drawRivalCard(rival2X, 335, 'კონკ. 2', '#475569');
      }

      if (levelId === 5) {
        // Student progress meter bar
        drawRoundedRect(ctx, 22, 14, 290, 32, 10);
        ctx.fillStyle = 'rgba(20, 83, 45, 0.88)';
        ctx.fill();
        drawRoundedRect(ctx, 28, 20, Math.max(8, (studentsCollected / 100) * 278), 20, 7);
        ctx.fillStyle = '#f97316';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 13px "Noto Sans Georgian", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${studentsCollected} / 100 სტუდენტი`, 167, 30);
      }

      if (levelId === 6) {
        // Live Income vs Cost meter
        drawRoundedRect(ctx, 22, 14, 330, 36, 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.fill();
        ctx.strokeStyle = income > cost ? '#16a34a' : '#dc2626';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.font = '800 14px "Noto Sans Georgian", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#15803d';
        ctx.fillText(`შემოსავალი: ${income}₾`, 38, 32);
        ctx.fillStyle = '#dc2626';
        ctx.fillText(`ხარჯი: ${cost}₾`, 212, 32);
      }

      // Draw Obstacles
      for (const ob of obstacles) {
        if (ob.kind === 'barrier' && ob.unlocked) {
          ctx.save();
          ctx.globalAlpha = 0.25;
          drawRoundedRect(ctx, ob.x, ob.y, ob.w, ob.h, 12);
          ctx.fillStyle = '#16a34a';
          ctx.fill();
          ctx.restore();
          continue;
        }

        drawRoundedRect(ctx, ob.x, ob.y, ob.w, ob.h, 12);
        ctx.fillStyle = ob.color;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = ob.accent;
        ctx.stroke();

        if (ob.label) {
          ctx.save();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 12px "Noto Sans Georgian", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          if (ob.h > ob.w * 2) {
            ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2);
            ctx.rotate(-Math.PI / 2);
            ctx.fillText(ob.label, 0, 0);
          } else {
            ctx.fillText(ob.label, ob.x + ob.w / 2, ob.y + ob.h / 2);
          }
          ctx.restore();
        }
      }

      // Draw Pickups
      const pulse = Math.sin(bobPhase * 0.9) * 3;
      for (const p of pickups) {
        if (p.collected) continue;
        ctx.save();
        ctx.translate(p.x, p.y + (levelId === 6 ? 0 : pulse * 0.7));

        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        ctx.beginPath();
        ctx.ellipse(0, p.r + 5, p.r * 0.72, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        const boxW = Math.max(p.r * 2.15, p.label.length * 7.8 + 18);
        const boxH = p.r * 1.45;
        drawRoundedRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 14);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.fillStyle = p.textColor;
        ctx.font = '800 13px "Noto Sans Georgian", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.label, 0, 1);
        ctx.restore();
      }

      // Draw Hero (Uploaded Character Cutout)
      const isMoving = Math.abs(inputRef.current.left ? -1 : inputRef.current.right ? 1 : 0) +
        Math.abs(inputRef.current.up ? -1 : inputRef.current.down ? 1 : 0) > 0;
      const bounceY = playing && isMoving ? Math.abs(Math.sin(bobPhase * 2)) * -7 : Math.sin(bobPhase * 0.5) * -2;

      ctx.save();
      ctx.translate(hero.x, hero.y);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(20, 83, 45, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 30, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Speed boost halo
      if (hero.boostTimer > 0) {
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();
      } else if (hero.bumpTimer > 0) {
        ctx.globalAlpha = 0.68;
      }

      ctx.scale(hero.facing, 1);
      const sprite = heroSpriteRef.current;
      if (sprite && sprite.width > 4) {
        const targetH = 82;
        const targetW = (sprite.width / sprite.height) * targetH;
        ctx.drawImage(sprite, -targetW / 2, -targetH + 34 + bounceY, targetW, targetH);
      } else {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(0, bounceY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.restore();

      // Particles
      for (const pt of particles) {
        ctx.save();
        ctx.globalAlpha = clamp(pt.life * 2, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating callout texts
      for (const fl of floats) {
        ctx.save();
        ctx.globalAlpha = clamp(fl.life * 1.4, 0, 1);
        ctx.font = '800 15px "Noto Sans Georgian", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }
    };

    const loop = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      update(dt);
      draw();
      if (!ended) {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [levelId, durationSec, runKey, playing, inputRef]);

  return (
    <div className="game-canvas-wrap relative w-full overflow-hidden rounded-2xl border-2 border-[#c7dac2] bg-[#e6f2de] shadow-inner">
      <canvas
        ref={canvasRef}
        width={LOGICAL_W}
        height={LOGICAL_H}
        className="block h-auto w-full"
      />
    </div>
  );
}
