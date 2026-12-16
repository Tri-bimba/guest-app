const MENU_ID = '11111111-1111-4111-8111-111111111111';
const HOTEL_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_ID = '33333333-3333-4333-8333-333333333333';

const mockRpc = jest.fn();
jest.mock('@supabase/supabase-js', () => ({ createClient: () => ({ rpc: mockRpc }) }));

let fetchGuestMenu;
beforeAll(() => {
  process.env.VITE_SUPABASE_URL = 'https://db.example.com';
  process.env.VITE_SUPABASE_ANON_KEY = 'public';
  ({ fetchGuestMenu } = require('../src/lib/supabaseClient'));
});
beforeEach(() => {
  mockRpc.mockReset().mockImplementation(async (_name, { p_id }) => ({
    data: [MENU_ID, HOTEL_ID].includes(p_id)
      ? { hotel: { id: HOTEL_ID, name: 'Sunset Bistro', menu_id: MENU_ID, status: 'verified' }, dishes: [{ id: 'd1', veg: true }] }
      : null,
    error: null,
  }));
});
afterEach(() => { window.history.pushState({}, '', '/'); });
const load = (...args) => fetchGuestMenu(...args, { force: true });

test('a menu id or hotel id opens the menu', async () => {
  const byMenu = await load('1', null, MENU_ID, false);
  expect(byMenu).toMatchObject({ hotelName: 'Sunset Bistro', menuId: MENU_ID, currency: 'INR', dishes: [{ id: 'd1', tag: 'Veg' }] });
  expect((await load('1', HOTEL_ID, null, false)).hotelName).toBe('Sunset Bistro');
});

test('a hotel name never reaches the database, from the route or ?hotel=', async () => {
  expect((await load('1', 'sunset-bistro', null, false)).hotelName).toBeNull();
  window.history.pushState({}, '', '/menu/1?hotel=sunset-bistro&preview=true');
  expect((await load('1', null, MENU_ID, true)).hotelName).toBeNull();
  expect(mockRpc).not.toHaveBeenCalled();
});

test('a menu id from another hotel is refused', async () => {
  const menu = await load('1', HOTEL_ID, OTHER_ID, false);
  expect(menu.dishes).toEqual([]);
  expect(menu.error).toMatch(/does not match/);
});

test('a suspended hotel shows its status and no dishes', async () => {
  mockRpc.mockResolvedValue({ data: { hotel: { status: 'suspended' }, dishes: [] }, error: null });
  expect(await load('1', null, MENU_ID, false)).toMatchObject({ hotelStatus: 'suspended', hotelName: null, dishes: [] });
});

test('a failed request throws and is not cached', async () => {
  mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'offline' } });
  await expect(fetchGuestMenu('9', null, MENU_ID)).rejects.toThrow('offline');
  expect((await fetchGuestMenu('9', null, MENU_ID)).hotelName).toBe('Sunset Bistro');
});
