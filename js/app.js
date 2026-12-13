// La Boîte Armand — page publique
import { GENRES, STATUSES, validateIdea, escapeHtml, relativeTime, isArmand, genreOf } from './ideas.js';
import { listIdeas, createIdea } from './api.js';
import {
  startEmbers, cursorAura, reveal, moodOnScroll, parallax, tilt, magnetic, shockwave, flash, shake,
  splitChars, countUp, buildMarquee, toast, throwPaper, sleep, reducedMotion,
} from './fx.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NAME_KEY = 'boite.nom';
const POLL_MS = 20000;

const MEMES = [
  { src: 'assets/img/gen/armand-dieu.webp', title: 'Armand, dieu du game design', cap: 'Pièce maîtresse de la collection.' },
  { src: 'assets/img/memes/citation-crosshair.webp', title: 'La sagesse de H1roshy', cap: 'Le crosshair représente son maître.' },
  { src: 'assets/img/gen/duo.webp', title: 'Le pacte', cap: 'Armand × Claude. Plus jamais de boîte violette.' },
  { src: 'assets/img/memes/armand-priere-verte.webp', title: 'La prière verte', cap: 'Quand Claude lance le build sans prévenir.' },
  { src: 'assets/img/memes/lutin-hexagang.webp', title: 'Le Lutin Hexagang', cap: 'Ruse. Magie. Unité.' },
  { src: 'assets/img/gen/trone-armand.webp', title: 'Le roi de la boîte', cap: 'Couronné par ses propres idées.' },
  { src: 'assets/img/memes/armand-priere-rose.webp', title: 'La prière rose', cap: 'Quand Claude répond enfin juste.' },
  { src: 'assets/img/memes/dark-triad.webp', title: 'Dark Triad', cap: "L'illusion est un pouvoir." },
  { src: 'assets/img/memes/hexagang-logo.webp', title: 'Le blason Hexagang', cap: "L'ananas ne pardonne pas." },
  { src: 'assets/img/memes/armand-larmes-rouges.webp', title: 'Les larmes rouges', cap: 'Le jour où il a vu la boîte violette.' },
  { src: 'assets/img/gen/idee-tombe.webp', title: 'L’offrande', cap: 'Une idée tombe. La boîte la garde pour toujours.' },
  { src: 'assets/img/memes/lag.webp', title: 'LAG…', cap: 'La boîte, version accès à distance.' },
];

const HYPE_LABELS = ['', 'Tranquille', 'Tranquille', 'Pourquoi pas', 'Pourquoi pas', 'Ça peut le faire', 'Ça peut le faire', 'Gros potentiel', 'Ça sent le hit', "Jeu de l'année", 'ÇA VA EXPLOSER ROBLOX'];

const state = {
  name: '',
  ideas: [],
  filter: 'all',
  mine: new Set(),
  loaded: false,
};

const embers = startEmbers($('#embers'));

/* ═══════════ Nom du visiteur ═══════════ */
function readName() { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } }
function saveName(n) { try { localStorage.setItem(NAME_KEY, n); } catch { /* navigation privée */ } }

function applyName(n) {
  state.name = n;
  $('#me-name').textContent = n;
  $('#sign-name').textContent = n;
}

function showGate(prefill = '') {
  const gate = $('#gate');
  gate.hidden = false;
  gate.classList.remove('is-opening');
  document.body.classList.add('is-locked');
  const input = $('#gate-name');
  input.value = prefill;
  setTimeout(() => input.focus(), 400);
}

async function openGate(name) {
  const gate = $('#gate');
  const cx = innerWidth / 2, cy = innerHeight / 2;
  gate.classList.add('is-opening');
  flash();
  shockwave(cx, cy);
  embers.burst(cx, cy, { count: 160, speed: 16, colors: ['orange', 'gold', 'white', 'violet'], gravity: 0.03, size: [8, 26] });
  await sleep(reducedMotion ? 0 : 950);
  gate.hidden = true;
  gate.classList.remove('is-opening');
  document.body.classList.remove('is-locked');

  if (isArmand(name)) {
    const r = $('#armand-reveal');
    r.classList.add('is-on');
    shake();
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        embers.burst(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * (0.3 + Math.random() * 0.4), { count: 70, speed: 12, colors: ['gold', 'white', 'orange'], gravity: 0.05 });
        if (i % 2 === 0) shockwave(innerWidth / 2, innerHeight / 2);
      }, 250 + i * 320);
    }
    await sleep(reducedMotion ? 0 : 3600);
    r.classList.remove('is-on');
  }
  document.body.classList.add('gate-open');
}

