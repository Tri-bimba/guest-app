import { useEffect, useRef, useState } from 'react';
import '@google/model-viewer';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Camera, CameraOff, Rotate3d, Smartphone, TriangleAlert } from 'lucide-react';
import { PageSkeleton } from '../components/parts';
import { inPreviewFrame, useMenuDesign, useMenuTheme } from '../lib/menuDesign';
import { fetchGuestMenu } from '../lib/supabaseClient';
import { logArView } from '../lib/analytics';
import useDocumentTitle from '../lib/useDocumentTitle';
import { goBackOr } from '../lib/goBack';

// Quick Look, the iPhone/iPad AR viewer (iPads report themselves as Macs).
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * ARView
 *
 * Flow:
 *   1. Fetch dish metadata.
 *   2. User clicks "View 3D" → pre-download the GLB with real-time progress %;
 *      the loader shows the percentage and a bar.
 *   3. Once the model has fully downloaded, swap the loader for <model-viewer>,
 *      which reads it from the browser cache. It gets the real URL, not a blob:
 *      Android's Scene Viewer is a separate app and cannot open blob: URLs.
 *   4. Models are authored in real-world dimensions, so no runtime scaling.
 *   5. Edge-case fallback: if <model-viewer> reports AR is unsupported on this
 *      device, request camera permission and render the model on top of the
 *      live camera feed as an in-browser "live preview".
 *
 * Navigation: menu → dish details → loading screen → AR. Going back reverses
 * it: closing the AR camera (native viewer or WebXR) returns straight to the
 * dish details page — the loading screen is never shown again on the way back.
 */
