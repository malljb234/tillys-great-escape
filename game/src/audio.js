// All sound is synthesised with WebAudio: no audio files, no network.
// One clear job: gobbles, clucks, alarms and a tiny autumn tune, with a
// mute toggle. The context starts on the first user gesture.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 800;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t);
  }

  // A short pentatonic wander in A minor, one soft triangle note per beat.
  const TUNE = [440, 523, 659, 523, 440, 392, 440, 587, 659, 587, 523, 440];
  function startMusic() {
    if (musicTimer || muted) return;
    musicTimer = setInterval(() => {
      if (muted) return;
      tone(TUNE[musicStep % TUNE.length], 0.32, 'triangle', 0.05);
      musicStep += 1;
    }, 320);
  }

  return {
    unlock() {
      ensure();
      startMusic();
    },
    toggleMute() {
      muted = !muted;
      if (!muted) startMusic();
      return muted;
    },
    get muted() {
      return muted;
    },
    gobble() {
      tone(520, 0.09, 'square', 0.08, 340);
      setTimeout(() => tone(620, 0.09, 'square', 0.08, 380), 90);
    },
    cluck() {
      tone(880, 0.07, 'triangle', 0.12, 660);
    },
    pickup() {
      tone(1046, 0.1, 'sine', 0.14, 1568);
    },
    feather() {
      tone(1318, 0.16, 'sine', 0.14, 1976);
    },
    thud() {
      noise(0.18, 0.3, 300);
      tone(110, 0.18, 'sine', 0.25, 55);
    },
    alarm() {
      tone(740, 0.12, 'sawtooth', 0.07, 740);
      setTimeout(() => tone(740, 0.12, 'sawtooth', 0.07, 740), 160);
    },
    sneeze() {
      noise(0.25, 0.3, 2400);
      tone(300, 0.25, 'sawtooth', 0.1, 90);
    },
    dash() {
      tone(220, 0.3, 'sine', 0.12, 880);
    },
    click() {
      tone(660, 0.06, 'triangle', 0.1);
    },
    fanfare() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.16), i * 130));
    },
    sad() {
      [392, 370, 349, 311].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.14), i * 190));
    },
  };
}
