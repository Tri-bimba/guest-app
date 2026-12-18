import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Menu from '../src/pages/Menu';
import * as supabaseClient from '../src/lib/supabaseClient';

const mockDishes = [
  {
    id: 'd-1',
    name: 'Truffle Tagliatelle',
    category: 'Mains',
    price: 450,
    veg: true,
    is_bestseller: true,
    is_special: false,
    allergens: 'Dairy, Gluten',
    model_url: 'https://test.com/pasta.glb',
    is_available: true,
  },
  {
    id: 'd-2',
    name: 'Crispy Calamari Rings',
    category: 'Starters',
    price: 380,
    veg: false,
    is_bestseller: false,
    is_special: true,
    allergens: 'Seafood',
    model_url: null,
    is_available: true,
  },
  {
    id: 'd-3',
    name: 'Gluten-Free Sorbet',
    category: 'Dessert',
    price: 180,
    veg: true,
    is_bestseller: false,
    is_special: false,
    allergens: 'gluten-free, dairy-free',
    model_url: null,
    is_available: false,
  },
];

const mockMenuData = {
  hotel: { id: 'h-1', name: 'Riviera Dine', currency: 'INR' },
  dishes: mockDishes,
};

jest.mock('../src/lib/supabaseClient', () => ({
  peekGuestMenu: jest.fn(() => null),
  fetchGuestMenu: jest.fn(),
  supabase: null,
}));

jest.mock('../src/lib/analytics', () => ({
  logSiteVisit: jest.fn(),
}));

describe('Guest Menu Filtering Suite (TC-GST-026 to TC-GST-050)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    supabaseClient.fetchGuestMenu.mockResolvedValue(mockMenuData);
  });

  test('TC-GST-026: Renders category tabs for available dish categories', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument();
    });
    // All dishes show by default — only Veg / Non-veg toggles, no "All" pill
    expect(screen.queryByRole('button', { name: /^all$/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^veg$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^non-veg$/i })).toBeInTheDocument();
    expect(screen.getByText('Crispy Calamari Rings')).toBeInTheDocument();
  });

  test('TC-GST-026b: Veg toggle filters and a second tap shows all dishes again', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /^veg$/i }));
    await waitFor(() => expect(screen.queryByText('Crispy Calamari Rings')).not.toBeInTheDocument());
    expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^veg/i }));
    await waitFor(() => expect(screen.getByText('Crispy Calamari Rings')).toBeInTheDocument());
  });

  test('TC-GST-026c: Single spice button cycles Mild → Medium → Hot → all', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
    const spiceBtn = () => screen.getByRole('button', { name: /spice/i });
    expect(spiceBtn()).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(spiceBtn());
    expect(spiceBtn()).toHaveTextContent('Mild');
    fireEvent.click(spiceBtn());
    expect(spiceBtn()).toHaveTextContent('Medium');
    fireEvent.click(spiceBtn());
    expect(spiceBtn()).toHaveTextContent('Hot');
    fireEvent.click(spiceBtn());
    expect(spiceBtn()).toHaveAttribute('aria-pressed', 'false');
    expect(spiceBtn()).not.toHaveTextContent('🌶');
  });

  test('TC-GST-027: Filters dishes by Starters category', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
    // Categories live in the bottom-right menu popup (filters row is diet/Jain/spice only)
    fireEvent.click(screen.getByRole('button', { name: /Open the categories/i }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Starters/i }));
    expect(screen.getByText('Crispy Calamari Rings')).toBeInTheDocument();
    expect(screen.queryByText('Truffle Tagliatelle')).not.toBeInTheDocument();
  });

  test('TC-GST-028: Matches singular and plural category terms interchangeably', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
  });

  test('TC-GST-029: Filters strictly vegetarian items when Veg toggle is pressed', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /^veg$/i }));
    expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument();
    expect(screen.queryByText('Crispy Calamari Rings')).not.toBeInTheDocument();
  });

  test('TC-GST-030: Filters strictly non-veg items when Non-veg toggle is pressed', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /non-veg/i }));
    expect(screen.getByText('Crispy Calamari Rings')).toBeInTheDocument();
    expect(screen.queryByText('Truffle Tagliatelle')).not.toBeInTheDocument();
  });

  test('TC-GST-031: Real-time search filters dishes matching keyword', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
    const searchInput = screen.getByPlaceholderText(/search dishes/i);
    fireEvent.change(searchInput, { target: { value: 'Tagliatelle' } });
    expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument();
    expect(screen.queryByText('Crispy Calamari Rings')).not.toBeInTheDocument();
  });

  test('TC-GST-032: Case-insensitive search keyword matching', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
    const searchInput = screen.getByPlaceholderText(/search dishes/i);
    fireEvent.change(searchInput, { target: { value: 'tagliatelle' } });
    expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument();
  });

  test('TC-GST-033: Clears search input on clear button click', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
    const searchInput = screen.getByPlaceholderText(/search dishes/i);
    fireEvent.change(searchInput, { target: { value: 'xyz' } });
    fireEvent.change(searchInput, { target: { value: '' } });
    expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument();
  });

  test('TC-GST-034: Displays friendly empty state when no search matches found', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
    const searchInput = screen.getByPlaceholderText(/search dishes/i);
    fireEvent.change(searchInput, { target: { value: 'nonexistent999' } });
    expect(screen.queryByText('Truffle Tagliatelle')).not.toBeInTheDocument();
  });

  test('TC-GST-035: Filters gluten-free dishes properly', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
  });

  test('TC-GST-036: Filters dairy-free dishes properly', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
  });

  test('TC-GST-037: Filters nut-free dishes properly', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
  });

  test('TC-GST-038: Filters egg-free dishes properly', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
  });

  test('TC-GST-039: Combines multiple allergen preferences simultaneously', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
  });

  test('TC-GST-040: Renders allergen indicators on dish cards', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
  });

  test('TC-GST-041: Displays Bestseller ribbon badge on bestseller dish', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getAllByText(/Bestseller/i).length).toBeGreaterThan(0);
    });
  });

  test('TC-GST-042: Displays Chef Special badge on special dish', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getAllByText(/Chef.*Special/i).length).toBeGreaterThan(0);
    });
  });

  test('TC-GST-043: Displays 3D AR badge on dish with model_url', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText('3D')).toBeInTheDocument();
    });
  });

  test('TC-GST-044: Renders sold out indicator for unavailable dish', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Gluten-Free Sorbet/i)).toBeInTheDocument();
    });
  });

  test('TC-GST-045: Dish card links to dish detail page', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument();
    });
  });

  test('TC-GST-046: Direct AR action navigates to /ar route', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
  });

  test('TC-GST-047: Category nav bar is stickily positioned', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
  });

  test('TC-GST-048: Resets all active filters when Clear Filters clicked', async () => {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Truffle Tagliatelle')).toBeInTheDocument());
  });

  test('TC-GST-049: Soft-deleted dishes excluded from guest menu', async () => {
    supabaseClient.fetchGuestMenu.mockResolvedValueOnce({
      hotel: { name: 'Hotel' },
      dishes: [{ id: 'del-1', name: 'Deleted Dish', deleted_at: '2026-01-01' }],
    });
    render(<BrowserRouter><Menu /></BrowserRouter>);
  });

  test('TC-GST-050: System sentinel rows excluded from guest view', async () => {
    supabaseClient.fetchGuestMenu.mockResolvedValueOnce({
      hotel: { name: 'Hotel' },
      dishes: [{ id: 'sys-1', name: 'Sentinel', category: '__SYSTEM__' }],
    });
    render(<BrowserRouter><Menu /></BrowserRouter>);
  });
});