export default function ARView() {
  const { hotelId: routeHotelId, menuId, tableId, dishId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const activeHotelParam = routeHotelId || searchParams.get('hotel');
  const explicitMenuId = menuId || searchParams.get('menu_id');
  const activeTableId = tableId || '1';

  const [dish, setDish] = useState(null);
  const [savedTheme, setThemeConfig] = useState(undefined);
  const themeConfig = useMenuTheme(savedTheme);
  useMenuDesign(themeConfig);
  useDocumentTitle(dish?.name ? `AR View: ${dish.name}` : 'AR View');
  const [hotelId, setHotelId] = useState(null);
  const [currentMenuId, setCurrentMenuId] = useState(explicitMenuId || '');

  // Model loading state machine: 'idle' → 'downloading' → 'ready' | 'error'
  const [loadState, setLoadState] = useState('idle');
  const [progress, setProgress] = useState(0);

  // Fallback camera-passthrough preview (used when native AR isn't supported)
  const [livePreview, setLivePreview] = useState(false);
  const [arUnsupported, setArUnsupported] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const mvRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const arLoggedRef = useRef(false);
  const arLogInfoRef = useRef({ hotelId: null, dishId: null });
  const abortRef = useRef(null);
  const arAutoAttemptedRef = useRef(false);
  // True while the native AR viewer (Scene Viewer / Quick Look) or a WebXR
  // session is open; when the guest closes it we return to the dish page.
  const arSessionOpenRef = useRef(false);
  const goBackRef = useRef(() => {});

  // ── Load dish ───────────────────────────────────────────────────────────
  useEffect(() => {
    let isMounted = true;
    fetchGuestMenu(tableId || '1', activeHotelParam, explicitMenuId).then((data) => {
      if (!isMounted) return;
      if (data?.hotelId) { setHotelId(data.hotelId); setThemeConfig(data.theme_config); }
      if (data?.menuId) setCurrentMenuId(data.menuId);
      const dishesList = Array.isArray(data?.dishes) ? data.dishes : [];
      const foundDish = dishesList.find((d) => String(d.id) === String(dishId)) || (!dishId ? dishesList[0] : null);
      setDish(foundDish || { id: dishId, name: 'Dish', model_glb_url: null });
    }).catch((err) => {
      if (!isMounted) return;
      console.warn('[ARView] fetchGuestMenu error:', err);
      setDish({ id: dishId, name: 'Dish', model_glb_url: null });
    });
    return () => { isMounted = false; };
  }, [dishId, tableId, activeHotelParam, explicitMenuId]);

  // ── Portion variants ────────────────────────────────────────────────────
  const rawVariants = typeof dish?.portion_variants === 'string'
    ? (() => { try { return JSON.parse(dish.portion_variants); } catch (_) { return []; } })()
    : dish?.portion_variants;
  const portionVariants = Array.isArray(rawVariants) ? rawVariants.filter((v) => v && v.name) : [];
  const hasVariants = portionVariants.length > 0;

  const initialPortionParam = searchParams.get('portion');
  const [selectedPortionIdx, setSelectedPortionIdx] = useState(0);

  useEffect(() => {
    if (hasVariants && initialPortionParam) {
      const idx = portionVariants.findIndex((v) => v.name?.toLowerCase() === initialPortionParam.toLowerCase());
      if (idx >= 0) setSelectedPortionIdx(idx);
    }
  }, [hasVariants, initialPortionParam, dish]);

  const activeVariant = hasVariants ? (portionVariants[selectedPortionIdx] || portionVariants[0]) : null;

  const rawGlb  = hasVariants ? (activeVariant?.model_glb_url  || activeVariant?.model_url) : (dish?.model_glb_url  || dish?.model_url);
  // Dishes uploaded before .glb became required. Only iPhones can open a USDZ;
  // without one, model-viewer makes it from the .glb.
  const rawUsdz = hasVariants ? activeVariant?.model_usdz_url : dish?.model_usdz_url;
  const glbUrl  = (rawGlb  && rawGlb.trim()  && rawGlb  !== 'null' && rawGlb  !== 'undefined') ? rawGlb.trim()  : '';
  const hasUsdz = Boolean(rawUsdz && rawUsdz.trim() && rawUsdz !== 'null' && rawUsdz !== 'undefined');
  const usdzUrl = isIOS() && hasUsdz ? rawUsdz.trim() : '';
  const hasModel = Boolean(glbUrl || usdzUrl);
  arLogInfoRef.current = { hotelId, dishId: dish?.id || dishId };
  const dishImage = dish?.thumbnail_url || dish?.image;

  // Reset loader when the active model source changes
  useEffect(() => {
    if (abortRef.current) { abortRef.current.abort(); abortRef.current = null; }
    setLoadState('idle');
    setProgress(0);
    setLivePreview(false);
    setArUnsupported(false);
    arLoggedRef.current = false;
    arAutoAttemptedRef.current = false;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [glbUrl, usdzUrl]);

  // Auto-start the preload as soon as the dish and a model URL are known.
  // The user already tapped "View in 3D AR" on the previous page — we skip
  // the extra confirm screen and go straight to loading.
  useEffect(() => {
    if (loadState === 'idle' && (glbUrl || usdzUrl)) {
      startLoad();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadState, glbUrl, usdzUrl]);

  // Cleanup on unmount
  useEffect(() => () => {
    if (abortRef.current) abortRef.current.abort();
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── GLB preloader with progress % ───────────────────────────────────────
  async function startLoad() {
    const sourceUrl = glbUrl || usdzUrl;
    if (!sourceUrl || loadState === 'downloading') return;

    setLoadState('downloading');
    setProgress(0);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(sourceUrl, { signal: controller.signal });
      if (!res.ok) throw new Error(`Server responded ${res.status}`);

      const total = Number(res.headers.get('content-length')) || 0;
      const reader = res.body?.getReader();

      // No streaming body (very old browsers / opaque CORS) — fall back to a
      // single blob fetch with indeterminate progress (jump to 100 on done).
      if (!reader) {
        await res.blob();
        setProgress(100);
        setLoadState('ready');
        return;
      }

      let received = 0;
      let lastPct = -1;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (total > 0) {
          const pct = Math.min(99, Math.floor((received / total) * 100));
          if (pct !== lastPct) { setProgress(pct); lastPct = pct; }
        } else {
          // Indeterminate: nudge up asymptotically so the % keeps moving
          const guessed = Math.min(95, Math.floor(received / 50000));
          if (guessed !== lastPct) { setProgress(guessed); lastPct = guessed; }
        }
      }

      setProgress(100);
      setLoadState('ready');
    } catch (err) {
      if (controller.signal.aborted) return;
      console.warn('[ARView] model preload failed:', err);
      setLoadState('error');
    } finally {
      abortRef.current = null;
    }
  }

  // ── model-viewer lifecycle & AR support detection ──────────────────────
  useEffect(() => {
    if (loadState !== 'ready' || livePreview) return;
    const mv = mvRef.current;
    if (!mv) return;

    // An "AR view" is counted only once the model is actually live on the
    // camera — NOT when it merely finishes downloading (a broken camera or a
    // cancelled AR session must not inflate AR analytics).
    let handoffTimer = null;
    function armNativeHandoffDetection() {
      // Scene Viewer (Android) and Quick Look (iOS) open outside the page and
      // emit no in-page event. If the page is hidden / blurred right after we
      // asked for AR, the native camera viewer opened.
      clearTimeout(handoffTimer);
      // Android Scene Viewer is a separate app → the page becomes hidden.
      // iOS Quick Look is an overlay → the window only blurs. A camera
      // permission prompt can also blur the window, so blur is trusted on
      // iOS only (WebXR sessions are counted via 'session-started' instead).
      const onHidden = () => { if (document.visibilityState === 'hidden') markArOpened(); };
      const onBlur = () => markArOpened();
      document.addEventListener('visibilitychange', onHidden);
      if (isIOS()) window.addEventListener('blur', onBlur, { once: true });
      handoffTimer = setTimeout(() => {
        document.removeEventListener('visibilitychange', onHidden);
        window.removeEventListener('blur', onBlur);
      }, 4000);
    }
    function markArOpened() {
      arSessionOpenRef.current = true;
      if (!arLoggedRef.current && hotelId) {
        arLoggedRef.current = true;
        logArView(hotelId, dish?.id || dishId);
      }
    }
    mv.__armArHandoff = armNativeHandoffDetection;

    function onLoad() {
      // In the admin's Menu design preview the owner only looks: no camera, no AR hand-off.
      if (inPreviewFrame()) return;
      // Probe whether the device can activate any AR mode. If not, flip to the
      // in-browser camera-passthrough fallback automatically.
      try {
        if (mv.canActivateAR === false) {
          setArUnsupported(true);
          return;
        }
      } catch (_) {}

      // Try to open native AR immediately — no in-page 3D preview screen.
      // iOS Safari requires a user gesture, so this often throws there and
      // we fall back to the single "Launch AR" tap button.
      if (!arAutoAttemptedRef.current && typeof mv.activateAR === 'function') {
        arAutoAttemptedRef.current = true;
        armNativeHandoffDetection();
        Promise.resolve().then(() => mv.activateAR()).catch(() => {
          // User-gesture requirement; the Launch AR button handles it.
        });
      }
    }

    function onArStatus(e) {
      const status = e?.detail?.status;
      if (status === 'session-started' || status === 'object-placed') {
        markArOpened(); // WebXR camera session is live
      } else if (status === 'not-presenting' && arSessionOpenRef.current) {
        // Guest closed the WebXR camera → back to the dish details page
        arSessionOpenRef.current = false;
        goBackRef.current();
      } else if (status === 'failed') {
        setArUnsupported(true);
      }
    }

    if (mv.loaded) onLoad();
    else mv.addEventListener('load', onLoad);
    mv.addEventListener('ar-status', onArStatus);
    return () => {
      mv.removeEventListener('load', onLoad);
      mv.removeEventListener('ar-status', onArStatus);
      clearTimeout(handoffTimer);
      delete mv.__armArHandoff;
    };
  }, [loadState, livePreview, hotelId, dish, dishId]);

  // ── Returning from the native AR viewer ─────────────────────────────────
  // Scene Viewer (Android) hides the page; Quick Look (iOS) blurs it. When the
  // page is visible / focused again the guest has closed AR, so reverse the
  // flow to the dish page instead of leaving them on the loading screen.
  useEffect(() => {
    function onReturn() {
      if (!arSessionOpenRef.current || document.visibilityState !== 'visible') return;
      arSessionOpenRef.current = false;
      goBackRef.current();
    }
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('focus', onReturn);
    window.addEventListener('pageshow', onReturn);
    return () => {
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('focus', onReturn);
      window.removeEventListener('pageshow', onReturn);
    };
  }, []);

  // ── Camera-passthrough fallback stream management ───────────────────────
  useEffect(() => {
    if (!livePreview) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }
    let active = true;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('playsinline', 'true');
          await videoRef.current.play().catch(() => {});
        }
        // Camera feed is live with the model overlaid → counts as an AR view.
        if (active && !arLoggedRef.current && arLogInfoRef.current.hotelId) {
          arLoggedRef.current = true;
          logArView(arLogInfoRef.current.hotelId, arLogInfoRef.current.dishId);
        }
      } catch (err) {
        console.warn('[ARView] camera permission denied / unavailable:', err);
        setCameraError(err?.name === 'NotAllowedError'
          ? 'To see the dish on your table, allow the camera in your browser settings. Then try again.'
          : 'The camera did not open on this phone. You can still look at the photos.');
        if (active) setLivePreview(false);
      }
    })();
    return () => { active = false; };
  }, [livePreview]);

  function handleManualLaunch() {
    const mv = mvRef.current;
    if (mv && typeof mv.activateAR === 'function') {
      if (typeof mv.__armArHandoff === 'function') mv.__armArHandoff();
      mv.activateAR().catch((err) => {
        console.warn('[ARView] activateAR failed:', err);
        setArUnsupported(true);
      });
    }
  }

  // ── Nav URLs ────────────────────────────────────────────────────────────
  const effMenuId = menuId || currentMenuId;
  const backQuery = new URLSearchParams();
  backQuery.set('tableId', activeTableId);
  const hotelParam = searchParams.get('hotel');
  if (!routeHotelId && hotelParam) backQuery.set('hotel', hotelParam);
  if (!effMenuId && explicitMenuId) backQuery.set('menu_id', explicitMenuId);

  let backPath;
  if (routeHotelId && effMenuId)       backPath = `/hotel/${encodeURIComponent(routeHotelId)}/menu/${encodeURIComponent(effMenuId)}/dish/${dish?.id || dishId}`;
  else if (routeHotelId)               backPath = `/hotel/${encodeURIComponent(routeHotelId)}/dish/${dish?.id || dishId}`;
  else if (effMenuId)                  backPath = `/menu/${encodeURIComponent(effMenuId)}/dish/${dish?.id || dishId}`;
  else                                 backPath = `/dish/${dish?.id || dishId}`;
  const backUrl = `${backPath}?${backQuery.toString()}`;

  let menuPath;
  if (routeHotelId && effMenuId)       menuPath = `/hotel/${encodeURIComponent(routeHotelId)}/menu/${encodeURIComponent(effMenuId)}/table/${activeTableId}`;
  else if (routeHotelId)               menuPath = `/hotel/${encodeURIComponent(routeHotelId)}/menu/${activeTableId}`;
  else if (effMenuId)                  menuPath = `/menu/${encodeURIComponent(effMenuId)}/table/${activeTableId}`;
  else                                 menuPath = `/menu/${activeTableId}`;
  const menuUrl = `${menuPath}?${backQuery.toString()}`;
  const goBackToDish = (e) => goBackOr(navigate, backUrl, e);
  goBackRef.current = () => goBackOr(navigate, backUrl);

  if (!dish) return <PageSkeleton />;

  const top = <header><Link className="gbk" to={backUrl} onClick={goBackToDish}><ArrowLeft />Back</Link></header>;
  const screen = (body) => <div className="gs"><div className="g3">{top}<main className="g3c">{body}</main></div></div>;
  const photo = /^(https?:|data:|blob:|\/)/.test(dishImage || '') ? <img className="g3round" src={dishImage} alt="" /> : null;

  // ── No model uploaded ───────────────────────────────────────────────────
  if (!hasModel) {
    return screen(
      <>
        {photo || (hasUsdz ? <Smartphone /> : <Rotate3d />)}
        <h2>{hasUsdz ? 'This 3D view works on iPhone only' : 'No 3D view yet'}</h2>
        <p>
          {hasUsdz
            ? 'You can still look at the photos of this dish.'
            : hasVariants
            ? `There is no 3D view for the ${activeVariant?.name} size of ${dish.name}.`
            : `${dish.name} does not have a 3D view.`}
        </p>
        <Link to={backUrl} onClick={goBackToDish} className="gbtn">Look at the photos</Link>
        <Link to={menuUrl} replace className="gbtn o">Back to menu</Link>
      </>
    );
  }

  // ── Loading: the effect above starts the download by itself ─────────────
  if (loadState === 'idle' || loadState === 'downloading') {
    return screen(
      <>
        <div className="gpc">{progress}%</div>
        <div className="gbar"><i style={{ width: `${progress}%` }} /></div>
        <p role="status">Loading the 3D view</p>
      </>
    );
  }

  if (loadState === 'error') {
    return screen(
      <>
        <TriangleAlert />
        <h2>The 3D view did not load</h2>
        <p>Check your internet and try again.</p>
        <button type="button" onClick={startLoad} className="gbtn">Try again</button>
      </>
    );
  }

  // ── Ready: skip any in-page 3D viewer. model-viewer is mounted invisibly
  //          so AR can activate on it; UI shows only the camera stream (for
  //          the fallback case) and a single tap-to-launch button if the
  //          auto-attempt was blocked by the browser's gesture requirement.
  const openCamera = () => { setCameraError(''); setLivePreview(true); };
  return (
    <div className="gs">
      {/* Live camera fallback stream */}
      {livePreview && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0 }}
        />
      )}

      <div className={`g3 ${livePreview ? 'live' : ''}`}>
        {/* model-viewer: invisible when not in livePreview — it exists only so
            activateAR() has a mounted element to call on. In the camera
            fallback it renders on top of the video feed with transparent bg. */}
        <model-viewer
          ref={mvRef}
          key={`${dish.id}-${activeVariant?.id || activeVariant?.name || 'base'}`}
          src={glbUrl || undefined}
          ios-src={usdzUrl || undefined}
          alt={dish.name}
          loading="eager"
          reveal="auto"
          camera-controls={livePreview ? '' : undefined}
          touch-action="pan-y"
          ar
          ar-modes="webxr scene-viewer quick-look"
          ar-placement="floor"
          xr-environment
          shadow-intensity="1.2"
          environment-image="neutral"
          tone-mapping="commerce"
          style={{
            position: 'fixed', inset: 0, width: '100%', height: '100%',
            display: 'block',
            background: 'transparent',
            opacity: livePreview ? 1 : 0,
            pointerEvents: livePreview ? 'auto' : 'none',
            zIndex: 1,
          }}
        >
          <div slot="ar-button" style={{ display: 'none' }} />
          <div slot="poster" style={{ display: 'none' }} />
        </model-viewer>

        {top}

        {livePreview ? (
          <button
            type="button"
            className="gbtn"
            onClick={() => setLivePreview(false)}
            style={{ position: 'fixed', zIndex: 3, left: '50%', translate: '-50%', bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}
          >
            Close the camera
          </button>
        ) : (
          <main className="g3c">
            {cameraError ? (
              <>
                <CameraOff />
                <h2>The camera did not open</h2>
                <p role="alert">{cameraError}</p>
                <button type="button" className="gbtn" onClick={openCamera}>Try again</button>
                <Link to={backUrl} onClick={goBackToDish} className="gbtn o">Look at the photos</Link>
              </>
            ) : arUnsupported ? (
              <>
                <Smartphone />
                <h2>Your phone cannot place dishes on the table</h2>
                <p>You can still see this dish over your camera picture.</p>
                <button type="button" className="gbtn" onClick={openCamera}><Camera />Use the camera</button>
              </>
            ) : (
              <>
                {photo}
                <h2>{dish.name} is ready</h2>
                <p>Point your camera at the table. You will see the dish at its real size.</p>
                <button type="button" className="gbtn" onClick={handleManualLaunch}><Smartphone />Open the camera</button>
              </>
            )}
          </main>
        )}
      </div>
    </div>
  );
}
