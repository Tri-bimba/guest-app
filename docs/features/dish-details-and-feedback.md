# Dish Details and Guest Feedback

## Where to look

- Dish details, prices, portions, sharing, and AR link: [`src/pages/DishDetail.jsx`](../../src/pages/DishDetail.jsx)
- Report dialog: [`src/components/ReportModal.jsx`](../../src/components/ReportModal.jsx)
- Report submission and menu data access: [`src/lib/supabaseClient.js`](../../src/lib/supabaseClient.js)
- Price formatting: [`src/lib/formatters.js`](../../src/lib/formatters.js)
- Tests: [`tests/DishDetail.test.jsx`](../../tests/DishDetail.test.jsx)

## Libraries and browser features

- **React** handles dish and portion selection, modal state, and submission feedback.
- **React Router** resolves dish/menu context and builds the return and AR links.
- **Supabase JS** is used through shared data helpers to load the menu and submit a report.
- **Lucide React** provides interface icons.
- **Web Share API** is preferred for sharing; clipboard writing is the fallback.
- **`Intl.NumberFormat`** formats prices using the hotel's currency.

## How it works in plain English

1. The detail screen looks in the shared menu cache first so navigation from the menu can show the dish quickly, then refreshes menu data and finds the requested dish by ID.
2. It shows the dish's description, category, dietary/spice/special badges, allergen advisory, media, and price. If portion variants exist, the guest can choose a portion and the displayed price changes to that variant's price.
3. If the selected portion has its own 3D model, that model is preferred; otherwise the screen can use the dish-level model. The AR action carries the chosen portion into the AR URL.
4. Share uses the phone/browser's native share sheet when available. If not, it copies the current URL and briefly confirms the copy.
5. A guest can submit a content report using one of the preset reasons plus optional details. The app creates an anonymous report-session ID and sends the report through a Supabase RPC, with a direct table insert as a fallback.

## Useful code

Portion-specific price takes precedence, with the dish's base price as the fallback:

```js
const selectedVariant = hasVariants
  ? (portionVariants[selectedPortionIndex] || portionVariants[0])
  : null;
const currentPrice = selectedVariant
  ? (selectedVariant.price ?? (dish.price ?? 0))
  : (dish.price ?? 0);
```

Report categories and the submission handler are in [`src/components/ReportModal.jsx`](../../src/components/ReportModal.jsx). The backend helper is `submitContentReport` in [`src/lib/supabaseClient.js`](../../src/lib/supabaseClient.js).

## Business rules to know

- A missing dish is reported as unavailable rather than showing fabricated dish details.
- The detail screen counts a dish view only after the dish was found and its hotel ID is known.
- Report details are capped at 1,000 characters in the form.
- Reporting is guest feedback; it does not itself edit the menu or change a dish.
