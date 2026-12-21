import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, ChefHat, Clock, EyeOff, Flame, ImageOff, Info, Leaf, QrCode, Rotate3d, Search, Star, Utensils, CircleAlert, WifiOff, X } from 'lucide-react';
import { DEMO_DISHES } from '../lib/mockData';
import { fetchGuestMenu, peekGuestMenu } from '../lib/supabaseClient';
import { formatCurrency } from '../lib/formatters';
import { logSiteVisit } from '../lib/analytics';
import LazyImage from '../components/LazyImage';
import { Contact, Message, OfflineNote, PageSkeleton, Sheet, VegMark, allergenText } from '../components/parts';
import { inPreviewFrame, useMenuDesign, useMenuTheme } from '../lib/menuDesign';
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

// One spice button cycles through these on each tap, then back to all dishes.
const SPICE_CYCLE = [
  { id: 'all', label: 'Spice' },
  { id: 1, label: 'Mild' },
  { id: 2, label: 'Medium' },
  { id: 3, label: 'Hot' },
];

const LOAD_FAILED = 'Unable to load menu. Please check your network connection.';
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Long restaurant names get smaller letters instead of broken words. */
const fitTitle = (name) => Math.max(0.56, Math.min(1, 11 / Math.max(...name.split(/\s+/).map((w) => w.length)), Math.sqrt(26 / name.length))).toFixed(2);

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
  const [savedTheme, setThemeConfig] = useState(() => cachedMenu?.theme_config || null);
  const themeConfig = useMenuTheme(savedTheme);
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

  const listRef = useRef(null);

  useMenuDesign(loading || !hotelStatus || hotelStatus === 'unknown' ? undefined : themeConfig);
  useDocumentTitle(hotelName ? `${hotelName} Menu` : 'Hotel Menu');

  // Template defaults are neutral placeholders — every hotel's own name and
  // description replace them. Nothing is specific to any one hotel.
  const headerData = themeConfig?.headerData || {};
  const headerTitle = headerData.title || hotelName || 'Our menu';
  const headerSubtitle = headerData.subtitle || themeConfig?.description || themeConfig?.tagline || (isAdminPreview ? 'Your restaurant description shows here. Add it in your app.' : '');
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
          setLoadError(LOAD_FAILED);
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
    return <PageSkeleton />;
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

  if (loadError && !(isAdminPreview && (dishes.length > 0 || hotelStatus === 'verified'))) {
    if (loadError === LOAD_FAILED) {
      return (
        <Message icon={isOnline ? CircleAlert : WifiOff} title="The menu did not load" text={isOnline ? "Something went wrong on our side. Try again, or ask the staff." : "Check your internet and try again."}>
          <button type="button" className="gbtn" onClick={() => window.dispatchEvent(new Event('hotel-menu-data-updated'))}>Try again</button>
        </Message>
      );
    }
    if (hotelStatus === 'suspended') {
      return <Message icon={EyeOff} title="This menu is closed for now" text="Please ask the staff to help you."><Contact contact={hotelContact} /></Message>;
    }
    if (hotelStatus === 'pending') {
      return <Message icon={Clock} title="This menu opens soon" text="The restaurant is still getting its menu ready. This page opens by itself when it is done."><Contact contact={hotelContact} /></Message>;
    }
    if (loadError.startsWith('No hotel specified')) {
      return <Message icon={QrCode} title="Scan the code on your table" text="This page opens from the QR code at your restaurant." />;
    }
    return <Message icon={Search} title="We could not find this menu" text="Scan the code on your table again, or ask the staff." />;
  }

  if (!visibleDishes.length) {
    return <Message icon={Utensils} title="This menu has no dishes yet" text="The restaurant is still adding them. Please ask the staff for now."><Contact contact={hotelContact} /></Message>;
  }

  function chooseCategory(cat) {
    setActiveCategory(cat);
    setIsCategoryDrawerOpen(false);
    // The list gets shorter: bring its start back into view.
    if (listRef.current?.getBoundingClientRect().top < 0) listRef.current.scrollIntoView?.();
  }
  const categories = allDistinctCategories.map((name) => {
    const inCat = visibleDishes.filter((d) => dishMatchesCategory(d, name));
    // Round picture beside the category: only the Organic Green design shows it.
    return { name, count: inCat.length, photo: name === 'All' ? '' : (inCat.find((d) => isImageUrl(d.image))?.image || '') };
  });

  // Every dish appears once, under the first category it belongs to.
  const sections = new Map();
  filteredDishes.forEach((dish) => {
    const name = allDistinctCategories.slice(1).find((cat) => dishMatchesCategory(dish, cat)) || 'More dishes';
    sections.set(name, [...(sections.get(name) || []), dish]);
  });
  const orderedSections = [...allDistinctCategories.slice(1), 'More dishes'].filter((name, i, all) => sections.has(name) && all.indexOf(name) === i);

  function dishPath(dish) {
    const activeHotel = hotelId || searchParams.get('hotel');
    const effMenuId = menuId || currentMenuId;
    const dishQuery = new URLSearchParams();
    if (tableId) dishQuery.set('tableId', tableId);
    if (!hotelId && activeHotel) dishQuery.set('hotel', activeHotel);
    if (!menuId && effMenuId) dishQuery.set('menu_id', effMenuId);
    const base = (hotelId ? `/hotel/${encodeURIComponent(hotelId)}` : '') + (effMenuId ? `/menu/${encodeURIComponent(effMenuId)}` : '');
    return `${base}/dish/${dish.id || 'dish-1'}${dishQuery.toString() ? `?${dishQuery}` : ''}`;
  }

  const spiceIndex = Math.max(0, SPICE_CYCLE.findIndex((o) => o.id === spiceFilter));
  const spice = SPICE_CYCLE[spiceIndex];
  const nextSpice = SPICE_CYCLE[(spiceIndex + 1) % SPICE_CYCLE.length];
  const narrowed = Boolean(query || filtersActive || viewMode === 'ar');
  const clearAll = () => { resetFilters(); setViewMode('all'); };

  return (
    <>
      {!isOnline && <OfflineNote />}
      {isAdminPreview && !inPreviewFrame() && (
        <p className="goff">
          <Info />
          <span>
            <b>Preview.</b>{' '}
            {hotelStatus === 'verified'
              ? 'Your menu is open to guests. Only you see this bar.'
              : 'Guests see “This menu opens soon” until Tribimba approves your restaurant.'}
          </span>
        </p>
      )}
      <div className="gs home">
        <header className={`gh ${headerBgStyle ? 'gpic' : ''}`} style={headerBgStyle ? { background: headerBgStyle } : undefined}>
          <div className="ghi">
            {themeConfig?.logoUrl && <img className="glogo" src={themeConfig.logoUrl} alt="" />}
            {hotelLocation.branch && <span className="gbr">{hotelLocation.branch}</span>}
            <h1 style={{ '--k': fitTitle(headerTitle) }}>{headerTitle}</h1>
            {headerSubtitle && <p>{headerSubtitle}</p>}
            <Contact contact={hotelContact} />
          </div>
        </header>

        <div className="gbody">
          <section className="gw gtools" aria-label="Search and filters">
            <label className="gsr">
              <Search />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (e.target.value.trim() && activeCategory !== 'All') {
                    setActiveCategory('All');
                  }
                }}
                aria-label="Search the menu"
                placeholder="Search dishes or ingredients"
              />
              {searchQuery && <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search"><X /></button>}
            </label>

            <div className="gseg" role="group" aria-label="Show">
              <button type="button" aria-pressed={viewMode === 'all'} onClick={() => setViewMode('all')}><BookOpen />All dishes <small>{visibleDishes.length}</small></button>
              <button type="button" aria-pressed={viewMode === 'ar'} onClick={() => setViewMode('ar')}><Rotate3d />In 3D <small>{arDishCount}</small></button>
            </div>

            <div className="gfil" role="group" aria-label="Filters">
              {[['veg', 'Veg'], ['nonveg', 'Non-veg']].map(([id, label]) => (
                <button key={id} type="button" aria-pressed={dietFilter === id} onClick={() => setDietFilter(dietFilter === id ? 'all' : id)}>
                  <VegMark veg={id === 'veg'} />{label}
                </button>
              ))}
              <button type="button" aria-pressed={jainOnly} onClick={() => setJainOnly((v) => !v)}><Leaf />Jain</button>
              <button
                type="button"
                aria-pressed={spice.id !== 'all'}
                aria-label={spice.id === 'all' ? 'Filter by spice level' : `Spice filter: ${spice.label}. Tap for ${nextSpice.id === 'all' ? 'all spice levels' : nextSpice.label}`}
                title="Tap again for the next level"
                onClick={() => setSpiceFilter(nextSpice.id)}
              >
                <Flame />{spice.label}
              </button>
            </div>

            {showDemoDishes && (
              <p className="gnote" style={{ gridColumn: '1/-1', margin: 0 }}>
                <Info /><span><b>Sample dishes.</b> Only you see these, so you can judge the design. Guests see your own dishes once you add them.</span>
              </p>
            )}
          </section>

          <div className="gcw">
            <nav className="gw gcat" aria-label="Categories">
              {categories.map(({ name, count, photo }) => (
                <button key={name} type="button" aria-pressed={activeCategory === name} onClick={() => chooseCategory(name)}><span className="gci" aria-hidden="true">{photo ? <img src={photo} alt="" loading="lazy" /> : <Utensils />}</span>{name} <small>{count}</small></button>
              ))}
            </nav>
          </div>

          <main className="gw gl" ref={listRef}>
            <div className="gres" aria-live="polite" hidden={!narrowed}>
              {narrowed && (
                <>
                  <span>
                    {plural(filteredDishes.length, 'dish', 'dishes')}
                    {viewMode === 'ar' ? ' you can see in 3D' : ''}
                    {query ? ` for “${searchQuery.trim()}”` : ''}
                  </span>
                  <button type="button" onClick={clearAll}>Clear all</button>
                </>
              )}
            </div>

            {filteredDishes.length === 0 ? (
              <div className="gz">
                <Utensils />
                <h2>No dishes match</h2>
                <p>Try another word, or clear the filters to see the whole menu.</p>
                <button type="button" className="gbtn" onClick={clearAll}>Show the whole menu</button>
              </div>
            ) : orderedSections.map((name) => (
              <section className="gsec" key={name}>
                <h2>{name}<small>{plural(sections.get(name).length, 'dish', 'dishes')}</small></h2>
                <div className="gg">
                  {sections.get(name).map((dish) => <DishCard key={dish.id || dish.name} dish={dish} to={dishPath(dish)} currency={hotelCurrency} />)}
                </div>
              </section>
            ))}
          </main>

          <footer className="gf"><Link to="/privacy-policy">Privacy Policy</Link> · <a href="https://tribimba.in/" target="_blank" rel="noopener">Menu by Tribimba</a></footer>
        </div>
      </div>

      <button type="button" className="gfab" aria-label="Open the categories" onClick={() => setIsCategoryDrawerOpen(true)}><BookOpen />Categories</button>

      {isCategoryDrawerOpen && (
        <Sheet title="Categories" onClose={() => setIsCategoryDrawerOpen(false)} id="categories-drawer">
          <div className="gjl">
            {categories.map(({ name, count }) => (
              <button key={name} type="button" aria-pressed={activeCategory === name} onClick={() => chooseCategory(name)}>
                {name === 'All' ? 'Whole menu' : name}<small>{plural(count, 'dish', 'dishes')}</small>
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}

const NoPhoto = ({ failed = false }) => (
  <span className="gno">{failed ? <ImageOff /> : <Utensils />}<small>{failed ? 'Photo did not load' : 'Photo coming soon'}</small></span>
);

function DishCard({ dish, to, currency }) {
  let variants = dish.portion_variants;
  if (typeof variants === 'string') {
    try { variants = JSON.parse(variants); } catch (_) { variants = []; }
  }
  const prices = (Array.isArray(variants) ? variants : [])
    .filter((v) => v && v.name)
    .map((v) => Number(v.price))
    .filter((p) => !isNaN(p) && p >= 0);
  const contains = allergenText(dish.allergens);
  const price = prices.length ? formatCurrency(Math.min(...prices), currency) : formatCurrency(dish.price, currency);
  const best = dish.is_bestseller || dish.bestseller;
  const special = dish.is_special || dish.special;

  return (
    <Link
      className={`gd${(dish.name || '').length > 34 ? ' ln' : ''}${String(price).length > 6 ? ' lp' : ''}`}
      to={dish.is_demo ? '#' : to}
      onClick={(e) => { if (dish.is_demo) e.preventDefault(); }}
      style={dish.is_demo ? { cursor: 'default' } : undefined}
    >
      <span className="gp">
        {isImageUrl(dish.image) ? <LazyImage src={dish.image} alt="" fallback={<NoPhoto failed />} /> : <NoPhoto />}
        <span className="gbs">
          {(dish.is_bestseller || dish.bestseller) && <span className="gb"><Star />Bestseller</span>}
          {(dish.is_special || dish.special) && <span className="gb"><ChefHat />Chef's special</span>}
        </span>
        {dishHasModel(dish) && <span className="gb g3d"><Rotate3d />3D</span>}
      </span>
      <span className="gx">
        <span className="gn"><VegMark veg={dish.veg} label /><span>{dish.name}</span></span>
        {(best || special) && <span className="gtx" aria-hidden="true">{best ? 'Bestseller' : "Chef's special"}</span>}
        {dish.description && dish.description !== 'Freshly added dish.' && <span className="gds">{dish.description}</span>}
        {contains && <span className="gal2">{contains}</span>}
      </span>
      <span className="gpr">
        {prices.length ? <><small>From</small> {price}</> : price}
      </span>
      <span className="gcta">See dish<ArrowRight /></span>
    </Link>
  );
}
