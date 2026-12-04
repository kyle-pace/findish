// Watch (/watch/, added 2026-12-03, Kyle's call): the creators' YouTube videos, food and
// cooking only, with Shorts on their own shelf. The index build (scripts/build-index.mjs)
// calls buildWatch() and writes public/watch.json, which src/lib/watch.ts reads at build time.
//
// "Food and cooking only" is a best guess from titles, like the diet flags: rules for the
// kinds of upload that aren't cooking (trailers and premieres, vlogs, Q&As, podcasts,
// livestreams, giveaways, channel news, promos), plus HIDE for anything the rules miss and
// KEEP for anything they catch wrongly, both by video id. Nothing here changes the search,
// which keeps every long video a channel posts.

/** Words that mark an upload as something other than cooking. Checked against the title. */
const NOT_COOKING = [
  [/\btrailers?\b/i, 'trailer'],
  [/\bpremiere\b/i, 'premiere'],
  [/\bsneak (peek|preview)\b/i, 'preview'],
  [/\bteaser\b/i, 'preview'],
  [/\bcoming soon\b/i, 'preview'],
  [/\bdrops in \d/i, 'preview'],
  [/\bit[’']?s here!/i, 'promo'],
  [/\bvlogs?\b|\bvlogger\b/i, 'vlog'],
  [/\bbehind the scenes\b/i, 'behind the scenes'],
  [/\bq ?& ?a\b|\bq and a\b|\bask me anything\b/i, 'Q&A'],
  [/\bpodcast\b/i, 'podcast'],
  [/\blive ?stream|🔴|^\W*live\b/i, 'livestream'],
  [/\bgiveaway\b/i, 'giveaway'],
  [/\bchannel update\b/i, 'channel news'],
  [/\bmerch\b/i, 'promo'],
  [/\be-?book\b/i, 'promo'],
  [/\bpre-?order\b/i, 'promo'],
  [/\bbook tour\b/i, 'promo'],
  [/\bsubscribe\b/i, 'promo'],
  [/\bunboxing\b/i, 'promo'],
  [/\bbloopers?\b/i, 'outtakes'],
  [/#ad\b|\bsponsored\b/i, 'promo'],
  [/\bhappy (father|mother)[’']?s day\b|\bhappy (new year|holidays)\b/i, 'greeting'],
];

/** Video ids the rules let through that aren't cooking (a travel clip, a thank-you). Add with a note. */
export const HIDE = new Set([
  'wrGelJkSBzE', // Pati Jinich, "The Oldest Winery in The Americas": a travel clip
]);

/** Video ids the rules caught that are cooking after all. */
export const KEEP = new Set([]);

/** Why a title isn't cooking ("trailer", "vlog"), or '' when it is. */
export function notCooking(title = '', id = '') {
  if (KEEP.has(id)) return '';
  if (HIDE.has(id)) return 'hidden by hand';
  for (const [re, why] of NOT_COOKING) if (re.test(title)) return why;
  return '';
}

/** A title without the hashtags creators add for YouTube ("#shorts", "#cooking"). */
export function cleanTitle(title = '') {
  const t = title
    .replace(/(^|\s)#[\p{L}\p{N}_]+/gu, ' ')
    .replace(/\s+([|:\-–—])\s*$/u, '')
    .replace(/\s+/g, ' ')
    .trim();
  return t || title.trim();
}

/** How many of each channel's newest uploads go in watch.json. */
export const PER_CHANNEL = { videos: 24, shorts: 12 };

/**
 * watch.json from the channels and each one's data file rows ({ id, n, p, sh? }, newest
 * first or not). Channels are { id, name, creator, cuisine }; `creator` is the creator id the
 * channel belongs to (its site's, or its own for a channel alone).
 *   { version: 1, built, channels: [{ id, name, creator, cuisine }],
 *     videos: [[channel, title, id, date]], shorts: [[channel, title, id, date]],
 *     left: { [why]: count } }
 * Rows are newest first across all channels. One bad row is skipped, not fatal.
 */
export function buildWatch(channels, rowsFor, { built = '', decode = (s) => s } = {}) {
  const out = { version: 1, built, channels: [], videos: [], shorts: [], left: {} };
  channels.forEach((ch, ci) => {
    out.channels.push({ id: ch.id, name: ch.name, creator: ch.creator || ch.id, ...(ch.cuisine ? { cuisine: ch.cuisine } : {}) });
    const rows = (rowsFor(ch.id) || [])
      .filter((r) => r && typeof r.id === 'string' && /^[\w-]{11}$/.test(r.id) && typeof r.n === 'string')
      .sort((a, b) => String(b.p || '').localeCompare(String(a.p || '')));
    const take = { videos: [], shorts: [] };
    for (const r of rows) {
      const kind = r.sh ? 'shorts' : 'videos';
      if (take[kind].length >= PER_CHANNEL[kind]) continue;
      const title = decode(r.n);
      const why = notCooking(title, r.id);
      if (why) {
        out.left[why] = (out.left[why] || 0) + 1;
        continue;
      }
      take[kind].push([ci, cleanTitle(title), r.id, r.p || '']);
    }
    out.videos.push(...take.videos);
    out.shorts.push(...take.shorts);
  });
  const newest = (a, b) => b[3].localeCompare(a[3]);
  out.videos.sort(newest);
  out.shorts.sort(newest);
  return out;
}
