import { createClient } from '@supabase/supabase-js';
import { loadGuestMenuData } from './mockData';
import { sanitizeUuid } from './urlParams';
import { inPreviewFrame } from './menuDesign';

// ---------------------------------------------------------------------------
// Supabase client — anon key only. It cannot read hotels or dishes directly:
// get_guest_menu() returns one menu when given its ID.
// ---------------------------------------------------------------------------
const supabaseUrl     = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * The hotel id from the route, or from ?hotel=. Hotels are never looked up by
 * name or web address: names are guessable, so only the hotel's own link works.
 */
export function getHotelParam(explicitId) {
  if (explicitId && typeof explicitId === 'string' && explicitId.trim()) {
    return explicitId.trim().toLowerCase();
  }
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('hotel')?.trim().toLowerCase() || null;
}

// ---------------------------------------------------------------------------
// Guest menu cache
// The menu page and the dish page share one cached result, so opening a dish
// (and going back) renders instantly instead of re-running every query.
// Kept in memory + sessionStorage (survives refresh within the tab).
// ---------------------------------------------------------------------------
const GUEST_CACHE_TTL_MS = 30_000;
const guestMemCache = new Map();
const guestInflight = new Map();

function guestCacheKey(tableId, explicitHotel, explicitMenuId, isPreview) {
  const hotel = getHotelParam(explicitHotel) || '';
  return `guest_menu_v2:${hotel}:${explicitMenuId || ''}:${tableId || '1'}:${isPreview ? 'p' : 'g'}`;
}

/** Last fetched menu for these params (or null) — synchronous. */
export function peekGuestMenu(tableId, explicitHotel, explicitMenuId, isPreview = false) {
  const key = guestCacheKey(tableId, explicitHotel, explicitMenuId, isPreview);
  const mem = guestMemCache.get(key);
  if (mem) return mem.value;
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      guestMemCache.set(key, parsed);
      return parsed.value;
    }
  } catch (_) {}
  return null;
}

// ---------------------------------------------------------------------------
// fetchGuestMenu(tableId, explicitHotel, explicitMenuId, isPreview, { force })
// ---------------------------------------------------------------------------
export async function fetchGuestMenu(tableId, explicitHotel, explicitMenuId, isPreview = false, { force = false } = {}) {
  if (!supabase) {
    return loadGuestMenuData(tableId || '1');
  }
  const key = guestCacheKey(tableId, explicitHotel, explicitMenuId, isPreview);
  const hit = guestMemCache.get(key);
  if (!force && hit && Date.now() - hit.ts < GUEST_CACHE_TTL_MS) return hit.value;
  if (guestInflight.has(key)) return guestInflight.get(key);

  const promise = fetchGuestMenuUncached(tableId, explicitHotel, explicitMenuId, isPreview)
    .then((value) => {
      const entry = { value, ts: Date.now() };
      guestMemCache.set(key, entry);
      try { sessionStorage.setItem(key, JSON.stringify(entry)); } catch (_) {}
      return value;
    })
    .finally(() => guestInflight.delete(key));
  guestInflight.set(key, promise);
  return promise;
}

async function fetchGuestMenuUncached(tableId, explicitHotel, rawExplicitMenuId, isPreview = false) {
  const explicitMenuId = sanitizeUuid(rawExplicitMenuId);
  const hotelTarget = getHotelParam(explicitHotel);
  const tableIdAsUuid = sanitizeUuid(tableId);
  const tableLabel = tableIdAsUuid ? '1' : tableId || '1';
  const table = { id: tableLabel, name: `Table ${tableLabel}` };

  const unavailable = (error, hotelStatus = 'unknown') => ({
    table, theme_config: null, dishes: [], hotelName: null, hotelStatus, menuId: null, error,
  });

  // A hotel named in the link must be an ID; never fall back to another hotel.
  const id = hotelTarget ? sanitizeUuid(hotelTarget) : explicitMenuId || tableIdAsUuid;
  if (!id) {
    return unavailable(hotelTarget ? 'Hotel not found.' : 'No hotel specified. Please scan the QR code printed on your dining table.');
  }

  const { data, error } = await supabase.rpc('get_guest_menu', { p_id: id });
  // Thrown, not returned: a result is cached and would replace a menu on screen.
  if (error) throw new Error(`get_guest_menu: ${error.message}`);
  if (!data) return unavailable('Hotel not found.');

  const { hotel, dishes } = data;
  if (hotel.status !== 'verified' && !((isPreview || inPreviewFrame()) && hotel.status === 'pending')) {
    return unavailable(`This hotel's menu is currently not accessible (status: ${hotel.status}).`, hotel.status);
  }
  if (hotelTarget && explicitMenuId && hotel.menu_id && hotel.menu_id !== explicitMenuId) {
    return unavailable('Security notice: This menu ID does not match the hotel.', hotel.status);
  }

  return {
    hotelId:        hotel.id,
    subdomain:      hotel.subdomain,
    menuId:         hotel.menu_id,
    hotelName:      hotel.name,
    hotelStatus:    hotel.status,
    theme_config:   hotel.theme_config,
    currency:       hotel.currency || 'INR',
    phone:          hotel.phone || null,
    contactEmail:   hotel.contact_email || null,
    operatingHours: hotel.operating_hours || null,
    address:        hotel.address || null,
    branch:         hotel.branch || null,
    coordinates:    hotel.coordinates || null,
    table,
    dishes: dishes.map((dish) => ({
      ...dish,
      tag: dish.veg ? 'Veg' : 'Non-veg',
      image: dish.thumbnail_url || (Array.isArray(dish.gallery_urls) && dish.gallery_urls[0]) || '🍽️'
    })),
    error: ''
  };
}

/**
 * Submit an anonymous guest content report (photo mismatch, wrong dimensions, misleading AR, etc.)
 */
export async function submitContentReport({ hotelId, dishId, reason, details }) {
  if (!hotelId) return { error: new Error('Hotel ID is required') };

  // Stable anonymous session ID from sessionStorage
  let sessionId = '';
  try {
    sessionId = sessionStorage.getItem('guest_report_session_id');
    if (!sessionId) {
      sessionId = 'rep_' + Math.random().toString(36).slice(2, 12) + '_' + Date.now().toString(36);
      sessionStorage.setItem('guest_report_session_id', sessionId);
    }
  } catch (_) {
    sessionId = 'rep_' + Math.random().toString(36).slice(2, 12);
  }

  if (!supabase) {
    console.log('[mock/submitContentReport] Submitting report offline:', { hotelId, dishId, reason, details, sessionId });
    return { data: { success: true }, error: null };
  }

  try {
    const { data, error } = await supabase.rpc('submit_content_report', {
      p_hotel_id: hotelId,
      p_dish_id: dishId || null,
      p_reason: reason,
      p_details: details || '',
      p_session_id: sessionId
    });

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.warn('[guest/submitContentReport] RPC fallback to direct insert:', err.message);
    try {
      const { data, error: insertError } = await supabase
        .from('content_reports')
        .insert({
          hotel_id: hotelId,
          dish_id: dishId || null,
          reason,
          details: details || '',
          reporter_session_id: sessionId
        })
        .select()
        .single();

      if (insertError) throw insertError;
      return { data, error: null };
    } catch (fallbackErr) {
      console.error('[guest/submitContentReport] Insert failed:', fallbackErr);
      return { data: null, error: fallbackErr };
    }
  }
}

