import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildWatch, cleanTitle, notCooking, HIDE, PER_CHANNEL } from './watch.mjs';

test('cooking videos pass; trailers, vlogs, Q&As, podcasts, promos and greetings do not', () => {
  for (const t of ['How to Make Any Thai Curry Like A Pro', 'Restaurant Quality Mapo Tofu!', 'Multipurpose Onion Chutney | Travel Friendly', 'How to Make the Best Greek Tsoureki Easter Bread (all of your questions answered!)', 'The Easiest Noodle Soup You\'ll Ever Make'])
    assert.equal(notCooking(t), '', t);
  const out = {
    "Pati's Mexican Table Season 15: Coahuila - Official Trailer": 'trailer',
    'PanAmericana Season 2 Premiere': 'premiere',
    'PanAmericana S2E3: Arizona (Sneak Peek)': 'preview',
    'Foods of La Frontera Drops in 1 Week!': 'preview',
    'Thailand Vlog: Seafood Feast @ Laem Charoen Seafood': 'vlog',
    'LIVE Q&A - Holiday Cooking Questions!': 'Q&A',
    'Things Bakers Know: the King Arthur Baking Podcast': 'podcast',
    'Just One Cookbook Live Stream': 'livestream',
    '🔴 LIVE Royal Thai Cooking Demo': 'livestream',
    'Our Free 2026 Festive French recipe eBook is here #freebies': 'promo',
    'Happy Father’s Day from Jacques!': 'greeting',
    'Fungal Gourmet: The Reload | Behind the Scenes': 'behind the scenes',
    'Quick chat and channel update': 'channel news',
  };
  for (const [t, why] of Object.entries(out)) assert.equal(notCooking(t), why, t);
});

test('hand lists win over the rules', () => {
  assert.equal(notCooking('The Oldest Winery in The Americas', [...HIDE][0]), 'hidden by hand');
});

test("Shorts lose their hashtags but keep their words", () => {
  assert.equal(cleanTitle('Japanese Kabocha Gratin 🎃 Creamy, Cheesy &amp; Cozy! #shorts'), 'Japanese Kabocha Gratin 🎃 Creamy, Cheesy &amp; Cozy!');
  assert.equal(cleanTitle('The most used herb in French  cuisine #frenchcooking #parsley'), 'The most used herb in French cuisine');
  assert.equal(cleanTitle('#shorts'), '#shorts');
  assert.equal(cleanTitle('Better than Takeout General Tso\'s Chicken!'), "Better than Takeout General Tso's Chicken!");
});

test('watch.json keeps each channel\'s newest cooking uploads, Shorts apart, newest first', () => {
  const rows = {
    a: [
      { id: 'aaaaaaaaaa1', n: 'Mapo Tofu', p: '2026-11-01' },
      { id: 'aaaaaaaaaa2', n: 'Season 2 Official Trailer', p: '2026-11-05' },
      { id: 'aaaaaaaaaa3', n: 'Quick tip #shorts', p: '2026-11-03', sh: 1 },
      { id: 'bad', n: 'broken row' },
      null,
    ],
    b: [{ id: 'bbbbbbbbbb1', n: 'Laab', p: '2026-11-04' }],
  };
  const w = buildWatch([{ id: 'a', name: 'A', creator: 'a-site', cuisine: 'Chinese' }, { id: 'b', name: 'B' }], (id) => rows[id], { built: '2026-12-03' });
  assert.equal(w.version, 1);
  assert.deepEqual(w.channels, [{ id: 'a', name: 'A', creator: 'a-site', cuisine: 'Chinese' }, { id: 'b', name: 'B', creator: 'b' }]);
  assert.deepEqual(w.videos.map((v) => v[2]), ['bbbbbbbbbb1', 'aaaaaaaaaa1']);
  assert.deepEqual(w.shorts, [[0, 'Quick tip', 'aaaaaaaaaa3', '2026-11-03']]);
  assert.deepEqual(w.left, { trailer: 1 });
});

test('a channel is capped at its newest few', () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ id: `v${String(i).padStart(10, '0')}`, n: `Dish ${i}`, p: `2026-01-${String((i % 28) + 1).padStart(2, '0')}` }));
  const w = buildWatch([{ id: 'a', name: 'A' }], () => many);
  assert.equal(w.videos.length, PER_CHANNEL.videos);
});

test('on the real data, Watch leaves out a small share and keeps every channel', { skip: !existsSync('data/htk-yt.json') }, () => {
  const ids = ['htk-yt', 'patijinich-yt', 'kingarthur-yt'];
  const w = buildWatch(ids.map((id) => ({ id, name: id })), (id) => JSON.parse(readFileSync(`data/${id}.json`, 'utf8')));
  for (let ci = 0; ci < ids.length; ci++) assert.ok(w.videos.some((v) => v[0] === ci), ids[ci]);
  for (const v of w.videos) assert.equal(notCooking(v[1], v[2]), '');
});
