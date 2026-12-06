import { supabase } from './supabaseClient';

/**
 * Guest analytics
 * ───────────────
 * Three events are recorded per hotel:
 *   site_visit — guest opened the menu (one per 30-min visit)
 *   dish_view  — guest opened a dish's detail page
 *   ar_view    — the 3D model was actually shown live on the camera
 *
 * Visitor identity and consent (privacy fix V9)
 * ──────────────────────────────────────────────
 * No device fingerprinting. The visitor id is a RANDOM value whose lifetime
 * depends on the guest's choice in the cookie banner (CookieConsent):
 *   • "declined"  → no analytics events are sent at all;
 *   • "accepted"  → a random id kept in localStorage (recognises a returning
 *                   visitor on this browser only);
 *   • no choice   → a random id kept in sessionStorage for this tab only
 *                   (gone when the tab closes), or no events at all if
 *                   TRACK_BEFORE_CONSENT is set to false.
 * This matches the guest Privacy Policy ("a randomly generated ID").
 *
 * Server-side, the insert trigger ignores the same event from the same
 * visitor within 30 minutes (refreshes / double taps).
 */

const VISIT_WINDOW_MS = 30 * 60 * 1000;

/**
 * Count anonymous, tab-scoped visits before the guest has answered the
 * cookie banner. Set to false for strict opt-in (no events until "Accept").
 */
export const TRACK_BEFORE_CONSENT = true;

const CONSENT_KEY = 'cookie_consent';
const PERSISTENT_ID_KEY = 'guest_visitor_id';
const TAB_ID_KEY = 'guest_tab_visitor_id';

/** 'accepted' | 'declined' | null (not answered yet / storage unavailable). */
export function getConsent() {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'accepted' || v === 'declined' ? v : null;
  } catch (_) {
    return null;
  }
}

/** True when analytics may be sent for the current consent state. */
export function analyticsAllowed() {
  const consent = getConsent();
  if (consent === 'declined') return false;
  if (consent === 'accepted') return true;
  return TRACK_BEFORE_CONSENT;
}

function randomId() {
  const c = typeof crypto !== 'undefined' ? crypto : null;
  if (c?.randomUUID) return c.randomUUID().replace(/-/g, '');
  if (c?.getRandomValues) {
    return Array.from(c.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

function storedId(storage, key) {
  try {
    const existing = storage.getItem(key);
    if (existing && /^[a-zA-Z0-9_-]{8,128}$/.test(existing)) return existing;
    const id = `v-${randomId()}`;
    storage.setItem(key, id);
    return id;
  } catch (_) {
    return null;
  }
}

let memoryId = null;

/**
 * Random visitor id for the current consent state (see header comment).
 * Kept under the old name so existing callers keep working.
 */
export function getSessionId() {
  if (typeof window === 'undefined') return 'server-session';
  const consent = getConsent();
  let id = null;
  if (consent === 'accepted') {
    id = storedId(window.localStorage, PERSISTENT_ID_KEY);
  } else {
    // Not answered (or declined): never keep a persistent id.
    try { window.localStorage.removeItem(PERSISTENT_ID_KEY); } catch (_) {}
    id = storedId(window.sessionStorage, TAB_ID_KEY);
  }
  if (!id) {
    memoryId = memoryId || `v-${randomId()}`;
    id = memoryId;
  }
  return id;
}

/** Remove every analytics identifier (called when the guest declines). */
export function clearVisitorIds() {
  memoryId = null;
  try { window.localStorage.removeItem(PERSISTENT_ID_KEY); } catch (_) {}
  try { window.sessionStorage.removeItem(TAB_ID_KEY); } catch (_) {}
}

/** Client-side throttle (per tab) so we don't spam inserts the server would ignore anyway. */
function recentlyLogged(key) {
  try {
    const last = Number(sessionStorage.getItem(key) || 0);
    if (last && Date.now() - last < VISIT_WINDOW_MS) return true;
    sessionStorage.setItem(key, String(Date.now()));
  } catch (_) {
    // sessionStorage unavailable — rely on server-side de-duplication
  }
  return false;
}

async function logEvent(hotelId, eventType, dishId = null) {
  if (!analyticsAllowed()) return;
  const sessionId = getSessionId();
  // Prefer hardened server-side RPC; fallback to direct insert if RPC is unavailable
  const { error: rpcError } = await supabase.rpc('log_menu_event', {
    p_hotel_id: hotelId,
    p_event_type: eventType,
    p_session_id: sessionId,
    p_dish_id: dishId,
  });
  if (rpcError) {
    await supabase.from('menu_events').insert({
      hotel_id: hotelId,
      dish_id: dishId,
      event_type: eventType,
      session_id: sessionId,
    });
  }
}

/**
 * Log a site visit (menu opened). One per 30-minute visit window.
 * @param {string} hotelId
 */
export async function logSiteVisit(hotelId) {
  if (!supabase || !hotelId) return;
  try {
    if (recentlyLogged(`ar_visit_${hotelId}`)) return;
    await logEvent(hotelId, 'site_visit', null);
  } catch (err) {
    // Fail silently: analytics failure must never block menu rendering
    console.debug('[analytics] logSiteVisit skipped:', err);
  }
}

/**
 * Log that a guest opened a dish's detail page ("dish view").
 * @param {string} hotelId
 * @param {string} dishId
 */
export async function logDishView(hotelId, dishId) {
  if (!supabase || !hotelId || !dishId) return;
  try {
    if (recentlyLogged(`ar_dishview_${hotelId}_${dishId}`)) return;
    await logEvent(hotelId, 'dish_view', dishId);
  } catch (err) {
    console.debug('[analytics] logDishView skipped:', err);
  }
}

/**
 * Log an AR view. Call ONLY once the model is live on the camera
 * (WebXR session started, native Scene Viewer / Quick Look opened, or the
 * camera-passthrough preview is streaming) — never on mere model download.
 * @param {string} hotelId
 * @param {string} dishId
 */
export async function logArView(hotelId, dishId) {
  if (!supabase || !hotelId) return;
  try {
    if (recentlyLogged(`ar_viewed_${hotelId}_${dishId || 'general'}`)) return;
    await logEvent(hotelId, 'ar_view', dishId || null);
  } catch (err) {
    console.debug('[analytics] logArView skipped:', err);
  }
}
