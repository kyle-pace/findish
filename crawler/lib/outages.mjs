// A site whose own server is down for a moment (since 2026-12-02, when one site's sitemap answered
// HTTP 500 for an hour and turned three test runs red). Kyle asked on 2026-11-24 that small things
// stop failing the run, so a server error or an unreachable site on a site that was fine last run
// is a note, and its recipes stay as they were. If it is still down on the next run, it's an alert.
//
// Only the site's own trouble counts: HTTP 5xx, a timeout or a dropped connection. A refusal
// (401, 403), a missing page (404) or a domain that no longer exists stays an alert at once.

const OUTAGE = /\bHTTP 5\d\d\b|unreachable|timed? ?out|ETIMEDOUT|ECONNRESET|ECONNREFUSED|EAI_AGAIN|socket hang up|fetch failed|other side closed/i;

export const isOutage = (error) => OUTAGE.test(String(error || ''));

// `s` is this run's result for a site, `previous` the last run's. Returns a note for a first
// outage, or null when the error is an alert.
export function outageNote(s, previous) {
  if (s?.result !== 'error' || !isOutage(s.error)) return null;
  if (previous?.result === 'error' && isOutage(previous.error)) return null;
  return `its server had trouble this run (${s.error}), so its recipes were left as they were; if it happens again next run, it's an alert.`;
}
