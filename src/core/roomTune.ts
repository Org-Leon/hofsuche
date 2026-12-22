import type { ResolvedSkyScene } from './skyScene';

/** Gemeinfreie Melodien fürs Radio: Note und Länge in Schlägen */
const JINGLE = 'E5 1 E5 1 E5 2 E5 1 E5 1 E5 2 E5 1 G5 1 C5 1.5 D5 .5 E5 4 F5 1 F5 1 F5 1.5 F5 .5 F5 1 E5 1 E5 1 E5 .5 E5 .5 G5 1 G5 1 F5 1 D5 1 C5 4';
const JOY = 'E5 1 E5 1 F5 1 G5 1 G5 1 F5 1 E5 1 D5 1 C5 1 C5 1 D5 1 E5 1 E5 1.5 D5 .5 D5 2 E5 1 E5 1 F5 1 G5 1 G5 1 F5 1 E5 1 D5 1 C5 1 C5 1 D5 1 E5 1 D5 1.5 C5 .5 C5 2';
const BIRTHDAY = 'G4 .75 G4 .25 A4 1 G4 1 C5 1 B4 2 G4 .75 G4 .25 A4 1 G4 1 D5 1 C5 2 G4 .75 G4 .25 G5 1 E5 1 C5 1 B4 1 A4 2 F5 .75 F5 .25 E5 1 C5 1 D5 1 C5 2';

const SEMITONES: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };

export interface TuneNote {
  frequency: number;
  beats: number;
}

export function parseTune(source: string): TuneNote[] {
  const parts = source.split(' ');
  const notes: TuneNote[] = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const steps = SEMITONES[parts[i][0]] + (Number(parts[i][1]) - 4) * 12;
    notes.push({ frequency: 440 * 2 ** (steps / 12), beats: Number(parts[i + 1]) });
  }
  return notes;
}

export function tuneForScene(scene: ResolvedSkyScene): TuneNote[] {
  return parseTune(scene === 'christmas' ? JINGLE : scene === 'birthday' ? BIRTHDAY : JOY);
}

/** Spielt leise wie eine Spieluhr. Liefert eine Funktion zum Ausschalten. */
export function playTune(notes: readonly TuneNote[], onEnd: () => void): () => void {
  if (typeof AudioContext === 'undefined') {
    const timer = setTimeout(onEnd, 4000);
    return () => clearTimeout(timer);
  }
  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = 0.16;
  master.connect(context.destination);

  const beat = 0.34;
  let at = context.currentTime + 0.08;
  for (const { frequency, beats } of notes) {
    for (const [ratio, level] of [[1, 1], [2, 0.35], [4, 0.1]] as const) {
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.type = 'sine';
      tone.frequency.value = frequency * ratio;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(level, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.5, beats * beat * 1.5));
      tone.connect(gain).connect(master);
      tone.start(at);
      tone.stop(at + Math.max(0.55, beats * beat * 1.6));
    }
    at += beats * beat;
  }

  const timer = setTimeout(() => {
    void context.close();
    onEnd();
  }, (at - context.currentTime + 0.5) * 1000);
  return () => {
    clearTimeout(timer);
    void context.close();
  };
}
