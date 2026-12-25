import { MUSIC_TRACKS, type WorldSettings } from '@/shared/types';

// Expanded frequencies (Hz) spanning bass, harmony, and lead octaves
const NOTE_FREQ: Record<string, number> = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, Fs2: 92.5, G2: 98.0, Gs2: 103.83, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, Cs3: 138.59, D3: 146.83, Ds3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Gs3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Ds4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Gs4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Ds5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0,
};

interface SongStep {
  lead: string | null;
  beats: number;
  chord?: string[];
  bell?: boolean;
}

const TRACK_ARRANGEMENTS: Record<string, SongStep[]> = {
  'we-wish-you': [
    { lead: 'D4', beats: 1, chord: ['G2', 'B3', 'D4'], bell: true },
    { lead: 'G4', beats: 1 }, { lead: 'G4', beats: 0.5 }, { lead: 'A4', beats: 0.5 }, { lead: 'G4', beats: 0.5 }, { lead: 'Fs4', beats: 0.5 },
    { lead: 'E4', beats: 1, chord: ['C3', 'E4', 'G4'], bell: true },
    { lead: 'E4', beats: 1 }, { lead: 'E4', beats: 1 },
    { lead: 'A4', beats: 1, chord: ['A2', 'C4', 'E4'], bell: true },
    { lead: 'A4', beats: 0.5 }, { lead: 'B4', beats: 0.5 }, { lead: 'A4', beats: 0.5 }, { lead: 'G4', beats: 0.5 },
    { lead: 'Fs4', beats: 1, chord: ['D3', 'Fs3', 'A3'], bell: true },
    { lead: 'D4', beats: 1 }, { lead: 'D4', beats: 1 },
    { lead: 'B4', beats: 1, chord: ['E3', 'G3', 'B3'], bell: true },
    { lead: 'B4', beats: 0.5 }, { lead: 'C5', beats: 0.5 }, { lead: 'B4', beats: 0.5 }, { lead: 'A4', beats: 0.5 },
    { lead: 'G4', beats: 1, chord: ['C3', 'E3', 'G3'], bell: true },
    { lead: 'E4', beats: 1 }, { lead: 'D4', beats: 0.5 }, { lead: 'D4', beats: 0.5 },
    { lead: 'E4', beats: 1, chord: ['A2', 'C4', 'E4'] }, { lead: 'A4', beats: 1, chord: ['D3', 'Fs3', 'A3'] }, { lead: 'Fs4', beats: 1 },
    { lead: 'G4', beats: 3, chord: ['G2', 'B3', 'D4', 'G4'], bell: true },
  ],
  'jingle-bells': [
    { lead: 'B4', beats: 1, chord: ['G2', 'B3', 'D4'], bell: true },
    { lead: 'B4', beats: 1, bell: true }, { lead: 'B4', beats: 2 },
    { lead: 'B4', beats: 1, chord: ['G2', 'B3', 'D4'], bell: true },
    { lead: 'B4', beats: 1, bell: true }, { lead: 'B4', beats: 2 },
    { lead: 'B4', beats: 1, chord: ['G2', 'B3', 'D4'], bell: true },
    { lead: 'D5', beats: 1 }, { lead: 'G4', beats: 1.5 }, { lead: 'A4', beats: 0.5 },
    { lead: 'B4', beats: 4, chord: ['G2', 'B3', 'D4'], bell: true },
    { lead: 'C5', beats: 1, chord: ['C3', 'E4', 'G4'], bell: true },
    { lead: 'C5', beats: 1 }, { lead: 'C5', beats: 1.5 }, { lead: 'C5', beats: 0.5 },
    { lead: 'C5', beats: 1, chord: ['G2', 'B3', 'D4'], bell: true },
    { lead: 'B4', beats: 1 }, { lead: 'B4', beats: 1 }, { lead: 'B4', beats: 0.5 }, { lead: 'B4', beats: 0.5 },
    { lead: 'B4', beats: 1, chord: ['A2', 'C4', 'E4'], bell: true },
    { lead: 'A4', beats: 1 }, { lead: 'A4', beats: 1 }, { lead: 'B4', beats: 1 },
    { lead: 'A4', beats: 2, chord: ['D3', 'Fs3', 'A3'], bell: true },
    { lead: 'D5', beats: 2, chord: ['D3', 'Fs3', 'C4'] },
  ],
  'silent-night': [
    { lead: 'G4', beats: 1.5, chord: ['C3', 'E3', 'G3'] }, { lead: 'A4', beats: 0.5 }, { lead: 'G4', beats: 1 },
    { lead: 'E4', beats: 3, chord: ['C3', 'E3', 'G3'] },
    { lead: 'G4', beats: 1.5, chord: ['C3', 'E3', 'G3'] }, { lead: 'A4', beats: 0.5 }, { lead: 'G4', beats: 1 },
    { lead: 'E4', beats: 3, chord: ['C3', 'E3', 'G3'] },
    { lead: 'D5', beats: 2, chord: ['G2', 'B3', 'D4'] }, { lead: 'D5', beats: 1 },
    { lead: 'B4', beats: 3, chord: ['G2', 'B3', 'D4'] },
    { lead: 'C5', beats: 2, chord: ['C3', 'E3', 'G3'] }, { lead: 'C5', beats: 1 },
    { lead: 'G4', beats: 3, chord: ['C3', 'E3', 'G3'] },
    { lead: 'A4', beats: 2, chord: ['F2', 'A3', 'C4'] }, { lead: 'A4', beats: 1 },
    { lead: 'C5', beats: 1.5 }, { lead: 'B4', beats: 0.5 }, { lead: 'A4', beats: 1 },
    { lead: 'G4', beats: 1.5, chord: ['C3', 'E3', 'G3'] }, { lead: 'A4', beats: 0.5 }, { lead: 'G4', beats: 1 },
    { lead: 'E4', beats: 3, chord: ['C3', 'E3', 'G3'] },
    { lead: 'D5', beats: 2, chord: ['G2', 'B3', 'F4'] }, { lead: 'D5', beats: 1 },
    { lead: 'F5', beats: 1.5 }, { lead: 'D5', beats: 0.5 }, { lead: 'B4', beats: 1 },
    { lead: 'C5', beats: 3, chord: ['C3', 'E3', 'G3'] }, { lead: 'E5', beats: 3, chord: ['C3', 'G3', 'C4'] },
  ],
  'winter-waltz': [
    { lead: 'F4', beats: 1, chord: ['F2', 'A3', 'C4'] }, { lead: 'A4', beats: 1 }, { lead: 'C5', beats: 1 },
    { lead: 'D5', beats: 2, chord: ['Bb2', 'D4', 'F4'] }, { lead: 'C5', beats: 1 },
    { lead: 'Bb4', beats: 1, chord: ['G2', 'Bb3', 'D4'] }, { lead: 'G4', beats: 1 }, { lead: 'D4', beats: 1 },
    { lead: 'G4', beats: 2, chord: ['C3', 'E3', 'Bb3'] }, { lead: 'A4', beats: 1 },
    { lead: 'F4', beats: 1, chord: ['F2', 'A3', 'C4'] }, { lead: 'A4', beats: 1 }, { lead: 'C5', beats: 1 },
    { lead: 'F5', beats: 2, chord: ['D3', 'F3', 'A3'] }, { lead: 'E5', beats: 1 },
    { lead: 'D5', beats: 2, chord: ['G2', 'Bb3', 'D4'] }, { lead: 'C5', beats: 1 },
    { lead: 'A4', beats: 3, chord: ['F2', 'A3', 'C4'] },
  ],
  'midnight-piano': [
    { lead: 'C5', beats: 2, chord: ['A2', 'E3', 'C4'] }, { lead: 'B4', beats: 1 }, { lead: 'A4', beats: 3 },
    { lead: 'A4', beats: 2, chord: ['F2', 'C3', 'A3'] }, { lead: 'G4', beats: 1 }, { lead: 'F4', beats: 3 },
    { lead: 'B4', beats: 2, chord: ['G2', 'D3', 'B3'] }, { lead: 'A4', beats: 1 }, { lead: 'G4', beats: 3 },
    { lead: 'G4', beats: 2, chord: ['E2', 'B2', 'G3'] }, { lead: 'E4', beats: 1 }, { lead: 'A4', beats: 3, chord: ['A2', 'E3', 'C4'] },
  ],
  'deck-the-halls': [
    { lead: 'C5', beats: 1.5, chord: ['F2', 'A3', 'C4'], bell: true }, { lead: 'Bb4', beats: 0.5 }, { lead: 'A4', beats: 1 }, { lead: 'G4', beats: 1 },
    { lead: 'F4', beats: 1, chord: ['Bb2', 'D4', 'F4'], bell: true }, { lead: 'G4', beats: 1 }, { lead: 'A4', beats: 1 }, { lead: 'F4', beats: 1 },
    { lead: 'G4', beats: 0.5, chord: ['C3', 'E3', 'Bb3'], bell: true }, { lead: 'A4', beats: 0.5 }, { lead: 'Bb4', beats: 0.5 }, { lead: 'G4', beats: 0.5 },
    { lead: 'A4', beats: 1.5 }, { lead: 'G4', beats: 0.5 },
    { lead: 'F4', beats: 1, chord: ['F2', 'A3', 'C4'], bell: true }, { lead: 'E4', beats: 1, chord: ['C3', 'G3', 'Bb3'] }, { lead: 'F4', beats: 2, chord: ['F2', 'A3', 'C4'] },
  ],
  'starlight-lullaby': [
    { lead: 'D4', beats: 2, chord: ['D2', 'A2', 'Fs3'] }, { lead: 'Fs4', beats: 2 }, { lead: 'A4', beats: 2 }, { lead: 'D5', beats: 4 },
    { lead: 'C5', beats: 2, chord: ['G2', 'B2', 'G3'] }, { lead: 'A4', beats: 2 }, { lead: 'G4', beats: 2 }, { lead: 'Fs4', beats: 4 },
    { lead: 'E4', beats: 2, chord: ['A2', 'E3', 'C4'] }, { lead: 'G4', beats: 2 }, { lead: 'A4', beats: 2 }, { lead: 'B4', beats: 4 },
    { lead: 'A4', beats: 2, chord: ['D2', 'A2', 'Fs3'] }, { lead: 'Fs4', beats: 2 }, { lead: 'D4', beats: 4 },
  ],
  // Sparkling 80s holiday I-vi-ii-V piano & sleigh-bell instrumental mood
  'last-christmas': [
    { lead: 'E5', beats: 1.5, chord: ['C3', 'E3', 'G3', 'B3'], bell: true }, { lead: 'E5', beats: 0.5 }, { lead: 'D5', beats: 1 }, { lead: 'G4', beats: 1 },
    { lead: 'C5', beats: 1.5, chord: ['C3', 'E3', 'G3'], bell: true }, { lead: 'D5', beats: 0.5 }, { lead: 'E5', beats: 1 }, { lead: 'C5', beats: 1 },
    { lead: 'C5', beats: 1.5, chord: ['A2', 'C3', 'E3', 'G3'], bell: true }, { lead: 'B4', beats: 0.5 }, { lead: 'A4', beats: 1 }, { lead: 'E4', beats: 1 },
    { lead: 'A4', beats: 2, chord: ['A2', 'C3', 'E3'], bell: true }, { lead: 'B4', beats: 1 }, { lead: 'C5', beats: 1 },
    { lead: 'D5', beats: 1.5, chord: ['D3', 'F3', 'A3', 'C4'], bell: true }, { lead: 'C5', beats: 0.5 }, { lead: 'A4', beats: 1 }, { lead: 'F4', beats: 1 },
    { lead: 'A4', beats: 2, chord: ['D3', 'F3', 'A3'], bell: true }, { lead: 'G4', beats: 1 }, { lead: 'A4', beats: 1 },
    { lead: 'B4', beats: 1.5, chord: ['G2', 'B2', 'D3', 'F3'], bell: true }, { lead: 'A4', beats: 0.5 }, { lead: 'G4', beats: 1 }, { lead: 'D4', beats: 1 },
    { lead: 'G4', beats: 2, chord: ['G2', 'B2', 'D3'], bell: true }, { lead: 'B4', beats: 1 }, { lead: 'D5', beats: 1 },
  ],
  // Hypnotic lilting waltz/odd-meter felt-piano & chime mood
  'golden-brown': [
    { lead: 'A4', beats: 0.5, chord: ['D3', 'F3', 'A3'] }, { lead: 'Fs4', beats: 0.5 }, { lead: 'D4', beats: 0.5 }, { lead: 'Fs4', beats: 0.5 }, { lead: 'A4', beats: 1 },
    { lead: 'G4', beats: 0.5, chord: ['G2', 'Bb2', 'D3'] }, { lead: 'D4', beats: 0.5 }, { lead: 'Bb3', beats: 0.5 }, { lead: 'D4', beats: 0.5 }, { lead: 'G4', beats: 1 },
    { lead: 'A4', beats: 0.5, chord: ['A2', 'Cs3', 'E3'] }, { lead: 'E4', beats: 0.5 }, { lead: 'Cs4', beats: 0.5 }, { lead: 'E4', beats: 0.5 }, { lead: 'A4', beats: 1 },
    { lead: 'F4', beats: 0.5, chord: ['D3', 'F3', 'A3'] }, { lead: 'E4', beats: 0.5 }, { lead: 'D4', beats: 1 }, { lead: 'A3', beats: 1 }, { lead: 'D4', beats: 1 },
    { lead: 'Bb4', beats: 0.5, chord: ['Bb2', 'D3', 'F3'] }, { lead: 'G4', beats: 0.5 }, { lead: 'D4', beats: 0.5 }, { lead: 'G4', beats: 0.5 }, { lead: 'Bb4', beats: 1 },
    { lead: 'A4', beats: 0.5, chord: ['F2', 'A2', 'C3'] }, { lead: 'F4', beats: 0.5 }, { lead: 'C4', beats: 0.5 }, { lead: 'F4', beats: 0.5 }, { lead: 'A4', beats: 1 },
    { lead: 'G4', beats: 0.5, chord: ['C3', 'E3', 'G3'] }, { lead: 'E4', beats: 0.5 }, { lead: 'C4', beats: 0.5 }, { lead: 'E4', beats: 0.5 }, { lead: 'G4', beats: 1 },
    { lead: 'E4', beats: 1, chord: ['A2', 'E3', 'A3'] }, { lead: 'Cs4', beats: 1 }, { lead: 'D4', beats: 2, chord: ['D3', 'Fs3', 'A3'] },
  ],
  // Uplifting romantic I-V-vi-IV arpeggiated piano arrangement
  'love-story': [
    { lead: 'Fs4', beats: 0.5, chord: ['D3', 'Fs3', 'A3'] }, { lead: 'A4', beats: 0.5 }, { lead: 'D5', beats: 1 }, { lead: 'A4', beats: 0.5 }, { lead: 'Fs4', beats: 0.5 }, { lead: 'A4', beats: 1 },
    { lead: 'E4', beats: 0.5, chord: ['A2', 'Cs3', 'E3'] }, { lead: 'A4', beats: 0.5 }, { lead: 'Cs5', beats: 1 }, { lead: 'A4', beats: 0.5 }, { lead: 'E4', beats: 0.5 }, { lead: 'A4', beats: 1 },
    { lead: 'D4', beats: 0.5, chord: ['B2', 'D3', 'Fs3'] }, { lead: 'Fs4', beats: 0.5 }, { lead: 'B4', beats: 1 }, { lead: 'A4', beats: 0.5 }, { lead: 'Fs4', beats: 0.5 }, { lead: 'D4', beats: 1 },
    { lead: 'G4', beats: 0.5, chord: ['G2', 'B2', 'D3'] }, { lead: 'B4', beats: 0.5 }, { lead: 'D5', beats: 1 }, { lead: 'Cs5', beats: 1 }, { lead: 'A4', beats: 1 },
    { lead: 'Fs5', beats: 1.5, chord: ['D3', 'Fs3', 'A3'] }, { lead: 'E5', beats: 0.5 }, { lead: 'D5', beats: 1 }, { lead: 'A4', beats: 1 },
    { lead: 'E5', beats: 1.5, chord: ['A2', 'Cs3', 'E3'] }, { lead: 'D5', beats: 0.5 }, { lead: 'Cs5', beats: 1 }, { lead: 'A4', beats: 1 },
    { lead: 'D5', beats: 1.5, chord: ['B2', 'D3', 'Fs3'] }, { lead: 'Cs5', beats: 0.5 }, { lead: 'B4', beats: 1 }, { lead: 'Fs4', beats: 1 },
    { lead: 'B4', beats: 1.5, chord: ['G2', 'B2', 'D3'] }, { lead: 'A4', beats: 0.5 }, { lead: 'G4', beats: 1 }, { lead: 'A4', beats: 1 },
  ],
  // Soft dreamy F-major romantic ballad felt-piano mood
  'dandelions': [
    { lead: 'A4', beats: 1.5, chord: ['F2', 'A2', 'C3', 'E3'] }, { lead: 'G4', beats: 0.5 }, { lead: 'F4', beats: 1 }, { lead: 'C4', beats: 1 },
    { lead: 'A4', beats: 1, chord: ['F2', 'A2', 'C3'] }, { lead: 'Bb4', beats: 1 }, { lead: 'C5', beats: 2 },
    { lead: 'G4', beats: 1.5, chord: ['D3', 'F3', 'A3', 'C4'] }, { lead: 'F4', beats: 0.5 }, { lead: 'D4', beats: 1 }, { lead: 'A3', beats: 1 },
    { lead: 'F4', beats: 2, chord: ['D3', 'F3', 'A3'] }, { lead: 'G4', beats: 2 },
    { lead: 'Bb4', beats: 1.5, chord: ['Bb2', 'D3', 'F3', 'A3'] }, { lead: 'A4', beats: 0.5 }, { lead: 'F4', beats: 1 }, { lead: 'D4', beats: 1 },
    { lead: 'D5', beats: 2, chord: ['Bb2', 'D3', 'F3'] }, { lead: 'C5', beats: 1 }, { lead: 'Bb4', beats: 1 },
    { lead: 'A4', beats: 1.5, chord: ['C3', 'E3', 'G3', 'Bb3'] }, { lead: 'G4', beats: 0.5 }, { lead: 'E4', beats: 1 }, { lead: 'G4', beats: 1 },
    { lead: 'F4', beats: 4, chord: ['F2', 'A2', 'C3', 'F3'] },
  ],
  // Cozy nocturnal Am winter lo-fi groove
  'sweater-weather': [
    { lead: 'C5', beats: 1, chord: ['A2', 'C3', 'E3', 'G3'] }, { lead: 'B4', beats: 1 }, { lead: 'A4', beats: 1 }, { lead: 'E4', beats: 1 },
    { lead: 'G4', beats: 1.5, chord: ['A2', 'C3', 'E3'] }, { lead: 'A4', beats: 0.5 }, { lead: 'C5', beats: 2 },
    { lead: 'A4', beats: 1, chord: ['F2', 'A2', 'C3', 'E3'] }, { lead: 'G4', beats: 1 }, { lead: 'F4', beats: 1 }, { lead: 'C4', beats: 1 },
    { lead: 'E4', beats: 1.5, chord: ['F2', 'A2', 'C3'] }, { lead: 'F4', beats: 0.5 }, { lead: 'A4', beats: 2 },
    { lead: 'G4', beats: 1, chord: ['C3', 'E3', 'G3', 'B3'] }, { lead: 'E4', beats: 1 }, { lead: 'G4', beats: 1 }, { lead: 'C5', beats: 1 },
    { lead: 'B4', beats: 2, chord: ['C3', 'E3', 'G3'] }, { lead: 'A4', beats: 1 }, { lead: 'G4', beats: 1 },
    { lead: 'B4', beats: 1, chord: ['G2', 'B2', 'D3', 'F3'] }, { lead: 'A4', beats: 1 }, { lead: 'G4', beats: 1 }, { lead: 'D4', beats: 1 },
    { lead: 'E4', beats: 2, chord: ['E2', 'G2', 'B2', 'D3'] }, { lead: 'G4', beats: 2 },
  ],
  // Intimate late-night spotlight jazz-piano ballad
  'city-of-stars': [
    { lead: 'E4', beats: 1.5, chord: ['A2', 'E3', 'G3', 'C4'] }, { lead: 'A4', beats: 0.5 }, { lead: 'C5', beats: 1 }, { lead: 'B4', beats: 1 },
    { lead: 'A4', beats: 2, chord: ['D3', 'F3', 'A3', 'C4'] }, { lead: 'G4', beats: 1 }, { lead: 'E4', beats: 1 },
    { lead: 'F4', beats: 1.5, chord: ['G2', 'D3', 'F3', 'B3'] }, { lead: 'G4', beats: 0.5 }, { lead: 'A4', beats: 1 }, { lead: 'G4', beats: 1 },
    { lead: 'E4', beats: 4, chord: ['C3', 'E3', 'G3', 'B3'] },
    { lead: 'C5', beats: 1.5, chord: ['F2', 'A2', 'C3', 'E3'] }, { lead: 'B4', beats: 0.5 }, { lead: 'A4', beats: 1 }, { lead: 'G4', beats: 1 },
    { lead: 'A4', beats: 2, chord: ['D3', 'F3', 'A3', 'C4'] }, { lead: 'F4', beats: 1 }, { lead: 'D4', beats: 1 },
    { lead: 'E4', beats: 1.5, chord: ['E2', 'Gs2', 'B2', 'D3'] }, { lead: 'Fs4', beats: 0.5 }, { lead: 'Gs4', beats: 1 }, { lead: 'B4', beats: 1 },
    { lead: 'A4', beats: 4, chord: ['A2', 'E3', 'A3', 'C4'] },
  ],
};

