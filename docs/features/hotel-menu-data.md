# Hotel, Table, and Menu Data

## Where to look

- Supabase client, hotel resolution, menu cache, menu fetch, and report writes: [`src/lib/supabaseClient.js`](../../src/lib/supabaseClient.js)
- URL value validation: [`src/lib/urlParams.js`](../../src/lib/urlParams.js)
- Local/demo fallback: [`src/lib/mockData.js`](../../src/lib/mockData.js)
- Menu screen data refresh: [`src/pages/Menu.jsx`](../../src/pages/Menu.jsx)

## Libraries and browser features

- **`@supabase/supabase-js`** connects to Supabase using `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- **React** calls the shared data functions from the screens.
- **URLSearchParams** and the URL path identify a hotel, menu, and table.
- **sessionStorage** and an in-memory map cache menu results; Supabase Realtime can signal that data changed.

## How it works in plain English

1. The app can identify a hotel from an explicit route/query value or a hostname subdomain. In local development, `?hotel=` can supply the hotel.
2. Hotel identifiers are resolved as a UUID or validated subdomain. Only verified hotels are available to guest routes; preview mode can display a pending hotel's preview.
3. If a table is supplied, the app looks up the table and confirms it belongs to the selected hotel and menu. If the URL supplies both a hotel and menu ID, the IDs must agree.
4. Dishes are queried using the resolved hotel ID and, when available, the menu ID. Deleted and suspended dishes are excluded.
5. Results are reused from memory/session storage for a short cache window, and simultaneous requests for the same menu share one in-flight request.
6. With Supabase not configured, `loadGuestMenuData` reads locally stored demo/admin data and otherwise returns neutral demo dishes.

## Useful code

The menu cache is reused briefly unless the caller explicitly requests a fresh read:

```js
const hit = guestMemCache.get(key);
if (!force && hit && Date.now() - hit.ts < GUEST_CACHE_TTL_MS) {
  return hit.value;
}
if (guestInflight.has(key)) return guestInflight.get(key);
```

Validation helpers for IDs and slugs live in [`src/lib/urlParams.js`](../../src/lib/urlParams.js). The actual hotel/table checks and dish query are in `fetchGuestMenuUncached` in [`src/lib/supabaseClient.js`](../../src/lib/supabaseClient.js).

## Business rules to know

- A URL without a safely resolved hotel does not fall back to some other hotel's dishes.
- Table ownership and menu ownership are checked before dishes are returned.
- Public hotel data is selected explicitly; the guest client uses the public anon key, not a service-role key.
- When older hotel database columns are missing, the helper retries with a smaller column set and reads optional profile details from the theme configuration.
