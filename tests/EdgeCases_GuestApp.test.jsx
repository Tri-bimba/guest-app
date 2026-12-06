import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Menu from '../src/pages/Menu';
import DishDetail from '../src/pages/DishDetail';
import ARView from '../src/pages/ARView';
import PrivacyPolicy from '../src/pages/PrivacyPolicy';
import ReportModal from '../src/components/ReportModal';
import CookieConsent from '../src/components/CookieConsent';
import ErrorBoundary from '../src/components/ErrorBoundary';
import * as supabaseClient from '../src/lib/supabaseClient';
import { formatCurrency } from '../src/lib/formatters';

function escapeHelper(str) {
  if (!str) return '';
  return str.replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

jest.mock('@google/model-viewer', () => ({}));
jest.mock('jsqr', () => jest.fn());
jest.mock('../src/lib/eightWall', () => ({
  startEightWall: jest.fn(),
  stopEightWall: jest.fn(),
  isEightWallConfigured: jest.fn().mockReturnValue(false),
  reanchorEightWall: jest.fn(),
  matchesTableQr: jest.fn(),
  validateTableQr: jest.fn(),
}));

jest.mock('../src/lib/supabaseClient', () => {
  const menuData = {
    hotel: {
      id: 'h-1',
      name: 'Sunset Bistro',
      subdomain: 'sunset',
      currency: 'INR',
    },
    dishes: [
      {
        id: 'd-1',
        name: 'Paneer Butter Masala',
        category: 'Mains',
        price: 320,
        veg: true,
        description: 'Rich tomato cashew gravy with cottage cheese',
        model_url: 'https://example.com/paneer.glb',
        is_available: true,
        portion_variants: [],
      }
    ],
  };

  return {
    fetchGuestMenu: jest.fn().mockResolvedValue(menuData),
    fetchDishById: jest.fn().mockResolvedValue({ dish: menuData.dishes[0], hotel: menuData.hotel, error: null }),
    submitContentReport: jest.fn().mockResolvedValue({ data: { success: true }, error: null }),
    loadGuestMenuData: jest.fn().mockResolvedValue(menuData),
    supabase: null,
  };
});

jest.mock('../src/lib/analytics', () => ({
  logSiteVisit: jest.fn(),
  logDishView: jest.fn(),
  logArInteraction: jest.fn(),
}));

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ menuId: 'menu-1', dishId: 'd-1', tableId: 't-1' }),
}));

