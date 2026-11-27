// All sound is synthesised with WebAudio: no audio files, nothing fetched.
// Each effect is a few oscillators or a burst of filtered noise, so the game
// stays silent until the player first presses a key (browsers demand that).

export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
    } catch {
      context = null;
    }
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (!context || muted) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, volume, cutoff) {
    if (!context || muted) return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  function gobble() {
    if (!context || muted) return;
    // Two quick low gobbles: a square wave that wobbles down.
    [0, 0.14].forEach((delay) => {
      const now = context.currentTime + delay;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.12);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }

  return {
    ensure,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    flap() {
      noise(0.12, 0.25, 900);
    },
    jump() {
      tone(300, 0.12, 'sine', 0.18, 520);
    },
    collect() {
      tone(880, 0.09, 'sine', 0.2);
      setTimeout(() => tone(1320, 0.12, 'sine', 0.18), 60);
    },
    pie() {
      [660, 880, 1100].forEach((freq, i) => setTimeout(() => tone(freq, 0.12, 'triangle', 0.2), i * 70));
    },
    hit() {
      tone(160, 0.25, 'sawtooth', 0.25, 60);
      noise(0.18, 0.3, 500);
    },
    bark() {
      tone(220, 0.09, 'square', 0.14, 140);
      setTimeout(() => tone(200, 0.09, 'square', 0.14, 130), 110);
    },
    step() {
      noise(0.05, 0.08, 400);
    },
    stage() {
      [523, 659, 784].forEach((freq, i) => setTimeout(() => tone(freq, 0.16, 'triangle', 0.2), i * 90));
    },
    win() {
      [523, 659, 784, 1047, 1319].forEach((freq, i) => setTimeout(() => tone(freq, 0.22, 'triangle', 0.22), i * 110));
    },
    caught() {
      [392, 330, 262, 196].forEach((freq, i) => setTimeout(() => tone(freq, 0.25, 'sawtooth', 0.18), i * 130));
    },
    gobble,
  };
}
