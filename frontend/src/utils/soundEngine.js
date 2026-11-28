// SolPredict 8-bit Sound Engine — Web Audio API chiptune synthesizer
// Zero external audio files needed

let audioCtx = null;
let unlocked = false;
let muted = localStorage.getItem('solpredict_muted') === 'true';

function getCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

export function unlock() {
  if (unlocked) return;
  const ctx = getCtx();
  if (ctx.state === 'suspended') ctx.resume();
  // Play silent buffer to unlock on iOS
  const buf = ctx.createBuffer(1, 1, 22050);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination);
  src.start(0);
  unlocked = true;
}

export function isMuted() { return muted; }

export function toggleMute() {
  muted = !muted;
  localStorage.setItem('solpredict_muted', muted);
  return muted;
}

function playTone(freq, duration, type = 'square', volume = 0.12, delay = 0) {
  if (muted || !unlocked) return;
  const ctx = getCtx();
  const t = ctx.currentTime + delay;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration);
}

// Soft low blip — button hover
export function hoverBlip() {
  playTone(220, 0.06, 'square', 0.06);
}

// Sharp arcade click — button press
export function clickSound() {
  playTone(660, 0.04, 'square', 0.15);
  playTone(880, 0.03, 'square', 0.08, 0.03);
}

// Coin pickup chime — wallet connect / stake SOL
export function coinChime() {
  playTone(988, 0.08, 'square', 0.12);
  playTone(1319, 0.08, 'square', 0.12, 0.08);
  playTone(1568, 0.12, 'square', 0.10, 0.16);
}

// 4-note retro victory fanfare — claim rewards
export function victoryFanfare() {
  playTone(523, 0.12, 'square', 0.14);       // C5
  playTone(659, 0.12, 'square', 0.14, 0.12);  // E5
  playTone(784, 0.12, 'square', 0.14, 0.24);  // G5
  playTone(1047, 0.25, 'square', 0.16, 0.36); // C6 (hold)
  // Harmony
  playTone(392, 0.12, 'triangle', 0.08);       // G4
  playTone(494, 0.12, 'triangle', 0.08, 0.12); // B4
  playTone(587, 0.12, 'triangle', 0.08, 0.24); // D5
  playTone(784, 0.25, 'triangle', 0.10, 0.36); // G5
}

// Error buzz
export function errorBuzz() {
  playTone(110, 0.15, 'sawtooth', 0.10);
  playTone(90, 0.15, 'sawtooth', 0.08, 0.10);
}

// Pool created jingle
export function poolCreatedSound() {
  playTone(440, 0.08, 'square', 0.12);
  playTone(554, 0.08, 'square', 0.12, 0.08);
  playTone(659, 0.08, 'square', 0.12, 0.16);
  playTone(880, 0.15, 'square', 0.14, 0.24);
}