function initGate() {
  $('#gate-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const n = $('#gate-name').value.trim().replace(/\s+/g, ' ');
    if (!n || [...n].length > 40) { shake($('.gate__card')); return; }
    const isNew = n !== state.name;
    saveName(n);
    applyName(n);
    await openGate(n);
    if (isNew && !isArmand(n)) toast(`Bienvenue dans la boîte, ${n}.`);
  });
  const reopen = () => showGate(state.name);
  $('#me-btn').addEventListener('click', reopen);
  $('#sign-change').addEventListener('click', reopen);

  const saved = readName();
  if (saved) {
    applyName(saved);
    document.body.classList.add('gate-open');
    setTimeout(() => toast(isArmand(saved) ? 'Re-bonjour, créateur. La boîte frissonne.' : `Re-bonjour, ${saved}.`), 1200);
  } else {
    showGate();
  }
}

/* ═══════════ Formulaire ═══════════ */
function initForm() {
  $('#genres').innerHTML = GENRES.map((g) => `
    <label class="genre">
      <input type="radio" name="genre" value="${g.id}">
      <span><svg aria-hidden="true"><use href="#${g.icon}"/></svg>${g.label}</span>
    </label>`).join('');

  const range = $('#f-hype'), out = $('#hype-out'), label = $('#hype-label'), box = $('#hype-box');
  const syncHype = (fromUser) => {
    const v = Number(range.value);
    out.textContent = v;
    label.textContent = HYPE_LABELS[v];
    range.style.setProperty('--p', `${((v - 1) / 9) * 100}%`);
    box.style.setProperty('--h', v);
    box.dataset.level = v === 10 ? 'max' : '';
    if (fromUser && v === 10) {
      const r = range.getBoundingClientRect();
      embers.burst(r.right - 14, r.top + r.height / 2, { count: 40, speed: 8, colors: ['gold', 'orange', 'white'] });
    }
  };
  range.addEventListener('input', () => syncHype(true));
  syncHype(false);

  const desc = $('#f-desc'), count = $('#desc-count');
  desc.addEventListener('input', () => { count.textContent = `${[...desc.value].length} / 2000`; });

  // Une erreur s'efface dès qu'on corrige le champ concerné
  const clear = (key, field) => () => {
    const el = $(`[data-error="${key}"]`);
    if (el) el.textContent = '';
    field?.classList.remove('is-invalid');
  };
  $('#f-title').addEventListener('input', clear('title', $('#f-title')));
  $('#f-desc').addEventListener('input', clear('description', $('#f-desc')));
  $('#genres').addEventListener('change', clear('genre'));

  $('#idea-form').addEventListener('submit', onSubmit);
}

function showErrors(errors) {
  for (const el of $$('[data-error]')) el.textContent = errors[el.dataset.error] || '';
  $('#f-title').classList.toggle('is-invalid', !!errors.title);
  $('#f-desc').classList.toggle('is-invalid', !!errors.description);
}

function setStatus(text, kind = '') {
  const s = $('#form-status');
  s.textContent = text;
  s.className = `form-status ${kind ? `is-${kind}` : ''}`;
}

function boxMouth() {
  const r = $('#box3d').getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height * 0.32 };
}

let sending = false;
async function onSubmit(e) {
  e.preventDefault();
  if (sending) return;
  const form = e.currentTarget;
  if (!state.name) { showGate(); return; }
  const input = {
    author: state.name,
    title: $('#f-title').value,
    description: $('#f-desc').value,
    genre: form.querySelector('input[name="genre"]:checked')?.value ?? '',
    hype: $('#f-hype').value,
  };
  const { ok, errors, value } = validateIdea(input);
  showErrors(errors);
  if (!ok) {
    setStatus('Il manque quelque chose. Regarde les champs en rouge.', 'error');
    if (errors.author) showGate(state.name);
    return;
  }

  sending = true;
  const btn = $('#submit-btn');
  btn.disabled = true;
  setStatus('Ouverture de la boîte…');

  const stage = $('.drop__stage');
  const sr = stage.getBoundingClientRect();
  if (sr.top < 60 || sr.bottom > innerHeight) {
    stage.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    await sleep(reducedMotion ? 0 : 650);
  }
  stage.classList.remove('is-closed');
  stage.classList.add('is-open');
  embers.setIntensity(2.4);

  const apiCall = createIdea(value).then((idea) => ({ idea }), (err) => ({ err }));
  await sleep(reducedMotion ? 0 : 300);
  const [res] = await Promise.all([apiCall, throwPaper(btn.getBoundingClientRect(), boxMouth(), value.title)]);
  embers.setIntensity(1);
  const m = boxMouth();

  if (res.err) {
    stage.classList.remove('is-open');
    shockwave(m.x, m.y, 'violet');
    embers.burst(m.x, m.y, { count: 30, speed: 5, colors: ['violet'] });
    setStatus(`${res.err.message} Ton texte est toujours là.`, 'error');
  } else {
    embers.burst(m.x, m.y, { count: 140, speed: 13, spread: Math.PI * 1.2, colors: ['orange', 'gold', 'white'], size: [8, 26] });
    shockwave(m.x, m.y);
    stage.classList.remove('is-open');
    stage.classList.add('is-closed', 'is-gulp');
    setTimeout(() => stage.classList.remove('is-closed', 'is-gulp'), 900);

    state.mine.add(res.idea.id);
    state.ideas = [res.idea, ...state.ideas.filter((i) => i.id !== res.idea.id)];
    renderWall(new Set([res.idea.id]));
    updateCounts();

    form.reset();
    $('#desc-count').textContent = '0 / 2000';
    $('#f-hype').value = 7;
    $('#f-hype').dispatchEvent(new Event('input'));
    setStatus('Idée reçue. La boîte l’a avalée.', 'ok');
    if (isArmand(value.author)) {
      setTimeout(() => { flash(); shake(); }, 300);
      toast('Une idée d’Armand. La boîte frissonne de puissance.');
    } else {
      toast(`« ${value.title} » est dans la boîte !`);
    }
  }
  btn.disabled = false;
  sending = false;
}

