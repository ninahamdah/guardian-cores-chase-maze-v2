// Tiny WebAudio synth: core chimes that rise with the combo, guardian growls,
// pulse sweep and the Dawn Door fanfare. No audio files, starts on first input.
let context = null;

export function ensureAudio() {
  if (!context) {
    const AudioCtor = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context?.state === 'suspended') context.resume();
  return context;
}

function tone(freq, seconds, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (!context) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(context.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export function playEvent(event, run) {
  if (!context) return;
  if (event === 'core') {
    const base = 660 + Math.min(8, run.combo) * 70;
    tone(base, 0.16, 'triangle', 0.09);
    tone(base * 1.5, 0.22, 'sine', 0.06, null, 0.05);
  } else if (event === 'caught') {
    tone(160, 0.4, 'sawtooth', 0.10, 70);
    tone(90, 0.5, 'square', 0.05, 55, 0.03);
  } else if (event === 'enrage') {
    tone(110, 0.7, 'sawtooth', 0.09, 220);
  } else if (event === 'pulse') {
    tone(320, 0.45, 'sine', 0.08, 980);
  } else if (event === 'door') {
    [523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, null, i * 0.09));
  } else if (event === 'clear') {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42, 'triangle', 0.09, null, i * 0.11));
  }
}