class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private songBus: GainNode | null = null; // dedicated bus for cutting off previous synth song cleanly
  private activeOscs = new Set<OscillatorNode>();
  private reverbNode: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private windGain: GainNode | null = null;
  private fireGain: GainNode | null = null;
  private bellsGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  // Real HTML5 audio player + multi-song local MP3/WAV/OGG queue
  private realAudioEl: HTMLAudioElement | null = null;
  private customTrackUrl: string | null = null;
  private customTrackName: string | null = null;
  private useCustomAudio = false;
  private customPlaying = false;
  private customRequestId = 0;
  private localQueue: Array<{ url: string; name: string }> = [];
  private localQueueIndex = -1;
  private localShuffle = false;

  private initialized = false;
  private isPlayingMusic = false;
  private currentTrackIndex = 0;
  private melodyTimer: number | null = null;
  private synthGeneration = 0;
  private bellTimer: number | null = null;
  private stepIndex = 0;
  private lastStepTime = 0;

  private settings = {
    musicVolume: 0.45,
    ambientWindVolume: 0.24,
    ambientFireVolume: 0.18,
    ambientBellsVolume: 0.18,
    footstepVolume: 0.3,
  };

  /** Procedural concert-hall impulse response for warm lush song acoustics */
  private createReverbImpulse(ctx: AudioContext): AudioBuffer {
    const duration = 2.2;
    const len = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
      }
    }
    return impulse;
  }

  public ensureInitialized() {
    if (this.initialized || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.88;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.settings.musicVolume * 0.75;
      this.musicGain.connect(this.masterGain);

      this.songBus = this.ctx.createGain();
      this.songBus.gain.value = 1;
      this.songBus.connect(this.musicGain);

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createReverbImpulse(this.ctx);
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.34;
      this.reverbNode.connect(this.reverbSend);
      this.reverbSend.connect(this.songBus);

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = this.settings.ambientWindVolume * 0.16;
      this.windGain.connect(this.masterGain);

      this.fireGain = this.ctx.createGain();
      this.fireGain.gain.value = this.settings.ambientFireVolume * 0.18;
      this.fireGain.connect(this.masterGain);

      this.bellsGain = this.ctx.createGain();
      this.bellsGain.gain.value = this.settings.ambientBellsVolume * 0.4;
      this.bellsGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.settings.footstepVolume * 0.65;
      this.sfxGain.connect(this.masterGain);

      this.realAudioEl = new Audio();
      this.realAudioEl.loop = true;
      this.realAudioEl.volume = Math.min(1, this.settings.musicVolume);
      this.realAudioEl.addEventListener('ended', () => {
        if (this.localQueue.length > 0 && this.localQueueIndex >= 0) {
          this.nextLocalTrack();
        }
      });

      this.startAmbientBeds();
      this.initialized = true;
    } catch {
      // Autoplay gate handled on user click
    }
  }

  public unlock() {
    this.ensureInitialized();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public applySettings(settings: Partial<WorldSettings>) {
    if (settings.musicVolume !== undefined) this.settings.musicVolume = settings.musicVolume;
    if (settings.ambientWindVolume !== undefined) this.settings.ambientWindVolume = settings.ambientWindVolume;
    if (settings.ambientFireVolume !== undefined) this.settings.ambientFireVolume = settings.ambientFireVolume;
    if (settings.ambientBellsVolume !== undefined) this.settings.ambientBellsVolume = settings.ambientBellsVolume;
    if (settings.footstepVolume !== undefined) this.settings.footstepVolume = settings.footstepVolume;

    if (this.realAudioEl) {
      this.realAudioEl.volume = Math.max(0, Math.min(1, this.settings.musicVolume));
    }

    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicGain?.gain.setTargetAtTime(this.settings.musicVolume * 0.78, t, 0.1);
    this.windGain?.gain.setTargetAtTime(this.settings.ambientWindVolume * 0.16, t, 0.2);
    this.fireGain?.gain.setTargetAtTime(this.settings.ambientFireVolume * 0.18, t, 0.2);
    this.bellsGain?.gain.setTargetAtTime(this.settings.ambientBellsVolume * 0.4, t, 0.2);
    this.sfxGain?.gain.setTargetAtTime(this.settings.footstepVolume * 0.65, t, 0.1);
  }

  /* ====== REAL AUDIO FILE / STREAM PLAYBACK (strict single-track exclusivity) ====== */
  public async playCustomUrl(url: string, label: string): Promise<boolean> {
    this.unlock();
    if (!this.realAudioEl) return false;

    const reqId = ++this.customRequestId;
    // Immediately kill any running synth song so nothing ever overlaps!
    this.stopSynthLoop();
    this.useCustomAudio = true;
    this.customTrackUrl = url;
    this.customTrackName = label;

    // Cleanly reset previous HTML5 audio source before starting the new one
    this.realAudioEl.loop = this.localQueue.length <= 1;
    this.realAudioEl.pause();
    this.realAudioEl.currentTime = 0;
    this.realAudioEl.src = url;
    this.realAudioEl.load();
    this.realAudioEl.volume = Math.max(0, Math.min(1, this.settings.musicVolume));

    try {
      await this.realAudioEl.play();
      if (reqId !== this.customRequestId) {
        this.realAudioEl.pause();
        return false;
      }
      this.customPlaying = true;
      return true;
    } catch {
      if (reqId === this.customRequestId) this.customPlaying = false;
      return false;
    }
  }

  public async addLocalFiles(files: FileList | File[]): Promise<number> {
    this.unlock();
    const list = Array.from(files).filter((f) => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac|webm)$/i.test(f.name));
    if (list.length === 0) return 0;

    const firstNewIdx = this.localQueue.length;
    for (const file of list) {
      const url = URL.createObjectURL(file);
      const name = file.name.replace(/\.[^.]+$/, '');
      this.localQueue.push({ url, name });
    }
    // Start playing immediately from the first newly added file if nothing in queue is currently playing
    if (!this.customPlaying || this.localQueueIndex < 0) {
      await this.playQueueIndex(firstNewIdx);
    } else if (this.realAudioEl) {
      this.realAudioEl.loop = this.localQueue.length <= 1;
    }
    return list.length;
  }

  public async playQueueIndex(index: number): Promise<boolean> {
    if (this.localQueue.length === 0) return false;
    const clamped = ((index % this.localQueue.length) + this.localQueue.length) % this.localQueue.length;
    this.localQueueIndex = clamped;
    const item = this.localQueue[clamped];
    return this.playCustomUrl(item.url, item.name);
  }

  public async nextLocalTrack(): Promise<boolean> {
    if (this.localQueue.length === 0) return false;
    if (this.localShuffle && this.localQueue.length > 1) {
      let next = this.localQueueIndex;
      while (next === this.localQueueIndex) {
        next = Math.floor(Math.random() * this.localQueue.length);
      }
      return this.playQueueIndex(next);
    }
    return this.playQueueIndex(this.localQueueIndex + 1);
  }

  public async prevLocalTrack(): Promise<boolean> {
    if (this.localQueue.length === 0) return false;
    if (this.realAudioEl && this.realAudioEl.currentTime > 3) {
      this.realAudioEl.currentTime = 0;
      return true;
    }
    return this.playQueueIndex(this.localQueueIndex - 1);
  }

  public toggleLocalShuffle(): boolean {
    this.localShuffle = !this.localShuffle;
    return this.localShuffle;
  }

  public removeQueueItem(index: number) {
    const item = this.localQueue[index];
    if (!item) return;
    try {
      URL.revokeObjectURL(item.url);
    } catch {
      // ignore
    }
    const wasActive = index === this.localQueueIndex;
    this.localQueue.splice(index, 1);
    if (this.localQueue.length === 0) {
      this.localQueueIndex = -1;
      this.stopCustomAudio();
      return;
    }
    if (index < this.localQueueIndex) {
      this.localQueueIndex--;
    } else if (wasActive) {
      this.playQueueIndex(index % this.localQueue.length);
    }
    if (this.realAudioEl) {
      this.realAudioEl.loop = this.localQueue.length <= 1;
    }
  }

  public clearLocalQueue() {
    for (const item of this.localQueue) {
      try {
        URL.revokeObjectURL(item.url);
      } catch {
        // ignore
      }
    }
    this.localQueue = [];
    this.localQueueIndex = -1;
    this.stopCustomAudio();
  }

  public stopCustomAudio() {
    this.customRequestId++;
    this.useCustomAudio = false;
    this.customPlaying = false;
    if (this.realAudioEl) {
      this.realAudioEl.pause();
      this.realAudioEl.removeAttribute('src');
      this.realAudioEl.load();
    }
    this.customTrackUrl = null;
    this.customTrackName = null;
  }

  public getCustomTrackInfo() {
    return {
      active: this.useCustomAudio,
      playing: this.customPlaying,
      name: this.customTrackName,
      url: this.customTrackUrl,
      currentTime: this.realAudioEl?.currentTime || 0,
      duration: Number.isFinite(this.realAudioEl?.duration) ? this.realAudioEl!.duration : 0,
      queue: this.localQueue.map((q) => q.name),
      queueIndex: this.localQueueIndex,
      shuffle: this.localShuffle,
    };
  }

  public seekCustom(sec: number) {
    if (this.realAudioEl && Number.isFinite(this.realAudioEl.duration)) {
      this.realAudioEl.currentTime = Math.max(0, Math.min(this.realAudioEl.duration, sec));
    }
  }

  private startAmbientBeds() {
    if (!this.ctx || !this.windGain || !this.fireGain) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const wind = this.ctx.createBufferSource();
    wind.buffer = noiseBuffer;
    wind.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.6;
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 150;
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);
    lfo.start();
    wind.connect(windFilter);
    windFilter.connect(this.windGain);
    wind.start();

    const fire = this.ctx.createBufferSource();
    fire.buffer = noiseBuffer;
    fire.loop = true;
    const fireFilter = this.ctx.createBiquadFilter();
    fireFilter.type = 'lowpass';
    fireFilter.frequency.value = 185;
    fire.connect(fireFilter);
    fireFilter.connect(this.fireGain);
    fire.start();

    if (this.bellTimer) window.clearInterval(this.bellTimer);
    this.bellTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      if (this.settings.ambientBellsVolume <= 0.01) return;
      if (Math.random() > 0.45) return;
      this.playDistantBell();
    }, 9500);
  }

  private playDistantBell() {
    if (!this.ctx || !this.bellsGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.value = freq;
    osc2.frequency.value = freq * 2.01;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.14, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.bellsGain);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + 3.3);
    osc2.stop(t + 3.3);
  }

  private stopSynthLoop() {
    this.synthGeneration++;
    this.isPlayingMusic = false;
    if (this.melodyTimer !== null) {
      window.clearTimeout(this.melodyTimer);
      this.melodyTimer = null;
    }
    // Stop every currently ringing oscillator immediately
    const now = this.ctx?.currentTime ?? 0;
    for (const osc of this.activeOscs) {
      try {
        osc.stop(now + 0.01);
        osc.disconnect();
      } catch {
        // already stopped
      }
    }
    this.activeOscs.clear();

    // Immediately disconnect and recreate the songBus + reverb Send so ZERO tail of the
    // starting game song ever leaks into the next song — while keeping wind/fire/bells alive!
    if (this.ctx && this.musicGain) {
      try {
        this.songBus?.disconnect();
        this.reverbSend?.disconnect();
        this.reverbNode?.disconnect();
      } catch {
        // ignore
      }
      this.songBus = this.ctx.createGain();
      this.songBus.gain.value = 1;
      this.songBus.connect(this.musicGain);

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createReverbImpulse(this.ctx);
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.34;
      this.reverbNode.connect(this.reverbSend);
      this.reverbSend.connect(this.songBus);
    }
  }

  public isAnyMusicPlaying(): boolean {
    return this.isPlayingMusic || this.customPlaying;
  }

  public stopMusicKeepAmbience() {
    this.stopSynthLoop();
    this.stopCustomAudio();
  }

  public setMusicState(
    trackIndex: number,
    isPlaying: boolean,
    source: 'user' | 'sync' = 'user'
  ) {
    const nextIdx = ((trackIndex % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;

    // Never let a background server sync collide with a user's active MP3 / live radio stream
    if (this.useCustomAudio && source === 'sync') {
      return;
    }

    if (this.useCustomAudio) {
      if (isPlaying && this.realAudioEl) {
        this.stopSynthLoop();
        this.realAudioEl.play().catch(() => {});
        this.customPlaying = true;
      } else if (!isPlaying && this.realAudioEl) {
        this.stopSynthLoop();
        this.realAudioEl.pause();
        this.customPlaying = false;
      }
      return;
    }

    // If explicitly switching to a built-in track while anything else plays, kill it cleanly first
    if (isPlaying && this.isPlayingMusic && nextIdx === this.currentTrackIndex) {
      return;
    }

    this.stopSynthLoop();
    this.currentTrackIndex = nextIdx;

    if (!isPlaying) return;

    this.unlock();
    this.isPlayingMusic = true;
    this.stepIndex = 0;
    const gen = this.synthGeneration;
    this.scheduleNextStep(gen);
  }

  private scheduleNextStep(gen: number) {
    // Hard guard: abort immediately if a newer song or stop event happened!
    if (gen !== this.synthGeneration || !this.isPlayingMusic || this.useCustomAudio) return;

    const track = MUSIC_TRACKS[this.currentTrackIndex] || MUSIC_TRACKS[0];
    const song = TRACK_ARRANGEMENTS[track.id] || TRACK_ARRANGEMENTS['silent-night'];
    const step = song[this.stepIndex % song.length];
    const beatMs = (60 / track.bpm) * 1000;
    const durSec = (step.beats * beatMs) / 1000;

    if (this.ctx && this.ctx.state === 'running' && this.songBus) {
      if (step.lead && NOTE_FREQ[step.lead]) {
        this.playFeltPiano(NOTE_FREQ[step.lead], durSec * 1.35, 0.28);
      }
      if (step.chord) {
        step.chord.forEach((n, idx) => {
          const f = NOTE_FREQ[n];
          if (!f) return;
          if (idx === 0) this.playWarmPad(f, durSec * 2.4, 0.14);
          else this.playWarmPad(f, durSec * 2.2, 0.085);
        });
      }
      if (step.bell) {
        this.playSleighShaker();
      }
    }

    this.stepIndex = (this.stepIndex + 1) % song.length;
    this.melodyTimer = window.setTimeout(() => this.scheduleNextStep(gen), Math.max(150, step.beats * beatMs));
  }

  private trackOsc(osc: OscillatorNode) {
    this.activeOscs.add(osc);
    osc.onended = () => {
      this.activeOscs.delete(osc);
    };
  }

  private playFeltPiano(freq: number, dur: number, amp: number) {
    if (!this.ctx || !this.songBus) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.value = freq;
    osc2.frequency.value = freq * 2.002;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, t);
    filter.frequency.exponentialRampToValueAtTime(750, t + Math.max(0.5, dur));

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(amp, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.7, dur));

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.songBus);
    if (this.reverbNode) gain.connect(this.reverbNode);

    const stopAt = t + Math.max(0.8, dur + 0.15);
    this.trackOsc(osc);
    this.trackOsc(osc2);
    osc.start(t);
    osc2.start(t);
    osc.stop(stopAt);
    osc2.stop(stopAt);
  }

  private playWarmPad(freq: number, dur: number, amp: number) {
    if (!this.ctx || !this.songBus) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const oscDet = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    oscDet.type = 'triangle';
    osc.frequency.value = freq;
    oscDet.frequency.value = freq * 1.003;

    filter.type = 'lowpass';
    filter.frequency.value = 620;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(amp, t + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(1.2, dur));

    osc.connect(filter);
    oscDet.connect(filter);
    filter.connect(gain);
    gain.connect(this.songBus);
    if (this.reverbNode) gain.connect(this.reverbNode);

    const stopAt = t + Math.max(1.3, dur + 0.15);
    this.trackOsc(osc);
    this.trackOsc(oscDet);
    osc.start(t);
    oscDet.start(t);
    osc.stop(stopAt);
    oscDet.stop(stopAt);
  }

  private playSleighShaker() {
    if (!this.ctx || !this.songBus) return;
    const t = this.ctx.currentTime;
    const size = Math.floor(this.ctx.sampleRate * 0.08);
    const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < size; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / size);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.055, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.songBus);
    src.start(t);
  }

  public playSnowFootstep(onIce = false) {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = performance.now();
    if (now - this.lastStepTime < 220) return;
    this.lastStepTime = now;
    const t = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.09);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = onIce ? 2100 + Math.random() * 600 : 850 + Math.random() * 280;
    filter.Q.value = onIce ? 2.4 : 1.0;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(onIce ? 0.12 : 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
  }

  public playChime(type: 'ornament' | 'gift' | 'wish' | 'celebrate' = 'ornament') {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const chord =
      type === 'celebrate'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : type === 'gift'
          ? [587.33, 739.99, 880.0, 1174.66]
          : type === 'wish'
            ? [659.25, 987.77, 1318.5]
            : [783.99, 1046.5, 1318.5];
    chord.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = this.ctx.currentTime + idx * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.15);
    });
  }
}

// True browser-tab global singleton so HMR/Fast Refresh NEVER spawns a duplicate playing song!
const g = globalThis as unknown as { __christmasAudioEngine?: ChristmasAudioEngine };
export const audioEngine: ChristmasAudioEngine =
  g.__christmasAudioEngine ?? (g.__christmasAudioEngine = new ChristmasAudioEngine());
