import React from 'react';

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
      if (!stored) setVisible(true);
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
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        background: 'rgba(15, 23, 42, 0.97)',
        color: '#f1f5f9',
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        boxShadow: '0 -4px 24px rgba(0,0,0,0.3)',
      }}
    >
      <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, maxWidth: '800px' }}>
        This menu uses essential cookies and records anonymous usage data to help
        the restaurant improve your experience. No personal information is collected.{' '}
        <a
          href="/privacy"
          style={{ color: '#93c5fd', textDecoration: 'underline' }}
        >
          Privacy Policy
        </a>
      </p>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={handleAccept}
          style={{
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            padding: '8px 20px',
            borderRadius: '8px',
            fontWeight: 600,
            fontSize: '14px',
            cursor: 'pointer',
          }}
        >
          Accept
        </button>
        <button
          type="button"
          onClick={handleDecline}
          style={{
            background: 'transparent',
            color: '#94a3b8',
            border: '1px solid #475569',
            padding: '8px 20px',
            borderRadius: '8px',
            fontWeight: 600,
            fontSize: '14px',
            cursor: 'pointer',
          }}
        >
          Decline
        </button>
      </div>
    </div>
  );
}
