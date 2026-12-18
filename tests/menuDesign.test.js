import { act, renderHook } from '@testing-library/react';
import { applyDesign, applyLastDesign, listenForDraft, resolveDesign, useMenuTheme } from '../src/lib/menuDesign';

const root = document.documentElement;
beforeEach(() => { sessionStorage.clear(); window.history.replaceState({}, '', '/'); });

test('unknown or missing settings fall back to the default design', () => {
  for (const theme of [null, undefined, {}, { menuDesign: 'nope' }, { menuDesign: 'constructor' }, { menuDesign: 5 }]) {
    expect(resolveDesign(theme)).toMatchObject({ id: 'heritage', color: 'espresso' });
  }
  expect(resolveDesign({ menuDesign: 'emerald', menuColor: 'toString' })).toMatchObject({ id: 'emerald', color: 'gold' });
});

test('the saved design is applied and remembered for the next page', () => {
  applyDesign({ menuDesign: 'emerald', menuColor: 'copper' });
  expect(root).toHaveClass('gm', 'g-emerald', 'l-bleed');
  expect(root.style.getPropertyValue('--ga')).toBe('#e9a97c');
  root.className = '';
  applyLastDesign();
  expect(root).toHaveClass('g-emerald');
});

test('guests cannot switch the design from the address, the owner preview can', () => {
  window.history.replaceState({}, '', '/?design=emerald');
  applyDesign({});
  expect(root).toHaveClass('g-heritage');
  window.history.replaceState({}, '', '/?design=emerald&preview=true');
  applyDesign({});
  expect(root).toHaveClass('g-emerald');
});

test('in the admin preview the draft is shown on top of the saved settings', () => {
  const parent = { postMessage: jest.fn() };
  const spy = jest.spyOn(window, 'parent', 'get').mockReturnValue(parent);
  listenForDraft();
  const { result } = renderHook(() => useMenuTheme({ menuDesign: 'heritage', logoUrl: 'x', headerData: { title: 'Old', subtitle: 'Same' } }));
  const send = (source, theme) => act(() => { window.dispatchEvent(new MessageEvent('message', { source, data: { type: 'menu-design-draft', theme } })); });

  send(window, { menuDesign: 'emerald' });
  expect(result.current.menuDesign).toBe('heritage'); // not from the admin app

  // jsdom only accepts a real window as the source
  spy.mockReturnValue(null);
  act(() => { const e = new MessageEvent('message', { data: { type: 'menu-design-draft', theme: { menuDesign: 'emerald', headerData: { title: 'New' } } } }); window.dispatchEvent(e); });
  expect(result.current).toEqual({ menuDesign: 'emerald', logoUrl: 'x', headerData: { title: 'New', subtitle: 'Same' } });
  spy.mockRestore();
});
