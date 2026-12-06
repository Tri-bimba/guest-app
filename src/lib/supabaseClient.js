import { createClient } from '@supabase/supabase-js';
import { loadGuestMenuData } from './mockData';
import { sanitizeSubdomain, sanitizeTableLabel, sanitizeUuid } from './urlParams';

// ---------------------------------------------------------------------------
// Supabase client — anon key only (public, read-only access to verified hotels)
// ---------------------------------------------------------------------------
const supabaseUrl     = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// ---------------------------------------------------------------------------
// Subdomain resolution
//
// Priority order:
//   1. Hostname subdomain  — "bistro.yourdomain.com"  → slug = "bistro"
//   2. ?hotel=<slug> query param  — for local dev where wildcard subdomains
//      are not natively available on localhost
//   3. URL path segment /menu/<tableId> is NOT used for hotel resolution;
//      table.hotel_id is the cross-check source (see fetchGuestMenu).
//
// Returns null if no slug can be determined.
// ---------------------------------------------------------------------------

/** Known non-tenant hostnames that should not be parsed as subdomains */
const BARE_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0']);

/**
 * getHotelSubdomain()
 *
 * Extracts the leading subdomain from window.location.hostname, or checks ?hotel=
 * in the query string first for local development.
 */
export function getHotelSubdomain(explicitSlugOrId) {
  if (explicitSlugOrId && typeof explicitSlugOrId === 'string' && explicitSlugOrId.trim()) {
    return explicitSlugOrId.trim().toLowerCase();
  }
  if (typeof window === 'undefined') return null;

  const { hostname, search } = window.location;

  // 1. Check ?hotel=slug in the query string
  const params = new URLSearchParams(search);
  const hotelParam = params.get('hotel')?.trim().toLowerCase();
  if (hotelParam) {
    return hotelParam;
  }

  // 2. Check hostname subdomain (e.g. bistro.yourapp.com)
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || BARE_HOSTS.has(hostname)) return null;

  const parts = hostname.split('.');
  return parts.length > 2 && parts[0].toLowerCase() !== 'www' ? parts[0].toLowerCase() : null;
}

