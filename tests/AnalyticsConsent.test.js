// Guest analytics (Spreelytics) must respect the cookie banner, must not
// fingerprint the device, and must tag every event with the hotel id.

let analytics;
let sdk;

function load() {
  jest.isolateModules(() => {
    analytics = require('../src/lib/analytics');
  });
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  process.env.VITE_SPREELYTICS_CLIENT_KEY = 'ck_test';
  sdk = {
    init: jest.fn(),
    track: jest.fn(),
    allowCookies: jest.fn(),
    push: jest.fn((callback) => callback()),
  };
  window.Spreelytics = sdk;
  document.head.querySelectorAll('script[src*="spreelytics"]').forEach((s) => s.remove());
  load();
});

afterAll(() => {
  delete window.Spreelytics;
  delete process.env.VITE_SPREELYTICS_CLIENT_KEY;
});

test('declined: nothing is loaded or sent, and stored ids are removed', async () => {
  localStorage.setItem('guest_visitor_id', 'v-oldpersistentid');
  localStorage.setItem('guest_seen_hotels', '["hotel-1"]');
  localStorage.setItem('cookie_consent', 'declined');
  analytics.clearVisitorIds();
  analytics.initAnalytics();
  await analytics.logSiteVisit('hotel-1');
  await analytics.logDishView('hotel-1', 'dish-1');
  await analytics.logArView('hotel-1', 'dish-1');
  expect(sdk.init).not.toHaveBeenCalled();
  expect(sdk.track).not.toHaveBeenCalled();
  expect(localStorage.getItem('guest_visitor_id')).toBeNull();
  expect(localStorage.getItem('guest_seen_hotels')).toBeNull();
});

test('declining after tracking started reloads the page, which removes the script', async () => {
  // jsdom can't navigate; it reports a reload as a "not implemented" error.
  const reported = jest.spyOn(console, 'error').mockImplementation(() => {});
  const reloads = () => reported.mock.calls.filter((c) => /navigation/.test(String(c[0]?.message || c[0]))).length;
  analytics.initAnalytics();
  analytics.clearVisitorIds(); // choice not saved: must not reload
  expect(reloads()).toBe(0);
  localStorage.setItem('cookie_consent', 'declined');
  analytics.clearVisitorIds();
  expect(reloads()).toBe(1);
  reported.mockRestore();
});

test('not answered yet: cookieless mode, every visit counts as new', async () => {
  await analytics.logSiteVisit('hotel-3');
  expect(sdk.init).toHaveBeenCalledWith(expect.objectContaining({ client_key: 'ck_test', cookieless: true }));
  expect(sdk.track).toHaveBeenCalledWith('menu_view', { hotel_id: 'hotel-3', returning: 'false' });
  expect(localStorage.getItem('guest_seen_hotels')).toBeNull();
});

test('accepted: cookies allowed and a second visit is marked returning', async () => {
  localStorage.setItem('cookie_consent', 'accepted');
  await analytics.logSiteVisit('hotel-2');
  expect(sdk.init).toHaveBeenCalledWith(expect.objectContaining({ cookieless: false }));
  expect(sdk.track).toHaveBeenLastCalledWith('menu_view', { hotel_id: 'hotel-2', returning: 'false' });

  // A later visit (new tab / after the 30-minute window)
  sessionStorage.clear();
  await analytics.logSiteVisit('hotel-2');
  expect(sdk.track).toHaveBeenLastCalledWith('menu_view', { hotel_id: 'hotel-2', returning: 'true' });
});

test('accepting the banner during a first visit makes the next visit returning', async () => {
  await analytics.logSiteVisit('hotel-8');
  expect(localStorage.getItem('guest_seen_hotels')).toBeNull();
  localStorage.setItem('cookie_consent', 'accepted');
  analytics.onConsentAccepted();
  sessionStorage.clear();
  await analytics.logSiteVisit('hotel-8');
  expect(sdk.track).toHaveBeenLastCalledWith('menu_view', { hotel_id: 'hotel-8', returning: 'true' });
});

test('accepting the banner moves the visitor onto the cookie', async () => {
  localStorage.setItem('cookie_consent', 'accepted');
  analytics.onConsentAccepted();
  await new Promise((r) => setTimeout(r, 0));
  expect(sdk.allowCookies).toHaveBeenCalled();
});

test('a menu visit is counted once per 30 minutes per tab', async () => {
  await analytics.logSiteVisit('hotel-4');
  await analytics.logSiteVisit('hotel-4');
  expect(sdk.track).toHaveBeenCalledTimes(1);
});

test('dish and AR views carry hotel_id and dish_id', async () => {
  await analytics.logDishView('hotel-5', 'dish-9');
  await analytics.logArView('hotel-5', 'dish-9');
  expect(sdk.track).toHaveBeenCalledWith('dish_view', { hotel_id: 'hotel-5', dish_id: 'dish-9' });
  expect(sdk.track).toHaveBeenCalledWith('ar_view', { hotel_id: 'hotel-5', dish_id: 'dish-9' });
});

// Spreelytics' loader is a placeholder that the real script replaces; calls on
// the old placeholder after the swap are lost.
test('events go to the real script after it replaces the placeholder', async () => {
  localStorage.setItem('cookie_consent', 'accepted');
  analytics.initAnalytics();
  const waiting = [];
  const real = { track: jest.fn(), allowCookies: jest.fn(), push: (callback) => waiting.push(callback) };
  window.Spreelytics = real;
  await analytics.logSiteVisit('hotel-7');
  analytics.onConsentAccepted();
  await new Promise((r) => setTimeout(r, 0));
  expect(real.track).not.toHaveBeenCalled(); // the script drops events until it is ready
  waiting.forEach((callback) => callback());
  expect(real.track).toHaveBeenCalledWith('menu_view', { hotel_id: 'hotel-7', returning: 'false' });
  expect(real.allowCookies).toHaveBeenCalled();
  expect(sdk.track).not.toHaveBeenCalled();
});

test('without a client key nothing is loaded', async () => {
  delete process.env.VITE_SPREELYTICS_CLIENT_KEY;
  load();
  await analytics.logSiteVisit('hotel-6');
  expect(sdk.init).not.toHaveBeenCalled();
  expect(sdk.track).not.toHaveBeenCalled();
});

test('no device fingerprinting', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/lib/analytics.js'), 'utf8');
  for (const signal of ['userAgent', 'hardwareConcurrency', 'deviceMemory', 'devicePixelRatio', 'colorDepth', 'timeZone']) {
    expect(src).not.toContain(signal);
  }
});
