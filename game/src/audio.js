// Canyon Crossing v2 — audio: tiny WebAudio synth, no assets. A thud when a
// beam lands, a crack when one snaps, a chime when the cargo arrives.
export function createAudio() {
  let ctx = null;
  const ensure = () => {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };

  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  }

  function noise(dur, gain, lowpass) {
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(ac.destination);
    src.start();
  }

  return {
    unlock: ensure,
    thud() { tone(90, 0.12, 'sine', 0.25, 50); },
    snap() { noise(0.18, 0.5, 900); tone(320, 0.08, 'square', 0.12, 120); },
    place() { tone(520, 0.07, 'triangle', 0.18, 700); },
    chime() {
      tone(660, 0.16, 'sine', 0.22);
      setTimeout(() => tone(880, 0.22, 'sine', 0.22), 120);
      setTimeout(() => tone(1320, 0.3, 'sine', 0.2), 260);
    },
    rumble() { noise(0.5, 0.4, 300); },
  };
}
