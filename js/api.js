// Accès à la base Supabase (PostgREST) sans bibliothèque.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const COLUMNS = 'id,created_at,author,title,description,genre,hype,status,game_url';

async function call(path, { method = 'GET', body, prefer, timeoutMs = 12000 } = {}) {
  const headers = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
  if (prefer) headers.Prefer = prefer;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch {
    throw new Error('La boîte ne répond pas. Vérifie ta connexion et réessaie.');
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = data?.message ?? '';
    if (/déborde|verrouillée|essais/i.test(msg)) throw new Error(msg);
    if (res.status === 401 || res.status === 403 || /row-level security/i.test(msg)) throw new Error("La boîte a refusé (accès non autorisé).");
    if (/check constraint/i.test(msg)) throw new Error('Un champ ne respecte pas les règles (longueur ou type).');
    throw new Error(`La boîte a planté (${res.status}). Réessaie dans un instant.`);
  }
  return data;
}

export function listIdeas() {
  return call(`/rest/v1/ideas?select=${COLUMNS}&order=created_at.desc&limit=500`);
}

export async function createIdea(value) {
  const rows = await call(`/rest/v1/ideas?select=${COLUMNS}`, {
    method: 'POST',
    body: value,
    prefer: 'return=representation',
  });
  return rows[0];
}

export function adminCheck(code) {
  return call('/rest/v1/rpc/admin_check', { method: 'POST', body: { p_code: code } });
}

export async function adminUpdate(code, id, { status, game_url = null }) {
  const ok = await call('/rest/v1/rpc/admin_update_idea', {
    method: 'POST',
    body: { p_code: code, p_id: id, p_status: status, p_game_url: game_url },
  });
  if (ok !== true) throw new Error('Code admin incorrect.');
}

export async function adminDelete(code, id) {
  const ok = await call('/rest/v1/rpc/admin_delete_idea', {
    method: 'POST',
    body: { p_code: code, p_id: id },
  });
  if (ok !== true) throw new Error('Code admin incorrect.');
}
