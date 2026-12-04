// Watch (/watch/, added 2026-12-03, Kyle's call): the creators' YouTube videos, food and
// cooking only, with Shorts ("Quick tips") on their own shelf. Built at build time from
// public/watch.json, which scripts/build-index.mjs writes with scripts/watch.mjs. The same
// shelves appear on creator pages, cuisine pages and Browse (src/components/VideoShelf.astro).
//
// Imported, not read from disk: the Cloudflare adapter prerenders inside its own runtime.
import watchJson from '../../public/watch.json';
import { CREATORS, pagePath } from './creators';

type Row = [number, string, string, string];
const watch = watchJson as unknown as {
  built: string;
  channels: { id: string; name: string; creator: string; cuisine?: string }[];
  videos: Row[];
  shorts: Row[];
};

export type VideoCard = {
  id: string;
  title: string;
  /** The creator's id (their site's, or the channel's for a channel alone). */
  source: string;
  creatorName: string;
  /** Their page on Recipe Aha, where the ways to back them are. */
  page: string;
  date: string;
  short: boolean;
};

const byId = new Map(CREATORS.map((c) => [c.id, c]));
const card = (short: boolean) => (r: Row): VideoCard => {
  const ch = watch.channels[r[0]];
  const c = byId.get(ch.creator) || byId.get(ch.id);
  return { id: r[2], title: r[1], source: c?.id || ch.creator, creatorName: c?.name || ch.name, page: pagePath(c?.id || ch.creator), date: r[3], short };
};

const VIDEOS = watch.videos.map(card(false));
const SHORTS = watch.shorts.map(card(true));
const cuisineOf = new Map(watch.channels.map((ch) => [ch.creator, ch.cuisine || '']));

/** "Nov 30", or "Nov 30, 2024" when it isn't from the year of the build. */
export function dateWords(d: string, built = watch.built): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  const date = new Date(`${d}T12:00:00Z`);
  const md = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return d.slice(0, 4) === built.slice(0, 4) ? md : `${md}, ${d.slice(0, 4)}`;
}

/**
 * Newest first, cooks taking turns: at most `per` from one creator in a row of `n`, so one
 * busy channel doesn't fill the shelf.
 */
function mixed(list: VideoCard[], n: number, per = 2): VideoCard[] {
  const out: VideoCard[] = [];
  const count = new Map<string, number>();
  for (const v of list) {
    if ((count.get(v.source) || 0) >= per) continue;
    count.set(v.source, (count.get(v.source) || 0) + 1);
    out.push(v);
    if (out.length === n) break;
  }
  return out;
}

/** The newest long videos from across the cooks here. */
export const newest = (n = 12) => mixed(VIDEOS, n);

/** A mix of the newest Quick tips (Shorts). */
export const newestShorts = (n = 12, per = 2) => mixed(SHORTS, n, per);

/** A creator's own newest videos and Shorts, for their page and their shelf on Watch. */
export function forCreator(id: string, n = 12) {
  return { videos: VIDEOS.filter((v) => v.source === id).slice(0, n), shorts: SHORTS.filter((v) => v.source === id).slice(0, n) };
}

/**
 * Videos for a cuisine: from the channels whose creator's main cuisine it is (a video has
 * no cuisine of its own), cooks taking turns. Empty when there aren't enough to fill a shelf.
 */
export function forCuisine(name: string, n = 12): VideoCard[] {
  const list = mixed(VIDEOS.filter((v) => cuisineOf.get(v.source) === name), n, 4);
  return list.length >= MIN_SHELF ? list : [];
}

/** A shelf with fewer than this isn't shown. */
export const MIN_SHELF = 4;

/** Every cuisine with a full shelf, most videos first. */
export function cuisineShelves() {
  const names = [...new Set(watch.channels.map((ch) => ch.cuisine || '').filter(Boolean))];
  return names
    .map((name) => ({ name, videos: forCuisine(name) }))
    .filter((s) => s.videos.length >= MIN_SHELF)
    .sort((a, b) => b.videos.length - a.videos.length || a.name.localeCompare(b.name));
}

/** Every creator with a full shelf of their own, most recent upload first. */
export function creatorShelves() {
  return [...new Set(VIDEOS.map((v) => v.source))]
    .map((id) => ({ id, name: byId.get(id)?.name || id, page: pagePath(id), videos: forCreator(id).videos }))
    .filter((s) => s.videos.length >= MIN_SHELF);
}

export const counts = { videos: VIDEOS.length, shorts: SHORTS.length, cooks: new Set([...VIDEOS, ...SHORTS].map((v) => v.source)).size };
export const SHORTS_ALL = SHORTS;
