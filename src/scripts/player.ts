// The video player and the shelves' buttons, on every page with videos (src/components/
// VideoShelf.astro, and the search page's video rows). A video opens in YouTube's privacy-
// enhanced player (youtube-nocookie.com) in a dialog over the page; it doesn't start by
// itself, because YouTube doesn't count an autoplayed embed as a view, and the views are the
// creator's. Without this script every card is a plain link to the video on YouTube.
//
// Shuffle (2026-12-03, Kyle's call over a swipe feed that autoplays): when a Short is open,
// "Next Short" brings up a random Short from any cook on Recipe Aha (from /watch.json,
// fetched the first time), and "Previous" goes back through the ones seen. The arrow keys and
// a swipe on the player's own space do the same. Each one still waits for a tap on play, so
// every view counts for the cook. No Short comes round twice until all of them have. A
// "Shuffle Shorts" button (data-shuffle) starts it from a random one.
//
// Events (nothing typed):
//   Opened Video             video_kind (video, short), source, opened_from (shuffle when it
//                            came from Next Short or Shuffle Shorts), position (in its shelf,
//                            or how far into the shuffle), shelf
//   Started Shorts Shuffle   opened_from: the page the Shuffle Shorts button was on
//   Opened Video On YouTube  video_kind, source (the player's own "Watch on YouTube")
//   Opened Creator Page      source, opened_from: player
//   Opened Watch             opened_from: the page a shelf's "More on Watch" was on (cuisine, creator, browse)
import { track } from 'kp-design/analytics';

type Clip = { id: string; title: string; name: string; source: string; page: string; short: boolean };

let dialog: HTMLDialogElement | null = null;
let last: HTMLElement | null = null;
let current: Clip | null = null;

// The shuffle: every Short in random order (the deck), and the ones seen so far this time.
let deck: Clip[] | null = null;
let deckLoading: Promise<Clip[]> | null = null;
let seen: Clip[] = [];
let at = -1;

const hrefOf = (c: Clip) => (c.short ? `https://www.youtube.com/shorts/${c.id}` : `https://www.youtube.com/watch?v=${c.id}`);

function shuffle<T>(xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

/** Every Short on Recipe Aha, from /watch.json (scripts/watch.mjs), in random order. */
function loadDeck(): Promise<Clip[]> {
  deckLoading ||= fetch('/watch.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((w: any) => {
      const chans: any[] = Array.isArray(w?.channels) ? w.channels : [];
      const rows: any[] = Array.isArray(w?.shorts) ? w.shorts : [];
      return shuffle(
        rows
          .filter((r) => Array.isArray(r) && chans[r[0]] && /^[\w-]{11}$/.test(String(r[2])))
          .map((r): Clip => {
            const ch = chans[r[0]];
            const source = String(ch.creator || ch.id);
            return { id: String(r[2]), title: String(r[1]), name: String(ch.name), source, page: `/creators/${source.replace(/-yt$/, '')}/`, short: true };
          }),
      );
    })
    .catch(() => {
      deckLoading = null; // try again next time
      return [] as Clip[];
    });
  return deckLoading;
}

/** A Short not seen yet this time round; a fresh round once every one has been. */
async function nextFromDeck(): Promise<Clip | null> {
  deck ||= await loadDeck();
  if (!deck.length) return null;
  const shown = new Set(seen.map((c) => c.id));
  let pick = deck.find((c) => !shown.has(c.id));
  if (!pick) {
    seen = current ? [current] : [];
    at = seen.length - 1;
    shuffle(deck);
    pick = deck.find((c) => c.id !== current?.id) || deck[0];
  }
  return pick;
}

