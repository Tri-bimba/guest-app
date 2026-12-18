import { useEffect, useLayoutEffect, useMemo, useState } from 'react';

// Menu designs. The owner's choice is saved in hotels.theme_config as
// { menuDesign: 'emerald', menuColor: 'gold' }; anything else shows Heritage.
// The ids match MENU_DESIGNS in admin-app/src/lib/menuDesigns.js.
// Each colour is [button, text on the button, accent text].
export const DESIGNS = {
  heritage: {
    layout: 'gtop l-cards',
    colors: {
      espresso: ['#1e140e', '#f3e4c8', '#8f5220'],
      wine: ['#5c1a26', '#ffffff', '#7a2231'],
      forest: ['#1f3d2e', '#ffffff', '#21634b'],
    },
  },
  emerald: {
    layout: 'gside l-bleed',
    colors: {
      gold: ['#e5c27a', '#0b1f15', '#e5c27a'],
      pearl: ['#f3ecdc', '#0b1f15', '#f3ecdc'],
      copper: ['#e9a97c', '#1c0f07', '#e9a97c'],
    },
  },
  organic: {
    layout: 'gtop l-plates hasart hasbot',
    colors: {
      leaf: ['#194d33', '#ffffff', '#194d33'],
      tangerine: ['#a53e0b', '#ffffff', '#a53e0b'],
      berry: ['#8c1f4b', '#ffffff', '#8c1f4b'],
    },
  },
  olive: {
    layout: 'gtop l-print hasart hasbot',
    colors: {
      gold: ['#d9c39a', '#12241a', '#d9c39a'],
      cream: ['#faf6ee', '#12241a', '#faf6ee'],
      olive: ['#a9c47f', '#12241a', '#a9c47f'],
    },
  },
  spice: {
    layout: 'gtop l-rows hasart hasbot',
    colors: {
      terracotta: ['#8e2f1b', '#ffffff', '#8e2f1b'],
      palm: ['#1f4a36', '#ffffff', '#1f4a36'],
      plum: ['#5a1f3c', '#ffffff', '#5a1f3c'],
    },
  },
  botanic: {
    layout: 'gtop l-leaf hasart hasbot',
    colors: {
      forest: ['#1a3a2a', '#ffffff', '#1a3a2a'],
      clay: ['#85462a', '#ffffff', '#85462a'],
      ink: ['#2a3340', '#ffffff', '#2a3340'],
    },
  },
  sapphire: {
    layout: 'gtop l-shelf hasart hasbot',
    colors: {
      gold: ['#e0b868', '#0a1a28', '#e0b868'],
      silver: ['#d5dde6', '#0a1a28', '#d5dde6'],
      sky: ['#8cc1ea', '#0a1a28', '#8cc1ea'],
    },
  },
  zen: {
    layout: 'gside l-zig',
    colors: {
      vermilion: ['#9b2d1a', '#ffffff', '#9b2d1a'],
      ink: ['#2b1e16', '#ffffff', '#2b1e16'],
      moss: ['#465329', '#ffffff', '#465329'],
    },
  },
  marble: {
    layout: 'gside l-arch',
    colors: {
      sage: ['#1b3a2a', '#ffffff', '#1b3a2a'],
      bronze: ['#744a1e', '#ffffff', '#744a1e'],
      rose: ['#8a3d3d', '#ffffff', '#8a3d3d'],
    },
  },
};

const LAST_KEY = 'menu_design';
const TEST_KEY = 'menu_design_test';

function read(key) {
  try { return JSON.parse(sessionStorage.getItem(key)); } catch (_) { return null; }
}
function write(key, value) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
}

// Object.hasOwn is missing on iPhones before iOS 15.4.
const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key ?? '');

/**
 * True inside the "Menu design" page of the admin app, which shows this app in
 * a frame. No other site may frame it (see frame-ancestors in vercel.json).
 */
export const inPreviewFrame = () => window.parent !== window;

// What the owner is trying out there. It is shown in the frame only, never saved here.
let draft = null;
export function listenForDraft() {
  if (!inPreviewFrame()) return;
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || e.data?.type !== 'menu-design-draft') return;
    draft = e.data.theme;
    window.dispatchEvent(new Event('menu-design-draft'));
  });
  window.parent.postMessage({ type: 'menu-design-ready' }, '*');
}

/** The hotel's saved settings, with the owner's draft on top while previewing. */
export function useMenuTheme(saved) {
  const [current, setCurrent] = useState(draft);
  useEffect(() => {
    const update = () => setCurrent(draft);
    window.addEventListener('menu-design-draft', update);
    return () => window.removeEventListener('menu-design-draft', update);
  }, []);
  return useMemo(() => (current
    ? { ...saved, ...current, headerData: { ...saved?.headerData, ...current.headerData } }
    : saved), [saved, current]);
}

/** Turns saved settings into a design that surely exists. */
export function resolveDesign(themeConfig) {
  const id = has(DESIGNS, themeConfig?.menuDesign) ? themeConfig.menuDesign : 'heritage';
  const { layout, colors } = DESIGNS[id];
  const color = has(colors, themeConfig?.menuColor) ? themeConfig.menuColor : Object.keys(colors)[0];
  return { id, color, layout, values: colors[color] };
}

/** ?design=emerald&color=copper tries a design without saving it: local testing and owner preview only. */
function testDesign() {
  if (inPreviewFrame()) return null;
  const params = new URLSearchParams(window.location.search);
  if (params.has('design') && (import.meta.env?.DEV || params.get('preview') === 'true')) {
    write(TEST_KEY, { menuDesign: params.get('design'), menuColor: params.get('color') });
  }
  return read(TEST_KEY);
}

// The classes go on <html>, so pop-ups, the cookie notice and error pages match too.
export function applyDesign(themeConfig) {
  const { id, color, layout, values } = resolveDesign(testDesign() || themeConfig);
  const root = document.documentElement;
  root.className = `gm g-${id} ${layout}`;
  ['--ga', '--gaf', '--gat'].forEach((name, i) => root.style.setProperty(name, values[i]));
  write(LAST_KEY, { menuDesign: id, menuColor: color });
}

/** Before the menu has loaded: the design this tab showed last. */
export const applyLastDesign = () => applyDesign(read(LAST_KEY));

/** Pass undefined until the hotel is known. */
export function useMenuDesign(themeConfig) {
  useLayoutEffect(() => {
    if (themeConfig !== undefined) applyDesign(themeConfig);
  }, [themeConfig]);
}
