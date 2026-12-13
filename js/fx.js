// Effets visuels de la Boîte Armand : braises, explosions, ondes de choc, révélations, inclinaisons 3D.

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ───────── Braises (canvas) ───────── */
const PALETTE = {
  orange: [255, 128, 34],
  gold: [255, 206, 110],
  violet: [168, 98, 255],
  white: [255, 244, 226],
};

function makeSprite([r, g, b]) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const grd = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, `rgba(255,255,255,1)`);
  grd.addColorStop(0.18, `rgba(${r},${g},${b},1)`);
  grd.addColorStop(0.45, `rgba(${r},${g},${b},.35)`);
  grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = grd;
  x.fillRect(0, 0, 64, 64);
  return c;
}

export function startEmbers(canvas) {
  const noop = { burst() {}, setIntensity() {} };
  if (!canvas || reducedMotion) return noop;
  const ctx = canvas.getContext('2d');
  const sprites = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, makeSprite(v)]));
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let w = 0, h = 0, ambientTarget = 0, intensity = 1;
  const parts = [];
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ambientTarget = Math.min(110, Math.round((w * h) / 16000));
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  function ambient(initial = false) {
    const r = Math.random();
    const color = r < 0.62 ? 'orange' : r < 0.84 ? 'gold' : 'violet';
    parts.push({
      x: Math.random() * w,
      y: initial ? Math.random() * h : h + 20,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.25 + Math.random() * 0.9),
      size: 4 + Math.random() * 10,
      life: 1, decay: 0.0012 + Math.random() * 0.0025,
      wobble: Math.random() * Math.PI * 2,
      color, ambient: true, g: 0,
    });
  }
  for (let i = 0; i < ambientTarget; i++) ambient(true);

  function burst(x, y, { count = 60, colors = ['orange', 'gold', 'white'], speed = 7, spread = Math.PI * 2, angle = -Math.PI / 2, gravity = 0.06, size = [6, 22] } = {}) {
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const s = speed * (0.25 + Math.random() * 0.85);
      parts.push({
        x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        size: size[0] + Math.random() * (size[1] - size[0]),
        life: 1, decay: 0.008 + Math.random() * 0.016,
        wobble: Math.random() * 6, color: colors[(Math.random() * colors.length) | 0],
        ambient: false, g: gravity,
      });
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(3, (now - last) / 16.67);
    last = now;
    if (!document.hidden) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      let ambientCount = 0;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.wobble += 0.02 * dt;
        p.x += (p.vx + (p.ambient ? Math.sin(p.wobble) * 0.25 : 0)) * dt * (p.ambient ? intensity : 1);
        p.y += p.vy * dt * (p.ambient ? intensity : 1);
        p.vy += p.g * dt;
        if (!p.ambient) { p.vx *= 0.985; p.vy *= 0.985; }
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 14000 && p.ambient) { const f = (1 - d2 / 14000) * 1.6; p.x += (dx / Math.sqrt(d2 + 1)) * f; p.y += (dy / Math.sqrt(d2 + 1)) * f; }
        p.life -= p.decay * dt;
        if (p.life <= 0 || p.y < -40) { parts.splice(i, 1); continue; }
        if (p.ambient) ambientCount++;
        const flick = 0.75 + Math.sin(p.wobble * 3) * 0.25;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * flick));
        const s = p.size * (p.ambient ? 1 : 0.6 + p.life * 0.6);
        ctx.drawImage(sprites[p.color], p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      if (ambientCount < ambientTarget && Math.random() < 0.6) ambient();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return { burst, setIntensity(v) { intensity = v; } };
}

/* ───────── Aura qui suit la souris ───────── */
export function cursorAura(el) {
  if (!el || !finePointer || reducedMotion) return;
  let tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty;
  window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  (function loop() {
    x += (tx - x) * 0.12; y += (ty - y) * 0.12;
    el.style.setProperty('--ax', `${x}px`);
    el.style.setProperty('--ay', `${y}px`);
    requestAnimationFrame(loop);
  })();
}

/* ───────── Révélations au défilement ───────── */
let revealObserver;
export function reveal(nodes) {
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); revealObserver.unobserve(e.target); }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  }
  for (const n of nodes) {
    if (reducedMotion) n.classList.add('is-in');
    else revealObserver.observe(n);
  }
}

/* ───────── Ambiance de couleur selon la section ───────── */
export function moodOnScroll(sections) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) document.body.dataset.mood = e.target.dataset.mood;
  }, { rootMargin: '-45% 0px -45% 0px' });
  sections.forEach((s) => io.observe(s));
}