function build(): HTMLDialogElement {
  const d = document.createElement('dialog');
  d.className = 'player';
  d.setAttribute('aria-labelledby', 'player-title');
  d.innerHTML = `<div class="frame"></div>
    <h2 id="player-title"></h2>
    <p class="who"></p>
    <div class="steps" hidden>
      <button type="button" class="prev" aria-keyshortcuts="ArrowUp ArrowLeft">Previous</button>
      <button type="button" class="next" aria-keyshortcuts="ArrowDown ArrowRight">Next Short</button>
      <p class="said visually-hidden" role="status" aria-live="polite"></p>
    </div>
    <div class="acts">
      <a class="yt" href="#">Watch on YouTube</a>
      <a class="back" href="#"></a>
      <button type="button" class="close">Close</button>
    </div>`;
  d.querySelector('.close')!.addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => {
    if (e.target === d) d.close(); // a tap on the dimmed page
  });
  d.addEventListener('close', () => {
    d.querySelector('.frame')!.replaceChildren(); // stops the video
    if (last?.isConnected) last.focus();
  });
  d.querySelector('.next')!.addEventListener('click', () => step(1));
  d.querySelector('.prev')!.addEventListener('click', () => step(-1));
  // The arrow keys step through Shorts while focus is on the player's own controls (inside
  // the video they belong to YouTube's player, which this page can't see into).
  d.addEventListener('keydown', (e) => {
    if (!current?.short) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') step(1, e);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') step(-1, e);
  });
  // A swipe up or down on the player's own space (the video keeps its own touches).
  let y0 = 0;
  d.addEventListener('touchstart', (e) => (y0 = e.touches[0].clientY), { passive: true });
  d.addEventListener('touchend', (e) => {
    const dy = e.changedTouches[0].clientY - y0;
    if (current?.short && Math.abs(dy) > 60) step(dy < 0 ? 1 : -1);
  });
  d.querySelector('.yt')!.addEventListener('click', () => track('Opened Video On YouTube', { video_kind: current?.short ? 'short' : 'video', source: current?.source || '' }));
  d.querySelector('.back')!.addEventListener('click', () => track('Opened Creator Page', { source: current?.source || '', opened_from: 'player' }));
  document.body.append(d);
  return d;
}

