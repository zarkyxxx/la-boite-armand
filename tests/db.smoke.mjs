// Test de fumée contre la vraie base. Lancer avec : ADMIN_CODE=... node tests/db.smoke.mjs
// Ne fait pas partie de `npm test` (il touche la base en ligne et nettoie derrière lui).
import assert from 'node:assert/strict';
import { SUPABASE_URL, SUPABASE_KEY } from '../js/config.js';
import { listIdeas, createIdea, adminCheck, adminUpdate, adminDelete } from '../js/api.js';

const code = process.env.ADMIN_CODE;
if (!code) throw new Error('ADMIN_CODE manquant');
const raw = (path, init = {}) =>
  fetch(`${SUPABASE_URL}${path}`, { ...init, headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(init.headers ?? {}) } });

const created = [];
try {
  // 1. dépôt valide
  const idea = await createIdea({ author: 'Test', title: 'Idée de test', description: 'Ceci est une idée de test automatique.', genre: 'obby', hype: 7 });
  created.push(idea.id);
  assert.equal(idea.status, 'recue');
  console.log('ok 1 - dépôt valide');

  // 2. visible en lecture
  assert.ok((await listIdeas()).some((i) => i.id === idea.id));
  console.log('ok 2 - lecture publique');

  // 3. dépôt avec statut forcé → refusé
  const forced = await raw('/rest/v1/ideas', { method: 'POST', body: JSON.stringify({ author: 'Pirate', title: 'Triche', description: 'Je force le statut sortie.', genre: 'obby', hype: 5, status: 'sortie' }) });
  assert.ok(!forced.ok, `attendu un refus, reçu ${forced.status}`);
  console.log('ok 3 - statut forcé refusé', forced.status);

  // 4. PATCH anonyme → rien ne change
  const patch = await raw(`/rest/v1/ideas?id=eq.${idea.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'sortie' }) });
  const after = (await listIdeas()).find((i) => i.id === idea.id);
  assert.equal(after.status, 'recue', `PATCH a modifié la ligne (HTTP ${patch.status})`);
  console.log('ok 4 - PATCH anonyme sans effet', patch.status);

  // 5. DELETE anonyme → rien ne disparaît
  await raw(`/rest/v1/ideas?id=eq.${idea.id}`, { method: 'DELETE' });
  assert.ok((await listIdeas()).some((i) => i.id === idea.id));
  console.log('ok 5 - DELETE anonyme sans effet');

  // 6. mauvais code admin
  assert.equal(await adminCheck('mauvais-code'), false);
  await assert.rejects(adminUpdate('mauvais-code', idea.id, { status: 'sortie' }), /incorrect/);
  console.log('ok 6 - mauvais code refusé');

  // 7. bon code : statut + lien
  assert.equal(await adminCheck(code), true);
  await adminUpdate(code, idea.id, { status: 'sortie', game_url: 'https://www.roblox.com/games/1' });
  const updated = (await listIdeas()).find((i) => i.id === idea.id);
  assert.equal(updated.status, 'sortie');
  assert.equal(updated.game_url, 'https://www.roblox.com/games/1');
  console.log('ok 7 - admin change le statut');

  // 8. texte piégé stocké tel quel
  const xss = await createIdea({ author: '<b>x</b>', title: '<script>alert(1)</script>', description: '"quotes" & <img src=x onerror=alert(1)>', genre: 'autre', hype: 1 });
  created.push(xss.id);
  assert.equal(xss.title, '<script>alert(1)</script>');
  console.log('ok 8 - texte piégé stocké brut (échappé à l’affichage)');
} finally {
  for (const id of created) await adminDelete(code, id);
  console.log(`nettoyage : ${created.length} idée(s) supprimée(s)`);
}
