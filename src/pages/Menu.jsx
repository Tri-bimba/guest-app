import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Clock, Phone, Mail, BookOpen, Box, Star, ChefHat } from 'lucide-react';
import { DEMO_DISHES } from '../lib/mockData';
import { fetchGuestMenu, peekGuestMenu } from '../lib/supabaseClient';
import { formatCurrency } from '../lib/formatters';
import { logSiteVisit } from '../lib/analytics';
import LazyImage from '../components/LazyImage';
import ThemeToggle from '../components/ThemeToggle';
import useDocumentTitle from '../lib/useDocumentTitle';

function formatBgStyle(bgStr) {
  if (!bgStr) return 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 100%)';
  if (bgStr.startsWith('linear-gradient') || bgStr.startsWith('radial-gradient')) return bgStr;
  if (bgStr.startsWith('url(')) {
    if (!bgStr.includes('center') && !bgStr.includes('cover')) return `${bgStr} center/cover no-repeat`;
    return bgStr;
  }
  return `url("${bgStr}") center/cover no-repeat`;
}

function dishMatchesCategory(dish, category) {
  if (!category || category === 'All') return true;
  if (category === 'Veg') return Boolean(dish.veg);
  if (category === 'Non-veg') return !dish.veg;
  const c = (dish.category || '').trim().toLowerCase();
  const t = (dish.tag || '').trim().toLowerCase();
  const target = category.trim().toLowerCase();
  if (c === target || t === target) return true;
  const normC = c.replace(/s$/, '');
  const normTarget = target.replace(/s$/, '');
  if (normC && normTarget && normC === normTarget) return true;
  if ((target === 'starters' || target === 'starter') && (c === 'starter' || c === 'starters')) return true;
  if ((target === 'main' || target === 'mains') && (c === 'main' || c === 'mains')) return true;
  if ((target === 'desserts' || target === 'dessert') && (c === 'dessert' || c === 'desserts')) return true;
  return false;
}

// One spice button cycles through these on each tap:
// all dishes → 🌶 mild → 🌶🌶 medium → 🌶🌶🌶 hot → back to all dishes.
const SPICE_CYCLE = [
  { id: 'all', label: 'Spice', chillies: 0 },
  { id: 1, label: 'Mild', chillies: 1 },
  { id: 2, label: 'Medium', chillies: 2 },
  { id: 3, label: 'Hot', chillies: 3 },
];

function dishHasModel(dish) {
  const ok = (u) => Boolean(u && String(u).trim() && u !== 'null' && u !== 'undefined');
  if (ok(dish.model_url) || ok(dish.model_glb_url) || ok(dish.model_usdz_url)) return true;
  let variants = dish.portion_variants;
  if (typeof variants === 'string') {
    try { variants = JSON.parse(variants); } catch (_) { variants = []; }
  }
  return Array.isArray(variants) && variants.some((v) => v && (ok(v.model_glb_url) || ok(v.model_usdz_url)));
}

function isImageUrl(str) {
  return typeof str === 'string' && (
    str.startsWith('http') || str.startsWith('data:') || str.startsWith('blob:') ||
    str.startsWith('/') || str.startsWith('./') ||
    /\.(jpeg|jpg|gif|png|webp|avif|svg)($|\?)/i.test(str)
  );
}

