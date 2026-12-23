let sharedCtx: AudioContext | null = null;
let isMuted = false;

function getCtx(): AudioContext | null {
  if (isMuted || typeof window === 'undefined') return null;
  try {
    if (!sharedCtx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function setAudioMuted(muted: boolean): void {
  isMuted = muted;
}

export function getAudioMuted(): boolean {
  return isMuted;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function sfxCollect(): void {
  playTone(587.33, 0.09, 'triangle', 0.08, 0);
  playTone(880, 0.14, 'triangle', 0.08, 0.055);
}

export function sfxStep(): void {
  playTone(523.25, 0.08, 'sine', 0.06, 0);
  playTone(659.25, 0.12, 'sine', 0.06, 0.06);
}

export function sfxBump(): void {
  playTone(190, 0.14, 'sawtooth', 0.06, 0);
  playTone(140, 0.16, 'triangle', 0.06, 0.04);
}

export function sfxClick(): void {
  playTone(460, 0.05, 'sine', 0.045, 0);
}

export function sfxWin(): void {
  playTone(523.25, 0.14, 'triangle', 0.09, 0);
  playTone(659.25, 0.14, 'triangle', 0.09, 0.09);
  playTone(783.99, 0.16, 'triangle', 0.09, 0.18);
  playTone(1046.5, 0.34, 'triangle', 0.1, 0.27);
}

export function sfxLose(): void {
  playTone(349.23, 0.18, 'triangle', 0.08, 0);
  playTone(293.66, 0.18, 'triangle', 0.08, 0.14);
  playTone(220, 0.32, 'sine', 0.07, 0.28);
}
