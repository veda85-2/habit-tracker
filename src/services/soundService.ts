import type { AlarmSoundId } from '../types';

export const ALARM_SOUND_OPTIONS: { id: AlarmSoundId; label: string; description: string }[] = [
  { id: 'chime', label: 'Sage Chime', description: 'Warm two-note bell resonance' },
  { id: 'woodblock', label: 'Bamboo Tap', description: 'Soft rhythmic wooden pulse' },
  { id: 'harp', label: 'Morning Harp', description: 'Gentle ascending triad' },
  { id: 'silent', label: 'Visual Only', description: 'Quiet on-screen alert without audio' },
];

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType,
  peakGain: number
) {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.03);
}

/**
 * Synthesizes gentle in-app chimes via Web Audio API so zero external audio files are required.
 */
export function playAlarmSound(soundId: AlarmSoundId): void {
  if (soundId === 'silent') return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (soundId === 'chime') {
      playTone(ctx, 523.25, 0, 0.75, 'sine', 0.12); // C5
      playTone(ctx, 659.25, 0.18, 0.9, 'sine', 0.1); // E5
      return;
    }

    if (soundId === 'woodblock') {
      playTone(ctx, 440, 0, 0.16, 'triangle', 0.15);
      playTone(ctx, 554.37, 0.18, 0.2, 'triangle', 0.12);
      return;
    }

    if (soundId === 'harp') {
      playTone(ctx, 440, 0, 0.65, 'sine', 0.09); // A4
      playTone(ctx, 554.37, 0.14, 0.65, 'sine', 0.09); // C#5
      playTone(ctx, 659.25, 0.28, 0.85, 'sine', 0.09); // E5
      playTone(ctx, 880, 0.44, 1.0, 'sine', 0.07); // A5
    }
  } catch {
    // Ignore autoplay blocks gracefully when browser restricts audio before interaction
  }
}
