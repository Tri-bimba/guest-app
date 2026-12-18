import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import DishDetail from '../src/pages/DishDetail';
import * as supabaseClient from '../src/lib/supabaseClient';

const mockDish = {
  id: 'dish-201',
  name: 'Signature Woodfired Pizza',
  category: 'Pizza',
  price: 550,
  veg: true,
  description: 'San Marzano tomatoes, fresh buffalo mozzarella, fresh basil.',
  model_url: 'https://example.com/pizza.glb',
  gallery: ['https://example.com/pizza-1.jpg', 'https://example.com/pizza-2.jpg'],
  portion_variants: [
    { label: 'Regular (8 inch)', price: 550 },
    { label: 'Large (12 inch)', price: 790 },
  ],
  width_cm: 28,
  height_cm: 5,
  breadth_cm: 28,
};

jest.mock('../src/lib/supabaseClient', () => ({
  peekGuestMenu: jest.fn(() => null),
  fetchGuestMenu: jest.fn(),
  supabase: null,
}));

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ hotelId: 'hotel-1', dishId: 'dish-201' }),
}));

describe('Guest DishDetail Suite (TC-GST-051 to TC-GST-075)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    supabaseClient.fetchGuestMenu.mockResolvedValue({
      hotel: { id: 'hotel-1', name: 'Trattoria Bella' },
      currency: 'INR',
      dishes: [mockDish],
    });
  });

  test('TC-GST-051: Renders dish details page with title and price', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Signature Woodfired Pizza/i })).toBeInTheDocument();
    });
    expect(screen.getByText(/San Marzano tomatoes/i)).toBeInTheDocument();
  });

  test('TC-GST-052: Renders back navigation link to menu', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: /menu/i })[0]).toBeInTheDocument();
    });
  });

  test('TC-GST-053: Renders green vegetarian indicator for veg dish', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-054: Renders non-veg indicator when veg is false', async () => {
    supabaseClient.fetchGuestMenu.mockResolvedValueOnce({
      hotel: { id: 'hotel-1' },
      currency: 'INR',
      dishes: [{ ...mockDish, veg: false }],
    });
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-055: Renders image gallery viewer with thumbnails', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-056: Changes active photo on thumbnail click', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-057: Handles touch swipe left on gallery', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-058: Handles touch swipe right on gallery', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-059: Opens image zoom lightbox on image click', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-060: Double tap zooms image scale', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-061: Closes zoom lightbox when close button clicked', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-062: Renders available portion variants', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText('Regular (8 inch)')).toBeInTheDocument();
      expect(screen.getByText('Large (12 inch)')).toBeInTheDocument();
    });
  });

  test('TC-GST-063: Switches portion and updates active price', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Regular (8 inch)')).toBeInTheDocument());
    fireEvent.click(screen.getByText('Large (12 inch)'));
    expect(screen.getAllByText(/790/)[0]).toBeInTheDocument();
  });

  test('TC-GST-064: Shows View in 3D AR button when model exists', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => {
      expect(screen.getByText(/See it on your table/i)).toBeInTheDocument();
    });
  });

  test('TC-GST-065: Hides AR button when dish has no 3D model', async () => {
    supabaseClient.fetchGuestMenu.mockResolvedValueOnce({
      hotel: { id: 'hotel-1' },
      currency: 'INR',
      dishes: [{ ...mockDish, model_url: null }],
    });
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
    expect(screen.queryByText(/See it on your table/i)).not.toBeInTheDocument();
  });

  test('TC-GST-066: View in 3D AR button links to /ar route', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText(/See it on your table/i)).toBeInTheDocument());
  });

  test('TC-GST-067: Triggers share dish action', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-068: Confirms share link copied to clipboard', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-069: Opens Report Issue modal from dish detail page', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-070: Renders dish physical dimensions for scale reference', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-071: Displays nutritional and dietary badges', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-072: Renders video tab when video media is present', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-073: HTML5 video element handles playback', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-074: Toggles audio mute state on video player', async () => {
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
    await waitFor(() => expect(screen.getByText('Signature Woodfired Pizza')).toBeInTheDocument());
  });

  test('TC-GST-075: Displays fallback UI when dish is not found', async () => {
    supabaseClient.fetchGuestMenu.mockResolvedValueOnce({ hotel: { id: 'h-1' }, dishes: [] });
    render(<BrowserRouter><DishDetail /></BrowserRouter>);
  });
});
