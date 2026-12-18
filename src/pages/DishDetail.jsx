import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChefHat, Flag, Flame, Leaf, Rotate3d, Share2, Star, TriangleAlert, Utensils, CircleAlert, WifiOff } from 'lucide-react';
import { fetchGuestMenu, peekGuestMenu } from '../lib/supabaseClient';
import { formatCurrency } from '../lib/formatters';
import ReportModal from '../components/ReportModal';
import MediaGallery from '../components/MediaGallery';
import { Message, OfflineNote, PageSkeleton, VegMark, allergenText } from '../components/parts';
import { useMenuDesign, useMenuTheme } from '../lib/menuDesign';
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
  const [savedTheme, setThemeConfig] = useState(() => peekGuestMenu(tableId, activeHotel, explicitMenuId, false)?.theme_config);
  const themeConfig = useMenuTheme(savedTheme);
  useMenuDesign(themeConfig);
  const [loadFailed, setLoadFailed] = useState(''); // '' | 'gone' | 'network'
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
          setLoadFailed(found ? '' : 'gone');
          if (data.hotelId) setThemeConfig(data.theme_config);
          // Analytics: guest opened this dish's details ("dish view")
          const viewHotelId = found?.hotel_id || data.hotelId;
          if (found && viewHotelId) logDishView(viewHotelId, found.id);
          if (data.currency) setHotelCurrency(data.currency);
          if (data.menuId) setCurrentMenuId(data.menuId);
        }
      } catch (_) {
        if (isMounted) setLoadFailed('network');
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

  if (!dish) {
    if (!loadFailed) return <PageSkeleton />;
    if (loadFailed === 'network') {
      return (
        <Message icon={isOnline ? CircleAlert : WifiOff} title="The dish did not load" text={isOnline ? "Something went wrong on our side. Try again, or ask the staff." : "Check your internet and try again."}>
          <button type="button" className="gbtn" onClick={() => window.location.reload()}>Try again</button>
        </Message>
      );
    }
    return (
      <Message icon={Utensils} title="This dish is no longer on the menu">
        <Link className="gbtn" to={backLink}>Back to menu</Link>
      </Message>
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
  const contains = allergenText(dish.allergens);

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
    <div className="gs">
      {!isOnline && <OfflineNote />}
      <header className="gnav">
        <Link className="gbk" to={backLink} onClick={(e) => goBackOr(navigate, backLink, e)}><ArrowLeft />Back to menu</Link>
        <div>
          <button type="button" className="gx1" onClick={handleShare} aria-label="Share this dish"><Share2 /></button>
          <button type="button" className="gx1" onClick={() => setIsReportOpen(true)} aria-label="Tell us something is wrong"><Flag /></button>
        </div>
      </header>

      <main className="gdp">
        <div className="ggw">
          <MediaGallery
            media={mediaList}
            alt={dish.name}
            overlay={<span className="gb gvm"><VegMark veg={dish.veg} />{dish.veg ? 'Veg' : 'Non-veg'}</span>}
            placeholder={<span className="gno fill"><Utensils /><small>Photo coming soon</small></span>}
          />
        </div>

        <div className="gin">
          <div className="gti">
            <div>
              <h1>{dish.name}</h1>
              {dish.category && <p>{dish.category}</p>}
            </div>
            <div className="gbp"><b>{formatCurrency(currentPrice, hotelCurrency)}</b>{themeConfig?.taxesIncluded !== false && <small>Taxes included</small>}</div>
          </div>

          {dish.description && dish.description !== 'Freshly added dish.' && dish.description.trim() !== '' && <p>{dish.description}</p>}

          {(isBestseller || isSpecial || dish.is_jain || Number(dish.spice_level) > 0) && (
            <div className="gtg">
              {isBestseller && <span className="gb"><Star />Bestseller</span>}
              {isSpecial && <span className="gb"><ChefHat />Chef's special</span>}
              {dish.is_jain && <span className="gb"><Leaf />Jain option</span>}
              {Number(dish.spice_level) > 0 && <span className="gb"><Flame />{['Mild', 'Medium', 'Hot'][spiceLevel - 1]}</span>}
            </div>
          )}

          {hasVariants && (
            <div className="gsz">
              <h3>Choose a size</h3>
              <div>
                {portionVariants.map((variant, idx) => (
                  <button key={variant.name + idx} type="button" aria-pressed={selectedPortionIndex === idx} onClick={() => setSelectedPortionIndex(idx)}>
                    <span>{variant.name}</span>
                    <small>{formatCurrency(variant.price, hotelCurrency)}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          {contains && (
            <div className="gaw">
              <TriangleAlert />
              <div><h3>Allergy details</h3><p>{contains}. Tell the staff if you have an allergy.</p></div>
            </div>
          )}

          {(hasModel || hasVariants) && (
            <div className="gact">
              {hasModel
                ? <Link className="gbtn" to={arLink}><Rotate3d />See it on your table</Link>
                : <p>There is no 3D view for the {selectedVariant?.name} size.</p>}
            </div>
          )}
        </div>
      </main>

      {shareFeedback && <div className="gtoast" role="status">Link copied</div>}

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
