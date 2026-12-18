import { inPreviewFrame } from './menuDesign';
/**
 * Guest analytics — Spreelytics
 * ─────────────────────────────
 * Three events are sent, each with the hotel's id so every hotel's dashboard
 * (and the super admin's per-hotel summary) can filter on it:
 *   menu_view  { hotel_id, returning } — guest opened the menu (one per 30-min visit)
 *   dish_view  { hotel_id, dish_id }   — guest opened a dish's detail page
 *   ar_view    { hotel_id, dish_id }   — the 3D model was actually shown on the camera
 * The dashboards read these back through the admin app's /api/analytics/*.
 *
 * Consent (cookie banner, CookieConsent)
 * ──────────────────────────────────────
 *   • "declined"  → the Spreelytics script is never loaded and nothing is sent;
 *                   if it was already loaded this visit, tracking stops.
 *   • "accepted"  → Spreelytics may set its one first-party cookie (random id),
 *                   so a guest who comes back is recognised; `returning` is
 *                   true when this browser has opened this hotel's menu before.
 *   • no answer   → cookieless mode: nothing is stored in the browser and the
 *                   visitor is recognised for one day only (or nothing at all
 *                   if TRACK_BEFORE_CONSENT is false).
 * No fingerprinting and no ids of our own; this matches the guest Privacy Policy.
 */

const VISIT_WINDOW_MS = 30 * 60 * 1000;
const LOADER_URL = 'https://cdn.spreelytics.com/cdn/sdk/spreelytics-loader.js';
const CLIENT_KEY = import.meta.env.VITE_SPREELYTICS_CLIENT_KEY;

export const EVENTS = Object.freeze({
  MENU_VIEW: 'menu_view',
  DISH_VIEW: 'dish_view',
  AR_VIEW: 'ar_view',
});

/**
 * Count cookieless visits before the guest has answered the cookie banner.
 * Set to false for strict opt-in (no events until "Accept").
 */
export const TRACK_BEFORE_CONSENT = true;

const CONSENT_KEY = 'cookie_consent';
const SEEN_HOTELS_KEY = 'guest_seen_hotels';
// Keys of the old Supabase-based tracker, removed on decline.
const LEGACY_KEYS = ['guest_visitor_id', 'guest_tab_visitor_id'];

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
  if (inPreviewFrame()) return false; // the owner choosing a design is not a guest
  const consent = getConsent();
  if (consent === 'declined') return false;
  if (consent === 'accepted') return true;
  return TRACK_BEFORE_CONSENT;
}

export function analyticsConfigured() {
  return Boolean(CLIENT_KEY);
}

// ── Loader ───────────────────────────────────────────────────────────────────

let loadPromise = null;
let openHotelId = null; // the hotel whose menu is open on this page

function sdk() {
  return typeof window !== 'undefined' ? window.Spreelytics : undefined;
}

/** Load and initialise the Spreelytics script once (only when allowed). */
function loadSpreelytics() {
  if (typeof window === 'undefined' || !CLIENT_KEY) return Promise.resolve(null);
  if (loadPromise) return loadPromise;
  loadPromise = new Promise((resolve) => {
    const init = () => {
      const s = sdk();
      if (!s?.init) return resolve(null);
      try {
        s.init({
          client_key: CLIENT_KEY,
          // Cookie only after the guest accepted the banner.
          cookieless: getConsent() !== 'accepted',
          track_links: false,
        });
        resolve(s);
      } catch (err) {
        console.debug('[analytics] Spreelytics init failed:', err);
        resolve(null);
      }
    };
    if (sdk()?.init) return init();
    const script = document.createElement('script');
    script.src = LOADER_URL;
    script.async = true;
    script.onload = init;
    script.onerror = () => {
      // Blocked by an ad blocker or offline: analytics must never break the menu.
      loadPromise = null;
      resolve(null);
    };
    document.head.appendChild(script);
  });
  return loadPromise;
}

/** Start analytics early (App mount) when the guest's choice allows it. */
export function initAnalytics() {
  if (analyticsAllowed()) loadSpreelytics();
}

