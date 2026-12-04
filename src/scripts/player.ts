// The video player and the shelves' buttons, on every page with videos (src/components/
// VideoShelf.astro, and the search page's video rows). A video opens in YouTube's privacy-
// enhanced player (youtube-nocookie.com) in a dialog over the page; it doesn't start by
// itself, because YouTube doesn't count an autoplayed embed as a view, and the views are the
// creator's. Without this script every card is a plain link to the video on YouTube.
//
// Events (nothing typed):
//   Opened Video             video_kind (video, short), source, opened_from, position, shelf
//   Opened Video On YouTube  video_kind, source (the player's own "Watch on YouTube")
//   Opened Creator Page      source, opened_from: player
//   Opened Watch             opened_from: the page a shelf's "More on Watch" was on (cuisine, creator, browse)
import { track } from 'kp-design/analytics';

let dialog: HTMLDialogElement | null = null;
let last: HTMLElement | null = null;
let current = { kind: 'video', source: '' };

function build(): HTMLDialogElement {
  const d = document.createElement('dialog');
  d.className = 'player';
  d.setAttribute('aria-labelledby', 'player-title');
  d.innerHTML = `<div class="frame"></div>
    <h2 id="player-title"></h2>
    <p class="who"></p>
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
  d.querySelector('.yt')!.addEventListener('click', () => track('Opened Video On YouTube', { video_kind: current.kind, source: current.source }));
  d.querySelector('.back')!.addEventListener('click', () => track('Opened Creator Page', { source: current.source, opened_from: 'player' }));
  document.body.append(d);
  return d;
}

export function openVideo(a: HTMLAnchorElement, from: string) {
  const d = a.dataset;
  const id = d.video || '';
  if (!/^[\w-]{11}$/.test(id)) return false;
  dialog ||= build();
  last = a;
  const short = d.kind === 'short';
  current = { kind: short ? 'short' : 'video', source: d.source || '' };
  const title = a.querySelector('.vt')?.textContent?.trim() || a.textContent?.trim() || 'Video';
  const name = d.creatorName || '';

  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`;
  frame.title = `${title}, on YouTube`;
  frame.allow = 'encrypted-media; picture-in-picture; fullscreen; web-share';
  frame.allowFullscreen = true;
  // YouTube's player needs to know which site it's on (it refuses to play with no referrer).
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  dialog.classList.toggle('tall', short);
  dialog.querySelector('.frame')!.replaceChildren(frame);
  dialog.querySelector('#player-title')!.textContent = title;
  dialog.querySelector('.who')!.textContent = name;
  const yt = dialog.querySelector<HTMLAnchorElement>('.yt')!;
  yt.href = a.href;
  const back = dialog.querySelector<HTMLAnchorElement>('.back')!;
  back.hidden = !d.page;
  if (d.page) {
    back.href = d.page;
    back.textContent = `Ways to back ${name}`;
  }
  dialog.showModal();
  dialog.querySelector<HTMLElement>('.close')!.focus();
  track('Opened Video', {
    video_kind: current.kind,
    source: current.source,
    opened_from: from,
    position: Number(d.pos || 0),
    ...(a.closest<HTMLElement>('[data-shelf]')?.dataset.shelf ? { shelf: a.closest<HTMLElement>('[data-shelf]')!.dataset.shelf } : {}),
  });
  return true;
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
    if (img.closest('.vcard') && img.complete && img.naturalWidth === 120 && img.naturalHeight === 90) img.closest('li')!.hidden = true;
  };
  document.addEventListener('load', (e) => (e.target as HTMLElement).tagName === 'IMG' && check(e.target as HTMLImageElement), true);
  for (const img of document.querySelectorAll<HTMLImageElement>('.vcard img')) check(img);
}