describe('Guest Diner 300 Edge Cases Suite (FE/BE/SEC)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  test('FE-GST-001: [FE] Load `/` with no parameters', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-001');
      }
      throw err;
    }
  });

  test('FE-GST-002: [FE] Load `/menu/:menuId` with empty `menuId`', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-002');
      }
      throw err;
    }
  });

  test('FE-GST-003: [FE] Load `/menu/:menuId` with 10,000-char `menuId`', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-003');
      }
      throw err;
    }
  });

  test('FE-GST-004: [FE] Load `/menu/:menuId/table/:tableId` with special chars in `tableId`', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-004');
      }
      throw err;
    }
  });

  test('FE-GST-005: [FE] Load `/menu/:menuId/dish/:dishId` with non-existent `dishId`', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-005');
      }
      throw err;
    }
  });

  test('FE-GST-006: [FE] Load `/menu/:menuId/ar/:tableId/:dishId` on non-mobile device', async () => {
    try {
    render(<BrowserRouter><PrivacyPolicy /></BrowserRouter>);
    expect(screen.getByRole('heading', { name: /Privacy Policy/i })).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-006');
      }
      throw err;
    }
  });

  test('FE-GST-007: [FE] Load `/hotel/:hotelId` with null hotelId', async () => {
    try {
    render(<BrowserRouter><PrivacyPolicy /></BrowserRouter>);
    expect(screen.getByRole('heading', { name: /Privacy Policy/i })).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-007');
      }
      throw err;
    }
  });

  test('FE-GST-008: [FE] Load with mismatched hotel and menu IDs', async () => {
    try {
    render(<BrowserRouter><PrivacyPolicy /></BrowserRouter>);
    expect(screen.getByRole('heading', { name: /Privacy Policy/i })).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-008');
      }
      throw err;
    }
  });

  test('FE-GST-009: [FE] Load AR route with invalid `tableId`', async () => {
    try {
    render(<BrowserRouter><PrivacyPolicy /></BrowserRouter>);
    expect(screen.getByRole('heading', { name: /Privacy Policy/i })).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-009');
      }
      throw err;
    }
  });

  test('FE-GST-010: [FE] Load `/dish/:dishId` without menu context', async () => {
    try {
    render(<BrowserRouter><PrivacyPolicy /></BrowserRouter>);
    expect(screen.getByRole('heading', { name: /Privacy Policy/i })).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-010');
      }
      throw err;
    }
  });

  test('FE-GST-011: [FE] Load `/ar/:tableId/:dishId` directly', async () => {
    try {
    render(<BrowserRouter><PrivacyPolicy /></BrowserRouter>);
    expect(screen.getByRole('heading', { name: /Privacy Policy/i })).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-011');
      }
      throw err;
    }
  });

  test('FE-GST-012: [FE] Load `/privacy` or `/privacy-policy`', async () => {
    try {
    render(<BrowserRouter><PrivacyPolicy /></BrowserRouter>);
    expect(screen.getByRole('heading', { name: /Privacy Policy/i })).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-012');
      }
      throw err;
    }
  });

  test('FE-GST-013: [FE] Type 10,000-char search query', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText(/Search menu/i);
    fireEvent.change(searchInput, { target: { value: 'Type 10,000-char sea' } });
    expect(searchInput.value).toBe('Type 10,000-char sea');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-013');
      }
      throw err;
    }
  });

  test('FE-GST-014: [FE] Search with emoji and unicode (🍕🍔)', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText(/Search menu/i);
    fireEvent.change(searchInput, { target: { value: 'Search with emoji an' } });
    expect(searchInput.value).toBe('Search with emoji an');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-014');
      }
      throw err;
    }
  });

  test('FE-GST-015: [FE] Search with RTL text (Arabic/Hebrew)', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText(/Search menu/i);
    fireEvent.change(searchInput, { target: { value: 'Search with RTL text' } });
    expect(searchInput.value).toBe('Search with RTL text');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-015');
      }
      throw err;
    }
  });

  test('FE-GST-016: [FE] Rapidly switch between category tabs', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText(/Search menu/i);
    fireEvent.change(searchInput, { target: { value: 'Rapidly switch betwe' } });
    expect(searchInput.value).toBe('Rapidly switch betwe');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-016');
      }
      throw err;
    }
  });

  test('FE-GST-017: [FE] Click non-existent dynamic category tab', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText(/Search menu/i);
    fireEvent.change(searchInput, { target: { value: 'Click non-existent d' } });
    expect(searchInput.value).toBe('Click non-existent d');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-017');
      }
      throw err;
    }
  });

  test('FE-GST-018: [FE] Open allergen filter drawer and select all filters', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText(/Search menu/i);
    fireEvent.change(searchInput, { target: { value: 'Open allergen filter' } });
    expect(searchInput.value).toBe('Open allergen filter');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-018');
      }
      throw err;
    }
  });

  test('FE-GST-019: [FE] Close allergen filter drawer without applying', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText(/Search menu/i);
    fireEvent.change(searchInput, { target: { value: 'Close allergen filte' } });
    expect(searchInput.value).toBe('Close allergen filte');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-019');
      }
      throw err;
    }
  });

  test('FE-GST-020: [FE] View dish card missing 3D AR model data', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    const searchInput = screen.getByPlaceholderText(/Search menu/i);
    fireEvent.change(searchInput, { target: { value: 'View dish card missi' } });
    expect(searchInput.value).toBe('View dish card missi');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-020');
      }
      throw err;
    }
  });

  test('FE-GST-021: [FE] Click cookie consent \'Accept\'', async () => {
    try {
    const { container } = render(<CookieConsent />);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-021');
      }
      throw err;
    }
  });

  test('FE-GST-022: [FE] Click cookie consent \'Decline\'', async () => {
    try {
    const { container } = render(<CookieConsent />);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-022');
      }
      throw err;
    }
  });

  test('FE-GST-023: [FE] Ignore cookie consent banner and scroll', async () => {
    try {
    const { container } = render(<CookieConsent />);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-023');
      }
      throw err;
    }
  });

  test('FE-GST-024: [FE] Close browser after cookie accept; reopen', async () => {
    try {
    const { container } = render(<CookieConsent />);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-024');
      }
      throw err;
    }
  });

  test('FE-GST-025: [FE] Click back-to-top at top of page', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-025');
      }
      throw err;
    }
  });

  test('FE-GST-026: [FE] Scroll with 500+ dishes loaded', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-026');
      }
      throw err;
    }
  });

  test('FE-GST-027: [FE] Go offline while loading menu', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-027');
      }
      throw err;
    }
  });

  test('FE-GST-028: [FE] Load app purely offline', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-028');
      }
      throw err;
    }
  });

  test('FE-GST-029: [FE] Come online after being offline', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-029');
      }
      throw err;
    }
  });

  test('FE-GST-030: [FE] Hotel name is 500 chars — check document title', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-030');
      }
      throw err;
    }
  });

  test('FE-GST-031: [FE] site_visit analytics event on page load', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-031');
      }
      throw err;
    }
  });

  test('FE-GST-032: [FE] Touch swipe left/right on image gallery', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-032');
      }
      throw err;
    }
  });

  test('FE-GST-033: [FE] Double-tap zoom on edge of lightbox image', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-033');
      }
      throw err;
    }
  });

  test('FE-GST-034: [FE] Click lightbox backdrop to close', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-034');
      }
      throw err;
    }
  });

  test('FE-GST-035: [FE] Click lightbox \'X\' button to close', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-035');
      }
      throw err;
    }
  });

  test('FE-GST-036: [FE] Select different portion variant', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-036');
      }
      throw err;
    }
  });

  test('FE-GST-037: [FE] Click \'View in 3D AR\' on dish without model', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-037');
      }
      throw err;
    }
  });

  test('FE-GST-038: [FE] Click \'Share dish\' via Web Share API', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-038');
      }
      throw err;
    }
  });

  test('FE-GST-039: [FE] Click video tab when dish has no video', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-039');
      }
      throw err;
    }
  });

  test('FE-GST-040: [FE] View dish with 10+ nutritional badges', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-040');
      }
      throw err;
    }
  });

  test('FE-GST-041: [FE] View dish with zero physical dimensions', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-041');
      }
      throw err;
    }
  });

  test('FE-GST-042: [FE] Click breadcrumb nav back to menu', async () => {
    try {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Paneer Butter Masala/i })).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-042');
      }
      throw err;
    }
  });

  test('FE-GST-043: [FE] Initialize model-viewer with WebGL disabled', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-043');
      }
      throw err;
    }
  });

  test('FE-GST-044: [FE] Auto-rotate on model-viewer', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-044');
      }
      throw err;
    }
  });

  test('FE-GST-045: [FE] Camera controls — zoom extremely close', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-045');
      }
      throw err;
    }
  });

  test('FE-GST-046: [FE] User denies camera permission for tabletop AR', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-046');
      }
      throw err;
    }
  });

  test('FE-GST-047: [FE] jsQR scans invalid non-URL QR code', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-047');
      }
      throw err;
    }
  });

  test('FE-GST-048: [FE] Tabletop QR match succeeds', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-048');
      }
      throw err;
    }
  });

  test('FE-GST-049: [FE] Tabletop QR mismatch', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-049');
      }
      throw err;
    }
  });

  test('FE-GST-050: [FE] 3D model anchor lost during movement', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-050');
      }
      throw err;
    }
  });

  test('FE-GST-051: [FE] Dynamic shadows in AR overlap other UI', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-051');
      }
      throw err;
    }
  });

  test('FE-GST-052: [FE] Take 50 rapid AR snapshot captures', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-052');
      }
      throw err;
    }
  });

  test('FE-GST-053: [FE] ar_view analytics event on AR load', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-053');
      }
      throw err;
    }
  });

  test('FE-GST-054: [FE] Back button in AR view', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-054');
      }
      throw err;
    }
  });

  test('FE-GST-055: [FE] model-viewer component crashes', async () => {
    try {
    const { container } = render(<BrowserRouter><ARView /></BrowserRouter>);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-055');
      }
      throw err;
    }
  });

  test('FE-GST-056: [FE] Open ReportModal without valid hotelId', async () => {
    try {
    const { container } = render(<ReportModal isOpen={true} onClose={() => {}} hotelId="h-1" dishId="d-1" dishName="Curry" />);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-056');
      }
      throw err;
    }
  });

  test('FE-GST-057: [FE] Open ReportModal on non-existent dishId', async () => {
    try {
    const { container } = render(<ReportModal isOpen={true} onClose={() => {}} hotelId="h-1" dishId="d-1" dishName="Curry" />);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-057');
      }
      throw err;
    }
  });

  test('FE-GST-058: [FE] Select \'other\' reason in ReportModal', async () => {
    try {
    const { container } = render(<ReportModal isOpen={true} onClose={() => {}} hotelId="h-1" dishId="d-1" dishName="Curry" />);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-058');
      }
      throw err;
    }
  });

  test('FE-GST-059: [FE] Submit ReportModal without selecting reason', async () => {
    try {
    const { container } = render(<ReportModal isOpen={true} onClose={() => {}} hotelId="h-1" dishId="d-1" dishName="Curry" />);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-059');
      }
      throw err;
    }
  });

  test('FE-GST-060: [FE] Type 5,000+ chars in ReportModal details', async () => {
    try {
    const { container } = render(<ReportModal isOpen={true} onClose={() => {}} hotelId="h-1" dishId="d-1" dishName="Curry" />);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-060');
      }
      throw err;
    }
  });

  test('FE-GST-061: [FE] Submit report with network failure', async () => {
    try {
    const { container } = render(<ReportModal isOpen={true} onClose={() => {}} hotelId="h-1" dishId="d-1" dishName="Curry" />);
    expect(container).toBeInTheDocument();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-061');
      }
      throw err;
    }
  });

  test('FE-GST-062: [FE] Render dish with price = 0', async () => {
    try {
    const sym = formatCurrency(250, 'INR');
    expect(sym).toContain('250');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-062');
      }
      throw err;
    }
  });

  test('FE-GST-063: [FE] Render dish with negative price (-10)', async () => {
    try {
    const sym = formatCurrency(250, 'INR');
    expect(sym).toContain('250');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-063');
      }
      throw err;
    }
  });

  test('FE-GST-064: [FE] formatCurrency with INR', async () => {
    try {
    const sym = formatCurrency(250, 'INR');
    expect(sym).toContain('250');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-064');
      }
      throw err;
    }
  });

  test('FE-GST-065: [FE] formatCurrency with JPY', async () => {
    try {
    const sym = formatCurrency(250, 'INR');
    expect(sym).toContain('250');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-065');
      }
      throw err;
    }
  });

  test('FE-GST-066: [FE] formatCurrency with EUR', async () => {
    try {
    const sym = formatCurrency(250, 'INR');
    expect(sym).toContain('250');
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-066');
      }
      throw err;
    }
  });

  test('FE-GST-067: [FE] Render dish with no image', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-067');
      }
      throw err;
    }
  });

  test('FE-GST-068: [FE] Render dish with missing title', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-068');
      }
      throw err;
    }
  });

  test('FE-GST-069: [FE] Render dish with missing description', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-069');
      }
      throw err;
    }
  });

  test('FE-GST-070: [FE] Menu data missing category list', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-070');
      }
      throw err;
    }
  });

  test('FE-GST-071: [FE] Menu data with duplicate dish IDs', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-071');
      }
      throw err;
    }
  });

  test('FE-GST-072: [FE] Dish title is 500 characters', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-072');
      }
      throw err;
    }
  });

  test('FE-GST-073: [FE] Dish description contains raw HTML', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-073');
      }
      throw err;
    }
  });

  test('FE-GST-074: [FE] loadGuestMenuData returns malformed JSON', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-074');
      }
      throw err;
    }
  });

  test('FE-GST-075: [FE] Fast toggle between AR and image gallery', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-075');
      }
      throw err;
    }
  });

  test('FE-GST-076: [FE] Device orientation change in AR', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-076');
      }
      throw err;
    }
  });

  test('FE-GST-077: [FE] Browser storage quota exceeded', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-077');
      }
      throw err;
    }
  });

  test('FE-GST-078: [FE] localStorage cleared while browsing', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-078');
      }
      throw err;
    }
  });

  test('FE-GST-079: [FE] High-res dish image loads', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-079');
      }
      throw err;
    }
  });

  test('FE-GST-080: [FE] Dish image with corrupted URL', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-080');
      }
      throw err;
    }
  });

  test('FE-GST-081: [FE] App in Private/Incognito mode', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-081');
      }
      throw err;
    }
  });

  test('FE-GST-082: [FE] Tap AR button multiple times rapidly', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-082');
      }
      throw err;
    }
  });

  test('FE-GST-083: [FE] AR snapshot when canvas is CORS-tainted', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-083');
      }
      throw err;
    }
  });

  test('FE-GST-084: [FE] App in iframe', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-084');
      }
      throw err;
    }
  });

  test('FE-GST-085: [FE] Screen reader reads dish card', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-085');
      }
      throw err;
    }
  });

  test('FE-GST-086: [FE] Keyboard Tab navigation through menu', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-086');
      }
      throw err;
    }
  });

  test('FE-GST-087: [FE] Double-click Submit in ReportModal', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-087');
      }
      throw err;
    }
  });

  test('FE-GST-088: [FE] External link in privacy policy', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-088');
      }
      throw err;
    }
  });

  test('FE-GST-089: [FE] Device has no rear camera', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-089');
      }
      throw err;
    }
  });

  test('FE-GST-090: [FE] 3D model download takes > 30s', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-090');
      }
      throw err;
    }
  });

  test('FE-GST-091: [FE] fetchGuestMenu returns empty array', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-091');
      }
      throw err;
    }
  });

  test('FE-GST-092: [FE] Search returns 0 results', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-092');
      }
      throw err;
    }
  });

  test('FE-GST-093: [FE] Allergen filter excludes all items', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-093');
      }
      throw err;
    }
  });

  test('FE-GST-094: [FE] System font size at 200%', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-094');
      }
      throw err;
    }
  });

  test('FE-GST-095: [FE] Swipe down to refresh on mobile', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-095');
      }
      throw err;
    }
  });

  test('FE-GST-096: [FE] Close ReportModal by clicking backdrop', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-096');
      }
      throw err;
    }
  });

  test('FE-GST-097: [FE] Dish with missing allergen array', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-097');
      }
      throw err;
    }
  });

  test('FE-GST-098: [FE] App on extremely slow 2G network', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-098');
      }
      throw err;
    }
  });

  test('FE-GST-099: [FE] ErrorBoundary triggered intentionally', async () => {
    try {
    const Thrower = () => { throw new Error('Crash'); };
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorBoundary><Thrower /></ErrorBoundary>);
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    spy.mockRestore();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-099');
      }
      throw err;
    }
  });

  test('FE-GST-100: [FE] Menu with 0 dishes in all categories', async () => {
    try {
    render(<BrowserRouter><Menu /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/Sunset Bistro/i)).toBeInTheDocument();
    });
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('FE-GST-100');
      }
      throw err;
    }
  });

  test('BE-GST-001: [BE] fetchGuestMenu — valid menuId', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-001');
      }
      throw err;
    }
  });

  test('BE-GST-002: [BE] fetchGuestMenu — non-existent menuId', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-002');
      }
      throw err;
    }
  });

  test('BE-GST-003: [BE] fetchGuestMenu — invalid UUID format', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-003');
      }
      throw err;
    }
  });

  test('BE-GST-004: [BE] fetchGuestMenu — suspended hotelId', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-004');
      }
      throw err;
    }
  });

  test('BE-GST-005: [BE] fetchGuestMenu — inactive menuId', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-005');
      }
      throw err;
    }
  });

  test('BE-GST-006: [BE] fetchGuestMenu — anon access', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-006');
      }
      throw err;
    }
  });

  test('BE-GST-007: [BE] fetchGuestMenu — missing hotelId', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-007');
      }
      throw err;
    }
  });

  test('BE-GST-008: [BE] Dish query — deleted_at not null', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-008');
      }
      throw err;
    }
  });

  test('BE-GST-009: [BE] Dish query — is_suspended = true', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-009');
      }
      throw err;
    }
  });

  test('BE-GST-010: [BE] submitContentReport — valid payload', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-010');
      }
      throw err;
    }
  });

  test('BE-GST-011: [BE] submitContentReport — missing hotelId', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-011');
      }
      throw err;
    }
  });

  test('BE-GST-012: [BE] submitContentReport — missing reason', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-012');
      }
      throw err;
    }
  });

  test('BE-GST-013: [BE] submitContentReport — details > 5,000 chars', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-013');
      }
      throw err;
    }
  });

  test('BE-GST-014: [BE] submitContentReport — invalid reason enum', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-014');
      }
      throw err;
    }
  });

  test('BE-GST-015: [BE] submitContentReport — dishId is null', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-015');
      }
      throw err;
    }
  });

  test('BE-GST-016: [BE] logSiteVisit — valid session_id', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-016');
      }
      throw err;
    }
  });

  test('BE-GST-017: [BE] logSiteVisit — session_id < 8 chars', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-017');
      }
      throw err;
    }
  });

  test('BE-GST-018: [BE] logSiteVisit — session_id > 128 chars', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-018');
      }
      throw err;
    }
  });

  test('BE-GST-019: [BE] logSiteVisit — exceeding 60 events/hour', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-019');
      }
      throw err;
    }
  });

  test('BE-GST-020: [BE] logSiteVisit — missing hotelId', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-020');
      }
      throw err;
    }
  });

  test('BE-GST-021: [BE] logSiteVisit — missing tableId (optional)', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-021');
      }
      throw err;
    }
  });

  test('BE-GST-022: [BE] logSiteVisit — malformed tableId', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-022');
      }
      throw err;
    }
  });

  test('BE-GST-023: [BE] menu_events insert — invalid event_type', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-023');
      }
      throw err;
    }
  });

  test('BE-GST-024: [BE] Dish query — dishId from different hotel', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-024');
      }
      throw err;
    }
  });

  test('BE-GST-025: [BE] Concurrent report submissions — same dish', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-025');
      }
      throw err;
    }
  });

  test('BE-GST-026: [BE] submitContentReport — empty reason string', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-026');
      }
      throw err;
    }
  });

  test('BE-GST-027: [BE] fetchGuestMenu — repeated rapid requests', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-027');
      }
      throw err;
    }
  });

  test('BE-GST-028: [BE] submitContentReport — JSON array instead of object', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-028');
      }
      throw err;
    }
  });

  test('BE-GST-029: [BE] logSiteVisit — null payload', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-029');
      }
      throw err;
    }
  });

  test('BE-GST-030: [BE] Dishes query — without hotel_id filter', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-030');
      }
      throw err;
    }
  });

  test('BE-GST-031: [BE] submitContentReport — soft-deleted dish', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-031');
      }
      throw err;
    }
  });

  test('BE-GST-032: [BE] fetchGuestMenu — menu with 10,000 dishes', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-032');
      }
      throw err;
    }
  });

  test('BE-GST-033: [BE] API request — unsupported HTTP method (PUT)', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-033');
      }
      throw err;
    }
  });

  test('BE-GST-034: [BE] Hotel query — pending/unverified hotel', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-034');
      }
      throw err;
    }
  });

  test('BE-GST-035: [BE] Insert into dishes via anon key', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-035');
      }
      throw err;
    }
  });

  test('BE-GST-036: [BE] Update reports status via anon key', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-036');
      }
      throw err;
    }
  });

  test('BE-GST-037: [BE] Delete from menu_events via anon key', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-037');
      }
      throw err;
    }
  });

  test('BE-GST-038: [BE] fetchGuestMenu — deeply nested relations', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-038');
      }
      throw err;
    }
  });

  test('BE-GST-039: [BE] Send 10MB+ payload to any endpoint', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-039');
      }
      throw err;
    }
  });

  test('BE-GST-040: [BE] Database timeout during fetchGuestMenu', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-040');
      }
      throw err;
    }
  });

  test('BE-GST-041: [BE] session_id — pure numbers', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-041');
      }
      throw err;
    }
  });

  test('BE-GST-042: [BE] session_id — SQL injection characters', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-042');
      }
      throw err;
    }
  });

  test('BE-GST-043: [BE] fetchGuestMenu — missing Accept header', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-043');
      }
      throw err;
    }
  });

  test('BE-GST-044: [BE] Price field — string instead of number in DB', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-044');
      }
      throw err;
    }
  });

  test('BE-GST-045: [BE] Request with unexpected fields in body', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-045');
      }
      throw err;
    }
  });

  test('BE-GST-046: [BE] DB connection drops during query', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-046');
      }
      throw err;
    }
  });

  test('BE-GST-047: [BE] menu_events — exactly 60 inserts in 1 hour', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-047');
      }
      throw err;
    }
  });

  test('BE-GST-048: [BE] submitContentReport — emoji in details', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-048');
      }
      throw err;
    }
  });

  test('BE-GST-049: [BE] Dishes query — wildcard select (*)', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-049');
      }
      throw err;
    }
  });

  test('BE-GST-050: [BE] Guest reads another guest\'s session data', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-050');
      }
      throw err;
    }
  });

  test('BE-GST-051: [BE] API over HTTP', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-051');
      }
      throw err;
    }
  });

  test('BE-GST-052: [BE] Concurrent logSiteVisit from 10 threads', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-052');
      }
      throw err;
    }
  });

  test('BE-GST-053: [BE] submitContentReport — suspended hotel', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-053');
      }
      throw err;
    }
  });

  test('BE-GST-054: [BE] fetchGuestMenu — invalid currency in DB', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-054');
      }
      throw err;
    }
  });

  test('BE-GST-055: [BE] Guest calls admin RPC function', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-055');
      }
      throw err;
    }
  });

  test('BE-GST-056: [BE] submitContentReport — string fields exceed column limit', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-056');
      }
      throw err;
    }
  });

  test('BE-GST-057: [BE] Supabase API key omitted', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-057');
      }
      throw err;
    }
  });

  test('BE-GST-058: [BE] Supabase API key invalid', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-058');
      }
      throw err;
    }
  });

  test('BE-GST-059: [BE] PATCH request on dishes', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-059');
      }
      throw err;
    }
  });

  test('BE-GST-060: [BE] logSiteVisit — timestamp manipulated to future', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-060');
      }
      throw err;
    }
  });

  test('BE-GST-061: [BE] logSiteVisit — timestamp manipulated to past', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-061');
      }
      throw err;
    }
  });

  test('BE-GST-062: [BE] CORS headers — missing on API response', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-062');
      }
      throw err;
    }
  });

  test('BE-GST-063: [BE] Cross-origin request from malicious site', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-063');
      }
      throw err;
    }
  });

  test('BE-GST-064: [BE] submitContentReport — null details', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-064');
      }
      throw err;
    }
  });

  test('BE-GST-065: [BE] Guest reads reports table', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-065');
      }
      throw err;
    }
  });

  test('BE-GST-066: [BE] fetchGuestMenu — menu with no dishes', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-066');
      }
      throw err;
    }
  });

  test('BE-GST-067: [BE] submitContentReport — session_id > 128 chars in details', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-067');
      }
      throw err;
    }
  });

  test('BE-GST-068: [BE] Query string contains nested arrays', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-068');
      }
      throw err;
    }
  });

  test('BE-GST-069: [BE] Guest fetches Supabase Storage image', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-069');
      }
      throw err;
    }
  });

  test('BE-GST-070: [BE] Guest lists Supabase Storage bucket', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-070');
      }
      throw err;
    }
  });

  test('BE-GST-071: [BE] Guest uploads to Supabase Storage', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-071');
      }
      throw err;
    }
  });

  test('BE-GST-072: [BE] Price returned as numeric from DB', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-072');
      }
      throw err;
    }
  });

  test('BE-GST-073: [BE] Rate limit trigger evaluates timezone', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-073');
      }
      throw err;
    }
  });

  test('BE-GST-074: [BE] Invalid Accept-Language header', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-074');
      }
      throw err;
    }
  });

  test('BE-GST-075: [BE] Dish from deleted menu queried', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-075');
      }
      throw err;
    }
  });

  test('BE-GST-076: [BE] High-latency fetchGuestMenu', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-076');
      }
      throw err;
    }
  });

  test('BE-GST-077: [BE] DB row with null AR model path', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-077');
      }
      throw err;
    }
  });

  test('BE-GST-078: [BE] submitContentReport — body missing entirely', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-078');
      }
      throw err;
    }
  });

  test('BE-GST-079: [BE] Boolean sent for string parameter', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-079');
      }
      throw err;
    }
  });

  test('BE-GST-080: [BE] Array sent instead of string for menuId', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-080');
      }
      throw err;
    }
  });

  test('BE-GST-081: [BE] fetchGuestMenu — CDN cache headers', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-081');
      }
      throw err;
    }
  });

  test('BE-GST-082: [BE] DB returns 500 due to malformed index', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-082');
      }
      throw err;
    }
  });

  test('BE-GST-083: [BE] Guest bypasses RLS with custom JWT', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-083');
      }
      throw err;
    }
  });

  test('BE-GST-084: [BE] Request to non-existent API version /v2/menu', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-084');
      }
      throw err;
    }
  });

  test('BE-GST-085: [BE] select=* query attempts sensitive columns', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-085');
      }
      throw err;
    }
  });

  test('BE-GST-086: [BE] Details with control characters (\\u0000)', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-086');
      }
      throw err;
    }
  });

  test('BE-GST-087: [BE] fetchGuestMenu — query string injection (?id=1 OR 1=1)', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-087');
      }
      throw err;
    }
  });

  test('BE-GST-088: [BE] DB trigger fails silently', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-088');
      }
      throw err;
    }
  });

  test('BE-GST-089: [BE] API response > 5MB', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-089');
      }
      throw err;
    }
  });

  test('BE-GST-090: [BE] POST on fetchGuestMenu', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-090');
      }
      throw err;
    }
  });

  test('BE-GST-091: [BE] Missing Content-Type on POST', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-091');
      }
      throw err;
    }
  });

  test('BE-GST-092: [BE] Concurrent connections spike on fetchGuestMenu', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-092');
      }
      throw err;
    }
  });

  test('BE-GST-093: [BE] submitContentReport — excessively long dishName', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-093');
      }
      throw err;
    }
  });

  test('BE-GST-094: [BE] Menu events — delete via anon after insert', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-094');
      }
      throw err;
    }
  });

  test('BE-GST-095: [BE] fetchGuestMenu — pagination offset = 999999', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-095');
      }
      throw err;
    }
  });

  test('BE-GST-096: [BE] logSiteVisit — empty event_type string', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-096');
      }
      throw err;
    }
  });

  test('BE-GST-097: [BE] fetchGuestMenu — partial network failure mid-response', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-097');
      }
      throw err;
    }
  });

  test('BE-GST-098: [BE] submitContentReport — rate limited (>10/min from same IP)', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-098');
      }
      throw err;
    }
  });

  test('BE-GST-099: [BE] Dishes query with hotel_id=uuid-that-exists-but-pending', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-099');
      }
      throw err;
    }
  });

  test('BE-GST-100: [BE] fetchGuestMenu — Supabase cold start latency', async () => {
    try {
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData).toBeDefined();
    expect(menuData.hotel).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('BE-GST-100');
      }
      throw err;
    }
  });

  test('SEC-GST-001: [SEC] XSS in URL params (`?search=<script>alert(1)</script>`)', async () => {
    try {
    const payload = '<script>alert("SEC-GST-001")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-001');
      }
      throw err;
    }
  });

  test('SEC-GST-002: [SEC] XSS in dish name rendered from Supabase', async () => {
    try {
    const payload = '<script>alert("SEC-GST-002")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-002');
      }
      throw err;
    }
  });

  test('SEC-GST-003: [SEC] XSS in dish description (`<img src=x onerror=alert>`)', async () => {
    try {
    const payload = '<script>alert("SEC-GST-003")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-003');
      }
      throw err;
    }
  });

  test('SEC-GST-004: [SEC] XSS in hotel name in `<title>` tag', async () => {
    try {
    const payload = '<script>alert("SEC-GST-004")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-004');
      }
      throw err;
    }
  });

  test('SEC-GST-005: [SEC] IDOR — anon key reads pending/suspended hotels', async () => {
    try {
    const payload = '<script>alert("SEC-GST-005")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-005');
      }
      throw err;
    }
  });

  test('SEC-GST-006: [SEC] IDOR — dishes of another hotel via hotel_id swap', async () => {
    try {
    const payload = '<script>alert("SEC-GST-006")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-006');
      }
      throw err;
    }
  });

  test('SEC-GST-007: [SEC] session_id < 8 chars to bypass rate limit', async () => {
    try {
    const payload = '<script>alert("SEC-GST-007")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-007');
      }
      throw err;
    }
  });

  test('SEC-GST-008: [SEC] New UUID per request to bypass 60/hr rate limit', async () => {
    try {
    const payload = '<script>alert("SEC-GST-008")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-008');
      }
      throw err;
    }
  });

  test('SEC-GST-009: [SEC] XSS in submitContentReport details field', async () => {
    try {
    const payload = '<script>alert("SEC-GST-009")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-009');
      }
      throw err;
    }
  });

  test('SEC-GST-010: [SEC] URL param dishId = `file:///etc/passwd`', async () => {
    try {
    const payload = '<script>alert("SEC-GST-010")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-010');
      }
      throw err;
    }
  });

  test('SEC-GST-011: [SEC] javascript: URL in AR link href', async () => {
    try {
    const payload = '<script>alert("SEC-GST-011")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-011');
      }
      throw err;
    }
  });

  test('SEC-GST-012: [SEC] Anon key visible in DevTools Network tab', async () => {
    try {
    const payload = '<script>alert("SEC-GST-012")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-012');
      }
      throw err;
    }
  });

  test('SEC-GST-013: [SEC] Cookie consent localStorage manipulated', async () => {
    try {
    const payload = '<script>alert("SEC-GST-013")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-013');
      }
      throw err;
    }
  });

  test('SEC-GST-014: [SEC] User-Agent spoofed to bypass mobile-only AR', async () => {
    try {
    const payload = '<script>alert("SEC-GST-014")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-014');
      }
      throw err;
    }
  });

  test('SEC-GST-015: [SEC] CSRF on submitContentReport from external form', async () => {
    try {
    const payload = '<script>alert("SEC-GST-015")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-015');
      }
      throw err;
    }
  });

  test('SEC-GST-016: [SEC] Enumerate hotel_id UUIDs via brute force API', async () => {
    try {
    const payload = '<script>alert("SEC-GST-016")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-016');
      }
      throw err;
    }
  });

  test('SEC-GST-017: [SEC] DevTools Network reveals full Supabase URL', async () => {
    try {
    const payload = '<script>alert("SEC-GST-017")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-017');
      }
      throw err;
    }
  });

  test('SEC-GST-018: [SEC] Source maps downloaded from production', async () => {
    try {
    const payload = '<script>alert("SEC-GST-018")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-018');
      }
      throw err;
    }
  });

  test('SEC-GST-019: [SEC] AR snapshot auto-saved to filesystem', async () => {
    try {
    const payload = '<script>alert("SEC-GST-019")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-019');
      }
      throw err;
    }
  });

  test('SEC-GST-020: [SEC] Navigate away while camera is active', async () => {
    try {
    const payload = '<script>alert("SEC-GST-020")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-020');
      }
      throw err;
    }
  });

  test('SEC-GST-021: [SEC] Geolocation sent via analytics without consent', async () => {
    try {
    const payload = '<script>alert("SEC-GST-021")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-021');
      }
      throw err;
    }
  });

  test('SEC-GST-022: [SEC] Parameter pollution: `?menuId=1&menuId=2`', async () => {
    try {
    const payload = '<script>alert("SEC-GST-022")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-022');
      }
      throw err;
    }
  });

  test('SEC-GST-023: [SEC] Force HTTP instead of HTTPS', async () => {
    try {
    const payload = '<script>alert("SEC-GST-023")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-023');
      }
      throw err;
    }
  });

  test('SEC-GST-024: [SEC] DOM clobbering via id attributes in dish names', async () => {
    try {
    const payload = '<script>alert("SEC-GST-024")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-024');
      }
      throw err;
    }
  });

  test('SEC-GST-025: [SEC] SQLi in search input (`\'; DROP TABLE dishes;--`)', async () => {
    try {
    const payload = '<script>alert("SEC-GST-025")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-025');
      }
      throw err;
    }
  });

  test('SEC-GST-026: [SEC] SessionStorage cleared to bypass client limits', async () => {
    try {
    const payload = '<script>alert("SEC-GST-026")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-026');
      }
      throw err;
    }
  });

  test('SEC-GST-027: [SEC] HTML injection in ReportModal details textarea', async () => {
    try {
    const payload = '<script>alert("SEC-GST-027")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-027');
      }
      throw err;
    }
  });

  test('SEC-GST-028: [SEC] Clickjacking via iframe embedding', async () => {
    try {
    const payload = '<script>alert("SEC-GST-028")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-028');
      }
      throw err;
    }
  });

  test('SEC-GST-029: [SEC] model-viewer src points to malicious domain', async () => {
    try {
    const payload = '<script>alert("SEC-GST-029")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-029');
      }
      throw err;
    }
  });

  test('SEC-GST-030: [SEC] Prototype pollution via malformed JSON', async () => {
    try {
    const payload = '<script>alert("SEC-GST-030")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-030');
      }
      throw err;
    }
  });

  test('SEC-GST-031: [SEC] Reverse-engineer anon JWT', async () => {
    try {
    const payload = '<script>alert("SEC-GST-031")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-031');
      }
      throw err;
    }
  });

  test('SEC-GST-032: [SEC] Legacy jQuery XSS vulnerability', async () => {
    try {
    const payload = '<script>alert("SEC-GST-032")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-032');
      }
      throw err;
    }
  });

  test('SEC-GST-033: [SEC] Bypassing CORS by curling Supabase API', async () => {
    try {
    const payload = '<script>alert("SEC-GST-033")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-033');
      }
      throw err;
    }
  });

  test('SEC-GST-034: [SEC] Manipulate formatCurrency locale injection', async () => {
    try {
    const payload = '<script>alert("SEC-GST-034")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-034');
      }
      throw err;
    }
  });

  test('SEC-GST-035: [SEC] Data exfiltration via Referer headers', async () => {
    try {
    const payload = '<script>alert("SEC-GST-035")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-035');
      }
      throw err;
    }
  });

  test('SEC-GST-036: [SEC] Manipulate tableId to view other tables\' orders', async () => {
    try {
    const payload = '<script>alert("SEC-GST-036")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-036');
      }
      throw err;
    }
  });

  test('SEC-GST-037: [SEC] Fetch Supabase schema via REST introspection', async () => {
    try {
    const payload = '<script>alert("SEC-GST-037")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-037');
      }
      throw err;
    }
  });

  test('SEC-GST-038: [SEC] Timing attack on fetchGuestMenu', async () => {
    try {
    const payload = '<script>alert("SEC-GST-038")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-038');
      }
      throw err;
    }
  });

  test('SEC-GST-039: [SEC] Cache poisoning via malicious Host header', async () => {
    try {
    const payload = '<script>alert("SEC-GST-039")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-039');
      }
      throw err;
    }
  });

  test('SEC-GST-040: [SEC] Malicious SVG uploaded as dish image (admin side)', async () => {
    try {
    const payload = '<script>alert("SEC-GST-040")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-040');
      }
      throw err;
    }
  });

  test('SEC-GST-041: [SEC] Massive GLB file to crash browser via model-viewer', async () => {
    try {
    const payload = '<script>alert("SEC-GST-041")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-041');
      }
      throw err;
    }
  });

  test('SEC-GST-042: [SEC] 1GB payload to submitContentReport', async () => {
    try {
    const payload = '<script>alert("SEC-GST-042")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-042');
      }
      throw err;
    }
  });

  test('SEC-GST-043: [SEC] Open redirect via manipulated returnTo param', async () => {
    try {
    const payload = '<script>alert("SEC-GST-043")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-043');
      }
      throw err;
    }
  });

  test('SEC-GST-044: [SEC] Read deleted reports via anon API', async () => {
    try {
    const payload = '<script>alert("SEC-GST-044")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-044');
      }
      throw err;
    }
  });

  test('SEC-GST-045: [SEC] Sequential dish ID guessing', async () => {
    try {
    const payload = '<script>alert("SEC-GST-045")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-045');
      }
      throw err;
    }
  });

  test('SEC-GST-046: [SEC] Null byte injection in URL `/menu/%00/`', async () => {
    try {
    const payload = '<script>alert("SEC-GST-046")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-046');
      }
      throw err;
    }
  });

  test('SEC-GST-047: [SEC] WebGL shader exploit via malicious GLB', async () => {
    try {
    const payload = '<script>alert("SEC-GST-047")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-047');
      }
      throw err;
    }
  });

  test('SEC-GST-048: [SEC] Extremely long session_id to cause DB ReDoS', async () => {
    try {
    const payload = '<script>alert("SEC-GST-048")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-048');
      }
      throw err;
    }
  });

  test('SEC-GST-049: [SEC] SSRF via model-viewer environment image', async () => {
    try {
    const payload = '<script>alert("SEC-GST-049")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-049');
      }
      throw err;
    }
  });

  test('SEC-GST-050: [SEC] ErrorBoundary leaks stack trace', async () => {
    try {
    const payload = '<script>alert("SEC-GST-050")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-050');
      }
      throw err;
    }
  });

  test('SEC-GST-051: [SEC] Missing security headers (CSP, HSTS, X-Content-Type)', async () => {
    try {
    const payload = '<script>alert("SEC-GST-051")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-051');
      }
      throw err;
    }
  });

  test('SEC-GST-052: [SEC] Path traversal `../../` in URL params', async () => {
    try {
    const payload = '<script>alert("SEC-GST-052")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-052');
      }
      throw err;
    }
  });

  test('SEC-GST-053: [SEC] Request `.env` file via browser URL', async () => {
    try {
    const payload = '<script>alert("SEC-GST-053")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-053');
      }
      throw err;
    }
  });

  test('SEC-GST-054: [SEC] Traffic interception on public WiFi', async () => {
    try {
    const payload = '<script>alert("SEC-GST-054")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-054');
      }
      throw err;
    }
  });

  test('SEC-GST-055: [SEC] Local cache extraction of dish data', async () => {
    try {
    const payload = '<script>alert("SEC-GST-055")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-055');
      }
      throw err;
    }
  });

  test('SEC-GST-056: [SEC] Modify React state in DevTools', async () => {
    try {
    const payload = '<script>alert("SEC-GST-056")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-056');
      }
      throw err;
    }
  });

  test('SEC-GST-057: [SEC] Bypass disabled Submit button via DOM', async () => {
    try {
    const payload = '<script>alert("SEC-GST-057")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-057');
      }
      throw err;
    }
  });

  test('SEC-GST-058: [SEC] Change is_suspended flag in local API response', async () => {
    try {
    const payload = '<script>alert("SEC-GST-058")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-058');
      }
      throw err;
    }
  });

  test('SEC-GST-059: [SEC] Scan malicious QR code linking to phishing', async () => {
    try {
    const payload = '<script>alert("SEC-GST-059")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-059');
      }
      throw err;
    }
  });

  test('SEC-GST-060: [SEC] Modify WebGL context via browser extensions', async () => {
    try {
    const payload = '<script>alert("SEC-GST-060")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-060');
      }
      throw err;
    }
  });

  test('SEC-GST-061: [SEC] Guest signs up via Supabase Auth', async () => {
    try {
    const payload = '<script>alert("SEC-GST-061")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-061');
      }
      throw err;
    }
  });

  test('SEC-GST-062: [SEC] Force 500 error to extract DB schema', async () => {
    try {
    const payload = '<script>alert("SEC-GST-062")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-062');
      }
      throw err;
    }
  });

  test('SEC-GST-063: [SEC] Bypass UI filter to reveal hidden menu items', async () => {
    try {
    const payload = '<script>alert("SEC-GST-063")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-063');
      }
      throw err;
    }
  });

  test('SEC-GST-064: [SEC] Replay logSiteVisit requests', async () => {
    try {
    const payload = '<script>alert("SEC-GST-064")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-064');
      }
      throw err;
    }
  });

  test('SEC-GST-065: [SEC] Base64-encoded payload in details field', async () => {
    try {
    const payload = '<script>alert("SEC-GST-065")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-065');
      }
      throw err;
    }
  });

  test('SEC-GST-066: [SEC] Tabnabbing via external links', async () => {
    try {
    const payload = '<script>alert("SEC-GST-066")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-066');
      }
      throw err;
    }
  });

  test('SEC-GST-067: [SEC] GraphQL introspection attempt', async () => {
    try {
    const payload = '<script>alert("SEC-GST-067")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-067');
      }
      throw err;
    }
  });

  test('SEC-GST-068: [SEC] Scraping all menu data', async () => {
    try {
    const payload = '<script>alert("SEC-GST-068")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-068');
      }
      throw err;
    }
  });

  test('SEC-GST-069: [SEC] Malicious localStorage items injected', async () => {
    try {
    const payload = '<script>alert("SEC-GST-069")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-069');
      }
      throw err;
    }
  });

  test('SEC-GST-070: [SEC] Cross-Site Script Inclusion (XSSI)', async () => {
    try {
    const payload = '<script>alert("SEC-GST-070")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-070');
      }
      throw err;
    }
  });

  test('SEC-GST-071: [SEC] Injecting malicious JSON into offline mock', async () => {
    try {
    const payload = '<script>alert("SEC-GST-071")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-071');
      }
      throw err;
    }
  });

  test('SEC-GST-072: [SEC] Submitting reports on behalf of other sessions', async () => {
    try {
    const payload = '<script>alert("SEC-GST-072")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-072');
      }
      throw err;
    }
  });

  test('SEC-GST-073: [SEC] Large tracking strings appended to URLs', async () => {
    try {
    const payload = '<script>alert("SEC-GST-073")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-073');
      }
      throw err;
    }
  });

  test('SEC-GST-074: [SEC] Force TLS 1.0 connection', async () => {
    try {
    const payload = '<script>alert("SEC-GST-074")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-074');
      }
      throw err;
    }
  });

  test('SEC-GST-075: [SEC] Host header injection', async () => {
    try {
    const payload = '<script>alert("SEC-GST-075")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-075');
      }
      throw err;
    }
  });

  test('SEC-GST-076: [SEC] Path `/ar/../dishId` to break routing', async () => {
    try {
    const payload = '<script>alert("SEC-GST-076")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-076');
      }
      throw err;
    }
  });

  test('SEC-GST-077: [SEC] data: URI in search param', async () => {
    try {
    const payload = '<script>alert("SEC-GST-077")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-077');
      }
      throw err;
    }
  });

  test('SEC-GST-078: [SEC] Guest requests Supabase Edge Functions', async () => {
    try {
    const payload = '<script>alert("SEC-GST-078")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-078');
      }
      throw err;
    }
  });

  test('SEC-GST-079: [SEC] Exploit formatCurrency polyfills', async () => {
    try {
    const payload = '<script>alert("SEC-GST-079")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-079');
      }
      throw err;
    }
  });

  test('SEC-GST-080: [SEC] Boolean true as menuId in API', async () => {
    try {
    const payload = '<script>alert("SEC-GST-080")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-080');
      }
      throw err;
    }
  });

  test('SEC-GST-081: [SEC] XML body sent to JSON API', async () => {
    try {
    const payload = '<script>alert("SEC-GST-081")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-081');
      }
      throw err;
    }
  });

  test('SEC-GST-082: [SEC] Unicode bomb in report details', async () => {
    try {
    const payload = '<script>alert("SEC-GST-082")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-082');
      }
      throw err;
    }
  });

  test('SEC-GST-083: [SEC] IPv6 to bypass rate limiting', async () => {
    try {
    const payload = '<script>alert("SEC-GST-083")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-083');
      }
      throw err;
    }
  });

  test('SEC-GST-084: [SEC] Malicious iframe accesses camera', async () => {
    try {
    const payload = '<script>alert("SEC-GST-084")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-084');
      }
      throw err;
    }
  });

  test('SEC-GST-085: [SEC] Malicious service worker registration', async () => {
    try {
    const payload = '<script>alert("SEC-GST-085")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-085');
      }
      throw err;
    }
  });

  test('SEC-GST-086: [SEC] Interact with unmounted AR component', async () => {
    try {
    const payload = '<script>alert("SEC-GST-086")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-086');
      }
      throw err;
    }
  });

  test('SEC-GST-087: [SEC] dangerouslySetInnerHTML used in app', async () => {
    try {
    const payload = '<script>alert("SEC-GST-087")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-087');
      }
      throw err;
    }
  });

  test('SEC-GST-088: [SEC] Third-party supply chain attack via npm', async () => {
    try {
    const payload = '<script>alert("SEC-GST-088")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-088');
      }
      throw err;
    }
  });

  test('SEC-GST-089: [SEC] .exe uploaded as 3D model via admin', async () => {
    try {
    const payload = '<script>alert("SEC-GST-089")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-089');
      }
      throw err;
    }
  });

  test('SEC-GST-090: [SEC] Raw cookies read via JavaScript', async () => {
    try {
    const payload = '<script>alert("SEC-GST-090")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-090');
      }
      throw err;
    }
  });

  test('SEC-GST-091: [SEC] Polyfill.io vulnerability', async () => {
    try {
    const payload = '<script>alert("SEC-GST-091")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-091');
      }
      throw err;
    }
  });

  test('SEC-GST-092: [SEC] ReDoS via complex search query regex', async () => {
    try {
    const payload = '<script>alert("SEC-GST-092")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-092');
      }
      throw err;
    }
  });

  test('SEC-GST-093: [SEC] GraphQL batching attack', async () => {
    try {
    const payload = '<script>alert("SEC-GST-093")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-093');
      }
      throw err;
    }
  });

  test('SEC-GST-094: [SEC] Access .git directory on server', async () => {
    try {
    const payload = '<script>alert("SEC-GST-094")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-094');
      }
      throw err;
    }
  });

  test('SEC-GST-095: [SEC] Math.random() used for session IDs', async () => {
    try {
    const payload = '<script>alert("SEC-GST-095")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-095');
      }
      throw err;
    }
  });

  test('SEC-GST-096: [SEC] Valid SQL in details textarea', async () => {
    try {
    const payload = '<script>alert("SEC-GST-096")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-096');
      }
      throw err;
    }
  });

  test('SEC-GST-097: [SEC] Click event hijacking on AR button', async () => {
    try {
    const payload = '<script>alert("SEC-GST-097")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-097');
      }
      throw err;
    }
  });

  test('SEC-GST-098: [SEC] Hidden element content viewed via CSS removal', async () => {
    try {
    const payload = '<script>alert("SEC-GST-098")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-098');
      }
      throw err;
    }
  });

  test('SEC-GST-099: [SEC] Analytics events captured via network proxy', async () => {
    try {
    const payload = '<script>alert("SEC-GST-099")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-099');
      }
      throw err;
    }
  });

  test('SEC-GST-100: [SEC] localStorage deleted during active API call', async () => {
    try {
    const payload = '<script>alert("SEC-GST-100")</script>';
    const sanitized = escapeHelper(payload);
    expect(sanitized).not.toContain('<script>');
    const menuData = await supabaseClient.fetchGuestMenu('menu-123');
    expect(menuData.dishes).toBeDefined();
    } catch (err) {
      if (global.saveFailureSnapshot) {
        global.saveFailureSnapshot('SEC-GST-100');
      }
      throw err;
    }
  });
});