/** Puts one video in the player. */
function show(c: Clip) {
  dialog ||= build();
  current = c;
  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube-nocookie.com/embed/${c.id}?rel=0&playsinline=1`;
  frame.title = `${c.title}, on YouTube`;
  frame.allow = 'encrypted-media; picture-in-picture; fullscreen; web-share';
  frame.allowFullscreen = true;
  // YouTube's player needs to know which site it's on (it refuses to play with no referrer).
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  dialog.classList.toggle('tall', c.short);
  dialog.querySelector('.frame')!.replaceChildren(frame);
  dialog.querySelector('#player-title')!.textContent = c.title;
  dialog.querySelector('.who')!.textContent = c.name;
  dialog.querySelector<HTMLAnchorElement>('.yt')!.href = hrefOf(c);
  const back = dialog.querySelector<HTMLAnchorElement>('.back')!;
  back.hidden = !c.page;
  if (c.page) {
    back.href = c.page;
    back.textContent = `Ways to back ${c.name}`;
  }
  dialog.querySelector<HTMLElement>('.steps')!.hidden = !c.short;
  dialog.querySelector<HTMLButtonElement>('.prev')!.disabled = at <= 0;
}

let stepping = false;
async function step(dir: 1 | -1, e?: Event) {
  e?.preventDefault();
  if (!dialog || !current || stepping) return;
  let c: Clip | null = null;
  if (dir < 0) {
    if (at <= 0) return;
    c = seen[--at];
  } else if (at < seen.length - 1) {
    c = seen[++at];
  } else {
    stepping = true;
    c = await nextFromDeck();
    stepping = false;
    if (!c) {
      dialog.querySelector('.said')!.textContent = 'No more Shorts could be loaded just now.';
      return;
    }
    seen.push(c);
    at = seen.length - 1;
    track('Opened Video', { video_kind: 'short', source: c.source, opened_from: 'shuffle', position: at });
  }
  show(c);
  dialog.querySelector('.said')!.textContent = `${c.title}, from ${c.name}.`;
}

function fromCard(a: HTMLAnchorElement): Clip | null {
  const d = a.dataset;
  if (!/^[\w-]{11}$/.test(d.video || '')) return null;
  return {
    id: d.video!,
    title: a.querySelector('.vt')?.textContent?.trim() || a.textContent?.trim() || 'Video',
    name: d.creatorName || '',
    source: d.source || '',
    page: d.page || '',
    short: d.kind === 'short',
  };
}

export function openVideo(a: HTMLAnchorElement, from: string) {
  const c = fromCard(a);
  if (!c) return false;
  last = a;
  seen = c.short ? [c] : [];
  at = c.short ? 0 : -1;
  show(c);
  dialog!.showModal();
  dialog!.querySelector<HTMLElement>('.close')!.focus();
  const shelf = a.closest<HTMLElement>('[data-shelf]')?.dataset.shelf;
  track('Opened Video', { video_kind: c.short ? 'short' : 'video', source: c.source, opened_from: from, position: Number(a.dataset.pos || 0), ...(shelf ? { shelf } : {}) });
  if (c.short) loadDeck(); // so Next Short is quick
  return true;
}

/** "Shuffle Shorts": a random Short from any cook, with Next Short from there. */
async function startShuffle(button: HTMLElement) {
  last = button;
  seen = [];
  at = -1;
  current = null;
  const c = await nextFromDeck();
  if (!c) {
    location.href = (button as HTMLAnchorElement).href || '/watch/shorts/'; // no list: just go to the page
    return;
  }
  seen = [c];
  at = 0;
  show(c);
  dialog!.showModal();
  dialog!.querySelector<HTMLElement>('.next')!.focus();
  track('Started Shorts Shuffle', { opened_from: button.dataset.shuffle || 'page' });
  track('Opened Video', { video_kind: 'short', source: c.source, opened_from: 'shuffle', position: 0 });
}

/** Wire every shelf on the page: cards open the player, Back and Forward scroll the row. */
export function initShelves() {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || (e as MouseEvent).button || (e as MouseEvent).metaKey || (e as MouseEvent).ctrlKey || (e as MouseEvent).shiftKey) return;
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a.vcard');
    if (a) {
      const from = a.closest<HTMLElement>('[data-from]')?.dataset.from || 'page';
      if (openVideo(a, from)) e.preventDefault();
      return;
    }
    const s = (e.target as HTMLElement).closest<HTMLElement>('[data-shuffle]');
    if (s) {
      e.preventDefault();
      startShuffle(s);
      return;
    }
    const w = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-watch-link]');
    if (w) {
      track('Opened Watch', { opened_from: w.dataset.watchLink });
      return;
    }
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.vnav');
    if (b) {
      const t = b.closest('.vshelf')?.querySelector<HTMLElement>('.vtrack');
      if (t) t.scrollBy({ left: t.clientWidth * 0.85 * Number(b.dataset.dir), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  });
  // Show the buttons only where a row is wider than the screen.
  const fit = () => {
    for (const s of document.querySelectorAll<HTMLElement>('.vshelf')) {
      const t = s.querySelector<HTMLElement>('.vtrack');
      const over = !!t && t.scrollWidth > t.clientWidth + 4;
      for (const b of s.querySelectorAll<HTMLButtonElement>('.vnav')) b.hidden = !over;
    }
  };
  fit();
  addEventListener('resize', fit, { passive: true });
  // A thumbnail YouTube doesn't have comes back as its small grey stand-in (120 by 90, with a
  // 404 the browser still draws): the video has gone private or been removed since the weekly
  // crawl, so its card is left out.
  const check = (img: HTMLImageElement) => {
    if (!img.closest('.vcard') || !img.complete || img.naturalWidth !== 120 || img.naturalHeight !== 90) return;
    // The large picture at the top of Watch asks for the bigger thumbnail, which not every
    // video has: fall back to the standard one before giving up on the video.
    if (/\/sddefault\.jpg$/.test(img.src)) img.src = img.src.replace('/sddefault.jpg', '/hqdefault.jpg');
    else {
      const holder = img.closest<HTMLElement>('li, [data-feat]');
      if (holder) holder.hidden = true;
    }
  };
  document.addEventListener('load', (e) => (e.target as HTMLElement).tagName === 'IMG' && check(e.target as HTMLImageElement), true);
  for (const img of document.querySelectorAll<HTMLImageElement>('.vcard img')) check(img);
}
