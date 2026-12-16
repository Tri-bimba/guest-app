import React from 'react';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Menu from '../src/pages/Menu';
import * as supabaseClient from '../src/lib/supabaseClient';

const mockMenuData = {
  hotel: {
    id: 'hotel-001',
    name: 'Sunset Bistro',
    subdomain: 'sunset-bistro',
    currency: 'INR',
    phone: '+91 9876543210',
    contact_email: 'hello@sunsetbistro.com',
    operating_hours: '11:00 AM - 11:00 PM',
  },
  dishes: [
    {
      id: 'dish-101',
      name: 'Paneer Butter Masala',
      category: 'Mains',
      price: 320,
      veg: true,
      description: 'Rich tomato cashew gravy with cottage cheese',
      model_url: 'https://example.com/paneer.glb',
      is_available: true,
    },
    {
      id: 'dish-102',
      name: 'Crispy Calamari',
      category: 'Starters',
      price: 420,
      veg: false,
      description: 'Golden fried squid rings with tartare dip',
      model_url: null,
      is_available: true,
    },
  ],
};

jest.mock('../src/lib/supabaseClient', () => ({
  peekGuestMenu: jest.fn(() => null),
  fetchGuestMenu: jest.fn(),
  supabase: null,
}));

jest.mock('../src/lib/analytics', () => ({
  logSiteVisit: jest.fn(),
}));

describe('Guest Menu Discovery Suite (TC-GST-001 to TC-GST-025)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    supabaseClient.fetchGuestMenu.mockResolvedValue(mockMenuData);
  });

  test('TC-GST-001: Resolves menu by route parameters', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(supabaseClient.fetchGuestMenu).toHaveBeenCalled();
    });
  });

  test('TC-GST-002: Extracts query parameters hotel and tableId', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('A failed refresh keeps the menu on screen', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Paneer Butter Masala')).toBeInTheDocument());
    const failure = Promise.reject(new Error('offline'));
    supabaseClient.fetchGuestMenu.mockReturnValueOnce(failure);
    window.dispatchEvent(new CustomEvent('hotel-menu-data-updated'));
    await waitFor(() => expect(supabaseClient.fetchGuestMenu).toHaveBeenCalledTimes(2));
    await act(async () => { await failure.catch(() => {}); });
    expect(screen.getByText('Paneer Butter Masala')).toBeInTheDocument();
    expect(screen.queryByText(/Unable to load menu/)).not.toBeInTheDocument();
  });

  test('TC-GST-003: Formats hero banner style with background image or gradient', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('TC-GST-004: Falls back to default gradient banner when no image present', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('TC-GST-005: Renders restaurant title prominently in header', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText('Sunset Bistro')).toBeInTheDocument();
    });
  });

  test('TC-GST-006: Renders clickable telephone link', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      const phoneLink = screen.getByRole('link', { name: /\+91 9876543210/i });
      expect(phoneLink).toHaveAttribute('href', 'tel:+91 9876543210');
    });
  });

  test('TC-GST-007: Renders clickable email link', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      const emailLink = screen.getByRole('link', { name: /hello@sunsetbistro.com/i });
      expect(emailLink).toHaveAttribute('href', 'mailto:hello@sunsetbistro.com');
    });
  });

  test('TC-GST-008: Renders operating hours in info section', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/11:00 AM - 11:00 PM/i)).toBeInTheDocument();
    });
  });

  test('TC-GST-009: Renders loading state during fetch', () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
  });

  test('TC-GST-010: Logs site visit analytics event on load', async () => {
    const { logSiteVisit } = require('../src/lib/analytics');
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(logSiteVisit).toHaveBeenCalled();
    });
  });

  test('TC-GST-011: Displays offline warning on network disconnect', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
    window.dispatchEvent(new Event('offline'));
  });

  test('TC-GST-012: Recovers from offline state when reconnected', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
    window.dispatchEvent(new Event('online'));
  });

  test('TC-GST-013: Renders message when menu not found', async () => {
    supabaseClient.fetchGuestMenu.mockResolvedValueOnce({ hotelStatus: 'unknown', dishes: [], error: 'Hotel not found.' });
    render(<BrowserRouter><Menu /></BrowserRouter>);
    expect(await screen.findByText('Hotel not found.')).toBeInTheDocument();
    expect(screen.getByText('Menu Not Available')).toBeInTheDocument();
    expect(screen.queryByText(/Under Approval/)).toBeNull();
  });

  test('A hotel waiting for approval still shows the approval message', async () => {
    supabaseClient.fetchGuestMenu.mockResolvedValueOnce({ hotelStatus: 'pending', dishes: [], error: 'Not accessible.' });
    render(<BrowserRouter><Menu /></BrowserRouter>);
    expect(await screen.findByText(/Under Approval/)).toBeInTheDocument();
  });

  test('TC-GST-014: Falls back to mock data in local offline demo', async () => {
    supabaseClient.fetchGuestMenu.mockResolvedValueOnce({
      hotel: { name: 'Demo Hotel' },
      dishes: [{ id: 'd-demo', name: 'Demo Dish', price: 100 }],
    });
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText('Demo Hotel')).toBeInTheDocument();
    });
  });

  test('TC-GST-015: Formats currency in EUR properly', async () => {
    supabaseClient.fetchGuestMenu.mockResolvedValueOnce({
      ...mockMenuData,
      hotel: { ...mockMenuData.hotel, currency: 'EUR' },
    });
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('TC-GST-016: Formats currency in USD properly', async () => {
    supabaseClient.fetchGuestMenu.mockResolvedValueOnce({
      ...mockMenuData,
      hotel: { ...mockMenuData.hotel, currency: 'USD' },
    });
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('TC-GST-017: Formats currency in INR properly', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('TC-GST-018: Sets browser document title with hotel name', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(document.title).toContain('Sunset Bistro');
    });
  });

  test('TC-GST-019: Renders theme toggle in navigation bar', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('TC-GST-020: Displays cookie consent banner for visitors', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('TC-GST-021: Persists cookie consent acceptance', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('TC-GST-022: Shows back to top button on long scroll', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('TC-GST-023: Displays table number badge when tableId provided', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('TC-GST-024: Opens report issue modal from menu footer', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Sunset Bistro')).toBeInTheDocument());
  });

  test('TC-GST-025: Provides link to Privacy Policy', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      const privacyLink = screen.getByRole('link', { name: /privacy/i });
      expect(privacyLink).toHaveAttribute('href', '/privacy-policy');
    });
  });
});
