// Logique pure de la Boîte Armand (aucun accès au DOM ni au réseau).

export const GENRES = [
  { id: 'obby', label: 'Obby', icon: 'i-obby' },
  { id: 'tycoon', label: 'Tycoon', icon: 'i-tycoon' },
  { id: 'simulateur', label: 'Simulateur', icon: 'i-simu' },
  { id: 'horreur', label: 'Horreur', icon: 'i-horreur' },
  { id: 'pvp', label: 'PvP / Combat', icon: 'i-pvp' },
  { id: 'roleplay', label: 'Roleplay', icon: 'i-roleplay' },
  { id: 'aventure', label: 'Aventure', icon: 'i-aventure' },
  { id: 'autre', label: 'Autre délire', icon: 'i-autre' },
];

export const STATUSES = {
  recue: { label: 'Reçue dans la boîte', tone: 'violet' },
  construction: { label: 'En construction', tone: 'orange' },
  sortie: { label: 'Sortie sur Roblox', tone: 'gold' },
};

export const LIMITS = {
  author: [1, 40],
  title: [3, 80],
  description: [10, 2000],
  hype: [1, 10],
};

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

export function genreOf(id) {
  return GENRES.find((g) => g.id === id) ?? GENRES[GENRES.length - 1];
}

export function validateIdea(input = {}) {
  const value = {
    author: String(input.author ?? '').trim(),
    title: String(input.title ?? '').trim(),
    description: String(input.description ?? '').trim(),
    genre: String(input.genre ?? ''),
    hype: Number(input.hype),
  };
  const errors = {};
  const len = (k) => [...value[k]].length;
  const [aMin, aMax] = LIMITS.author;
  const [tMin, tMax] = LIMITS.title;
  const [dMin, dMax] = LIMITS.description;
  const [hMin, hMax] = LIMITS.hype;

  if (len('author') < aMin || len('author') > aMax) errors.author = `Ton prénom doit faire entre ${aMin} et ${aMax} caractères.`;
  if (len('title') < tMin) errors.title = `Le titre doit faire au moins ${tMin} caractères.`;
  else if (len('title') > tMax) errors.title = `Le titre ne doit pas dépasser ${tMax} caractères.`;
  if (len('description') < dMin) errors.description = `Raconte un peu plus (au moins ${dMin} caractères).`;
  else if (len('description') > dMax) errors.description = `Trop long ! ${dMax} caractères max.`;
  if (!GENRES.some((g) => g.id === value.genre)) errors.genre = 'Choisis un type de jeu.';
  if (!Number.isInteger(value.hype) || value.hype < hMin || value.hype > hMax) errors.hype = `La hype va de ${hMin} à ${hMax}.`;

  return { ok: Object.keys(errors).length === 0, errors, value };
}

const shortDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

export function relativeTime(date, now = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const s = Math.max(0, Math.round((now.getTime() - d.getTime()) / 1000));
  if (s < 60) return "à l'instant";
  const m = Math.floor(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const days = Math.floor(h / 24);
  if (days === 1) return 'hier';
  if (days < 7) return `il y a ${days} j`;
  return shortDate.format(d);
}

export function normalizeName(name) {
  return String(name ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();
}

export function isArmand(name) {
  return normalizeName(name) === 'armand';
}
