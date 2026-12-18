import React from 'react';
import { inPreviewFrame } from '../lib/menuDesign';

/**
 * CookieConsent
 *
 * Displays a bottom banner on first visit informing guests that this menu
 * records anonymous analytics (menu visits, dish views and AR views) with
 * Spreelytics.
 *
 * Consent is stored in localStorage under the key `cookie_consent`:
 *   "accepted"  — user accepted; Spreelytics may set its first-party cookie
 *   "declined"  — user declined; Spreelytics is not loaded, nothing is sent
 *   (absent)    — banner has not been shown yet
 *
 * lib/analytics.js reads this value before every analytics event
 * (analyticsAllowed); App passes onConsentAccepted / clearVisitorIds.
 */
export default function CookieConsent({ onAccept, onDecline }) {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    try {
      const stored = localStorage.getItem('cookie_consent');
      if (!stored && !inPreviewFrame()) setVisible(true);
    } catch (_) {
      // localStorage unavailable (private browsing edge case) — don't show banner
    }
  }, []);

  function handleAccept() {
    try { localStorage.setItem('cookie_consent', 'accepted'); } catch (_) {}
    setVisible(false);
    if (onAccept) onAccept();
  }

  function handleDecline() {
    try { localStorage.setItem('cookie_consent', 'declined'); } catch (_) {}
    setVisible(false);
    if (onDecline) onDecline();
  }

  if (!visible) return null;

  return (
    <div className="gck" role="dialog" aria-live="polite" aria-label="Cookie consent">
      <p>
        We use cookies to count visits and see which dishes are popular. We do not collect your name,
        email or phone number. <a href="/privacy">Privacy Policy</a>
      </p>
      <div>
        <button type="button" className="gbtn" onClick={handleAccept}>Accept</button>
        <button type="button" className="gbtn o" onClick={handleDecline}>Decline</button>
      </div>
    </div>
  );
}
