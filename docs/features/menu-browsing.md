# Menu Browsing and Filters

## Where to look

- Main screen, loading states, hotel header, search, filters, and dish cards: [`src/pages/Menu.jsx`](../../src/pages/Menu.jsx)
- Menu lookup and cache: [`src/lib/supabaseClient.js`](../../src/lib/supabaseClient.js)
- Local/demo menu data: [`src/lib/mockData.js`](../../src/lib/mockData.js)
- Currency display: [`src/lib/formatters.js`](../../src/lib/formatters.js)
- Nearby tests: [`tests/MenuDiscovery.test.jsx`](../../tests/MenuDiscovery.test.jsx), [`tests/MenuFiltering.test.jsx`](../../tests/MenuFiltering.test.jsx)

## Libraries and browser features

- **React** manages menu data and filter state.
- **React Router** supplies hotel, menu, table, and query-string values from the URL.
- **Supabase JS** is used indirectly through `fetchGuestMenu` to retrieve hotel and dish data.
- **Lucide React** supplies the contact and clock icons.
- **`Intl.NumberFormat`** formats prices through the shared currency formatter.
- **Intersection Observer** is used by [`src/components/LazyImage.jsx`](../../src/components/LazyImage.jsx) to defer off-screen card images.
- Supabase Realtime and browser online/visibility events let the screen refresh menu data when appropriate.

## How it works in plain English

1. The route and query string identify the requested hotel, menu, and table. The screen asks `fetchGuestMenu` for that combination.
2. A cached result can be shown immediately. Otherwise the screen shows a menu skeleton while the data loads.
3. The hotel name, menu theme, contact information, currency, status, and dishes are copied into page state. If there is no configured Supabase connection, the data helper uses local/demo menu data instead.
4. The menu can refresh when the hotel's dishes or profile change. It also checks again when a guest returns to the tab; pending/non-verified menus are checked periodically.
5. Search matches dish names, descriptions, categories, allergens, and portion names. Category, vegetarian/non-vegetarian, Jain, spice-level, and “AR Live” selections narrow the same dish list. Multiple selected criteria are applied together.
6. Opening a real dish card navigates to its details page while preserving hotel/menu/table context. Demo cards in preview are intentionally not links.

## Useful code

The filter is a combination of independent checks; a dish must pass each active check before text search is applied:

```js
const baseDishes = visibleDishes.filter((dish) => {
  if (viewMode === 'ar' && !dishHasModel(dish)) return false;
  if (activeCategory !== 'All' && !dishMatchesCategory(dish, activeCategory)) return false;
  if (dietFilter === 'veg' && !dish.veg) return false;
  if (dietFilter === 'nonveg' && dish.veg) return false;
  if (jainOnly && !dish.is_jain) return false;
  if (spiceFilter !== 'all' && (Number(dish.spice_level) || 1) !== spiceFilter) return false;
  return true;
});
```

The full search matching and memoization are in `filteredDishes` inside [`src/pages/Menu.jsx`](../../src/pages/Menu.jsx).

## Business rules to know

- “AR Live” means a model URL exists on the dish or on one of its portions; it does not mean AR has already been launched.
- If an active filter or search produces no matches, the screen offers a clear/reset action.
- Categories come from the hotel's dishes (and configured categories that have matching dishes); “Veg” and “Non-veg” are filters, not menu categories.
- The guest-facing menu uses hotel-specific data. Sample dishes are reserved for an empty admin preview.
