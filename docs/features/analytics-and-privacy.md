# Analytics, Consent, and Privacy

## Where to look

- Consent banner: [`src/components/CookieConsent.jsx`](../../src/components/CookieConsent.jsx)
- Anonymous visitor ID and event logging: [`src/lib/analytics.js`](../../src/lib/analytics.js)
- Consent decline cleanup wiring: [`src/App.jsx`](../../src/App.jsx)
- Guest-facing policy page: [`src/pages/PrivacyPolicy.jsx`](../../src/pages/PrivacyPolicy.jsx)
- Related tests: [`tests/AnalyticsConsent.test.js`](../../tests/AnalyticsConsent.test.js)

## Libraries and browser features

- **React** renders the consent banner.
- **Supabase JS** sends event inserts/RPC calls.
- **localStorage** stores consent and, after acceptance, a random browser-scoped visitor ID.
- **sessionStorage** stores a random tab-scoped visitor ID and client-side duplicate-event timestamps.
- The visitor ID uses the browser's **Crypto API** where available; it is not derived from device characteristics.

## How it works in plain English

1. On a first visit, the cookie/analytics banner asks the guest to accept or decline. The choice is stored as `cookie_consent`.
2. If accepted, analytics may use a random ID that persists in local storage on that browser. If there is no choice yet, analytics are currently allowed using a random ID limited to the current tab. If declined, analytics are blocked and stored visitor IDs are removed.
3. The app records a menu visit, a dish detail view, and an AR view. Duplicate events are throttled in the tab for 30 minutes; the server RPC is preferred, with direct insert as a fallback.
4. AR views are recorded only once the camera-based AR session or fallback preview is live. A model download alone does not count.
5. The privacy route describes the information collected and how to opt out.

## Useful code

Consent controls whether an event may be sent:

```js
export function analyticsAllowed() {
  const consent = getConsent();
  if (consent === 'declined') return false;
  if (consent === 'accepted') return true;
  return TRACK_BEFORE_CONSENT;
}
```

`TRACK_BEFORE_CONSENT` is currently `true` in [`src/lib/analytics.js`](../../src/lib/analytics.js). Set it to `false` if the intended policy is strict opt-in before any analytics event is recorded.

## Business rules and maintenance notes

- The event names are `site_visit`, `dish_view`, and `ar_view`; events are sent through the `log_menu_event` RPC when available.
- Declining calls `clearVisitorIds` via the app shell and prevents future analytics inserts.
- The privacy policy currently contains placeholder values such as `[DATE]`, `[YOUR COMPANY NAME]`, and retention/support placeholders. Complete and have it reviewed before treating it as final legal text.
- The banner calls its preference “cookie consent,” but this code stores it in browser storage and does not set a tracking cookie.
