// The pairings on ingredient pages (src/lib/pairings.mjs): a made-up index for the rules, then
// the real one for sense.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildPairings, STAPLES } from './pairings.mjs';

const catalog = {
  tofu: {}, miso: {}, sake: {}, salt: {}, cheese: {}, parmesan: { parent: 'cheese' }, basil: {}, pasta: {}, beans: {}, egg: {},
};
// Rows: [site, name, link, minutes, cuisine, [ingredient positions]]
const ing = ['tofu', 'miso', 'sake', 'salt', 'cheese', 'parmesan', 'basil', 'pasta', 'beans', 'egg'].map((id) => [id, id[0].toUpperCase() + id.slice(1)]);
const P = Object.fromEntries(ing.map((g, i) => [g[0], i]));
const row = (site, ids) => [site, 'x', 'x', 0, '', ids.map((id) => P[id])];
const recipes = [];
// tofu + miso on two sites, five times; sake with miso on one site only
for (let i = 0; i < 6; i++) recipes.push(row(i % 2 ? 'a' : 'b', ['tofu', 'miso', 'salt']));
for (let i = 0; i < 6; i++) recipes.push(row('a', ['miso', 'sake']));
// parmesan with its parent cheese, and basil
for (let i = 0; i < 6; i++) recipes.push(row(i % 2 ? 'a' : 'b', ['parmesan', 'cheese', 'basil', 'pasta']));
// filler so nothing is in everything
for (let i = 0; i < 40; i++) recipes.push(row(i % 2 ? 'a' : 'b', ['beans', 'egg']));
const made = buildPairings({ ing, recipes }, catalog);

test('a pairing seen on two sites is kept', () => {
  assert.ok(made.get('tofu').some((x) => x.id === 'miso'));
});
test('one site alone never makes a pairing', () => {
  assert.ok(!(made.get('miso') || []).some((x) => x.id === 'sake'));
});
test('staples are never pairings', () => {
  for (const list of made.values()) for (const x of list) assert.ok(!STAPLES.has(x.id));
});
test('an ingredient never pairs with its own parent or kind', () => {
  assert.ok(!(made.get('parmesan') || []).some((x) => x.id === 'cheese'));
  assert.ok(!(made.get('cheese') || []).some((x) => x.id === 'parmesan'));
});

const indexPath = new URL('../../public/index.json', import.meta.url);
test('the real index gives sensible pairings', { skip: !existsSync(indexPath) && 'no built index' }, () => {
  const index = JSON.parse(readFileSync(indexPath, 'utf8'));
  const real = JSON.parse(readFileSync(new URL('../../vendor/kitchen-catalog/catalog.json', import.meta.url), 'utf8')).items;
  const m = buildPairings(index, real);
  for (const id of ['tofu', 'pork', 'lamb', 'basil']) {
    const list = m.get(id) || [];
    assert.ok(list.length >= 3, `${id} has ${list.length} pairings`);
    assert.ok(list.length <= 8);
    for (const x of list) assert.ok(['strong', 'good'].includes(x.band) && x.together >= 3 && x.id !== id);
  }
});
