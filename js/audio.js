// Background music (audio/bgm.mp3) plus firework effects
const Sound = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const FULL = 0.8, DUCKED = 0.2;
  const music = new Audio('audio/bgm.mp3');
  music.loop = true;
  // Add more recordings here. Missing files are simply skipped.
  const FILES = ['audio/firework.mp3', 'audio/firework2.mp3', 'audio/firework3.mp3'];
  const samples = [], buffers = [];
  FILES.forEach((path) => {
    const clip = new Audio(path);
    clip.addEventListener('canplaythrough', () => samples.push(clip), { once: true });
  });
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  let ctx, master, noise, musicGain, on = false, showing = false, duckUntil = 0;

  function init() {
    if (!AC) return;
    ctx = new AC();
    master = ctx.createDynamicsCompressor();
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    // A gain node also works on iPhones, but browsers mute this route on file://
    if (location.protocol !== 'file:') {
      musicGain = ctx.createGain();
      musicGain.gain.value = FULL;
      ctx.createMediaElementSource(music).connect(musicGain).connect(ctx.destination);
      // Decoded clips play on phones without needing a new tap each time
      FILES.forEach((path) => fetch(path)
        .then((r) => r.arrayBuffer())
        .then((bytes) => ctx.decodeAudioData(bytes))
        .then((decoded) => buffers.push(decoded))
        .catch(() => {}));
    }
  }

  // Glide the music toward its quiet or full level
  setInterval(() => {
    const goal = showing || Date.now() < duckUntil ? DUCKED : FULL;
    if (musicGain) musicGain.gain.setTargetAtTime(goal, ctx.currentTime, 0.25);
    else music.volume = Math.min(1, Math.max(0, music.volume + (goal - music.volume) * 0.3));
  }, 100);

  function play() {
    if (ctx) ctx.resume();
    music.play().catch(() => {}); // missing or blocked file: effects still work
  }
  function pause() {
    music.pause();
    if (ctx) ctx.suspend();
  }

  function env(source, volume, duration, delay = 0, filter) {
    const gain = ctx.createGain(), t = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    if (filter) source.connect(filter).connect(gain);
    else source.connect(gain);
    gain.connect(master);
    source.start(t);
    source.stop(t + duration);
  }

  function burst(type, freq, volume, duration, delay, endFreq) {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    src.buffer = noise;
    filter.type = type;
    filter.frequency.setValueAtTime(freq, ctx.currentTime + (delay || 0));
    if (endFreq) filter.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + duration);
    env(src, volume, duration, delay, filter);
  }

  function tone(from, to, volume, duration) {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(from, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + duration);
    env(osc, volume, duration);
  }

  const ready = () => on && ctx && ctx.state === 'running';

  return {
    toggle() {
      if (!ctx) init();
      on = !on;
      on ? play() : pause();
      return on;
    },
    pause,
    resume() { if (on) play(); },
    setShow(value) { showing = value; },
    launch() {},                                  // silent rise, easier on the ears
    boom() {
      duckUntil = Date.now() + 2500;
      const rate = 0.8 + Math.random() * 0.4;      // deeper or lighter each time
      if (buffers.length && ready()) {
        const src = ctx.createBufferSource(), gain = ctx.createGain();
        src.buffer = pick(buffers);
        src.playbackRate.value = rate;
        gain.gain.value = 0.5;
        src.connect(gain).connect(master);
        src.start();
      } else if (samples.length && on) {
        const hit = pick(samples).cloneNode();
        hit.volume = 0.5;
        hit.preservesPitch = false;
        hit.playbackRate = rate;
        hit.play().catch(() => {});
      } else if (ready()) {
        tone(120, 35, 0.8, 0.6);                   // soft thump
        burst('lowpass', 900, 0.6, 1.4, 0, 80);    // rumble
      }
    }
  };
})();