/** Cookie banner → "Accept": move this visitor onto the first-party cookie. */
export function onConsentAccepted() {
  if (!analyticsAllowed()) return;
  // This visit began before the guest accepted, so it was not remembered yet.
  if (openHotelId) markHotelSeen(openHotelId);
  loadSpreelytics().then(() => {
    try { sdk()?.allowCookies?.(); } catch (_) { /* ignore */ }
  });
}

/**
 * Cookie banner → "Decline": forget this browser and stop sending.
 * The Spreelytics script has no off switch (it sends page views by itself), so
 * if it is already running the page reloads without it.
 * (Kept under its old name, which App passes to CookieConsent.)
 */
export function clearVisitorIds() {
  try {
    window.localStorage.removeItem(SEEN_HOTELS_KEY);
    LEGACY_KEYS.forEach((k) => {
      window.localStorage.removeItem(k);
      window.sessionStorage.removeItem(k);
    });
  } catch (_) { /* storage unavailable */ }
  // Only if the choice was saved: otherwise the reload would start tracking again.
  if (loadPromise && !analyticsAllowed()) window.location.reload();
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Client-side throttle (per tab) so refreshes and double taps count once. */
function recentlyLogged(key) {
  try {
    const last = Number(sessionStorage.getItem(key) || 0);
    if (last && Date.now() - last < VISIT_WINDOW_MS) return true;
    sessionStorage.setItem(key, String(Date.now()));
  } catch (_) {
    // sessionStorage unavailable — count it
  }
  return false;
}

/**
 * Has this browser opened this hotel's menu before? Only remembered after the
 * guest accepted cookies; otherwise every visit counts as new.
 */
function markHotelSeen(hotelId) {
  if (getConsent() !== 'accepted') return false;
  try {
    const seen = JSON.parse(localStorage.getItem(SEEN_HOTELS_KEY) || '[]');
    const list = Array.isArray(seen) ? seen : [];
    const returning = list.includes(hotelId);
    if (!returning) {
      localStorage.setItem(SEEN_HOTELS_KEY, JSON.stringify([...list, hotelId].slice(-50)));
    }
    return returning;
  } catch (_) {
    return false;
  }
}

async function track(event, properties) {
  if (!analyticsAllowed()) return;
  if (!(await loadSpreelytics())) return;
  // The loader's placeholder is replaced by the real script, so always use the
  // current one; push() waits until it is ready, where track() would be dropped.
  sdk()?.push(() => {
    // Re-check: the guest may have declined while the script was loading.
    if (analyticsAllowed()) sdk().track(event, properties);
  });
}

// ── Public API (same names the pages already call) ───────────────────────────

/**
 * Log a menu visit. One per 30-minute visit window.
 * @param {string} hotelId
 */
export async function logSiteVisit(hotelId) {
  if (!hotelId || !analyticsAllowed()) return;
  openHotelId = String(hotelId);
  try {
    if (recentlyLogged(`ar_visit_${hotelId}`)) return;
    const returning = markHotelSeen(String(hotelId));
    // Sent as text: the dashboards filter on returning = "true".
    await track(EVENTS.MENU_VIEW, { hotel_id: String(hotelId), returning: returning ? 'true' : 'false' });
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
  if (!hotelId || !dishId || !analyticsAllowed()) return;
  try {
    if (recentlyLogged(`ar_dishview_${hotelId}_${dishId}`)) return;
    await track(EVENTS.DISH_VIEW, { hotel_id: String(hotelId), dish_id: String(dishId) });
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
  if (!hotelId || !analyticsAllowed()) return;
  try {
    if (recentlyLogged(`ar_viewed_${hotelId}_${dishId || 'general'}`)) return;
    await track(EVENTS.AR_VIEW, { hotel_id: String(hotelId), ...(dishId ? { dish_id: String(dishId) } : {}) });
  } catch (err) {
    console.debug('[analytics] logArView skipped:', err);
  }
}
