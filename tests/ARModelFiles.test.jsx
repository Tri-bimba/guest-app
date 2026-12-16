import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ARView from '../src/pages/ARView';
import { fetchGuestMenu } from '../src/lib/supabaseClient';
import { logArView } from '../src/lib/analytics';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36';

jest.mock('@google/model-viewer', () => ({}));
jest.mock('../src/lib/analytics', () => ({ logArView: jest.fn() }));
jest.mock('../src/lib/supabaseClient', () => ({ fetchGuestMenu: jest.fn() }));
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ dishId: 'd1' }),
}));

const DOWNLOADED = { ok: true, headers: { get: () => null }, blob: async () => ({}) };

async function openAr(userAgent, model, download = DOWNLOADED) {
  jest.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
  global.fetch = jest.fn().mockResolvedValue(download);
  fetchGuestMenu.mockResolvedValue({ hotelId: 'h1', dishes: [{ id: 'd1', name: 'Dish', ...model }] });
  const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
  return () => container.querySelector('model-viewer');
}

afterEach(() => { jest.restoreAllMocks(); delete global.fetch; });

test.each([['iPhone', IPHONE], ['Android', ANDROID]])('a .glb alone is enough on %s', async (_name, userAgent) => {
  const viewer = await openAr(userAgent, { model_glb_url: 'https://x.test/a.glb' });
  await waitFor(() => expect(viewer()).toBeTruthy());
  // The real address: Android's Scene Viewer cannot open blob: URLs.
  expect(viewer()).toHaveAttribute('src', 'https://x.test/a.glb');
  // No ios-src: model-viewer then makes the iPhone file itself.
  expect(viewer()).not.toHaveAttribute('ios-src');
});

test('an older USDZ-only dish still opens on iPhone', async () => {
  const viewer = await openAr(IPHONE, { model_usdz_url: 'https://x.test/a.usdz' });
  await waitFor(() => expect(viewer()).toBeTruthy());
  expect(viewer()).toHaveAttribute('ios-src', 'https://x.test/a.usdz');
});

test('an older USDZ-only dish shows a message on Android', async () => {
  const viewer = await openAr(ANDROID, { model_usdz_url: 'https://x.test/a.usdz' });
  expect(await screen.findByText(/only available on iPhone/)).toBeInTheDocument();
  expect(viewer()).toBeNull();
  expect(global.fetch).not.toHaveBeenCalled();
});

test('an AR view is counted once, when the camera session starts', async () => {
  const viewer = await openAr(ANDROID, { model_glb_url: 'https://x.test/a.glb' });
  await waitFor(() => expect(viewer()).toBeTruthy());
  const status = (value) => fireEvent(viewer(), new CustomEvent('ar-status', { detail: { status: value } }));
  expect(logArView).not.toHaveBeenCalled();
  status('session-started');
  status('object-placed');
  expect(logArView).toHaveBeenCalledTimes(1);
  expect(logArView).toHaveBeenCalledWith('h1', 'd1');
});

test('a phone without AR is offered the live camera instead', async () => {
  const viewer = await openAr(ANDROID, { model_glb_url: 'https://x.test/a.glb' });
  await waitFor(() => expect(viewer()).toBeTruthy());
  fireEvent(viewer(), new CustomEvent('ar-status', { detail: { status: 'failed' } }));
  expect(screen.getByRole('button', { name: /Enable Live Camera Preview/ })).toBeInTheDocument();
});

test('a failed model download can be tried again', async () => {
  const viewer = await openAr(ANDROID, { model_glb_url: 'https://x.test/a.glb' }, { ok: false, status: 404 });
  const retry = await screen.findByRole('button', { name: 'Try again' });
  expect(viewer()).toBeNull();
  global.fetch.mockResolvedValue(DOWNLOADED);
  fireEvent.click(retry);
  await waitFor(() => expect(viewer()).toBeTruthy());
});