/* ═══════════ Le mur ═══════════ */
function cardHtml(i) {
  const g = genreOf(i.genre);
  const st = STATUSES[i.status] ? i.status : 'recue';
  const armand = isArmand(i.author);
  const bars = Array.from({ length: 10 }, (_, k) => `<i class="${k < i.hype ? 'on' : ''}"></i>`).join('');
  const long = [...i.description].length > 240 || i.description.split('\n').length > 5;
  const initial = escapeHtml([...String(i.author).trim()][0]?.toUpperCase() ?? '?');
  const play = st === 'sortie' && i.game_url
    ? `<a class="btn btn--fire card__play" href="${escapeHtml(i.game_url)}" target="_blank" rel="noopener noreferrer"><span>Jouer</span><svg aria-hidden="true"><use href="#i-play"/></svg></a>`
    : '';
  return `
    <article class="card" data-status="${st}" data-id="${escapeHtml(i.id)}">
      <div class="card__top">
        <span class="status">${STATUSES[st].label}</span>
        <span class="genre-tag"><svg aria-hidden="true"><use href="#${g.icon}"/></svg>${escapeHtml(g.label)}</span>
      </div>
      <h3 class="card__title">${escapeHtml(i.title)}</h3>
      <p class="card__desc">${escapeHtml(i.description)}</p>
      ${long ? '<button class="link-btn card__more" type="button">Lire la suite</button>' : ''}
      <div class="hype-meter"><div class="hype-meter__bars" aria-hidden="true">${bars}</div><span>hype ${i.hype}/10</span></div>
      <footer class="card__foot">
        <span class="avatar" aria-hidden="true">${initial}</span>
        <div class="card__who">
          <span class="card__author ${armand ? 'is-armand' : ''}">${escapeHtml(i.author)}</span>${armand ? '<svg class="crown" aria-label="Le créateur"><use href="#i-crown"/></svg>' : ''}
          <time class="card__time" datetime="${escapeHtml(i.created_at)}">${relativeTime(i.created_at)}</time>
        </div>
        ${play}
      </footer>
    </article>`;
}

function renderWall(newIds = new Set()) {
  const grid = $('#wall-grid');
  const list = state.filter === 'all' ? state.ideas : state.ideas.filter((i) => i.status === state.filter);
  $('#wall-loading').hidden = true;
  $('#wall-empty').hidden = !(state.loaded && state.ideas.length === 0);
  if (state.loaded && state.ideas.length > 0 && list.length === 0) {
    grid.innerHTML = `<p class="wall__none">Rien dans cette catégorie pour l'instant.</p>`;
    return;
  }
  grid.innerHTML = list.map(cardHtml).join('');
  $$('.card', grid).forEach((c, k) => {
    c.style.setProperty('--d', `${Math.min(k, 8) * 70}ms`);
    if (newIds.has(c.dataset.id)) c.classList.add('is-new');
    tilt(c, 6);
  });
}

function updateCounts() {
  const by = { total: state.ideas.length, recue: 0, construction: 0, sortie: 0 };
  for (const i of state.ideas) if (by[i.status] !== undefined) by[i.status]++;
  for (const el of $$('[data-count]')) countUp(el, by[el.dataset.count] ?? 0);
}

