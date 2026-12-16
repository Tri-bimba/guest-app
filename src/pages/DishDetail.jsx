import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Box, AlertTriangle, Flag } from 'lucide-react';
import { fetchGuestMenu, peekGuestMenu } from '../lib/supabaseClient';
import { formatCurrency } from '../lib/formatters';
import ReportModal from '../components/ReportModal';
import MediaGallery from '../components/MediaGallery';
import useDocumentTitle from '../lib/useDocumentTitle';
import { logDishView } from '../lib/analytics';
import { goBackOr } from '../lib/goBack';

export default function DishDetail() {
  const { hotelId, menuId, dishId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tableId = searchParams.get('tableId') || '1';
  const activeHotel = hotelId || searchParams.get('hotel');
  const explicitMenuId = menuId || searchParams.get('menu_id');
  const [currentMenuId, setCurrentMenuId] = useState(explicitMenuId || '');
  // Instant render from the menu page's cached data
  const [dish, setDish] = useState(() => {
    const cached = peekGuestMenu(tableId, activeHotel, explicitMenuId, false);
    return cached?.dishes?.find((item) => item.id === dishId) || null;
  });
  const [hotelCurrency, setHotelCurrency] = useState(() => peekGuestMenu(tableId, activeHotel, explicitMenuId, false)?.currency || 'INR');
  const [loadFailed, setLoadFailed] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  useDocumentTitle(dish?.name ? `${dish.name}` : 'Dish Details');
  const [selectedPortionIndex, setSelectedPortionIndex] = useState(0);
  const [shareFeedback, setShareFeedback] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);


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

    async function loadDish() {
      try {
        const data = await fetchGuestMenu(tableId, activeHotel, explicitMenuId);
        if (isMounted) {
          const found = data.dishes?.find((item) => item.id === dishId);
          setDish(found || null);
          setLoadFailed(!found);
          // Analytics: guest opened this dish's details ("dish view")
          const viewHotelId = found?.hotel_id || data.hotelId;
          if (found && viewHotelId) logDishView(viewHotelId, found.id);
          if (data.currency) setHotelCurrency(data.currency);
          if (data.menuId) setCurrentMenuId(data.menuId);
        }
      } catch (_) {
        if (isMounted) setLoadFailed(true);
      }
    }

    loadDish();
    return () => {
      isMounted = false;
    };
  }, [dishId, tableId, activeHotel, explicitMenuId]);

  async function handleShare() {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const shareData = {
      title: dish?.name || 'Menu Dish',
      text: dish ? `Check out ${dish.name} on the menu!` : 'Check out this dish!',
      url: shareUrl,
    };
    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    // Fallback: copy to clipboard
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setShareFeedback(true);
        setTimeout(() => setShareFeedback(false), 2500);
      } catch (_) {}
    }
  }

  if (!dish) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontFamily: 'Inter, sans-serif', color: '#64748b', padding: '24px', textAlign: 'center' }}>
        {loadFailed ? 'This dish is no longer available on the menu.' : 'Loading dish details...'}
      </div>
    );
  }

  // Media preparation
  const isImageString = (str) => typeof str === 'string' && (
    str.startsWith('http') || str.startsWith('data:') || str.startsWith('blob:') ||
    str.startsWith('/') || str.startsWith('./') ||
    /\.(jpeg|jpg|gif|png|webp|avif|svg)($|\?)/i.test(str)
  );
  // thumbnail_url is a small (~600px) copy for menu cards. The dish page
  // shows the full-size gallery photos; the thumbnail is only a fallback for
  // dishes that have no gallery.
  const galleryImages = (dish.gallery_urls || []).filter(isImageString);
  const heroImage = dish.thumbnail_url || (isImageString(dish.image) ? dish.image : null);
  const rawImages = galleryImages.length
    ? galleryImages
    : [heroImage, (isImageString(dish.image) ? dish.image : null)].filter(Boolean);
  const uniqueImages = [...new Set(rawImages)];
  const rawVideos = dish.video_urls?.length ? dish.video_urls : (dish.video_url ? [dish.video_url] : []);
  const uniqueVideos = [...new Set(rawVideos.filter(Boolean))];

  const mediaList = [
    ...uniqueImages.map((url) => ({ type: 'image', url })),
    ...uniqueVideos.map((url) => ({ type: 'video', url }))
  ];

  // Portion pricing
  const rawVariants = typeof dish.portion_variants === 'string'
    ? (() => { try { return JSON.parse(dish.portion_variants); } catch (_) { return []; } })()
    : dish.portion_variants;
  const portionVariants = Array.isArray(rawVariants)
    ? rawVariants
        .filter((v) => v && (v.name || v.label))
        .map((v) => ({ ...v, name: v.name || v.label }))
    : [];
  const hasVariants = portionVariants.length > 0;
  const selectedVariant = hasVariants ? (portionVariants[selectedPortionIndex] || portionVariants[0]) : null;
  const currentPrice = selectedVariant
    ? (selectedVariant.price ?? (dish.price ?? 0))
    : (dish.price ?? 0);

  // Highlights and Badges
  const isBestseller = Boolean(dish.is_bestseller || dish.bestseller);
  const isSpecial = Boolean(dish.is_special || dish.special);

  // Model resolution - check selected variant first, fall back to base dish model
  const selectedVariantHasModel = Boolean(
    (selectedVariant?.model_url && selectedVariant.model_url.trim() && selectedVariant.model_url !== 'null' && selectedVariant.model_url !== 'undefined') ||
    (selectedVariant?.model_glb_url && selectedVariant.model_glb_url.trim() && selectedVariant.model_glb_url !== 'null' && selectedVariant.model_glb_url !== 'undefined') ||
    (selectedVariant?.model_usdz_url && selectedVariant.model_usdz_url.trim() && selectedVariant.model_usdz_url !== 'null' && selectedVariant.model_usdz_url !== 'undefined')
  );
  const baseDishHasModel = Boolean(
    (dish.model_url && dish.model_url.trim() && dish.model_url !== 'null' && dish.model_url !== 'undefined') ||
    (dish.model_glb_url && dish.model_glb_url.trim() && dish.model_glb_url !== 'null' && dish.model_glb_url !== 'undefined') ||
    (dish.model_usdz_url && dish.model_usdz_url.trim() && dish.model_usdz_url !== 'null' && dish.model_usdz_url !== 'undefined')
  );
  const hasModel = selectedVariantHasModel || baseDishHasModel;

  const spiceLevel = Math.min(3, Math.max(1, Number(dish.spice_level) || 1));
  const dishBadges = [
    isBestseller && { key: 'best', label: '⭐ Bestseller', bg: 'var(--gold-subtle, #FFF8E7)', border: '#F3DE9C', fg: 'var(--gold-dark, #9A6A15)' },
    isSpecial && { key: 'special', label: "👨‍🍳 Chef's Special", bg: '#FDF3E7', border: 'rgba(194, 120, 53, 0.35)', fg: 'var(--cognac-dark, #9E5B20)' },
    dish.is_jain && { key: 'jain', label: '🙏 Jain', bg: '#F0FDF4', border: 'rgba(21, 128, 61, 0.3)', fg: '#166534' },
    Number(dish.spice_level) > 0 && { key: 'spice', label: `${'🌶'.repeat(spiceLevel)} ${['Mild', 'Medium', 'Hot'][spiceLevel - 1]}`, bg: '#FFF1E8', border: 'rgba(194, 65, 12, 0.3)', fg: '#9A3412' },
    hasModel && { key: 'ar', label: '📦 3D AR available', bg: 'rgba(255,255,255,0.95)', border: 'rgba(197, 154, 88, 0.4)', fg: 'var(--cognac-dark, #9E5B20)' },
  ].filter(Boolean);


  const effMenuId = menuId || currentMenuId;

  const backQuery = new URLSearchParams();
  if (!hotelId && activeHotel) backQuery.set('hotel', activeHotel);
  if (!effMenuId && explicitMenuId) backQuery.set('menu_id', explicitMenuId);

  let backLink;
  if (hotelId && effMenuId) {
    backLink = `/hotel/${encodeURIComponent(hotelId)}/menu/${encodeURIComponent(effMenuId)}/table/${tableId}${backQuery.toString() ? '?' + backQuery.toString() : ''}`;
  } else if (hotelId) {
    backLink = `/hotel/${encodeURIComponent(hotelId)}/menu/${tableId}${backQuery.toString() ? '?' + backQuery.toString() : ''}`;
  } else if (effMenuId) {
    backLink = `/menu/${encodeURIComponent(effMenuId)}/table/${tableId}${backQuery.toString() ? '?' + backQuery.toString() : ''}`;
  } else {
    backLink = `/menu/${tableId}${backQuery.toString() ? '?' + backQuery.toString() : ''}`;
  }

  const arQuery = new URLSearchParams();
  if (!hotelId && activeHotel) arQuery.set('hotel', activeHotel);
  if (!effMenuId && explicitMenuId) arQuery.set('menu_id', explicitMenuId);
  if (hasVariants && selectedVariant?.name) {
    arQuery.set('portion', selectedVariant.name);
  }

  let arLink;
  if (hotelId && effMenuId) {
    arLink = `/hotel/${encodeURIComponent(hotelId)}/menu/${encodeURIComponent(effMenuId)}/ar/${tableId}/${dish?.id || dishId}${arQuery.toString() ? '?' + arQuery.toString() : ''}`;
  } else if (hotelId) {
    arLink = `/hotel/${encodeURIComponent(hotelId)}/ar/${tableId}/${dish?.id || dishId}${arQuery.toString() ? '?' + arQuery.toString() : ''}`;
  } else if (effMenuId) {
    arLink = `/menu/${encodeURIComponent(effMenuId)}/ar/${tableId}/${dish?.id || dishId}${arQuery.toString() ? '?' + arQuery.toString() : ''}`;
  } else {
    arLink = `/ar/${tableId}/${dish?.id || dishId}${arQuery.toString() ? '?' + arQuery.toString() : ''}`;
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-subtle, #F8F4EC)', color: 'var(--text, #1E140E)', paddingBottom: '90px', fontFamily: 'var(--font-sans)' }}>
      <div style={{ maxWidth: '720px', margin: '0 auto', background: 'var(--bg, #FBF8F3)', minHeight: '100vh', position: 'relative', borderLeft: '1px solid var(--border)', borderRight: '1px solid var(--border)', boxShadow: 'var(--shadow-royal)' }}>

        {/* Offline Banner */}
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
            <span>You are currently offline. Viewing cached dish details.</span>
          </div>
        )}

        {/* Top Sticky Navigation Bar */}
        <header
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 30,
            background: 'rgba(250, 246, 238, 0.94)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            padding: '14px 18px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
          data-purpose="sticky-top-nav"
        >
          <Link
            to={backLink}
            onClick={(e) => goBackOr(navigate, backLink, e)}
            aria-label="Back to Menu"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--text, #1E140E)',
              textDecoration: 'none'
            }}
          >
            <span style={{ fontSize: '14px' }}>←</span>
            <span>Back to Menu</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share dish"
              title="Share this dish"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: shareFeedback ? 'var(--gold-subtle)' : 'var(--bg-card)',
                border: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: shareFeedback ? 'var(--gold-dark)' : 'var(--text-secondary)',
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-xs)'
              }}
            >
              {shareFeedback ? '✓' : '🔗'}
            </button>

            <button
              type="button"
              onClick={() => setIsReportOpen(true)}
              aria-label="Report issue with dish presentation"
              title="Report an issue"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-xs)'
              }}
            >
              <Flag size={13} />
            </button>
          </div>
        </header>

        {/* ── Media: full screen width, swipeable, full-image viewer ── */}
        <section style={{ padding: '8px 0 8px' }} data-purpose="dish-hero-visual">
          <MediaGallery
            media={mediaList}
            alt={dish.name}
            overlay={(
              /* Only the veg / non-veg mark sits on the media; other badges are below the description */
              <span style={{
                position: 'absolute',
                top: '12px',
                left: '12px',
                zIndex: 4,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3px 9px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.95)',
                border: `1px solid ${dish.veg ? '#21634B' : '#8C5E3C'}`,
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                fontSize: '11px',
                fontWeight: 600,
                color: dish.veg ? '#14532D' : '#8C5E3C',
                pointerEvents: 'none'
              }}>
                <span style={{ width: '6px', height: '6px', borderRadius: dish.veg ? '50%' : '2px', background: dish.veg ? '#21634B' : '#8C5E3C' }} />
                {dish.veg ? 'Veg' : 'Non-veg'}
              </span>
            )}
            placeholder={(
              <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(to bottom, #FAF4EC 0%, #EFE7D8 100%)', border: '1px solid var(--border)', borderRadius: '16px' }}>
                <span style={{ fontSize: '42px' }}>🍽️</span>
                <span style={{ fontSize: '11px', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Photo coming soon
                </span>
              </div>
            )}
          />
        </section>

        {/* ── Dish Title & Price Header ── */}
        <section style={{ padding: '12px 20px 8px' }} data-purpose="dish-identity">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
            <div>
              <h1 style={{
                margin: '0 0 4px',
                fontFamily: 'var(--font-serif)',
                fontSize: '24px',
                fontWeight: 600,
                color: 'var(--text, #1E140E)',
                lineHeight: 1.25,
                letterSpacing: '-0.01em'
              }}>
                {dish.name}
              </h1>
              {dish.category && (
                <p style={{ margin: 0, fontSize: '11px', color: 'var(--cognac, #C27835)', fontWeight: 600, letterSpacing: '0.04em' }}>
                  {dish.category}
                </p>
              )}
            </div>
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', fontWeight: 700, color: 'var(--text, #1E140E)' }}>
                {formatCurrency(currentPrice, hotelCurrency)}
              </div>
              <span style={{ fontSize: '10px', color: '#8C7A6B', display: 'block' }}>Inclusive of taxes</span>
            </div>
          </div>
        </section>

        {/* ── Description ── */}
        {dish.description && dish.description !== 'Freshly added dish.' && dish.description.trim() !== '' && (
          <section style={{ padding: '8px 20px 0' }} data-purpose="culinary-story">
            <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.6, color: 'var(--text-secondary, #4A3B32)' }}>
              {dish.description}
            </p>
          </section>
        )}

        {/* ── Badges (below the description; veg / non-veg stays on the photo) ── */}
        {dishBadges.length > 0 && (
          <section style={{ padding: '10px 20px 4px', display: 'flex', flexWrap: 'wrap', gap: '6px' }} data-purpose="dish-badges">
            {dishBadges.map((b) => (
              <span
                key={b.key}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  background: b.bg,
                  border: `1px solid ${b.border}`,
                  color: b.fg,
                  fontSize: '11px',
                  fontWeight: 600
                }}
              >
                {b.label}
              </span>
            ))}
          </section>
        )}

        {/* ── Interactive Portion Chips ── */}
        {hasVariants && (
          <section style={{ padding: '8px 20px' }}>
            <div style={{
              background: 'var(--bg-card)',
              borderRadius: '14px',
              padding: '14px',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-xs)'
            }}>
              <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text, #1E140E)', marginBottom: '10px' }}>
                Select Portion Size:
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {portionVariants.map((variant, idx) => {
                  const isSelected = selectedPortionIndex === idx;
                  return (
                    <button
                      key={variant.name + idx}
                      type="button"
                      onClick={() => setSelectedPortionIndex(idx)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '10px',
                        border: isSelected ? '1px solid var(--gold-dark, #9F7534)' : '1px solid var(--border)',
                        background: isSelected ? '#1E140E' : 'var(--bg, #FBF8F3)',
                        color: isSelected ? '#FAF6EE' : 'var(--text, #1E140E)',
                        fontWeight: 600,
                        fontSize: '12px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        boxShadow: isSelected ? '0 2px 6px rgba(30, 20, 14, 0.15)' : 'none',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <span>{variant.name}</span>
                      <span style={{ color: isSelected ? 'var(--gold-light, #E9D6B5)' : 'var(--text-muted)', fontSize: '11px', fontWeight: 600 }}>
                        {formatCurrency(variant.price, hotelCurrency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ── Dietary & Allergen Advisory Section ── */}
        <section style={{ padding: '8px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }} data-purpose="dietary-and-allergen-section">
          {dish.allergens && (
            <div style={{
              background: '#FFFDF7',
              borderRadius: '14px',
              padding: '12px 14px',
              border: '1px solid #ECCF9C',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              boxShadow: 'var(--shadow-xs)'
            }}>
              <div style={{ width: '26px', height: '26px', borderRadius: '50%', background: '#FAF0D8', color: '#9E5B20', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '1px' }}>
                <AlertTriangle size={14} />
              </div>
              <div>
                <h3 style={{ margin: '0 0 2px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#7B4614' }}>
                  Allergen Advisory
                </h3>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary, #4A3B32)', lineHeight: 1.45 }}>
                  {dish.allergens}
                </p>
              </div>
            </div>
          )}

        </section>

        {/* ── FIXED BOTTOM ACTION BAR ── */}
        <div style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 40,
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none'
        }} data-purpose="bottom-action-container">
          <div style={{
            width: '100%',
            maxWidth: '720px',
            padding: '14px 20px',
            background: 'linear-gradient(to top, #FAF6EE 0%, rgba(250, 246, 238, 0.95) 80%, transparent 100%)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            pointerEvents: 'auto'
          }}>
            {hasModel ? (
              <Link
                to={arLink}
                style={{
                  width: '100%',
                  padding: '13px 20px',
                  borderRadius: '14px',
                  background: 'var(--primary, #1E140E)',
                  color: '#FFF7E6',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  border: '1px solid rgba(197, 154, 88, 0.35)',
                  boxShadow: 'var(--shadow-float)',
                  fontSize: '14px',
                  fontWeight: 600,
                  letterSpacing: '0.02em',
                  fontFamily: 'var(--font-serif)'
                }}
              >
                <span style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '6px',
                  background: 'rgba(250, 246, 238, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--gold, #C59A58)'
                }}>
                  <Box size={15} />
                </span>
                <span>View in 3D AR</span>
                <span style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: 'rgba(194, 120, 53, 0.25)',
                  color: 'var(--gold-light, #E9D6B5)',
                  border: '1px solid rgba(194, 120, 53, 0.35)'
                }}>
                  Live AR
                </span>
              </Link>
            ) : hasVariants ? (
              <div style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                padding: '12px 14px',
                color: 'var(--text-muted, #6E5D53)',
                fontSize: '12px',
                textAlign: 'center'
              }}>
                <span>3D AR model is not available for <strong>{selectedVariant?.name}</strong> portion.</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Guest Issue Report Modal */}
      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        hotelId={dish?.hotel_id || activeHotel}
        dishId={dish?.id}
        dishName={dish?.name}
      />
    </div>
  );
}

