// ---------------------------------------------------------------------------
// Neutral demo content.
// Used (a) by the offline/local demo when Supabase is not configured and
// (b) in admin preview when a hotel has not added any dishes yet, so owners
// can see how the menu template looks. Nothing here is tied to a real hotel;
// real guests always see the hotel's own name, description and dishes.
// ---------------------------------------------------------------------------

export const DEMO_HOTEL = {
  name: 'Demo Restaurant',
  description: 'Your hotel description appears here — cuisine, ambience and what makes you special.',
};

export const DEMO_DISHES = [
  { id: 'demo-1', is_demo: true, name: 'Garden Fresh Salad', category: 'Starters', price: 220, veg: true, is_jain: true, spice_level: 1, is_bestseller: true, description: 'Crisp seasonal greens, cherry tomatoes and a light citrus dressing.', allergens: '', portion_variants: [] },
  { id: 'demo-2', is_demo: true, name: 'Crispy Corn Bites', category: 'Starters', price: 260, veg: true, spice_level: 2, description: 'Golden fried sweet corn tossed with peppers and spring onion.', allergens: 'Gluten', portion_variants: [] },
  { id: 'demo-3', is_demo: true, name: 'Grilled Chicken Skewers', category: 'Starters', price: 340, veg: false, spice_level: 2, is_special: true, description: 'Herb-marinated chicken grilled over charcoal, served with mint dip.', allergens: 'Dairy', portion_variants: [{ name: 'Half', price: 220 }, { name: 'Full', price: 340 }] },
  { id: 'demo-4', is_demo: true, name: 'Classic Margherita Pizza', category: 'Mains', price: 420, veg: true, spice_level: 1, description: 'Hand-stretched base, tomato sauce, mozzarella and fresh basil.', allergens: 'Gluten, Dairy', portion_variants: [] },
  { id: 'demo-5', is_demo: true, name: 'Spicy Paneer Curry', category: 'Mains', price: 360, veg: true, spice_level: 3, description: 'Cottage cheese simmered in a rich, spiced tomato gravy.', allergens: 'Dairy, Nuts', portion_variants: [] },
  { id: 'demo-6', is_demo: true, name: 'Lemon Herb Fish', category: 'Mains', price: 480, veg: false, spice_level: 1, description: 'Pan-seared fish fillet with lemon butter and steamed vegetables.', allergens: 'Fish, Dairy', portion_variants: [] },
  { id: 'demo-7', is_demo: true, name: 'Chocolate Brownie', category: 'Desserts', price: 180, veg: true, spice_level: 1, is_bestseller: true, description: 'Warm fudge brownie with a scoop of vanilla ice cream.', allergens: 'Gluten, Dairy, Egg', portion_variants: [] },
  { id: 'demo-8', is_demo: true, name: 'Fresh Lime Soda', category: 'Beverages', price: 90, veg: true, is_jain: true, spice_level: 1, description: 'Sweet or salted, freshly squeezed and served chilled.', allergens: '', portion_variants: [] },
].map((dish) => ({ ...dish, tag: dish.veg ? 'Veg' : 'Non-veg', image: '🍽️', thumbnail_url: '' }));

export const mockDishes = [];

const GUEST_DISHES_KEY = 'hotel-menu-dishes';

/** Offline / local demo loader (Supabase not configured). */
export async function loadGuestMenuData(tableId) {
  let themeConfig = null;
  try {
    themeConfig = JSON.parse(localStorage.getItem('hotel_theme_config') || 'null');
  } catch (_) {}

  let stored = [];
  try {
    const raw = JSON.parse(localStorage.getItem(GUEST_DISHES_KEY) || 'null');
    stored = Array.isArray(raw) ? raw : [];
  } catch (_) {}

  const dishes = stored.length
    ? stored.map((dish) => ({
        ...dish,
        tag: dish.veg ? 'Veg' : 'Non-veg',
        image: dish.thumbnail_url || '🍽️'
      }))
    : DEMO_DISHES;

  return {
    table: { id: tableId, name: `Table ${tableId || '1'}` },
    hotelName: DEMO_HOTEL.name,
    hotelStatus: 'verified',
    theme_config: themeConfig || { description: DEMO_HOTEL.description },
    dishes,
  };
}
