// Draws the icons from public/favicon-v5.svg: white "Aha!" on tomato, the stand-in icon
// since finDish became Recipe Aha! (Kyle, 2026-11-29: "until we come up with something
// better"). In public/icons/: 192 and 512 px with the favicon's rounded corners, and a
// 512 px "maskable" one (a full tomato square with the name inside the middle, so a phone
// can cut it to any shape). In public/: favicon-v5-96.png, apple-touch-icon.png (180 px,
// a full tomato square) and favicon.ico (16, 32 and 48 px). The web app manifest
// (public/manifest.webmanifest) lists the first three. Run it again when the favicon
// changes, and give a changed favicon a new file name:  node scripts/app-icons.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(join(root, 'public/favicon-v5.svg'), 'utf8');
// The same drawing with square corners, shrunk so the d sits inside the safe middle.
const glyph = svg.replace(/<rect class="bg"[^>]*\/>/, '');
const page = (size, maskable) => `<!doctype html><style>
  html, body { margin: 0; background: ${maskable ? '#f2593c' : 'transparent'}; }
  body { width: ${size}px; height: ${size}px; display: grid; place-items: center; }
  svg { width: ${maskable ? size * 0.72 : size}px; height: ${maskable ? size * 0.72 : size}px; }
</style>${maskable ? glyph : svg}`;

const browser = await chromium.launch();
// Light colors always: an installed icon doesn't follow the phone's theme.
const context = await browser.newContext({ colorScheme: 'light', deviceScaleFactor: 1 });
for (const [name, size, maskable] of [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
]) {
  const tab = await context.newPage();
  await tab.setViewportSize({ width: size, height: size });
  await tab.setContent(page(size, maskable));
  await tab.screenshot({ path: join(root, 'public/icons', name), omitBackground: !maskable });
  await tab.close();
  console.log(`icons: wrote public/icons/${name}`);
}
// The small favicons. An .ico is a short header plus PNGs, so it is written by hand.
const shot = async (size, full) => {
  const tab = await context.newPage();
  await tab.setViewportSize({ width: size, height: size });
  await tab.setContent(page(size, false).replace('transparent', full ? '#f2593c' : 'transparent').replace(/ rx="7"/, full ? '' : ' rx="7"'));
  const png = await tab.screenshot({ omitBackground: !full });
  await tab.close();
  return png;
};
writeFileSync(join(root, 'public/favicon-v5-96.png'), await shot(96, false));
writeFileSync(join(root, 'public/apple-touch-icon.png'), await shot(180, true));
const sizes = [16, 32, 48];
const pngs = [];
for (const s of sizes) pngs.push(await shot(s, false));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((s, i) => {
  const o = 6 + 16 * i;
  head.writeUInt8(s, o); head.writeUInt8(s, o + 1); head.writeUInt8(0, o + 2); head.writeUInt8(0, o + 3);
  head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(pngs[i].length, o + 8); head.writeUInt32LE(at, o + 12);
  at += pngs[i].length;
});
writeFileSync(join(root, 'public/favicon.ico'), Buffer.concat([head, ...pngs]));
console.log('icons: wrote the favicons');
await browser.close();