export const resolveSubdomain = getHotelSubdomain;

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Public hotel columns only (never select('*') here — anon callers must not
// receive owner PII from legacy columns).
const HOTEL_PUBLIC_COLUMNS = 'id, name, subdomain, menu_id, status, theme_config, currency, phone, contact_email, operating_hours, address, branch, coordinates';
const HOTEL_BASE_COLUMNS = 'id, name, subdomain, menu_id, status, theme_config, currency, phone, contact_email, operating_hours';

/** Runs a hotels query, retrying with base columns on older databases. */
async function selectHotel(buildQuery) {
  let res = await buildQuery(HOTEL_PUBLIC_COLUMNS);
  if (res.error && (res.error.code === '42703' || /column/i.test(res.error.message || ''))) {
    res = await buildQuery(HOTEL_BASE_COLUMNS);
    if (res.data) {
      const profile = res.data.theme_config?.profile || {};
      res.data = { ...res.data, address: profile.address || null, branch: profile.branch || null, coordinates: profile.coordinates || null };
    }
  }
  return res;
}

/**
 * resolveHotel(slugOrId)
 * Resolves hotel metadata strictly by UUID or subdomain slug.
 * Fails closed if not found or if status is not 'verified'.
 */
export async function resolveHotel(slugOrId) {
  if (!supabase || !slugOrId) {
    return { hotelId: null, hotelName: null, hotelStatus: null, subdomain: null, menuId: null, themeConfig: null, error: 'No hotel specified.' };
  }

  const raw = String(slugOrId).trim().toLowerCase();
  const isUuid = uuidPattern.test(raw);
  // Only a UUID or a valid slug may reach the filter (no ilike wildcards).
  const clean = isUuid ? raw : sanitizeSubdomain(raw);
  if (!clean) {
    return { hotelId: null, hotelName: null, hotelStatus: null, subdomain: null, menuId: null, themeConfig: null, error: 'Hotel not found.' };
  }

  const { data, error } = await selectHotel((cols) => {
    const q = supabase.from('hotels').select(cols);
    return (isUuid ? q.eq('id', clean) : q.ilike('subdomain', clean)).maybeSingle();
  });

  if (error) {
    console.error('[guest/supabaseClient] resolveHotel error:', error.message);
    return { hotelId: null, hotelName: null, hotelStatus: null, subdomain: null, menuId: null, themeConfig: null, currency: 'INR', phone: null, contactEmail: null, operatingHours: null, address: null, branch: null, coordinates: null, error: 'Could not lookup hotel.' };
  }

  if (!data) {
    return { hotelId: null, hotelName: null, hotelStatus: null, subdomain: null, menuId: null, themeConfig: null, currency: 'INR', phone: null, contactEmail: null, operatingHours: null, address: null, branch: null, coordinates: null, error: `No hotel found matching "${slugOrId}".` };
  }

  if (data.status !== 'verified') {
    return {
      hotelId: data.id,
      hotelName: data.name ?? null,
      hotelStatus: data.status,
      subdomain: data.subdomain,
      menuId: data.menu_id,
      themeConfig: data.theme_config ?? null,
      currency: data.currency || 'INR',
      phone: data.phone || null,
      contactEmail: data.contact_email || null,
      operatingHours: data.operating_hours || null,
      address: data.address || null,
      branch: data.branch || null,
      coordinates: data.coordinates || null,
      error: `This hotel's menu is currently not accessible (status: ${data.status}).`,
    };
  }

  return {
    hotelId:        data.id,
    hotelName:      data.name,
    hotelStatus:    data.status,
    subdomain:      data.subdomain,
    menuId:         data.menu_id,
    themeConfig:    data.theme_config ?? null,
    currency:       data.currency || 'INR',
    phone:          data.phone || null,
    contactEmail:   data.contact_email || null,
    operatingHours: data.operating_hours || null,
    address:        data.address || null,
    branch:         data.branch || null,
    coordinates:    data.coordinates || null,
    error:          null,
  };
}

export const resolveHotelId = resolveHotel;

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
  const hotel = getHotelSubdomain(explicitHotel) || '';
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
  // URL-supplied menu id must be a UUID before it is used in any filter.
  const explicitMenuId = sanitizeUuid(rawExplicitMenuId);

  const hotelTarget = getHotelSubdomain(explicitHotel);
  let hotelId        = null;
  let hotelName      = null;
  let hotelStatus    = null;
  let subdomain      = null;
  let menuId         = explicitMenuId || null;
  let themeConfig    = null;
  let currency       = 'INR';
  let phone          = null;
  let contactEmail   = null;
  let operatingHours = null;
  let address        = null;
  let branch         = null;
  let coordinates    = null;

  // ── Step A: Resolve hotel from explicit identifier or subdomain ─────────
  if (hotelTarget) {
    const resolved = await resolveHotel(hotelTarget);
    if (resolved.error && (!isPreview || resolved.hotelStatus !== 'pending')) {
      // Hotel was requested but is invalid, pending, suspended, or not found.
      // Strict isolation: NEVER fall back to another hotel's menu!
      return {
        table:          { id: tableId, name: `Table ${tableId || '1'}` },
        theme_config:   resolved.themeConfig || null,
        themeConfig:    resolved.themeConfig || null,
        dishes:         [],
        hotelId:        resolved.hotelId || null,
        hotelName:      resolved.hotelName || null,
        hotelStatus:    resolved.hotelStatus || 'unknown',
        subdomain:      resolved.subdomain || null,
        menuId:         resolved.menuId || null,
        currency:       resolved.currency || 'INR',
        phone:          resolved.phone || null,
        contactEmail:   resolved.contactEmail || null,
        operatingHours: resolved.operatingHours || null,
        address:        resolved.address || null,
        branch:         resolved.branch || null,
        coordinates:    resolved.coordinates || null,
        error:          resolved.error,
      };
    }

    // Cryptographic menu_id check: if URL supplied explicitMenuId, it MUST match hotel.menu_id
    const isExplicitMenuIdUuid = uuidPattern.test(explicitMenuId || '');
    if (isExplicitMenuIdUuid && resolved.menuId && resolved.menuId.toLowerCase() !== explicitMenuId.toLowerCase()) {
      return {
        table:          { id: tableId, name: `Table ${tableId || '1'}` },
        theme_config:   null,
        dishes:         [],
        hotelName:      resolved.hotelName || null,
        hotelStatus:    resolved.hotelStatus || 'unknown',
        menuId:         null,
        currency:       'INR',
        phone:          null,
        contactEmail:   null,
        operatingHours: null,
        error:          'Security notice: This menu ID does not match the hotel.',
      };
    }

    hotelId        = resolved.hotelId;
    hotelName      = resolved.hotelName;
    hotelStatus    = resolved.hotelStatus;
    subdomain      = resolved.subdomain;
    menuId         = resolved.menuId || explicitMenuId;
    themeConfig    = resolved.themeConfig;
    currency       = resolved.currency || 'INR';
    phone          = resolved.phone || null;
    contactEmail   = resolved.contactEmail || null;
    operatingHours = resolved.operatingHours || null;
    address        = resolved.address || null;
    branch         = resolved.branch || null;
    coordinates    = resolved.coordinates || null;
  }

  // ── Step A2: Resolve hotel strictly from explicitMenuId or UUID route parameter ──
  const isTableIdUuid = uuidPattern.test(tableId || '');
  const candidateMenuOrHotelId = explicitMenuId || (isTableIdUuid ? tableId : null);
  let resolvedFromCandidateUuid = false;

  if (!hotelId && candidateMenuOrHotelId) {
    const { data: hotelByMenu, error: menuErr } = await selectHotel((cols) => supabase
      .from('hotels')
      .select(cols)
      .or(`menu_id.eq.${candidateMenuOrHotelId},id.eq.${candidateMenuOrHotelId}`)
      .maybeSingle());

    if (!menuErr && hotelByMenu) {
      if (hotelByMenu.status !== 'verified' && (!isPreview || hotelByMenu.status !== 'pending')) {
        return {
          table:          { id: tableId, name: `Table ${tableId || '1'}` },
          theme_config:   hotelByMenu.theme_config || null,
          themeConfig:    hotelByMenu.theme_config || null,
          dishes:         [],
          hotelId:        hotelByMenu.id,
          hotelName:      hotelByMenu.name || null,
          hotelStatus:    hotelByMenu.status || 'unknown',
          subdomain:      hotelByMenu.subdomain,
          menuId:         hotelByMenu.menu_id,
          currency:       hotelByMenu.currency || 'INR',
          phone:          hotelByMenu.phone || null,
          contactEmail:   hotelByMenu.contact_email || null,
          operatingHours: hotelByMenu.operating_hours || null,
          address:        hotelByMenu.address || null,
          branch:         hotelByMenu.branch || null,
          coordinates:    hotelByMenu.coordinates || null,
          error:          `This hotel's menu is currently not accessible (status: ${hotelByMenu.status}).`,
        };
      }
      hotelId        = hotelByMenu.id;
      hotelName      = hotelByMenu.name;
      hotelStatus    = hotelByMenu.status;
      subdomain      = hotelByMenu.subdomain;
      menuId         = hotelByMenu.menu_id;
      themeConfig    = hotelByMenu.theme_config;
      currency       = hotelByMenu.currency || 'INR';
      phone          = hotelByMenu.phone || null;
      contactEmail   = hotelByMenu.contact_email || null;
      operatingHours = hotelByMenu.operating_hours || null;
      address        = hotelByMenu.address || null;
      branch         = hotelByMenu.branch || null;
      coordinates    = hotelByMenu.coordinates || null;
      if (tableId === candidateMenuOrHotelId) {
        resolvedFromCandidateUuid = true;
      }
    }
  }

  // ── Step B: Resolve table and cross-check tenant & menu ownership ─────────
  let table = resolvedFromCandidateUuid ? { id: '1', name: 'Table 1' } : null;
  const isTableUuid = isTableIdUuid;

  if (!resolvedFromCandidateUuid && tableId && tableId !== '1') {
    try {
      let tableQuery = supabase.from('tables').select('id, hotel_id, menu_id, name, qr_url');
      if (isTableUuid) {
        tableQuery = tableQuery.eq('id', tableId);
      } else {
        const label = sanitizeTableLabel(tableId);
        // Exact (case-insensitive) match only; invalid labels match nothing.
        tableQuery = label
          ? tableQuery.ilike('name', `Table ${label}`).limit(1)
          : tableQuery.eq('id', '00000000-0000-0000-0000-000000000000');
      }

      const { data: tableRows, error: tableError } = await tableQuery.limit(1);
      if (!tableError && tableRows?.[0]) {
        table = tableRows[0];
      }
    } catch (_) {
      // Table relation may not exist if platform has switched to single hotel QR
    }
  }

  // If table exists and we already have hotelId, verify IDOR ownership
  if (table && hotelId) {
    if (table.hotel_id !== hotelId) {
      console.warn('[guest/supabaseClient] Cross-hotel table mismatch detected.', {
        tableHotelId: table.hotel_id,
        targetHotelId: hotelId
      });
      return {
        table:        { id: tableId, name: `Table ${tableId || '1'}` },
        theme_config: null,
        dishes:       [],
        hotelName:    null,
        hotelStatus:  'unknown',
        menuId:       null,
        error:        'Security notice: This table QR code does not belong to the selected hotel.',
      };
    }
  }

  // Verify table is bound to the correct menu_id
  if (table && menuId && table.menu_id && table.menu_id !== menuId) {
    console.warn('[guest/supabaseClient] Table menu_id mismatch detected.', {
      tableMenuId: table.menu_id,
      targetMenuId: menuId
    });
    return {
      table:        { id: tableId, name: `Table ${tableId || '1'}` },
      theme_config: null,
      dishes:       [],
      hotelName:    null,
      hotelStatus:  'unknown',
      menuId:       null,
      error:        'Security notice: This table QR code does not belong to the specified menu.',
    };
  }

  // If no hotel was specified in URL, but the table QR code has a valid UUID
  if (!hotelId && table?.hotel_id) {
    const resolvedFromTable = await resolveHotel(table.hotel_id);
    if (resolvedFromTable.error) {
      return {
        table:        table,
        theme_config: null,
        dishes:       [],
        hotelName:    resolvedFromTable.hotelName || null,
        hotelStatus:  resolvedFromTable.hotelStatus || 'unknown',
        menuId:       null,
        error:        resolvedFromTable.error,
      };
    }
    hotelId     = resolvedFromTable.hotelId;
    hotelName   = resolvedFromTable.hotelName;
    hotelStatus = resolvedFromTable.hotelStatus;
    subdomain   = resolvedFromTable.subdomain;
    menuId      = resolvedFromTable.menuId || table.menu_id;
    themeConfig = resolvedFromTable.themeConfig;
  }

  // Strict Fail-Closed Guard:
  // If we STILL do not have a verified hotelId, DO NOT SHOW ANY DISHES.
  // Never query random hotels or fall back to localStorage.
  if (!hotelId) {
    return {
      table:        { id: tableId || '1', name: `Table ${tableId || '1'}` },
      theme_config: null,
      dishes:       [],
      hotelName:    null,
      hotelStatus:  'unknown',
      menuId:       null,
      error:        'No hotel specified. Please scan the QR code printed on your dining table.',
    };
  }

  // ── Step C: Fetch dishes strictly scoped to hotelId & menuId ─────────────
  let dishesQuery = supabase
    .from('dishes')
    .select('*')
    .eq('hotel_id', hotelId)
    .is('deleted_at', null);

  if (menuId) {
    dishesQuery = dishesQuery.eq('menu_id', menuId);
  }

  const { data: dishes, error: dishesError } = await dishesQuery
    .order('category')
    .order('name')
    .limit(1000);

  if (dishesError) {
    console.error('[guest/supabaseClient] dishes fetch error:', dishesError.message);
    return {
      table:        table ?? { id: tableId, name: `Table ${tableId || '1'}` },
      theme_config: themeConfig,
      dishes:       [],
      hotelName,
      menuId,
      error:        dishesError.message,
    };
  }

  return {
    hotelId,
    subdomain,
    menuId,
    hotelName,
    hotelStatus,
    theme_config: themeConfig,
    currency,
    phone,
    contactEmail,
    operatingHours,
    address,
    branch,
    coordinates,
    table: table || { id: tableId || '1', name: `Table ${tableId || '1'}` },
    dishes: (dishes || [])
      .filter((dish) => !dish.is_suspended)
      .map((dish) => ({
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

