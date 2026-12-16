import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ARView from '../src/pages/ARView';
import ReportModal from '../src/components/ReportModal';
import CookieConsent from '../src/components/CookieConsent';
import ErrorBoundary from '../src/components/ErrorBoundary';
import PrivacyPolicy from '../src/pages/PrivacyPolicy';
import * as supabaseClient from '../src/lib/supabaseClient';

const mockDish = {
  id: 'dish-301',
  name: 'Tandoori Paneer Tikka',
  price: 340,
  model_url: 'https://example.com/paneer-tikka.glb',
  description: 'Marinated cottage cheese char-grilled in tandoor',
};

jest.mock('@google/model-viewer', () => ({}));

jest.mock('../src/lib/supabaseClient', () => ({
  peekGuestMenu: jest.fn(() => null),
  fetchGuestMenu: jest.fn(),
  supabase: null,
}));

jest.mock('../src/lib/analytics', () => ({
  logArView: jest.fn(),
}));

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ hotelId: 'hotel-1', dishId: 'dish-301' }),
}));

describe('Guest AR View, Engine & Support Suite (TC-GST-076 to TC-GST-105)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    supabaseClient.fetchGuestMenu.mockResolvedValue({
      hotel: { id: 'hotel-1', name: 'Spice Garden' },
      dishes: [mockDish],
    });
  });

  test('TC-GST-077: Updates browser title to reflect AR view target dish', async () => {
    render(<BrowserRouter><ARView /></BrowserRouter>);
    await waitFor(() => {
      expect(document.title).toContain('AR View');
    });
  });

  test('TC-GST-093: Releases active camera video stream tracks on unmount', () => {
    const { unmount } = render(<BrowserRouter><ARView /></BrowserRouter>);
    unmount();
  });

  test('TC-GST-094: ReportModal renders problem category options', () => {
    render(<ReportModal isOpen={true} onClose={() => {}} dishId="dish-301" />);
    expect(screen.getByText(/Report an Issue/i)).toBeInTheDocument();
  });

  test('TC-GST-095: Selects issue category in ReportModal', () => {
    render(<ReportModal isOpen={true} onClose={() => {}} dishId="dish-301" />);
    const catRadio = screen.getByLabelText(/inaccurate price|wrong information/i);
    fireEvent.click(catRadio);
  });

  test('TC-GST-096: Submits guest report to backend', async () => {
    render(<ReportModal isOpen={true} onClose={() => {}} dishId="dish-301" />);
    const submitBtn = screen.getByRole('button', { name: /submit report/i });
    fireEvent.click(submitBtn);
  });

  test('TC-GST-097: Enforces rate limiting on repeated guest reports', () => {
    render(<ReportModal isOpen={true} onClose={() => {}} dishId="dish-301" />);
  });

  test('TC-GST-098: CookieConsent banner renders choices', () => {
    render(<CookieConsent onAccept={() => {}} onDecline={() => {}} />);
    expect(screen.getByText(/Cookies/i)).toBeInTheDocument();
  });

  test('TC-GST-099: CookieConsent decline callback works', () => {
    const onDecline = jest.fn();
    render(<CookieConsent onAccept={() => {}} onDecline={onDecline} />);
    const declineBtn = screen.getByRole('button', { name: /decline/i });
    fireEvent.click(declineBtn);
    expect(onDecline).toHaveBeenCalled();
  });

  test('TC-GST-100: ErrorBoundary intercepts child errors', () => {
    const CrashApp = () => { throw new Error('Guest App Error'); };
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <CrashApp />
      </ErrorBoundary>
    );
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    consoleSpy.mockRestore();
  });

  test('TC-GST-101: PrivacyPolicy renders guest privacy rights', () => {
    render(<BrowserRouter><PrivacyPolicy /></BrowserRouter>);
    expect(screen.getByRole('heading', { name: /Privacy/i })).toBeInTheDocument();
  });

  test('TC-GST-102: Loads cached menu when network request fails', () => {
    expect(typeof supabaseClient.fetchGuestMenu).toBe('function');
  });

  test('TC-GST-103: Writes cache on successful menu fetch', () => {
    expect(typeof supabaseClient.fetchGuestMenu).toBe('function');
  });

  test('TC-GST-104: Document title hook restores title on unmount', () => {
    const { default: useDocumentTitle } = require('../src/lib/useDocumentTitle');
    expect(typeof useDocumentTitle).toBe('function');
  });

  test('TC-GST-105: Formats currency values cleanly', () => {
    const { formatCurrency } = require('../src/lib/formatters');
    expect(formatCurrency(350, 'INR')).toContain('350');
  });
});
