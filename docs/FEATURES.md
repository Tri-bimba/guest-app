# Guest App Feature Map

Use this page to find a feature, the files that implement it, and a plain-English explanation of its business logic. Each link opens a focused reference with libraries and code examples.

| Feature | What it does | Main implementation |
|---|---|---|
| [Menu browsing and filters](./features/menu-browsing.md) | Loads a restaurant menu and helps guests find dishes by text, category, diet, spice, Jain preference, or AR availability. | [`src/pages/Menu.jsx`](../src/pages/Menu.jsx) |
| [Dish details and guest feedback](./features/dish-details-and-feedback.md) | Shows dish information, portion prices, sharing, AR availability, and a form for reporting incorrect content. | [`src/pages/DishDetail.jsx`](../src/pages/DishDetail.jsx), [`src/components/ReportModal.jsx`](../src/components/ReportModal.jsx) |
| [Dish photo and video gallery](./features/dish-media-gallery.md) | Displays dish photos and videos in a swipeable, responsive gallery. | [`src/components/MediaGallery.jsx`](../src/components/MediaGallery.jsx) |
| [3D and AR preview](./features/ar-preview.md) | Downloads a dish model and opens supported AR, with a live-camera preview fallback. | [`src/pages/ARView.jsx`](../src/pages/ARView.jsx) |
| [Hotel, table, and menu data](./features/hotel-menu-data.md) | Resolves a restaurant and table from the URL, checks menu ownership, and loads menu data. | [`src/lib/supabaseClient.js`](../src/lib/supabaseClient.js) |
| [Analytics, consent, and privacy](./features/analytics-and-privacy.md) | Stores the guest's consent choice, sends menu, dish, and AR events to Spreelytics, and reports errors to PostHog. | [`src/lib/analytics.js`](../src/lib/analytics.js), [`src/components/CookieConsent.jsx`](../src/components/CookieConsent.jsx) |
| [App routes and shared experience](./features/app-shell-and-navigation.md) | Connects menu, dish, AR, and privacy screens; provides loading, back-navigation, error, and shared utility behavior. | [`src/App.jsx`](../src/App.jsx) |

## Quick orientation

- The app starts in [`src/main.jsx`](../src/main.jsx) and route definitions live in [`src/App.jsx`](../src/App.jsx).
- Screen-level features are in [`src/pages/`](../src/pages/).
- Reusable UI is in [`src/components/`](../src/components/), and shared business/data helpers are in [`src/lib/`](../src/lib/).
- Dependencies and runnable commands are in [`package.json`](../package.json). The main runtime libraries are React, React Router, Supabase JS, `@google/model-viewer`, and Lucide icons. The app also uses built-in browser APIs such as local/session storage, camera access, and the Web Share API.
- The source test suites are in [`tests/`](../tests/).
