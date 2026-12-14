/**
 * PostHog in the guest menu: errors, operational logs and feature flags only.
 * Guests are anonymous: no identify, no autocapture, no session recording,
 * and nothing stored in the browser (memory persistence), so it needs no
 * cookie consent. Guest-menu analytics are Spreelytics (lib/analytics.js).
 */
import posthog from 'posthog-js';

const KEY = import.meta.env.VITE_POSTHOG_KEY;
const HOST = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com';

let ready = false;

export function initPostHog() {
  if (ready || !KEY || typeof window === 'undefined') return;
  posthog.init(KEY, {
    api_host: HOST,
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    disable_session_recording: true,
    capture_exceptions: true, // unhandled errors + promise rejections
    persistence: 'memory',
    person_profiles: 'identified_only',
    ip: false,
  });
  posthog.register({ app: 'guest-app' });
  ready = true;
}

/** Operational log event. Never pass personal data. */
export function logEvent(event, properties = {}) {
  if (!ready) return;
  try { posthog.capture(event, properties); } catch { /* never break the menu */ }
}

export function logError(error, properties = {}) {
  if (!ready) return;
  try {
    posthog.captureException(error instanceof Error ? error : new Error(String(error)), properties);
  } catch { /* ignore */ }
}

/** Feature flag (false until flags load or when PostHog isn't configured). */
export function isFeatureEnabled(flag) {
  if (!ready) return false;
  return Boolean(posthog.isFeatureEnabled(flag));
}

export function onFeatureFlags(callback) {
  if (!ready) return () => {};
  return posthog.onFeatureFlags(callback);
}