/* ───────── Parallaxe ───────── */
export function parallax(nodes) {
  if (reducedMotion || !nodes.length) return;
  let ticking = false;
  const update = () => {
    const vh = innerHeight;
    for (const n of nodes) {
      const r = n.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const speed = Number(n.dataset.speed || 0.15);
      const off = (r.top + r.height / 2 - vh / 2) * speed;
      n.style.transform = `translate3d(0, ${off.toFixed(1)}px, 0)`;
    }
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

/* ───────── Inclinaison 3D ───────── */
export function tilt(el, max = 9) {
  if (!el || !finePointer || reducedMotion || el.dataset.tilt) return;
  el.dataset.tilt = '1';
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateZ(0)`;
    el.style.setProperty('--gx', `${px * 100}%`);
    el.style.setProperty('--gy', `${py * 100}%`);
  });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
}

/* ───────── Boutons magnétiques ───────── */
export function magnetic(el, strength = 0.28) {
  if (!el || !finePointer || reducedMotion) return;
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) * strength, y = (e.clientY - r.top - r.height / 2) * strength;
    el.style.transform = `translate(${x}px, ${y}px)`;
  });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
}

/* ───────── Coups d'éclat ───────── */
export function shockwave(x, y, variant = '') {
  if (reducedMotion) return;
  const s = document.createElement('div');
  s.className = `shockwave ${variant ? `shockwave--${variant}` : ''}`;
  s.style.left = `${x}px`; s.style.top = `${y}px`;
  document.body.appendChild(s);
  s.addEventListener('animationend', () => s.remove());
}

export function flash() {
  const f = document.getElementById('flash');
  if (!f || reducedMotion) return;
  f.classList.remove('is-on'); void f.offsetWidth; f.classList.add('is-on');
}

export function shake(el = document.querySelector('main')) {
  if (!el || reducedMotion) return;
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
}

/* ───────── Lettres découpées ───────── */
export function splitChars(el) {
  const text = el.textContent;
  el.textContent = '';
  [...text].forEach((c, i) => {
    const s = document.createElement('span');
    s.className = 'ch'; s.style.setProperty('--i', i); s.textContent = c;
    s.setAttribute('aria-hidden', 'true');
    el.appendChild(s);
  });
}

/* ───────── Compteurs ───────── */
export function countUp(el, to, duration = 1400) {
  const from = Number(el.dataset.value || 0);
  el.dataset.value = to;
  if (reducedMotion || from === to) { el.textContent = to; return; }
  const t0 = performance.now();
  (function step(t) {
    const k = Math.min(1, (t - t0) / duration);
    const e = 1 - Math.pow(1 - k, 4);
    el.textContent = Math.round(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  })(t0);
}

/* ───────── Bandeaux défilants ───────── */
export function buildMarquee(track) {
  const items = track.dataset.marquee.split('|');
  const one = items.map((t) => `<span class="marquee__item">${t}<svg><use href="#spark"/></svg></span>`).join('');
  track.innerHTML = one.repeat(4);
}

/* ───────── Toasts ───────── */
export function toast(text, ms = 4200) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = '<svg aria-hidden="true"><use href="#spark"/></svg><span></span>';
  t.querySelector('span').textContent = text;
  box.appendChild(t);
  setTimeout(() => { t.classList.add('is-out'); t.addEventListener('animationend', () => t.remove(), { once: true }); }, ms);
}

/* ───────── Vol d'un papier vers la boîte ───────── */
export async function throwPaper(fromRect, toPoint, title) {
  const p = document.createElement('div');
  p.className = 'paper';
  p.innerHTML = '<svg class="paper__spark"><use href="#spark"/></svg><p class="paper__title"></p><div class="paper__lines"></div>';
  p.querySelector('.paper__title').textContent = title;
  document.body.appendChild(p);
  const pw = p.offsetWidth, ph = p.offsetHeight;
  const sx = fromRect.left + fromRect.width / 2 - pw / 2, sy = fromRect.top + fromRect.height / 2 - ph / 2;
  const ex = toPoint.x - pw / 2, ey = toPoint.y - ph / 2;
  const mx = (sx + ex) / 2, my = Math.min(sy, ey) - 220;
  p.style.left = '0px'; p.style.top = '0px';
  if (reducedMotion) { p.remove(); return; }
  const anim = p.animate([
    { transform: `translate(${sx}px, ${sy}px) rotate(0deg) scale(1)`, opacity: 0 },
    { transform: `translate(${sx}px, ${sy - 30}px) rotate(-4deg) scale(1.05)`, opacity: 1, offset: 0.15 },
    { transform: `translate(${mx}px, ${my}px) rotate(-200deg) scale(.8)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${ex}px, ${ey - 40}px) rotate(-340deg) scale(.45)`, opacity: 1, offset: 0.85 },
    { transform: `translate(${ex}px, ${ey + 30}px) rotate(-360deg) scale(.15)`, opacity: 0 },
  ], { duration: 1300, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
  await anim.finished;
  p.remove();
}

export { sleep };
