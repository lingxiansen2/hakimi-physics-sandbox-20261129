export function createLabAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context) return context;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.16;
    master.connect(context.destination);
    return context;
  }

  function tone(frequency, duration, type = 'sine', gain = 0.2, detune = 0) {
    const audio = ensure();
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.detune.value = detune;
    envelope.gain.setValueAtTime(gain, audio.currentTime);
    envelope.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(envelope).connect(master);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  }

  function noise(duration = 0.16, gain = 0.2) {
    const audio = ensure();
    const frames = Math.floor(audio.sampleRate * duration);
    const buffer = audio.createBuffer(1, frames, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < frames; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / frames);
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const envelope = audio.createGain();
    filter.type = 'lowpass'; filter.frequency.value = 780;
    envelope.gain.value = gain;
    source.buffer = buffer;
    source.connect(filter).connect(envelope).connect(master);
    source.start();
  }

  function event(name, strength = 1) {
    if (name === 'place') { tone(760, 0.07, 'triangle', 0.13); tone(420, 0.09, 'sine', 0.1); }
    if (name === 'cut') { noise(0.08, 0.14); tone(180, 0.1, 'square', 0.08); }
    if (name === 'impact') { noise(0.12 + strength * 0.13, 0.12 + strength * 0.2); tone(72, 0.2, 'sine', 0.2 * strength); }
    if (name === 'break') { noise(0.2, 0.2); tone(115, 0.22, 'sawtooth', 0.14, -80); }
    if (name === 'blast') { noise(0.5, 0.42); tone(46, 0.6, 'sine', 0.3); }
    if (name === 'run') { tone(310, 0.1, 'square', 0.08); tone(620, 0.16, 'triangle', 0.09); }
    if (name === 'success') { tone(392, 0.18, 'triangle', 0.12); setTimeout(() => tone(523, 0.22, 'triangle', 0.12), 130); setTimeout(() => tone(659, 0.34, 'triangle', 0.13), 260); }
  }

  document.addEventListener('pointerdown', ensure, { once: true });
  return { event };
}
