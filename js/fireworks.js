// Canvas fireworks engine with a particle pool
function createFireworks(canvas, { onLaunch, onBoom, calm = false } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const MAX = window.innerWidth < 600 ? 900 : 2000;
  const rockets = [], live = [], pool = [];
  const rand = (a, b) => a + Math.random() * (b - a);
  let w = 0, h = 0, last = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spark(x, y, vx, vy, hue, life, drag, size) {
    if (live.length >= MAX) return;
    const p = pool.pop() || {};
    Object.assign(p, { x, y, vx, vy, hue, life, max: life, drag, size });
    live.push(p);
  }

  function launch(x = rand(w * 0.1, w * 0.9), y = rand(h * 0.1, h * 0.45)) {
    if (rockets.length > 12) return;
    rockets.push({ x, y: h, startX: x + rand(-40, 40), endX: x, endY: y,
      age: 0, time: rand(1.3, 1.8), hue: rand(0, 360) });
    if (onLaunch) onLaunch();
  }

  function explode({ x, y, hue }) {
    const type = ['peony', 'ring', 'willow', 'crackle'][Math.floor(rand(0, 4))];
    const count = calm ? 50 : 170;
    const power = Math.min(w, h) * 0.55 + 70;
    const scheme = Math.floor(rand(0, 3)); // rainbow, two-tone, layered
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rand(-0.03, 0.03);
      const inner = i % 3 === 0;
      const v = power * (type === 'ring' ? (inner ? 0.55 : 1) : Math.sqrt(Math.random()));
      const willow = type === 'willow';
      const colour = scheme === 0 ? (i / count) * 360
        : scheme === 1 ? hue + (i % 2) * 180
        : hue + (inner ? 120 : 0);
      spark(x, y, Math.cos(a) * v, Math.sin(a) * v, colour,
        willow ? rand(1.8, 2.8) : rand(1, 1.8), willow ? 1.4 : 2, rand(1.4, 2.8));
    }
    if (onBoom) onBoom(type === 'crackle');
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000 || 0, 0.033);
    last = now;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.8, dt * 60)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.age += dt;
      const t = Math.min(r.age / r.time, 1);
      const ease = 1 - Math.pow(1 - t, 2.2); // fast lift-off, gentle arrival
      const px = r.x, py = r.y;
      r.x = r.startX + (r.endX - r.startX) * ease;
      r.y = h + (r.endY - h) * ease;
      ctx.strokeStyle = '#ffe9b0';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(r.x, r.y); ctx.stroke();
      if (!calm && Math.random() < 0.6)
        spark(r.x, r.y, rand(-20, 20), rand(20, 70), 40, rand(0.2, 0.5), 2, 1);
      if (t >= 1) { rockets.splice(i, 1); explode(r); }
    }
    for (let i = live.length - 1; i >= 0; i--) {
      const p = live[i];
      p.life -= dt;
      if (p.life <= 0) { // swap-remove and recycle
        const end = live.pop();
        if (i < live.length) live[i] = end;
        pool.push(p);
        continue;
      }
      const slow = Math.exp(-p.drag * dt);
      p.vx *= slow; p.vy = p.vy * slow + 110 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const fade = p.life / p.max;
      ctx.fillStyle = `hsla(${p.hue},100%,${55 + fade * 12}%,${fade})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
  return { launch };
}