function SkeletonDishCard() {
  return (
    <div style={{ background: 'var(--bg-card)', borderRadius: '16px', overflow: 'hidden', border: '1px solid var(--border)', boxShadow: 'var(--shadow-royal)' }}>
      <div className="skeleton" style={{ height: '200px', borderRadius: 0 }} />
      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div className="skeleton" style={{ height: '18px', width: '65%' }} />
        <div className="skeleton" style={{ height: '14px', width: '85%' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
          <div className="skeleton" style={{ height: '22px', width: '60px' }} />
          <div className="skeleton" style={{ height: '36px', width: '100px', borderRadius: '12px' }} />
        </div>
      </div>
    </div>
  );
}

function MenuSkeleton() {
  return (
    <div style={{ display: 'grid', gap: '18px', marginTop: '12px' }} aria-busy="true" aria-label="Loading dishes">
      {[1, 2, 3, 4].map((n) => (
        <SkeletonDishCard key={n} />
      ))}
    </div>
  );
}

function FullPageMenuSkeleton() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-subtle, #F8F4EC)', padding: '0 0 40px', fontFamily: 'var(--font-sans)' }} aria-busy="true" aria-label="Loading menu">
      <div style={{ maxWidth: '1180px', margin: '0 auto', background: 'var(--bg, #FBF8F3)', minHeight: '100vh' }}>
        {/* Header Skeleton Banner */}
        <div style={{
          backgroundColor: '#1E140E',
          padding: '24px 20px 28px',
          animation: 'menuSkeletonPulse 1.5s ease-in-out infinite',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ width: '90px', height: '24px', borderRadius: '999px', background: 'rgba(255,255,255,0.15)' }} />
            <div style={{ width: '110px', height: '16px', borderRadius: '4px', background: 'rgba(255,255,255,0.12)' }} />
          </div>
          <div style={{ width: '60%', height: '32px', borderRadius: '6px', background: 'rgba(255,255,255,0.2)', marginBottom: '10px' }} />
          <div style={{ width: '80%', height: '16px', borderRadius: '4px', background: 'rgba(255,255,255,0.12)' }} />
        </div>

        <div style={{ padding: '0 20px' }}>
          {/* Search Bar Skeleton */}
          <div style={{
            height: '46px',
            background: 'var(--bg-card)',
            borderRadius: '12px',
            marginTop: '-18px',
            marginBottom: '16px',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-royal)',
            animation: 'menuSkeletonPulse 1.5s ease-in-out infinite'
          }} />

          {/* Category Pills Skeleton */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', overflowX: 'hidden' }}>
            {[70, 85, 90, 75, 60].map((w, i) => (
              <div
                key={i}
                style={{
                  width: `${w}px`,
                  height: '34px',
                  borderRadius: '8px',
                  background: 'var(--border)',
                  flexShrink: 0,
                  animation: 'menuSkeletonPulse 1.5s ease-in-out infinite'
                }}
              />
            ))}
          </div>

          {/* Dishes Skeleton Cards */}
          <MenuSkeleton />
        </div>
      </div>
      <style>{`
        @keyframes menuSkeletonPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}

export default function Menu() {
  const { hotelId, menuId, tableId } = useParams();
  const [searchParams] = useSearchParams();
  const isAdminPreview = searchParams.get('preview') === 'true';

  // Distinguish UUID menu_id from table numbers/slugs in /menu/:param
  const isMenuIdUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(menuId || '');
  const explicitMenuId = isMenuIdUuid ? menuId : searchParams.get('menu_id');
  const targetTableId = tableId || (!isMenuIdUuid && menuId ? menuId : '1');
  const targetHotel = hotelId || searchParams.get('hotel');

  // Instant render from the cached menu (same tab / back navigation)
  const cachedMenu = peekGuestMenu(targetTableId, targetHotel, explicitMenuId, isAdminPreview);

  const [dishes, setDishes] = useState(() => cachedMenu?.dishes || []);
  const [currentMenuId, setCurrentMenuId] = useState(explicitMenuId || cachedMenu?.menuId || '');
  const [hotelName, setHotelName] = useState(() => cachedMenu?.hotelName || '');
  const [themeConfig, setThemeConfig] = useState(() => cachedMenu?.theme_config || null);
  const [hotelLocation, setHotelLocation] = useState(() => ({ address: cachedMenu?.address || null, branch: cachedMenu?.branch || null }));
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(() => !cachedMenu);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [loadError, setLoadError] = useState(() => cachedMenu?.error || '');
  const [hotelStatus, setHotelStatus] = useState(() => cachedMenu?.hotelStatus || null);
  const [hotelCurrency, setHotelCurrency] = useState(() => cachedMenu?.currency || 'INR');
  const [hotelContact, setHotelContact] = useState(() => ({ phone: cachedMenu?.phone || null, email: cachedMenu?.contactEmail || null, hours: cachedMenu?.operatingHours || null }));
  const [isCategoryDrawerOpen, setIsCategoryDrawerOpen] = useState(false);
  // Filters: 'all' dishes vs 'ar' (only dishes with a 3D model)
  const [viewMode, setViewMode] = useState('all');
  const [dietFilter, setDietFilter] = useState('all'); // 'all' | 'veg' | 'nonveg'
  const [jainOnly, setJainOnly] = useState(false);
  const [spiceFilter, setSpiceFilter] = useState('all'); // 'all' | 1 | 2 | 3

  useDocumentTitle(hotelName ? `${hotelName} Menu` : 'Hotel Menu');

  // Template defaults are neutral placeholders — every hotel's own name and
  // description replace them. Nothing is specific to any one hotel.
  const headerData = themeConfig?.headerData || {};
  const headerTitle = headerData.title || hotelName || 'Hotel Name';
  const headerSubtitle = headerData.subtitle || themeConfig?.description || themeConfig?.tagline || (isAdminPreview ? 'Add your hotel description from the admin dashboard' : '');
  // No such hotel, no hotel in the link, or the menu could not be loaded.
  const notFound = !hotelStatus || hotelStatus === 'unknown';
  const showDemoDishes = isAdminPreview && !loading && dishes.length === 0 && !loadError;
  const visibleDishes = showDemoDishes ? DEMO_DISHES : dishes;

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    let lastLoad = 0;
    let hasMenu = Boolean(cachedMenu);

    async function loadMenu(force = false) {
      lastLoad = Date.now();
      try {
        const data = await fetchGuestMenu(targetTableId, targetHotel, explicitMenuId, isAdminPreview, { force });

        if (isMounted) {
          hasMenu = true;
          const resolvedHotelName = data.hotelName || data.hotel?.name || '';
          const resolvedHotelId = data.hotelId || data.hotel?.id || null;
          const resolvedMenuId = data.menuId || data.hotel?.menu_id || explicitMenuId || '';
          const resolvedStatus = data.hotelStatus || data.hotel?.status || null;
          const resolvedTheme = data.theme_config || data.themeConfig || data.hotel?.theme_config || null;
          const resolvedCurrency = data.currency || data.hotel?.currency || 'INR';
          const resolvedPhone = data.phone || data.hotel?.phone || null;
          const resolvedEmail = data.contactEmail || data.hotel?.contact_email || data.hotel?.contactEmail || null;
          const resolvedHours = data.operatingHours || data.hotel?.operating_hours || data.hotel?.operatingHours || null;
          const resolvedAddress = data.address || data.hotel?.address || data.theme_config?.address || null;
          const resolvedBranch = data.branch || data.hotel?.branch || data.theme_config?.branch || null;

          setDishes(data.dishes || []);
          if (resolvedHotelName) setHotelName(resolvedHotelName);
          if (resolvedMenuId) setCurrentMenuId(resolvedMenuId);
          setHotelStatus(resolvedStatus);
          setThemeConfig(resolvedTheme);
          setHotelCurrency(resolvedCurrency);
          setHotelContact({ phone: resolvedPhone, email: resolvedEmail, hours: resolvedHours });
          setHotelLocation({ address: resolvedAddress, branch: resolvedBranch });
          if (isAdminPreview && (data.dishes?.length > 0 || resolvedStatus === 'verified')) {
            setLoadError('');
          } else {
            setLoadError(data.error || '');
          }

          if (resolvedHotelId) {
            logSiteVisit(resolvedHotelId);
          }
        }
      } catch (err) {
        // A failed refresh keeps the menu the guest is already reading.
        if (isMounted && !hasMenu) {
          setLoadError('Unable to load menu. Please check your network connection.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadMenu(Boolean(cachedMenu));

    const handleMenuUpdate = () => loadMenu(true);
    window.addEventListener('hotel-menu-data-updated', handleMenuUpdate);

    // Re-check when the guest comes back to the tab (throttled)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastLoad > 30_000) {
        loadMenu(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Pick up the hotel's changes (sold-out dishes, prices, approval) while the
    // menu is open. Guests cannot read the tables, so there is no live feed.
    const pollInterval = setInterval(() => {
      if (document.visibilityState === 'visible') loadMenu(true);
    }, 60_000);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
      window.removeEventListener('hotel-menu-data-updated', handleMenuUpdate);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hotelId, menuId, tableId, targetHotel, targetTableId, explicitMenuId, isAdminPreview]);

  const query = searchQuery.trim().toLowerCase();

  const arDishCount = useMemo(() => visibleDishes.filter(dishHasModel).length, [visibleDishes]);

  const filteredDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseDishes = visibleDishes.filter((dish) => {
      if (viewMode === 'ar' && !dishHasModel(dish)) return false;
      if (activeCategory !== 'All' && !dishMatchesCategory(dish, activeCategory)) return false;
      if (dietFilter === 'veg' && !dish.veg) return false;
      if (dietFilter === 'nonveg' && dish.veg) return false;
      if (jainOnly && !dish.is_jain) return false;
      if (spiceFilter !== 'all' && (Number(dish.spice_level) || 1) !== spiceFilter) return false;
      return true;
    });

    if (!q) return baseDishes;

    return baseDishes.filter((dish) => {
      const nameMatch = dish.name?.toLowerCase().includes(q);
      const descMatch = dish.description?.toLowerCase().includes(q);
      const catMatch = dish.category?.toLowerCase().includes(q);
      const allergenMatch = dish.allergens?.toLowerCase().includes(q);

      let rawVariants = dish.portion_variants;
      if (typeof rawVariants === 'string') {
        try { rawVariants = JSON.parse(rawVariants); } catch (_) { rawVariants = []; }
      }
      const variantMatch = Array.isArray(rawVariants) && rawVariants.some((v) => v && v.name?.toLowerCase().includes(q));
      return nameMatch || descMatch || catMatch || allergenMatch || variantMatch;
    });
  }, [visibleDishes, activeCategory, searchQuery, viewMode, dietFilter, jainOnly, spiceFilter]);

  const filtersActive = dietFilter !== 'all' || jainOnly || spiceFilter !== 'all' || activeCategory !== 'All';
  function resetFilters() {
    setDietFilter('all');
    setJainOnly(false);
    setSpiceFilter('all');
    setActiveCategory('All');
    setSearchQuery('');
  }

  if (loading) {
    return <FullPageMenuSkeleton />;
  }

  // Categories come from the hotel's own dishes (plus any extra the hotel
  // configured that actually has dishes). Veg / Non-veg are filters, not
  // categories.
  const allDistinctCategories = (() => {
    const combined = ['All'];
    const add = (cat) => {
      const c = String(cat || '').trim();
      if (!c || /^(all|veg|non-?veg)$/i.test(c)) return;
      if (!combined.some(x => x.toLowerCase() === c.toLowerCase() || x.toLowerCase().replace(/s$/, '') === c.toLowerCase().replace(/s$/, ''))) {
        combined.push(c);
      }
    };
    (Array.isArray(headerData.categories) ? headerData.categories : [])
      .filter(cat => visibleDishes.some(d => dishMatchesCategory(d, cat)))
      .forEach(add);
    visibleDishes.forEach(d => add(d.category));
    return combined;
  })();

  const headerBgStyle = headerData.background && headerData.background !== 'hero-card-pattern'
    ? formatBgStyle(headerData.background)
    : undefined;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-subtle, #F8F4EC)', color: 'var(--text, #1E140E)', paddingBottom: '90px' }}>
      <div className="guest-menu-shell" style={{ width: '100%', maxWidth: '1180px', margin: '0 auto', background: 'var(--bg, #FBF8F3)', minHeight: '100vh', position: 'relative' }}>
        <style>{`
          .guest-dish-grid { display: grid; gap: 18px; grid-template-columns: 1fr; }
          @media (min-width: 640px) { .guest-dish-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
          @media (min-width: 980px) { .guest-dish-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
          .guest-filter-row { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; padding-top: 2px; }
          .guest-filter-row::-webkit-scrollbar { display: none; }
          .guest-menu-shell button, .guest-menu-shell a, .guest-menu-shell input { touch-action: manipulation; }
          .guest-filter-row > button { min-height: 42px; }
          .guest-menu-shell [role="tablist"] button { min-height: 44px; }
          .guest-dish-card { transition: transform .22s ease, box-shadow .22s ease, border-color .22s ease; }
          @media (hover: hover) { .guest-dish-card:hover { transform: translateY(-4px); border-color: var(--gold) !important; box-shadow: var(--shadow-float) !important; } }
          .guest-dish-card:active { transform: scale(.985); }
          .guest-menu-shell a:focus-visible, .guest-menu-shell button:focus-visible, .guest-menu-shell input:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
          @media (prefers-reduced-motion: reduce) { .guest-dish-card { transition: none; } .guest-dish-card:hover, .guest-dish-card:active { transform: none; } }
          .guest-category-bar { position: sticky; top: 0; z-index: 20; background: var(--bg, #FBF8F3); padding: 12px 0 11px; border-bottom: 1px solid var(--border-subtle, #F2ECE1); box-shadow: 0 6px 14px -12px rgba(30,20,14,0.5); }
        `}</style>

        {/* BEGIN: Heritage Luxury Header */}
        <header
          className={!headerBgStyle ? 'hero-card-pattern' : ''}
          style={{
            background: headerBgStyle,
            backgroundColor: '#1E140E',
            color: '#FAF6EE',
            padding: '30px 22px 36px',
            position: 'relative',
            overflow: 'hidden',
            borderBottom: '1px solid rgba(197, 154, 88, 0.25)'
          }}
          data-purpose="royal-brand-header"
        >
          {/* Subtle Ambient Golden Glow */}
          <div style={{
            position: 'absolute',
            top: '-50px',
            right: '-50px',
            width: '180px',
            height: '180px',
            background: 'radial-gradient(circle, rgba(197, 154, 88, 0.22) 0%, transparent 70%)',
            pointerEvents: 'none',
            borderRadius: '50%'
          }} />

          {/* Contrast scrim so hotel background colours/photos stay legible */}
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(30,20,14,0.0) 38%, rgba(20,13,9,0.55) 100%)',
            pointerEvents: 'none'
          }} />

          {/* Hotel brand row (logo + branch) + light/dark switch. No table number is shown. */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '14px', position: 'relative', zIndex: 2 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              {themeConfig?.logoUrl && (
                <img
                  src={themeConfig.logoUrl}
                  alt={`${hotelName || 'Hotel'} logo`}
                  style={{ width: '44px', height: '44px', borderRadius: '12px', objectFit: 'contain', background: 'rgba(255,255,255,0.92)', padding: '4px', flexShrink: 0 }}
                />
              )}
              {hotelLocation.branch && (
                <div style={{ fontSize: '11px', color: 'rgba(233, 214, 181, 0.85)', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  {hotelLocation.branch}
                </div>
              )}
            </div>
            <ThemeToggle />
          </div>

          {/* Hotel name & description (each hotel's own content) */}
          <div style={{ position: 'relative', zIndex: 2, marginBottom: '18px' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.3em', textTransform: 'uppercase', color: 'var(--gold-light, #E9D6B5)', marginBottom: '9px', opacity: 0.92 }}>
              Digital Menu
            </div>
            <h1 style={{ margin: '0 0 8px', fontSize: '32px', fontWeight: 600, fontFamily: 'var(--font-serif)', color: '#FAF6EE', lineHeight: 1.12, letterSpacing: '-0.015em', overflowWrap: 'anywhere' }}>
              {headerTitle}
            </h1>
            {headerSubtitle && (
              <p style={{ margin: 0, color: 'rgba(245, 239, 230, 0.84)', fontSize: '13px', lineHeight: 1.5, fontWeight: 300, maxWidth: '520px' }}>
                {headerSubtitle}
              </p>
            )}
            <div style={{ height: '2px', width: '56px', marginTop: '15px', borderRadius: '2px', background: 'linear-gradient(90deg, var(--gold, #C59A58), rgba(197,154,88,0))' }} />
          </div>

          {/* Concierge & Service Quick Triggers */}
          {(hotelContact.phone || hotelContact.email || hotelContact.hours) && (
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
              paddingTop: '8px',
              borderTop: '1px solid rgba(197, 154, 88, 0.2)',
              position: 'relative',
              zIndex: 2
            }}>
              {hotelContact.hours && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  padding: '7px 11px',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: 'rgba(250, 246, 238, 0.9)'
                }}>
                  <Clock size={12} strokeWidth={2} style={{ color: 'var(--gold, #C59A58)', flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{hotelContact.hours}</span>
                </div>
              )}
              {hotelContact.phone && (
                <a
                  href={`tel:${hotelContact.phone}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    padding: '7px 11px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    color: 'rgba(250, 246, 238, 0.9)',
                    textDecoration: 'none'
                  }}
                >
                  <Phone size={12} strokeWidth={2} style={{ color: 'var(--gold, #C59A58)', flexShrink: 0 }} />
                  <span style={{ fontFamily: 'monospace', letterSpacing: '-0.02em' }}>{hotelContact.phone}</span>
                </a>
              )}
              {hotelContact.email && (
                <a
                  href={`mailto:${hotelContact.email}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    padding: '7px 11px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    color: 'rgba(250, 246, 238, 0.9)',
                    textDecoration: 'none'
                  }}
                >
                  <Mail size={12} strokeWidth={2} style={{ color: 'var(--gold, #C59A58)', flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{hotelContact.email}</span>
                </a>
              )}
            </div>
          )}
        </header>
        {/* END: Heritage Luxury Header */}

        {/* Offline Warning Notice */}
        {!isOnline && (
          <div
            role="status"
            aria-live="polite"
            style={{
              background: '#FFFBEB',
              borderBottom: '1px solid #FEF3C7',
              color: '#B45309',
              padding: '10px 16px',
              fontSize: '12px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <span>⚠️</span>
            <span>You are currently offline. Showing cached menu.</span>
          </div>
        )}

        {/* Admin Preview Mode Indicator Banner */}
        {isAdminPreview && (
          <div style={{
            background: hotelStatus === 'verified'
              ? 'linear-gradient(90deg, #15803d, #166534)'
              : 'linear-gradient(90deg, #d97706, #b45309)',
            color: '#ffffff',
            padding: '10px 16px',
            fontSize: '12px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>{hotelStatus === 'verified' ? '✅' : '🔒'}</span>
              <span>
                <strong>Admin Preview Mode:</strong>{' '}
                {hotelStatus === 'verified'
                  ? 'Hotel is Verified & Live! Guests can scan table QR codes and order dishes in real-time.'
                  : 'This menu is currently under review. Public guests see the "Menu Under Approval" screen until verified by Super Admin.'}
              </span>
            </div>
            <span style={{ fontSize: '10px', background: 'rgba(0,0,0,0.25)', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>
              {hotelStatus === 'verified' ? 'Live Preview' : 'Preview'}
            </span>
          </div>
        )}

        {loadError && !(isAdminPreview && (dishes.length > 0 || hotelStatus === 'verified')) ? (
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: '20px',
            padding: '36px 24px',
            textAlign: 'center',
            boxShadow: 'var(--shadow-royal)',
            border: '1px solid var(--border)',
            margin: '24px 20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px'
          }}>
            {/* Hotel Brand Logo or Icon */}
            {themeConfig?.logoUrl ? (
              <img
                src={themeConfig.logoUrl}
                alt={hotelName || 'Hotel Logo'}
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '16px',
                  objectFit: 'contain',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-subtle, #F8F4EC)',
                  padding: '6px'
                }}
              />
            ) : (
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, rgba(194, 120, 53, 0.15), rgba(43, 30, 22, 0.1))',
                border: '1px solid var(--border)',
                display: 'grid',
                placeItems: 'center',
                fontSize: '32px'
              }}>
                {hotelStatus === 'suspended' ? '🚫' : notFound ? '🔍' : '⏳'}
              </div>
            )}

            <div>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: hotelStatus === 'suspended' ? '#dc2626' : hotelStatus === 'verified' ? '#15803d' : '#d97706',
                background: hotelStatus === 'suspended' ? 'rgba(239, 68, 68, 0.1)' : hotelStatus === 'verified' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                border: hotelStatus === 'suspended' ? '1px solid rgba(239, 68, 68, 0.25)' : hotelStatus === 'verified' ? '1px solid rgba(34, 197, 94, 0.25)' : '1px solid rgba(245, 158, 11, 0.25)',
                padding: '3px 10px',
                borderRadius: '999px',
                marginBottom: '8px'
              }}>
                {hotelStatus === 'suspended' ? 'Menu Suspended' : notFound ? 'Menu Not Available' : hotelStatus === 'verified' ? '✨ Menu Updating' : '⏳ Menu Under Approval'}
              </span>
              <h2 style={{ fontSize: '22px', fontWeight: 700, margin: '4px 0 6px', fontFamily: 'var(--font-serif)', color: 'var(--text)' }}>
                {hotelName || 'Hotel Dining Menu'}
              </h2>
              {(hotelLocation.address || hotelLocation.branch) && (
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  📍 {hotelLocation.address || hotelLocation.branch}
                </div>
              )}
            </div>

            <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6, maxWidth: '340px' }}>
              {hotelStatus === 'suspended'
                ? 'This digital menu is temporarily offline. Please contact restaurant management for assistance.'
                : notFound
                ? loadError
                : hotelStatus === 'verified'
                ? (loadError || 'Our culinary team is currently updating the digital menu. Please check back in a few moments or ask your dining attendant.')
                : 'We are currently preparing our digital dining menu and undergoing verification with management. Our full live menu, table ordering, and 3D WebAR culinary previews will be available here as soon as approval is complete.'}
            </p>

            {/* Hotel Support / Inquiry Contacts */}
            {(hotelContact.phone || hotelContact.email || hotelContact.hours) && (
              <div style={{
                width: '100%',
                background: 'var(--bg-subtle, #F8F4EC)',
                borderRadius: '12px',
                border: '1px solid var(--border)',
                padding: '12px 16px',
                fontSize: '12px',
                color: 'var(--text)',
                display: 'grid',
                gap: '6px',
                textAlign: 'left'
              }}>
                <div style={{ fontWeight: 600, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Hotel Contact & Enquiries
                </div>
                {hotelContact.phone && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>📞</span>
                    <a href={`tel:${hotelContact.phone}`} style={{ color: 'var(--accent, #c27835)', textDecoration: 'none', fontWeight: 600 }}>
                      {hotelContact.phone}
                    </a>
                  </div>
                )}
                {hotelContact.email && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>✉️</span>
                    <a href={`mailto:${hotelContact.email}`} style={{ color: 'var(--accent, #c27835)', textDecoration: 'none' }}>
                      {hotelContact.email}
                    </a>
                  </div>
                )}
                {hotelContact.hours && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                    <span>🕒</span>
                    <span>{hotelContact.hours}</span>
                  </div>
                )}
              </div>
            )}

            {!notFound && (
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                This page automatically checks for approval every few seconds.
              </span>
            )}
          </div>
        ) : (
          <>
            {/* BEGIN: Search Bar (Elevated Overlap) */}
            <div style={{ padding: '0 20px', marginTop: '-18px', position: 'relative', zIndex: 10 }}>
              <div style={{
                position: 'relative',
                background: 'var(--bg-card)',
                borderRadius: '16px',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-royal)',
                display: 'flex',
                alignItems: 'center',
                padding: '4px'
              }}>
                <span style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', fontSize: '16px', color: 'var(--text-placeholder)', pointerEvents: 'none' }}>
                  🔍
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value.trim() && activeCategory !== 'All') {
                      setActiveCategory('All');
                    }
                  }}
                  aria-label="Search dishes, ingredients, or tags"
                  placeholder="Search menu, dishes, ingredients, or spices..."
                  style={{
                    width: '100%',
                    padding: '13px 40px 13px 44px',
                    borderRadius: '12px',
                    border: 'none',
                    background: 'transparent',
                    fontSize: '16px',
                    color: 'var(--text, #1E140E)',
                    outline: 'none',
                    fontFamily: 'var(--font-sans)'
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'var(--bg-muted, #F4EFE6)',
                      border: 'none',
                      borderRadius: '50%',
                      width: '22px',
                      height: '22px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'var(--text-muted)',
                      fontSize: '11px',
                      fontWeight: 700
                    }}
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
            {/* END: Search Bar */}

            {/* BEGIN: Category quick-pick (sticky, horizontal scroll) */}
            {allDistinctCategories.length > 1 && (
              <nav aria-label="Dish categories" className="guest-category-bar">
                <div className="guest-filter-row" style={{ padding: '0 20px' }}>
                  {allDistinctCategories.map((cat) => {
                    const active = activeCategory === cat;
                    const count = cat === 'All'
                      ? visibleDishes.length
                      : visibleDishes.filter((d) => dishMatchesCategory(d, cat)).length;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(cat)}
                        aria-pressed={active}
                        style={{
                          flexShrink: 0,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '7px',
                          padding: '9px 16px',
                          borderRadius: '999px',
                          border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
                          background: active ? 'var(--primary)' : 'var(--bg-card)',
                          color: active ? 'var(--primary-fg)' : 'var(--text-secondary, #4A3B32)',
                          fontFamily: 'var(--font-serif)',
                          fontSize: '14px',
                          fontWeight: active ? 700 : 500,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          transition: 'background .15s ease, color .15s ease, border-color .15s ease'
                        }}
                      >
                        {cat}
                        <span style={{
                          fontSize: '11px',
                          fontFamily: 'var(--font-sans)',
                          fontWeight: 600,
                          padding: '1px 7px',
                          borderRadius: '999px',
                          background: active ? 'rgba(250,246,238,0.18)' : 'var(--bg-muted, #F4EFE6)',
                          color: active ? 'var(--gold-light, #E9D6B5)' : 'var(--text-muted, #6E5D53)'
                        }}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            )}
            {/* END: Category quick-pick */}

            {/* BEGIN: View toggle & filters */}
            <section aria-label="Menu view and filters" style={{ marginTop: '16px', padding: '0 20px' }}>
              {/* All Dishes vs AR Live (dishes that have a 3D model) */}
              <div role="tablist" aria-label="Menu view" style={{
                background: 'var(--bg-muted, #F4EFE6)',
                padding: '4px',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                border: '1px solid var(--border)',
                marginBottom: '12px',
                maxWidth: '520px',
                boxShadow: 'inset 0 1px 2px rgba(30,20,14,0.05)'
              }}>
                {[
                  { id: 'all', icon: <BookOpen size={15} strokeWidth={2.2} />, label: 'All Dishes', count: visibleDishes.length },
                  { id: 'ar', icon: <Box size={15} strokeWidth={2.2} />, label: 'AR Live', count: arDishCount },
                ].map((opt) => {
                  const active = viewMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setViewMode(opt.id)}
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: active ? 'var(--primary, #1E140E)' : 'transparent',
                        color: active ? 'var(--primary-fg)' : 'var(--text-secondary, #4A3B32)',
                        border: 'none',
                        fontSize: '13px',
                        fontWeight: active ? 600 : 500,
                        letterSpacing: '0.01em',
                        cursor: 'pointer',
                        boxShadow: active ? '0 2px 6px rgba(30, 20, 14, 0.22)' : 'none',
                        transition: 'all 0.18s ease'
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', color: active ? 'var(--gold-light, #E9D6B5)' : 'var(--gold-dark, #9F7534)' }}>{opt.icon}</span>
                      <span>{opt.label}</span>
                      <span style={{ fontSize: '10px', fontWeight: 700, padding: '1px 7px', borderRadius: '999px', background: active ? 'rgba(250,246,238,0.18)' : 'var(--gold-subtle, #FFF8E7)', color: active ? 'var(--gold-light, #E9D6B5)' : 'var(--gold-dark, #9F7534)' }}>
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Filters: Veg / Non-veg · Jain · Spice level */}
              <div className="guest-filter-row" style={{ alignItems: 'center', paddingBottom: '4px' }}>
                {/* All dishes are shown by default — Veg / Non-veg are independent
                    on/off toggles (tap again to switch off). */}
                {[
                  { id: 'veg', label: 'Veg', dot: '#21634B', round: true },
                  { id: 'nonveg', label: 'Non-veg', dot: '#8C5E3C', round: false },
                ].map((opt) => {
                  const active = dietFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDietFilter(active ? 'all' : opt.id)}
                      title={active ? `Showing ${opt.label} only — tap to show all dishes` : `Show ${opt.label} dishes only`}
                      style={{
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '8px 14px',
                        borderRadius: '999px',
                        border: active ? `1px solid ${opt.dot}` : '1px solid var(--border)',
                        background: active ? (opt.id === 'veg' ? '#E8F3EE' : '#F6EEE8') : 'var(--bg-card)',
                        color: active ? opt.dot : 'var(--text-secondary)',
                        fontSize: '12px',
                        fontWeight: active ? 700 : 500,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        boxShadow: active ? '0 2px 6px rgba(30,20,14,0.10)' : 'none',
                        transition: 'background .15s ease, border-color .15s ease, box-shadow .15s ease'
                      }}
                    >
                      <span style={{ width: '10px', height: '10px', border: `1px solid ${opt.dot}`, borderRadius: '2px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
                        <span style={{ width: '5px', height: '5px', borderRadius: opt.round ? '50%' : '1px', background: opt.dot }} />
                      </span>
                      {opt.label}{active ? ' ✓' : ''}
                    </button>
                  );
                })}

                <button
                  type="button"
                  aria-pressed={jainOnly}
                  onClick={() => setJainOnly(v => !v)}
                  style={{
                    flexShrink: 0,
                    padding: '8px 14px',
                    borderRadius: '999px',
                    border: jainOnly ? '1px solid var(--gold, #C59A58)' : '1px solid var(--border)',
                    background: jainOnly ? 'var(--gold-subtle, #FFF8E7)' : 'var(--bg-card)',
                    color: jainOnly ? 'var(--gold-dark, #9F7534)' : 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: jainOnly ? 700 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    boxShadow: jainOnly ? '0 2px 6px rgba(30,20,14,0.10)' : 'none',
                    transition: 'background .15s ease, border-color .15s ease, box-shadow .15s ease'
                  }}
                >
                  🙏 Jain{jainOnly ? ' ✓' : ''}
                </button>

                {(() => {
                  const idx = Math.max(0, SPICE_CYCLE.findIndex((o) => o.id === spiceFilter));
                  const cur = SPICE_CYCLE[idx];
                  const next = SPICE_CYCLE[(idx + 1) % SPICE_CYCLE.length];
                  const active = cur.id !== 'all';
                  return (
                    <button
                      type="button"
                      aria-pressed={active}
                      aria-label={active ? `Spice filter: ${cur.label}. Tap for ${next.id === 'all' ? 'all spice levels' : next.label}` : 'Filter by spice level'}
                      title={active ? `${cur.label} dishes — tap for ${next.id === 'all' ? 'all dishes' : next.label}` : 'Tap to show mild dishes'}
                      onClick={() => setSpiceFilter(next.id)}
                      style={{
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '8px 14px',
                        borderRadius: '999px',
                        border: active ? '1px solid #C2410C' : '1px solid var(--border)',
                        background: active ? '#FFF1E8' : 'var(--bg-card)',
                        color: active ? '#9A3412' : 'var(--text-secondary)',
                        fontSize: '12px',
                        fontWeight: active ? 700 : 500,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        minWidth: '64px',
                        justifyContent: 'center',
                        boxShadow: active ? '0 2px 6px rgba(30,20,14,0.10)' : 'none',
                        transition: 'background .15s ease, border-color .15s ease, box-shadow .15s ease'
                      }}
                    >
                      {active && <span aria-hidden="true" style={{ letterSpacing: '-2px' }}>{'🌶️'.repeat(cur.chillies)}</span>}
                      <span>{cur.label}</span>
                    </button>
                  );
                })()}
              </div>

              {activeCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setActiveCategory('All')}
                  style={{ marginTop: '8px', display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '999px', border: '1px solid var(--primary)', background: 'var(--primary)', color: 'var(--primary-fg)', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                  aria-label={`Clear category ${activeCategory}`}
                >
                  {activeCategory} <span aria-hidden="true">✕</span>
                </button>
              )}
            </section>
            {/* END: View toggle & filters */}

            {showDemoDishes && (
              <div style={{ margin: '12px 20px 0', padding: '10px 12px', borderRadius: '10px', background: 'var(--gold-subtle, #FFF8E7)', border: '1px solid #F3DE9C', fontSize: '12px', color: '#7B4614' }}>
                <strong>Sample dishes</strong> — shown only in admin preview so you can see the layout. Add your own dishes from the admin dashboard; guests never see these.
              </div>
            )}

            {/* Royal Ornament Divider */}
            <div style={{ margin: '14px 20px 8px' }}>
              <div className="ornament-line" style={{ height: '1px', width: '100%' }} />
            </div>

            {/* Results count indicator when searching or filtering */}
            {!loading && (query || filtersActive || viewMode === 'ar') && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-muted)', margin: '4px 20px 10px', fontWeight: 500 }}>
                <span>
                  Showing {filteredDishes.length} {filteredDishes.length === 1 ? 'dish' : 'dishes'}
                  {viewMode === 'ar' ? ' with 3D AR' : ''}
                  {query ? ` for "${searchQuery}"` : ''}
                </span>
                {(query || filtersActive) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    style={{ background: 'none', border: 'none', color: 'var(--cognac, #C27835)', cursor: 'pointer', fontSize: '11px', fontWeight: 600, padding: 0 }}
                  >
                    Clear all
                  </button>
                )}
              </div>
            )}

            {/* BEGIN: Curated Dishes Catalog */}
            <main className="guest-dish-grid" style={{ padding: '0 20px' }} data-purpose="dish-catalog">
              {filteredDishes.length === 0 ? (
                <div style={{
                  background: 'var(--bg-card)',
                  borderRadius: '16px',
                  padding: '36px 20px',
                  textAlign: 'center',
                  color: 'var(--text-muted, #6E5D53)',
                  border: '1px dashed var(--border-strong, #DFCDB9)',
                  boxShadow: 'var(--shadow-royal)'
                }}>
                  <div style={{ fontSize: '36px', marginBottom: '8px' }}>🍽️</div>
                  <div style={{ fontWeight: 600, fontSize: '16px', fontFamily: 'var(--font-serif)', color: 'var(--text, #1E140E)' }}>
                    {query ? 'No matching dishes found' : viewMode === 'ar' ? 'No 3D AR dishes match' : 'No dishes match these filters'}
                  </div>
                  <div style={{ fontSize: '12px', marginTop: '4px' }}>
                    {query ? 'Try searching for another recipe or spice pairing.' : 'Please choose another dining category or check back soon.'}
                  </div>
                  {query && (
                    <button
                      type="button"
                      onClick={() => { resetFilters(); setViewMode('all'); }}
                      style={{
                        marginTop: '14px',
                        background: 'var(--primary)',
                        color: 'var(--primary-fg)',
                        border: 'none',
                        padding: '8px 18px',
                        borderRadius: '10px',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Clear Search & View All
                    </button>
                  )}
                </div>
              ) : (
                filteredDishes.map((dish) => {
                  const activeHotel = hotelId || searchParams.get('hotel');
                  const effMenuId = menuId || currentMenuId;
                  const dishQuery = new URLSearchParams();
                  if (tableId) dishQuery.set('tableId', tableId);
                  if (!hotelId && activeHotel) dishQuery.set('hotel', activeHotel);
                  if (!menuId && effMenuId) dishQuery.set('menu_id', effMenuId);

                  let dishLink;
                  if (hotelId && effMenuId) {
                    dishLink = `/hotel/${encodeURIComponent(hotelId)}/menu/${encodeURIComponent(effMenuId)}/dish/${dish.id || 'dish-1'}${dishQuery.toString() ? '?' + dishQuery.toString() : ''}`;
                  } else if (hotelId) {
                    dishLink = `/hotel/${encodeURIComponent(hotelId)}/dish/${dish.id || 'dish-1'}${dishQuery.toString() ? '?' + dishQuery.toString() : ''}`;
                  } else if (effMenuId) {
                    dishLink = `/menu/${encodeURIComponent(effMenuId)}/dish/${dish.id || 'dish-1'}${dishQuery.toString() ? '?' + dishQuery.toString() : ''}`;
                  } else {
                    dishLink = `/dish/${dish.id || 'dish-1'}${dishQuery.toString() ? '?' + dishQuery.toString() : ''}`;
                  }

                  const isBestseller = Boolean(dish.is_bestseller || dish.bestseller);
                  const isSpecial = Boolean(dish.is_special || dish.special);
                  const hasModel = dishHasModel(dish);
                  let rawVariants = dish.portion_variants;
                  if (typeof rawVariants === 'string') {
                    try { rawVariants = JSON.parse(rawVariants); } catch (_) { rawVariants = []; }
                  }
                  const portionVariants = Array.isArray(rawVariants) ? rawVariants.filter((v) => v && v.name) : [];
                  const hasVariants = portionVariants.length > 0;
                  const variantPrices = hasVariants
                    ? portionVariants.map((v) => Number(v.price)).filter((p) => !isNaN(p) && p >= 0)
                    : [];
                  const minPrice = variantPrices.length ? Math.min(...variantPrices) : (dish.price || 0);

                  return (
                    <article
                      key={dish.id || dish.name}
                      className="guest-dish-card"
                      style={{
                        background: 'var(--bg-card)',
                        borderRadius: '18px',
                        overflow: 'hidden',
                        boxShadow: 'var(--shadow-royal)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <Link
                        to={dish.is_demo ? '#' : dishLink}
                        onClick={(e) => { if (dish.is_demo) e.preventDefault(); }}
                        style={{ textDecoration: 'none', color: 'inherit', display: 'block', cursor: dish.is_demo ? 'default' : 'pointer' }}
                      >
                        {/* Visual Presentation Container */}
                        <div style={{
                          position: 'relative',
                          height: '200px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'var(--bg-muted)',
                          overflow: 'hidden'
                        }}>
                          {isImageUrl(dish.image) ? (
                            <LazyImage
                              src={dish.image}
                              alt={dish.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                            />
                          ) : (
                            <div style={{
                              height: '100%',
                              width: '100%',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: 'var(--bg-muted)',
                              position: 'relative',
                              overflow: 'hidden'
                            }}>
                              <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(197,154,88,0.22) 1px, transparent 0)', backgroundSize: '16px 16px', opacity: 0.55 }} />
                              <div style={{ position: 'absolute', top: '-45px', right: '-35px', width: '150px', height: '150px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(197,154,88,0.28), transparent 70%)' }} />
                              <span style={{ position: 'relative', fontFamily: 'var(--font-serif)', fontSize: '68px', fontWeight: 600, lineHeight: 1, color: 'var(--gold-dark, #9F7534)', opacity: 0.6 }}>
                                {(String(dish.name || '').trim().charAt(0) || '•').toUpperCase()}
                              </span>
                              <span style={{ position: 'relative', marginTop: '10px', fontSize: '9px', letterSpacing: '0.24em', textTransform: 'uppercase', color: 'rgba(110,93,83,0.72)', fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>
                                Photo coming soon
                              </span>
                            </div>
                          )}

                          {/* Top Badges (Veg mark + Bestseller / Chef's Special) */}
                          <div style={{ position: 'absolute', top: '10px', left: '10px', zIndex: 2, display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap', maxWidth: 'calc(100% - 20px)' }}>
                            {/* Indian Standard Veg/Non-Veg Seal */}
                            <div
                              style={{
                                width: '20px',
                                height: '20px',
                                borderRadius: '4px',
                                background: 'rgba(255, 255, 255, 0.95)',
                                border: `1px solid ${dish.veg ? '#21634B' : '#8C5E3C'}`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                              }}
                              title={dish.veg ? 'Pure Vegetarian' : 'Non-Vegetarian'}
                            >
                              <div style={{
                                width: '8px',
                                height: '8px',
                                borderRadius: dish.veg ? '50%' : '2px',
                                background: dish.veg ? '#21634B' : '#8C5E3C'
                              }} />
                            </div>

                            {isBestseller && (
                              <span style={{
                                background: 'rgba(255, 248, 231, 0.95)',
                                backdropFilter: 'blur(4px)',
                                WebkitBackdropFilter: 'blur(4px)',
                                color: 'var(--gold-dark, #9A6A15)',
                                border: '1px solid #F3DE9C',
                                borderRadius: '999px',
                                padding: '3px 9px',
                                fontSize: '10px',
                                fontWeight: 700,
                                letterSpacing: '0.01em',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                boxShadow: '0 2px 6px rgba(30,20,14,0.12)'
                              }}>
                                <Star size={11} strokeWidth={0} fill="currentColor" /> Bestseller
                              </span>
                            )}

                            {isSpecial && (
                              <span style={{
                                background: 'rgba(253, 243, 231, 0.95)',
                                backdropFilter: 'blur(4px)',
                                WebkitBackdropFilter: 'blur(4px)',
                                color: 'var(--cognac-dark, #9E5B20)',
                                border: '1px solid rgba(194, 120, 53, 0.4)',
                                borderRadius: '999px',
                                padding: '3px 9px',
                                fontSize: '10px',
                                fontWeight: 700,
                                letterSpacing: '0.01em',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                boxShadow: '0 2px 6px rgba(30,20,14,0.12)'
                              }}>
                                <ChefHat size={12} strokeWidth={2} /> Chef's Special
                              </span>
                            )}
                          </div>

                          {/* 3D AR Interactive Chip */}
                          {hasModel && (
                            <div style={{ position: 'absolute', bottom: '10px', right: '10px', zIndex: 2 }}>
                              <span style={{
                                background: 'rgba(30, 20, 14, 0.75)',
                                backdropFilter: 'blur(8px)',
                                WebkitBackdropFilter: 'blur(8px)',
                                color: 'var(--gold-light, #E9D6B5)',
                                border: '1px solid rgba(197, 154, 88, 0.4)',
                                borderRadius: '999px',
                                padding: '4px 10px',
                                fontSize: '10px',
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.18)'
                              }}>
                                <Box size={12} strokeWidth={2.2} style={{ color: 'var(--gold, #C59A58)' }} />
                                <span>View in 3D AR</span>
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Dish Information Body */}
                        <div style={{ padding: '16px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                            <div>
                              <h3 style={{
                                margin: 0,
                                fontSize: '18px',
                                fontWeight: 600,
                                fontFamily: 'var(--font-serif)',
                                color: 'var(--text, #1E140E)',
                                letterSpacing: '-0.01em',
                                lineHeight: 1.3
                              }}>
                                {dish.name}
                              </h3>
                              {dish.description && dish.description !== 'Freshly added dish.' && (
                                <p style={{
                                  margin: '5px 0 0',
                                  fontSize: '13px',
                                  color: 'var(--text-muted, #6E5D53)',
                                  lineHeight: 1.5
                                }}>
                                  {dish.description}
                                </p>
                              )}
                            </div>
                            <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'flex-end',
                              whiteSpace: 'nowrap',
                              marginLeft: '12px',
                              flexShrink: 0
                            }}>
                              {hasVariants && variantPrices.length > 0 && (
                                <span style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-placeholder, #A39285)', marginBottom: '2px' }}>
                                  From
                                </span>
                              )}
                              <span style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-serif)', color: 'var(--text, #1E140E)', lineHeight: 1 }}>
                                {hasVariants && variantPrices.length > 0
                                  ? formatCurrency(minPrice, hotelCurrency)
                                  : formatCurrency(dish.price, hotelCurrency)}
                              </span>
                            </div>
                          </div>

                          {/* Allergen note if present */}
                          {dish.allergens && (
                            <div style={{
                              fontSize: '11px',
                              color: 'var(--warning-fg, #92400E)',
                              background: 'var(--warning-subtle, #FFFBEB)',
                              border: '1px solid #FEF08A',
                              padding: '4px 8px',
                              borderRadius: '6px',
                              marginBottom: '10px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              <span>⚠️</span> {dish.allergens}
                            </div>
                          )}

                          {/* Footer: context tag + view affordance */}
                          <div style={{
                            paddingTop: '12px',
                            borderTop: '1px solid var(--border-subtle, #F2ECE1)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px'
                          }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              fontSize: '11px',
                              fontWeight: 600,
                              color: hasModel ? 'var(--gold-dark, #9F7534)' : 'var(--text-muted, #6E5D53)'
                            }}>
                              {hasModel ? '📦 AR preview' : '🍽️ Tap to explore'}
                            </span>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '12px',
                              fontWeight: 700,
                              color: 'var(--text, #1E140E)'
                            }}>
                              View
                              <span style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                background: 'var(--primary)',
                                color: 'var(--primary-fg)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '14px',
                                flexShrink: 0
                              }}>→</span>
                            </span>
                          </div>
                        </div>
                      </Link>
                    </article>
                  );
                })
              )}
            </main>
            {/* END: Curated Dishes Catalog */}

          </>
        )}

        {/* BEGIN: Floating Category Quick-Jump Trigger */}
        <div style={{ position: 'fixed', bottom: '24px', right: '20px', zIndex: 40 }}>
          <button
            type="button"
            aria-label="Open Dining Menu Categories"
            onClick={() => setIsCategoryDrawerOpen(true)}
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '50%',
              background: '#2B1E16',
              border: '1px solid rgba(197, 154, 88, 0.5)',
              boxShadow: 'var(--shadow-float)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#FAF6EE'
            }}
          >
            <span style={{ fontSize: '18px', color: 'var(--gold, #C59A58)' }}>📜</span>
            <span style={{ fontSize: '9px', fontFamily: 'var(--font-serif)', letterSpacing: '0.1em', fontWeight: 600, textTransform: 'uppercase', color: '#FAF6EE', marginTop: '1px' }}>
              Menu
            </span>
          </button>
        </div>
        {/* END: Floating Category Quick-Jump Trigger */}

        {/* BEGIN: Categories Modal Drawer */}
        {isCategoryDrawerOpen && (
          <div
            id="categories-drawer"
            onClick={() => setIsCategoryDrawerOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 50,
              background: 'rgba(30, 20, 14, 0.65)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center'
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '448px',
                background: '#FDF9F3',
                borderTop: '1px solid #E8DFD3',
                borderTopLeftRadius: '24px',
                borderTopRightRadius: '24px',
                padding: '24px',
                boxShadow: 'var(--shadow-lg)',
                maxHeight: '80vh',
                overflowY: 'auto'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '14px', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <p style={{ margin: 0, fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold-dark, #9A6A15)', fontWeight: 600 }}>
                    {headerTitle}
                  </p>
                  <h3 style={{ margin: '4px 0 0', fontFamily: 'var(--font-serif)', fontSize: '20px', fontWeight: 600, color: 'var(--text)' }}>
                    Dining Categories
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCategoryDrawerOpen(false)}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: 'var(--bg-muted, #F4EFE6)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: 'var(--text)',
                    fontSize: '13px',
                    fontWeight: 600
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '14px' }}>
                {allDistinctCategories.map((cat) => {
                  const count = cat === 'All'
                    ? visibleDishes.length
                    : visibleDishes.filter(d => dishMatchesCategory(d, cat)).length;
                  const isSelected = activeCategory === cat;

                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat);
                        setIsCategoryDrawerOpen(false);
                      }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 14px',
                        borderRadius: '12px',
                        background: isSelected ? 'var(--gold-subtle, #FFF8E7)' : 'var(--bg-card)',
                        border: isSelected ? '1px solid var(--gold)' : '1px solid var(--border)',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: isSelected ? 'var(--gold-dark)' : '#CBD5E1' }} />
                        <span style={{ fontFamily: 'var(--font-serif)', fontSize: '15px', fontWeight: isSelected ? 600 : 500, color: 'var(--text)' }}>
                          {cat}
                        </span>
                      </div>
                      <span style={{ fontSize: '11px', fontFamily: 'monospace', padding: '2px 8px', borderRadius: '999px', background: 'var(--bg-muted, #F4EFE6)', color: 'var(--text-muted)' }}>
                        {count} items
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {/* END: Categories Modal Drawer */}

        {/* Footer */}
        <footer style={{ marginTop: '36px', paddingBottom: '24px', textAlign: 'center', fontSize: '12px', color: 'var(--text-placeholder)' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', alignItems: 'center' }}>
            <Link to="/privacy-policy" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontWeight: 500 }}>
              Privacy Policy
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
