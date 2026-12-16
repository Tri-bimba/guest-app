const MENU_ID = '11111111-1111-4111-8111-111111111111';
const HOTEL_ID = '22222222-2222-4222-8222-222222222222';
const mockHotel = { id: HOTEL_ID, name: 'Sunset Bistro', subdomain: 'sunset-bistro', menu_id: MENU_ID, status: 'verified' };

// Answers like the real database for the filters the guest app uses.
jest.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: (table) => {
      let row = null;
      const query = {
        select: () => query,
        is: () => query,
        order: () => query,
        limit: () => query,
        eq: (col, value) => { if (table === 'hotels' && mockHotel[col] === value) row = mockHotel; return query; },
        ilike: (col, value) => { if (table === 'hotels' && mockHotel[col] === value) row = mockHotel; return query; },
        or: (filter) => { if (filter.includes(mockHotel.menu_id)) row = mockHotel; return query; },
        maybeSingle: async () => ({ data: row, error: null }),
        then: (resolve) => resolve({ data: [], error: null }),
      };
      return query;
    },
  }),
}));

let fetchGuestMenu;
beforeAll(() => {
  process.env.VITE_SUPABASE_URL = 'https://db.example.com';
  process.env.VITE_SUPABASE_ANON_KEY = 'public';
  ({ fetchGuestMenu } = require('../src/lib/supabaseClient'));
});
afterEach(() => { window.history.pushState({}, '', '/'); });

test('a menu id opens the menu', async () => {
  expect((await fetchGuestMenu('1', null, MENU_ID)).hotelName).toBe('Sunset Bistro');
});

test('a hotel name does not open the menu, from the route or ?hotel=', async () => {
  expect((await fetchGuestMenu('1', 'sunset-bistro', null)).hotelName).toBeNull();
  window.history.pushState({}, '', '/menu/1?hotel=sunset-bistro&preview=true');
  expect((await fetchGuestMenu('1', null, null, true)).hotelName).toBeNull();
});
