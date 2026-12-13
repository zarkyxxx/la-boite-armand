import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, validateIdea, relativeTime, isArmand, GENRES, STATUSES } from '../js/ideas.js';

const valid = { author: '  Armand ', title: '  Obby de lave ', description: 'Un obby où la lave monte toutes les 30 secondes.', genre: 'obby', hype: '9' };

test('escapeHtml neutralise le HTML', () => {
  assert.equal(escapeHtml('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
  assert.equal(escapeHtml("l'idée & co"), 'l&#39;idée &amp; co');
  assert.equal(escapeHtml(null), '');
});

test('validateIdea accepte un cas valide et nettoie', () => {
  const r = validateIdea(valid);
  assert.equal(r.ok, true);
  assert.deepEqual(r.errors, {});
  assert.deepEqual(r.value, { author: 'Armand', title: 'Obby de lave', description: 'Un obby où la lave monte toutes les 30 secondes.', genre: 'obby', hype: 9 });
});

test('validateIdea rejette les champs hors bornes', () => {
  assert.ok(validateIdea({ ...valid, title: 'ab' }).errors.title);
  assert.ok(validateIdea({ ...valid, title: 'x'.repeat(81) }).errors.title);
  assert.ok(validateIdea({ ...valid, description: 'trop court' .slice(0, 9) }).errors.description);
  assert.ok(validateIdea({ ...valid, genre: 'fps' }).errors.genre);
  assert.ok(validateIdea({ ...valid, hype: 11 }).errors.hype);
  assert.ok(validateIdea({ ...valid, hype: 0 }).errors.hype);
  assert.ok(validateIdea({ ...valid, author: '   ' }).errors.author);
  assert.equal(validateIdea({ ...valid, title: 'ab' }).ok, false);
});

test('relativeTime', () => {
  const now = new Date('2026-12-13T20:00:00Z');
  const ago = (s) => new Date(now.getTime() - s * 1000);
  assert.equal(relativeTime(ago(30), now), "à l'instant");
  assert.equal(relativeTime(ago(5 * 60), now), 'il y a 5 min');
  assert.equal(relativeTime(ago(3 * 3600), now), 'il y a 3 h');
  assert.equal(relativeTime(ago(26 * 3600), now), 'hier');
  assert.equal(relativeTime(ago(4 * 86400), now), 'il y a 4 j');
  assert.equal(relativeTime(ago(20 * 86400), now), '23 nov.');
  assert.equal(relativeTime(ago(5 * 60).toISOString(), now), 'il y a 5 min');
});

test('isArmand', () => {
  assert.equal(isArmand(' ARMAND '), true);
  assert.equal(isArmand('Ârmand'), true);
  assert.equal(isArmand('armand'), true);
  assert.equal(isArmand('Arnaud'), false);
  assert.equal(isArmand(''), false);
});

test('listes de référence', () => {
  assert.deepEqual(GENRES.map((g) => g.id), ['obby', 'tycoon', 'simulateur', 'horreur', 'pvp', 'roleplay', 'aventure', 'autre']);
  assert.deepEqual(Object.keys(STATUSES), ['recue', 'construction', 'sortie']);
});