async function loadIdeas({ silent = false } = {}) {
  try {
    const fresh = await listIdeas();
    const known = new Set(state.ideas.map((i) => i.id));
    const newcomers = state.loaded ? fresh.filter((i) => !known.has(i.id)) : [];
    const changed = !state.loaded || newcomers.length || fresh.length !== state.ideas.length
      || fresh.some((f) => { const o = state.ideas.find((i) => i.id === f.id); return !o || o.status !== f.status || o.game_url !== f.game_url; });
    state.ideas = fresh;
    state.loaded = true;
    $('#wall-error').hidden = true;
    if (changed) {
      renderWall(new Set(newcomers.map((i) => i.id)));
      updateCounts();
    } else {
      for (const t of $$('.card__time')) t.textContent = relativeTime(t.getAttribute('datetime'));
    }
    for (const i of newcomers) {
      if (state.mine.has(i.id)) continue;
      toast(isArmand(i.author) ? `Armand vient de jeter une idée : « ${i.title} »` : `Nouvelle idée de ${i.author} : « ${i.title} »`);
    }
  } catch (err) {
    if (silent && state.loaded) return;
    $('#wall-loading').hidden = true;
    $('#wall-error').hidden = false;
    $('#wall-error-msg').textContent = err.message;
  }
}

function initWall() {
  for (const chip of $$('.wall__filters .chip')) {
    chip.addEventListener('click', () => {
      state.filter = chip.dataset.filter;
      for (const c of $$('.wall__filters .chip')) {
        const on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-selected', String(on));
      }
      renderWall();
    });
  }
  $('#wall-grid').addEventListener('click', (e) => {
    const more = e.target.closest('.card__more');
    if (!more) return;
    const card = more.closest('.card');
    const open = card.classList.toggle('is-expanded');
    more.textContent = open ? 'Réduire' : 'Lire la suite';
  });
  $('#wall-retry').addEventListener('click', () => {
    $('#wall-error').hidden = true;
    $('#wall-loading').hidden = false;
    loadIdeas();
  });
  loadIdeas();
  setInterval(() => { if (!document.hidden) loadIdeas({ silent: true }); }, POLL_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state.loaded) loadIdeas({ silent: true }); });
}

/* ═══════════ Le musée ═══════════ */
function initMuseum() {
  const grid = $('#museum-grid');
  grid.innerHTML = MEMES.map((m, k) => `
    <figure class="meme reveal" tabindex="0" data-k="${k}" style="--d:${(k % 3) * 90}ms">
      <img src="${m.src}" alt="${escapeHtml(m.title)} : ${escapeHtml(m.cap)}" loading="lazy">
      <figcaption><strong>${escapeHtml(m.title)}</strong><span>${escapeHtml(m.cap)}</span></figcaption>
    </figure>`).join('');
  reveal($$('.meme', grid));
  $$('.meme', grid).forEach((f) => tilt(f, 7));

  const lb = $('#lightbox');
  let cur = 0;
  const show = (k) => {
    cur = (k + MEMES.length) % MEMES.length;
    $('#lightbox-img').src = MEMES[cur].src;
    $('#lightbox-img').alt = MEMES[cur].title;
    $('#lightbox-cap').textContent = `${MEMES[cur].title} — ${MEMES[cur].cap}`;
  };
  const open = (k) => { show(k); lb.showModal(); };
  grid.addEventListener('click', (e) => { const f = e.target.closest('.meme'); if (f) open(Number(f.dataset.k)); });
  grid.addEventListener('keydown', (e) => { const f = e.target.closest('.meme'); if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(Number(f.dataset.k)); } });
  lb.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]') || e.target === lb) lb.close();
    else if (e.target.closest('[data-prev]')) show(cur - 1);
    else if (e.target.closest('[data-next]')) show(cur + 1);
  });
  lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
}

/* ═══════════ Mise en route ═══════════ */
function initFx() {
  cursorAura($('.cursor-aura'));
  splitChars($('[data-split]'));
  $$('[data-marquee]').forEach(buildMarquee);
  reveal($$('.reveal'));
  moodOnScroll($$('[data-mood]', $('main')));
  parallax($$('.parallax'));
  $$('.magnetic').forEach((b) => magnetic(b));
  $$('.tilt').forEach((el) => tilt(el, 8));
  const nav = $('#nav');
  addEventListener('scroll', () => nav.classList.toggle('is-scrolled', scrollY > 40), { passive: true });

  // Petit feu d'artifice quand on clique sur l'étoile du logo
  $('.nav__spark').addEventListener('click', (e) => {
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    embers.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 50, speed: 9, angle: Math.PI / 2, spread: Math.PI * 1.6 });
  });
}

initFx();
initGate();
initForm();
initWall();
initMuseum();
