/**
 * Validation for values that come from the guest URL (path or query string)
 * before they reach a database filter (security fix V15). PostgREST filter
 * strings such as .or('a.eq.X,b.eq.Y') treat commas, dots and parentheses as
 * syntax, and ilike treats % and _ as wildcards, so raw URL values must never
 * be interpolated into them.
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SUBDOMAIN_RE = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
const TABLE_LABEL_RE = /^[A-Za-z0-9 -]{1,20}$/;

export function isUuid(value) {
  return typeof value === 'string' && UUID_RE.test(value.trim());
}

/** A menu/hotel id from the URL, or null if it is not a UUID. */
export function sanitizeUuid(value) {
  return isUuid(value) ? value.trim().toLowerCase() : null;
}

/** A hotel subdomain slug (lower-case), or null if it is not a valid slug. */
export function sanitizeSubdomain(value) {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  return SUBDOMAIN_RE.test(v) ? v : null;
}

/** A human table label such as "12" or "Patio 3", or null. */
export function sanitizeTableLabel(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const v = String(value).trim();
  return TABLE_LABEL_RE.test(v) ? v : null;
}
