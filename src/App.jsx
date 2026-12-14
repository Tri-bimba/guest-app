import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import CookieConsent from './components/CookieConsent';
import { clearVisitorIds, initAnalytics, onConsentAccepted } from './lib/analytics';
import ErrorBoundary from './components/ErrorBoundary';

const Menu = lazy(() => import('./pages/Menu'));
const DishDetail = lazy(() => import('./pages/DishDetail'));
const ARView = lazy(() => import('./pages/ARView'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));

function RouteLoading() {
  return (
    <div style={{ minHeight: '60vh', display: 'grid', placeItems: 'center', color: '#64748b' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
        <div
          style={{
            width: '32px',
            height: '32px',
            border: '3px solid #e2e8f0',
            borderTopColor: '#2563eb',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <span style={{ fontSize: '13px', fontWeight: 500 }}>Loading...</span>
      </div>
    </div>
  );
}

function RedirectToMenu() {
  const location = useLocation();
  return <Navigate to={`/menu/1${location.search}`} replace />;
}

function GuestRoutes() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route path="/"                                 element={<RedirectToMenu />} />
        {/* Canonical menu_id & table_id isolation routes */}
        <Route path="/menu/:menuId"                            element={<Menu />} />
        <Route path="/menu/:menuId/table/:tableId"             element={<Menu />} />
        <Route path="/menu/:menuId/dish/:dishId"               element={<DishDetail />} />
        <Route path="/menu/:menuId/ar/:tableId/:dishId"        element={<ARView />} />

        {/* First-class hotel-scoped routes with menu_id */}
        <Route path="/hotel/:hotelId/menu/:menuId/table/:tableId" element={<Menu />} />
        <Route path="/hotel/:hotelId/menu/:menuId/dish/:dishId"   element={<DishDetail />} />
        <Route path="/hotel/:hotelId/menu/:menuId/ar/:tableId/:dishId" element={<ARView />} />

        {/* Legacy hotel-scoped routes */}
        <Route path="/hotel/:hotelId"                   element={<Menu />} />
        <Route path="/hotel/:hotelId/menu"              element={<Menu />} />
        <Route path="/hotel/:hotelId/menu/:tableId"     element={<Menu />} />
        <Route path="/hotel/:hotelId/dish/:dishId"      element={<DishDetail />} />
        <Route path="/hotel/:hotelId/ar/:tableId/:dishId" element={<ARView />} />

        {/* Subdomain & query parameter routes */}
        <Route path="/dish/:dishId"                     element={<DishDetail />} />
        <Route path="/ar/:tableId/:dishId"              element={<ARView />} />
        <Route path="/privacy"                          element={<PrivacyPolicy />} />
        <Route path="/privacy-policy"                   element={<PrivacyPolicy />} />
        <Route path="*"                                 element={<RedirectToMenu />} />
      </Routes>
    </Suspense>
  );
}

function GuestAppContent() {
  const location = useLocation();
  useEffect(() => { initAnalytics(); }, []);
  return (
    <ErrorBoundary locationKey={location.pathname}>
      <GuestRoutes />
      <CookieConsent onAccept={onConsentAccepted} onDecline={clearVisitorIds} />
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <GuestAppContent />
    </BrowserRouter>
  );
}


