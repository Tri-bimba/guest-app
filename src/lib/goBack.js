/**
 * Back navigation that walks the guest's real path in reverse:
 *   menu → dish details → (3D loading screen) → AR
 *   AR → dish details → menu
 *
 * When the previous history entry belongs to this app, step back to it
 * (restores the menu's scroll position and never stacks duplicate pages).
 * When the page was opened directly (shared link, fresh QR scan), there is no
 * in-app entry to return to, so replace the current entry with `fallbackUrl`
 * instead of pushing — pushing is what made "back" bounce between pages.
 *
 * `navigate` comes from react-router's useNavigate() (call that hook at the
 * top of the component, before any early return).
 */
export function hasInAppHistory() {
  // react-router v6 stores the in-app history index in history.state.idx
  const idx = typeof window !== 'undefined' ? window.history.state?.idx : 0;
  return typeof idx === 'number' && idx > 0;
}

export function goBackOr(navigate, fallbackUrl, event) {
  if (event && typeof event.preventDefault === 'function') event.preventDefault();
  if (hasInAppHistory()) {
    navigate(-1);
  } else {
    navigate(fallbackUrl, { replace: true });
  }
}
