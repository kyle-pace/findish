// The Discover shelves as data, built with the site: the same shelves as /discover/, for the
// Recipe Aha app and the MCP server to read later. Like index.json, fields are only ever added.
import type { APIRoute } from 'astro';
import { DISCOVER } from '../lib/discover';

export const prerender = true;

// Each shelf's full list of keys is in /discover/keys.json instead, so this stays small.
export const GET: APIRoute = () =>
  new Response(JSON.stringify({ version: 1, ...DISCOVER, shelves: DISCOVER.shelves.map(({ keys, ...s }) => s) }), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
