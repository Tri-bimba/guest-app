// Privacy fix V9: analytics must respect the cookie banner and must not
// fingerprint the device.
const mockRpc = jest.fn(() => Promise.resolve({ error: null }));
const mockInsert = jest.fn(() => Promise.resolve({ error: null }));
jest.mock('../src/lib/supabaseClient', () => ({
  supabase: { rpc: (...a) => mockRpc(...a), from: () => ({ insert: (...a) => mockInsert(...a) }) },
}));

const analytics = require('../src/lib/analytics');

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  analytics.clearVisitorIds();
  mockRpc.mockClear();
  mockInsert.mockClear();
});

test('declined: no analytics events are sent, and stored ids are removed', async () => {
  localStorage.setItem('guest_visitor_id', 'v-oldpersistentid');
  localStorage.setItem('cookie_consent', 'declined');
  analytics.clearVisitorIds();
  await analytics.logSiteVisit('hotel-1');
  await analytics.logDishView('hotel-1', 'dish-1');
  await analytics.logArView('hotel-1', 'dish-1');
  expect(mockRpc).not.toHaveBeenCalled();
  expect(mockInsert).not.toHaveBeenCalled();
  expect(localStorage.getItem('guest_visitor_id')).toBeNull();
});

test('accepted: events are sent with a persistent random id', async () => {
  localStorage.setItem('cookie_consent', 'accepted');
  await analytics.logSiteVisit('hotel-2');
  expect(mockRpc).toHaveBeenCalledTimes(1);
  const id = mockRpc.mock.calls[0][1].p_session_id;
  expect(id).toMatch(/^v-[a-f0-9]{16,}$/);
  expect(localStorage.getItem('guest_visitor_id')).toBe(id);
  expect(analytics.getSessionId()).toBe(id);
});

test('not answered yet: tab-scoped random id only, nothing persistent', async () => {
  await analytics.logSiteVisit('hotel-3');
  expect(mockRpc).toHaveBeenCalledTimes(analytics.TRACK_BEFORE_CONSENT ? 1 : 0);
  expect(localStorage.getItem('guest_visitor_id')).toBeNull();
  if (analytics.TRACK_BEFORE_CONSENT) {
    expect(sessionStorage.getItem('guest_tab_visitor_id')).toBe(mockRpc.mock.calls[0][1].p_session_id);
  }
});

test('ids are random, not derived from device characteristics', () => {
  localStorage.setItem('cookie_consent', 'accepted');
  const a = analytics.getSessionId();
  localStorage.removeItem('guest_visitor_id');
  const b = analytics.getSessionId();
  expect(a).not.toBe(b); // same device, new id → no fingerprint
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/lib/analytics.js'), 'utf8');
  for (const signal of ['userAgent', 'hardwareConcurrency', 'deviceMemory', 'devicePixelRatio', 'colorDepth', 'timeZone']) {
    expect(src).not.toContain(signal);
  }
});

test('ids satisfy the server session_id format', () => {
  for (const consent of ['accepted', null]) {
    localStorage.clear(); sessionStorage.clear(); analytics.clearVisitorIds();
    if (consent) localStorage.setItem('cookie_consent', consent);
    expect(analytics.getSessionId()).toMatch(/^[a-zA-Z0-9_-]{8,128}$/);
  }
});
