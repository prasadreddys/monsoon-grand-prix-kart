// audio.js — every sound is synthesised live: engine, pickups, drift
// charge, countdown beeps and the finish fanfare. No audio files.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx || typeof window === "undefined") return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.value = 55;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    return ctx;
  }

  function tone(freq, seconds, type = "sine", volume = 0.16, slideTo = null, delay = 0) {
    if (!ensure() || muted) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function noise(seconds, volume = 0.12, delay = 0) {
    if (!ensure() || muted) return;
    const start = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === "suspended") ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
    engine(speedRatio, boosting, racing) {
      if (!ctx || !engineOsc) return;
      const target = muted || !racing ? 0 : 0.028 + speedRatio * 0.03;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engineOsc.frequency.setTargetAtTime(
        52 + speedRatio * 165 + (boosting ? 42 : 0), ctx.currentTime, 0.06);
    },
    pickup() { tone(880, 0.12, "triangle", 0.18, 1320); tone(1320, 0.16, "triangle", 0.14, 1760, 0.07); },
    boost() { noise(0.55, 0.16); tone(220, 0.5, "sawtooth", 0.07, 660); },
    miniTurbo(superCharge) { noise(0.4, 0.13); tone(superCharge ? 520 : 420, 0.36, "square", 0.06, 980); },
    shield() { tone(660, 0.3, "sine", 0.14, 990); },
    horn() { tone(392, 0.34, "square", 0.12); tone(523, 0.34, "square", 0.1, null, 0.02); },
    spin() { tone(720, 0.55, "triangle", 0.16, 140); },
    bump() { noise(0.14, 0.18); tone(120, 0.16, "sine", 0.2, 60); },
    count(final) { tone(final ? 1046 : 523, final ? 0.5 : 0.22, "square", 0.13); },
    lap(final) { tone(784, 0.16, "triangle", 0.16); tone(final ? 1175 : 988, 0.26, "triangle", 0.16, null, 0.14); },
    shortcut() { tone(587, 0.16, "triangle", 0.15, 880); tone(880, 0.3, "triangle", 0.15, 1318, 0.12); },
    fanfare(win) {
      const notes = win ? [523, 659, 784, 1046, 784, 1046] : [392, 523, 659, 784];
      notes.forEach((freq, i) => tone(freq, 0.34, "triangle", 0.17, null, i * 0.16));
    },
  };
}
