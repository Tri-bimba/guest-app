# App Routes and Shared Experience

## Where to look

- App routes, lazy loading, consent placement, and error boundary: [`src/App.jsx`](../../src/App.jsx)
- React entry point and global design tokens: [`src/main.jsx`](../../src/main.jsx), [`src/tokens.css`](../../src/tokens.css)
- Back navigation: [`src/lib/goBack.js`](../../src/lib/goBack.js)
- Error recovery UI: [`src/components/ErrorBoundary.jsx`](../../src/components/ErrorBoundary.jsx)
- Per-screen browser title: [`src/lib/useDocumentTitle.js`](../../src/lib/useDocumentTitle.js)
- Shared image loading: [`src/components/LazyImage.jsx`](../../src/components/LazyImage.jsx)

## Libraries and browser features

- **React** and React lazy/Suspense load the application and screen components.
- **React Router** provides browser routing, redirects, parameters, and history-aware navigation.
- **Lucide React** is used for icons in individual screens/components.
- The app uses native document title, history, local storage, and intersection observer APIs through its shared helpers.

## How it works in plain English

1. `main.jsx` mounts the React app and applies the shared CSS tokens.
2. `App.jsx` maps menu, dish, AR, and privacy URLs to their screens. Screens are loaded on demand, and a loading indicator appears while a screen's code is downloaded.
3. The root route and unknown routes redirect to a menu URL while preserving query parameters.
4. The cookie consent banner and error boundary wrap the guest routes. A route-level error shows a recovery screen; changing routes clears the captured error so the next screen can render.
5. Back navigation uses the app's actual browser history when possible. For a directly opened QR/shared link, it replaces the current entry with a sensible fallback instead of creating a loop.
6. `useDocumentTitle` keeps the browser tab title aligned with the current hotel or dish.

## Useful code

Screens are code-split using React's built-in lazy loading:

```js
const Menu = lazy(() => import('./pages/Menu'));
const DishDetail = lazy(() => import('./pages/DishDetail'));
const ARView = lazy(() => import('./pages/ARView'));
```

The history fallback is centralized in [`src/lib/goBack.js`](../../src/lib/goBack.js):

```js
export function goBackOr(navigate, fallbackUrl, event) {
  if (event && typeof event.preventDefault === 'function') event.preventDefault();
  if (hasInAppHistory()) {
    navigate(-1);
  } else {
    navigate(fallbackUrl, { replace: true });
  }
}
```

## Route examples

- `/menu/:menuId/table/:tableId` — menu for a menu and table.
- `/menu/:menuId/dish/:dishId` — dish details in menu context.
- `/menu/:menuId/ar/:tableId/:dishId` — AR for a dish and table.
- `/hotel/:hotelId/menu/:menuId/table/:tableId` — hotel-scoped menu.
- `/privacy` and `/privacy-policy` — privacy policy aliases.

Legacy hotel routes and shorter dish/AR routes are also registered in [`src/App.jsx`](../../src/App.jsx).
