// findish.now, the site's address until 2026-11-29, forwards to recipeaha.com (Kyle's call
// with the Recipe Aha rename). This decides what happens to one request; src/worker.ts
// runs it before anything else. Kept apart from the Worker so it can be tested.
//
// Pages forward for good (301), so search engines move what they know to the new address
// and Search Console's change of address can be filed. A few things are answered in place,
// because something that can't follow a redirect may be calling them:
//   - /mcp and /api/*: assistants and the Grocery Deals app POST here, and not every client
//     re-sends a POST after a redirect.
//   - the data files older builds of the app, Grocery Deals and Henwood read.
//   - Google's site verification check, so the findish.now property stays verified by the
//     tag on the home page while the change of address runs.
// Anything else that isn't a GET or HEAD gets a 308, which keeps the method and the body.

export const NEW_HOST = 'recipeaha.com';
export const OLD_HOSTS = new Set(['findish.now', 'www.findish.now']);

const IN_PLACE = [/^\/mcp$/, /^\/api\//, /^\/index\.json$/, /^\/index-files\.json$/, /^\/discover\.json$/, /^\/discover\/keys\.json$/, /^\/notes\.json$/, /^\/i\//, /^\/explore\/app\//, /^\/explore\/links\.json$/, /^\/explore\/merged\.json$/];

/**
 * @param {{ host: string, pathname: string, search?: string, method?: string, userAgent?: string }} request
 * @returns {{ status: 301 | 308, location: string } | null} null means answer it here.
 */
export function forwardFor({ host, pathname, search = '', method = 'GET', userAgent = '' }) {
  if (!OLD_HOSTS.has(String(host).toLowerCase())) return null;
  if (IN_PLACE.some((p) => p.test(pathname))) return null;
  if (/google-site-verification/i.test(userAgent)) return null;
  const status = method === 'GET' || method === 'HEAD' ? 301 : 308;
  return { status, location: `https://${NEW_HOST}${pathname}${search}` };
}
