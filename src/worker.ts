// The Worker's entry point. It forwards the old address (findish.now) to recipeaha.com,
// then hands everything else to Astro's own handler, which serves the built pages and runs
// /mcp and /api/*. The rule for what forwards is src/lib/old-host.mjs.
//
// For the forward to see a page request at all, wrangler.jsonc sets `run_worker_first`:
// without it Cloudflare serves a built page straight from its files and never runs this.
import { handle } from '@astrojs/cloudflare/handler';
import { forwardFor } from './lib/old-host.mjs';

export default {
  async fetch(request: Request, env: unknown, context: unknown): Promise<Response> {
    const url = new URL(request.url);
    const to = forwardFor({
      host: url.hostname,
      pathname: url.pathname,
      search: url.search,
      method: request.method,
      userAgent: request.headers.get('user-agent') ?? '',
    });
    if (to) {
      return new Response(null, { status: to.status, headers: { location: to.location, 'cache-control': 'public, max-age=3600' } });
    }
    // A built page or file wins over a route that runs on request, as it did before
    // `run_worker_first`: /with/tofu/ is a built page, and /with/[...rest] only answers the
    // addresses that have none. Astro's handler alone would run the route first.
    if (request.method === 'GET' || request.method === 'HEAD') {
      const file = await (env as { ASSETS: { fetch(r: Request): Promise<Response> } }).ASSETS.fetch(request);
      if (file.status !== 404) return file;
    }
    return (handle as (r: Request, e: unknown, c: unknown) => Promise<Response>)(request, env, context);
  },
};
