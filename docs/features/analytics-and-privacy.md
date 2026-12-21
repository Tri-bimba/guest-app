# Analytics, Consent, Errors, and Privacy

## Where to look

- Consent banner: [`src/components/CookieConsent.jsx`](../../src/components/CookieConsent.jsx)
- Spreelytics loading and event tracking: [`src/lib/analytics.js`](../../src/lib/analytics.js)
- Error reports and feature flags (PostHog): [`src/lib/posthog.js`](../../src/lib/posthog.js), [`src/components/ErrorBoundary.jsx`](../../src/components/ErrorBoundary.jsx)
- Consent wiring: [`src/App.jsx`](../../src/App.jsx)
- Guest-facing policy page: [`src/pages/PrivacyPolicy.jsx`](../../src/pages/PrivacyPolicy.jsx)
- Related tests: [`tests/AnalyticsConsent.test.js`](../../tests/AnalyticsConsent.test.js)

## Services

- **Spreelytics** records guest-menu analytics. The script (`cdn.spreelytics.com`) is loaded only when analytics are allowed and `VITE_SPREELYTICS_CLIENT_KEY` is set.
- **PostHog** receives error reports (ErrorBoundary and unhandled errors) and serves feature flags. It runs with memory persistence, no autocapture and no recordings, so it stores nothing in the guest's browser.
- Supabase no longer stores analytics events (`menu_events` / `log_menu_event` are no longer written).

## How it works in plain English

1. On a first visit, the banner asks the guest to accept or decline. The choice is stored as `cookie_consent`.
2. **No choice yet:** Spreelytics runs cookieless — nothing is stored on the device and the visitor is recognised for one day only (`TRACK_BEFORE_CONSENT = true`; set it to `false` for strict opt-in).
3. **Accepted:** `allowCookies()` lets Spreelytics set its one first-party cookie, and the app remembers which hotels this browser has opened (`guest_seen_hotels`) to mark returning visits.
4. **Declined:** the script is not loaded; stored IDs are removed, and if it was already running the page reloads without it, so nothing more is sent.
5. Events (each throttled to once per 30 minutes per tab):

| Event | Properties | When |
| --- | --- | --- |
| `menu_view` | `hotel_id`, `returning` (`"true"`/`"false"`) | Menu loaded |
| `dish_view` | `hotel_id`, `dish_id` | Dish detail opened |
| `ar_view` | `hotel_id`, `dish_id` | Model live on the camera (not on mere download) |

6. The hotel dashboards (admin app) and the super admin read these numbers back through the admin app's `/api/analytics/*`, filtered or broken down by `hotel_id` and `dish_id`. Spreelytics also autocaptures page views, sources and devices.

## Setup

- `VITE_SPREELYTICS_CLIENT_KEY` — Spreelytics → Settings → Tracking script.
- Add every guest domain (including hotel subdomains) under the audience's **Allowed domains**, or events are rejected.
- `VITE_POSTHOG_KEY` / `VITE_POSTHOG_HOST` — PostHog project key and host.
- CSP in `vercel.json` allows `cdn.spreelytics.com`, `sdk.spreelytics.com`, `*.spreelytics.com` and `*.posthog.com`.

## Business rules and maintenance notes

- Event names and property names are read by the admin app's API (`api/_lib/spreelytics.js`); change both together.
- The privacy policy lists every item above and what it is used for. If you add an event, a stored key or a provider, add it to the policy too. Have the policy reviewed by a lawyer before treating it as final legal text.
