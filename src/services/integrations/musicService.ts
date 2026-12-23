import type { ListeningHistoryEntry, MusicIntegrationAdapter, MusicTrack } from './types';

/**
 * Curated built-in ambient synth soundscapes rendered locally with Web Audio API.
 * Never depends on third-party audio streams or fake remote playlists.
 */
export const BLOOM_AMBIENT_TRACKS: MusicTrack[] = [
  {
    id: 'sunset-study-mix',
    title: 'Sunset Study Mix',
    moodLabel: 'Warm lo-fi pads',
    themeHint: 'sunset-dreams',
    bpm: 74,
    baseFreqHz: 146.83, // D3
    chordHz: [220.0, 277.18, 329.63], // A3, C#4, E4
    noiseGain: 0.012,
    durationSec: 240,
  },
  {
    id: 'tokyo-rain-mix',
    title: 'Tokyo Rain Lo-Fi',
    moodLabel: 'Rain + indigo Rhodes',
    themeHint: 'rainy-tokyo',
    bpm: 68,
    baseFreqHz: 130.81, // C3
    chordHz: [196.0, 246.94, 293.66], // G3, B3, D4
    noiseGain: 0.032,
    durationSec: 300,
  },
  {
    id: 'midnight-nebula',
    title: 'Midnight Observatory',
    moodLabel: 'Deep celestial drift',
    themeHint: 'midnight-galaxy',
    bpm: 60,
    baseFreqHz: 110.0, // A2
    chordHz: [164.81, 207.65, 246.94], // E3, G#3, B3
    noiseGain: 0.008,
    durationSec: 360,
  },
  {
    id: 'winter-hearth',
    title: 'Winter Cabin Hearth',
    moodLabel: 'Soft amber warmth',
    themeHint: 'winter-cabin',
    bpm: 66,
    baseFreqHz: 164.81, // E3
    chordHz: [246.94, 311.13, 369.99], // B3, D#4, F#4
    noiseGain: 0.018,
    durationSec: 280,
  },
];

class LocalAmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimers: number[] = [];
  private listeners = new Set<() => void>();

  private currentTrackIndex = 0;
  private isPlaying = false;
  private startedAtMs: number | null = null;
  private accumulatedSec = 0;

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  getSnapshot() {
    const track = BLOOM_AMBIENT_TRACKS[this.currentTrackIndex] ?? BLOOM_AMBIENT_TRACKS[0]!;
    const elapsedSec =
      this.isPlaying && this.startedAtMs !== null
        ? Math.floor(this.accumulatedSec + (Date.now() - this.startedAtMs) / 1000) %
          track.durationSec
        : Math.floor(this.accumulatedSec) % track.durationSec;

    return {
      track,
      trackIndex: this.currentTrackIndex,
      isPlaying: this.isPlaying,
      elapsedSec,
    };
  }

  private teardownAudio() {
    for (const timer of this.activeTimers) {
      window.clearInterval(timer);
    }
    this.activeTimers = [];

    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof node.stop === 'function') {
          node.stop();
        }
        node.disconnect();
      } catch {
        // Ignore already stopped audio nodes
      }
    }
    this.activeNodes = [];
  }

  private startAudioGraph(track: MusicTrack) {
    this.teardownAudio();

    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      const master = this.ctx.createGain();
      master.gain.setValueAtTime(0.001, this.ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.28, this.ctx.currentTime + 1.2);
      master.connect(this.ctx.destination);
      this.masterGain = master;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 640;
      filter.connect(master);

      // Gentle breathing harmonic pad oscillators
      const freqs = [track.baseFreqHz, ...track.chordHz];
      freqs.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const voiceGain = this.ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = (idx - 1.5) * 3.5;
        voiceGain.gain.value = idx === 0 ? 0.14 : 0.055;
        osc.connect(voiceGain);
        voiceGain.connect(filter);
        osc.start();
        this.activeNodes.push(osc, voiceGain);
      });

      // Soft ambient pink-tinted rain noise bed
      if (track.noiseGain > 0 && this.ctx) {
        const bufferSize = this.ctx.sampleRate * 2;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < bufferSize; i += 1) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2) * 0.35;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.value = 950;
        noiseFilter.Q.value = 0.7;

        const nGain = this.ctx.createGain();
        nGain.gain.value = track.noiseGain;

        noise.connect(noiseFilter);
        noiseFilter.connect(nGain);
        nGain.connect(master);
        noise.start();
        this.activeNodes.push(noise, noiseFilter, nGain);
      }

      const tickId = window.setInterval(() => {
        this.emit();
      }, 1000);
      this.activeTimers.push(tickId);
    } catch {
      // Browser audio blocked or unavailable
    }
  }

  togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  play() {
    const track = BLOOM_AMBIENT_TRACKS[this.currentTrackIndex] ?? BLOOM_AMBIENT_TRACKS[0]!;
    this.startedAtMs = Date.now();
    this.isPlaying = true;
    this.startAudioGraph(track);
    this.emit();
  }

  pause() {
    if (this.isPlaying && this.startedAtMs !== null) {
      this.accumulatedSec += (Date.now() - this.startedAtMs) / 1000;
    }
    this.startedAtMs = null;
    this.isPlaying = false;
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.18);
      } catch {
        // Ignore ramp error
      }
    }
    window.setTimeout(() => {
      if (!this.isPlaying) {
        this.teardownAudio();
      }
    }, 200);
    this.emit();
  }

  nextTrack() {
    this.currentTrackIndex = (this.currentTrackIndex + 1) % BLOOM_AMBIENT_TRACKS.length;
    this.accumulatedSec = 0;
    if (this.isPlaying) {
      this.play();
    } else {
      this.emit();
    }
  }

  prevTrack() {
    this.currentTrackIndex =
      (this.currentTrackIndex - 1 + BLOOM_AMBIENT_TRACKS.length) % BLOOM_AMBIENT_TRACKS.length;
    this.accumulatedSec = 0;
    if (this.isPlaying) {
      this.play();
    } else {
      this.emit();
    }
  }
}

export const ambientMusicEngine = new LocalAmbientAudioEngine();

/** Future extension adapter slot for external playlist & listening history sync. */
export const externalMusicAdapter: MusicIntegrationAdapter = {
  providerId: 'unconfigured',
  isConnected: false,
  async listPlaylists(): Promise<MusicTrack[]> {
    return BLOOM_AMBIENT_TRACKS;
  },
  async getRecentHistory(): Promise<ListeningHistoryEntry[]> {
    return [];
  },
};
