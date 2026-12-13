// Le Coffre — gestion des idées (statuts, lien du jeu, suppression)
import { STATUSES, escapeHtml, relativeTime, genreOf, normalizeName } from './ideas.js';
import { listIdeas, adminCheck, adminUpdate, adminDelete } from './api.js';
import { startEmbers, flash, shockwave, toast, sleep, countUp } from './fx.js';

const $ = (s, r = document) => r.querySelector(s);
const CODE_KEY = 'boite.admin';
const embers = startEmbers($('#embers'));
let code = '';
let ideas = [];

function readCode() { try { return sessionStorage.getItem(CODE_KEY) || ''; } catch { return ''; } }
function saveCode(c) { try { if (c) sessionStorage.setItem(CODE_KEY, c); else sessionStorage.removeItem(CODE_KEY); } catch { /* rien */ } }

function setStatus(text, kind = '') {
  const s = $('#vault-status');
  s.textContent = text;
  s.className = `form-status ${kind ? `is-${kind}` : ''}`;
}

async function unlock(c, { animate = true } = {}) {
  const ok = await adminCheck(c);
  if (!ok) return false;
  code = c;
  saveCode(c);
  if (animate) {
    const vault = $('#vault');
    vault.classList.add('is-unlocking');
    const r = $('.vault__img').getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    shockwave(x, y);
    embers.burst(x, y, { count: 150, speed: 15, colors: ['orange', 'gold', 'white', 'violet'] });
    await sleep(900);
    flash();
    await sleep(250);
    vault.classList.remove('is-unlocking');
  }
  $('#vault').hidden = true;
  $('#console').hidden = false;
  $('#logout').hidden = false;
  document.body.dataset.mood = 'orange';
  await refresh();
  return true;
}

function rowHtml(i, k) {
  const g = genreOf(i.genre);
  const options = Object.entries(STATUSES).map(([id, s]) => `<option value="${id}" ${id === i.status ? 'selected' : ''}>${s.label}</option>`).join('');
  return `
    <article class="row" data-id="${escapeHtml(i.id)}" data-status="${escapeHtml(i.status)}" style="--d:${Math.min(k, 10) * 40}ms">
      <div>
        <p class="row__meta"><strong>${escapeHtml(i.author)}</strong> · ${relativeTime(i.created_at)} · ${escapeHtml(g.label)} · hype ${i.hype}/10</p>
        <h2 class="row__title">${escapeHtml(i.title)}</h2>
        <p class="row__desc">${escapeHtml(i.description)}</p>
      </div>
      <div class="row__ctrl">
        <label class="sr-only" for="st-${escapeHtml(i.id)}">Statut</label>
        <select class="field" id="st-${escapeHtml(i.id)}" data-role="status">${options}</select>
        <label class="sr-only" for="url-${escapeHtml(i.id)}">Lien du jeu Roblox</label>
        <input class="field" id="url-${escapeHtml(i.id)}" data-role="url" type="url" placeholder="https://www.roblox.com/games/…" value="${escapeHtml(i.game_url ?? '')}">
        <div class="row__btns">
          <button class="btn btn--fire" type="button" data-action="save"><span>Enregistrer</span></button>
          <button class="btn btn--danger" type="button" data-action="delete"><span>Supprimer</span></button>
        </div>
      </div>
    </article>`;
}

function render() {
  const q = normalizeName($('#search').value);
  const list = q ? ideas.filter((i) => normalizeName(`${i.title} ${i.author} ${i.description}`).includes(q)) : ideas;
  $('#list').innerHTML = list.length ? list.map(rowHtml).join('') : '<p class="console__empty">Aucune idée trouvée.</p>';
  const by = { total: ideas.length, recue: 0, construction: 0, sortie: 0 };
  for (const i of ideas) if (by[i.status] !== undefined) by[i.status]++;
  $('#stats').innerHTML = [['total', 'idées'], ['recue', 'reçues'], ['construction', 'en construction'], ['sortie', 'sorties']]
    .map(([k, l]) => `<div><dt>${l}</dt><dd data-k="${k}">0</dd></div>`).join('');
  for (const dd of document.querySelectorAll('#stats dd')) countUp(dd, by[dd.dataset.k], 900);
}

async function refresh() {
  try {
    ideas = await listIdeas();
    render();
  } catch (err) {
    $('#list').innerHTML = `<p class="console__empty">${escapeHtml(err.message)}</p>`;
  }
}

function lock() {
  code = '';
  saveCode('');
  $('#console').hidden = true;
  $('#vault').hidden = false;
  $('#logout').hidden = true;
  $('#code').value = '';
  document.body.dataset.mood = 'violet';
}

$('#vault-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const c = $('#code').value;
  if (!c) return;
  setStatus('Vérification…');
  try {
    const ok = await unlock(c);
    if (!ok) {
      setStatus('Mauvais code. Le coffre reste fermé.', 'error');
      const v = $('#vault');
      v.classList.remove('is-denied'); void v.offsetWidth; v.classList.add('is-denied');
    } else setStatus('');
  } catch (err) {
    setStatus(err.message, 'error');
  }
});

$('#logout').addEventListener('click', lock);
$('#search').addEventListener('input', render);

$('#list').addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const row = btn.closest('.row');
  const id = row.dataset.id;
  const idea = ideas.find((i) => i.id === id);
  btn.disabled = true;
  try {
    if (btn.dataset.action === 'save') {
      const status = row.querySelector('[data-role="status"]').value;
      const url = row.querySelector('[data-role="url"]').value.trim();
      if (url && !/^https:\/\/\S+$/.test(url)) throw new Error('Le lien doit commencer par https://');
      await adminUpdate(code, id, { status, game_url: url || null });
      const r = btn.getBoundingClientRect();
      embers.burst(r.left + r.width / 2, r.top, { count: status === 'sortie' ? 120 : 40, speed: status === 'sortie' ? 12 : 7, colors: status === 'sortie' ? ['gold', 'white', 'orange'] : ['orange', 'gold'] });
      if (status === 'sortie') { shockwave(r.left + r.width / 2, r.top); flash(); }
      toast(status === 'sortie' ? `« ${idea.title} » est SORTIE sur Roblox !` : `« ${idea.title} » : ${STATUSES[status].label.toLowerCase()}.`);
      await refresh();
    } else if (btn.dataset.action === 'delete') {
      if (!confirm(`Supprimer définitivement « ${idea.title} » de ${idea.author} ? Impossible de revenir en arrière.`)) return;
      await adminDelete(code, id);
      toast('Idée supprimée.');
      await refresh();
    }
  } catch (err) {
    toast(err.message);
    if (/incorrect|verrouillée/i.test(err.message)) lock();
  } finally {
    btn.disabled = false;
  }
});

const saved = readCode();
if (saved) unlock(saved, { animate: false }).then((ok) => { if (!ok) lock(); }).catch(() => lock());
