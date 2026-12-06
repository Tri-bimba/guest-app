import { useEffect, useRef, useState } from 'react';
import '@google/model-viewer';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { fetchGuestMenu } from '../lib/supabaseClient';
import { logArView } from '../lib/analytics';
import useDocumentTitle from '../lib/useDocumentTitle';
import { goBackOr } from '../lib/goBack';

/**
 * ARView
 *
 * Flow:
 *   1. Fetch dish metadata.
 *   2. User clicks "View 3D" → pre-download the GLB with real-time progress %;
 *      the loader is just a percentage, with no background overlay (transparent).
 *   3. Once the model has fully downloaded, swap the loader for <model-viewer>
 *      pointed at the pre-fetched blob so the user never sees a second spinner.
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
  useDocumentTitle(dish?.name ? `AR View: ${dish.name}` : 'AR View');
  const [table, setTable] = useState(null);
  const [hotelId, setHotelId] = useState(null);
  const [currentMenuId, setCurrentMenuId] = useState(explicitMenuId || '');

  // Model loading state machine: 'idle' → 'downloading' → 'ready' | 'error'
  const [loadState, setLoadState] = useState('idle');
  const [progress, setProgress] = useState(0);
  const [modelBlobUrl, setModelBlobUrl] = useState('');
  const [loadError, setLoadError] = useState('');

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
      if (data?.hotelId) setHotelId(data.hotelId);
      if (data?.menuId) setCurrentMenuId(data.menuId);
      const dishesList = Array.isArray(data?.dishes) ? data.dishes : [];
      const foundDish = dishesList.find((d) => String(d.id) === String(dishId)) || (!dishId ? dishesList[0] : null);
      setDish(foundDish || { id: dishId, name: 'Dish', model_glb_url: null });
      setTable(data?.table || { id: tableId || '1', name: `Table ${tableId || '1'}` });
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
  const rawUsdz = hasVariants ? (activeVariant?.model_usdz_url || activeVariant?.model_url) : (dish?.model_usdz_url || dish?.model_url);
  const glbUrl  = (rawGlb  && rawGlb.trim()  && rawGlb  !== 'null' && rawGlb  !== 'undefined') ? rawGlb.trim()  : '';
  const usdzUrl = (rawUsdz && rawUsdz.trim() && rawUsdz !== 'null' && rawUsdz !== 'undefined') ? rawUsdz.trim() : '';
  const hasModel = Boolean(glbUrl || usdzUrl);
  arLogInfoRef.current = { hotelId, dishId: dish?.id || dishId };
  const dishImage = dish?.thumbnail_url || dish?.image;

  // Reset loader when the active model source changes
  useEffect(() => {
    if (abortRef.current) { abortRef.current.abort(); abortRef.current = null; }
    if (modelBlobUrl) { URL.revokeObjectURL(modelBlobUrl); }
    setLoadState('idle');
    setProgress(0);
    setModelBlobUrl('');
    setLoadError('');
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
    if (modelBlobUrl) URL.revokeObjectURL(modelBlobUrl);
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── GLB preloader with progress % ───────────────────────────────────────
  async function startLoad() {
    const sourceUrl = glbUrl || usdzUrl;
    if (!sourceUrl || loadState === 'downloading') return;

    setLoadState('downloading');
    setProgress(0);
    setLoadError('');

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
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        setModelBlobUrl(url);
        setProgress(100);
        setLoadState('ready');
        return;
      }

      const chunks = [];
      let received = 0;
      let lastPct = -1;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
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

      const blob = new Blob(chunks, { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      setModelBlobUrl(url);
      setProgress(100);
      setLoadState('ready');
    } catch (err) {
      if (controller.signal.aborted) return;
      console.warn('[ARView] model preload failed:', err);
      setLoadError(err?.message || 'Could not download the 3D model.');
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
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const onHidden = () => { if (document.visibilityState === 'hidden') markArOpened(); };
      const onBlur = () => markArOpened();
      document.addEventListener('visibilitychange', onHidden);
      if (isIOS) window.addEventListener('blur', onBlur, { once: true });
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
          ? 'Camera permission is required for live preview. Enable it in your browser settings and try again.'
          : 'Live camera preview is not available on this device.');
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

  if (!dish) {
    return (
      <div style={{ minHeight: '100vh', background: '#0f172a', color: '#94a3b8', display: 'grid', placeItems: 'center' }}>
        Loading…
      </div>
    );
  }

  // ── No model uploaded ───────────────────────────────────────────────────
  if (!hasModel) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: '80px 24px 32px',
        textAlign: 'center', background: '#0f172a', color: '#fff', fontFamily: 'Inter, sans-serif',
      }}>
        {dishImage ? (
          <img src={dishImage} alt={dish.name} style={{ width: '100%', maxWidth: '320px', aspectRatio: '4/3', objectFit: 'cover', borderRadius: '16px', marginBottom: '20px' }} />
        ) : (
          <div style={{ fontSize: '96px', marginBottom: '20px' }}>🍽️</div>
        )}
        <div style={{ fontWeight: 700, fontSize: '22px', marginBottom: '8px' }}>
          {dish.name} {hasVariants ? `(${activeVariant?.name})` : ''}
        </div>
        <div style={{ color: '#94a3b8', fontSize: '14px', maxWidth: '300px', lineHeight: 1.6, marginBottom: '20px' }}>
          {hasVariants
            ? `3D AR model is not available for the "${activeVariant?.name}" portion yet.`
            : 'No 3D model available for this dish yet.'}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Link to={menuUrl} replace style={navBtn()}>← Return to Menu</Link>
          <Link to={backUrl} onClick={goBackToDish} style={{ ...navBtn(), background: '#1e293b', color: '#94a3b8' }}>Dish Details</Link>
        </div>
      </div>
    );
  }

  // ── Idle: effect auto-triggers startLoad; render transparent placeholder
  //          so the previous page briefly shows through until the loader
  //          state transitions to 'downloading'.
  if (loadState === 'idle') {
    return <div style={{ position: 'fixed', inset: 0, background: 'transparent', zIndex: 100 }} />;
  }

  // ── Downloading: percentage only, transparent background ────────────────
  if (loadState === 'downloading') {
    return (
      <div style={{
        position: 'fixed', inset: 0,
        background: 'transparent',
        display: 'grid', placeItems: 'center',
        color: '#fff', fontFamily: 'Inter, sans-serif',
        pointerEvents: 'none', zIndex: 100,
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            fontSize: '64px', fontWeight: 800, letterSpacing: '-0.03em',
            textShadow: '0 2px 12px rgba(0,0,0,0.65)',
          }}>
            {progress}%
          </div>
          <div style={{
            marginTop: '8px', fontSize: '13px', fontWeight: 500,
            color: '#e2e8f0', textShadow: '0 1px 6px rgba(0,0,0,0.55)',
          }}>
            Loading 3D model…
          </div>
        </div>
      </div>
    );
  }

  if (loadState === 'error') {
    return (
      <div style={{
        minHeight: '100vh', background: '#0f172a', color: '#fff', fontFamily: 'Inter, sans-serif',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '32px 20px', textAlign: 'center',
      }}>
        <AlertTriangle size={48} color="#f87171" />
        <div style={{ fontWeight: 700, fontSize: '18px', marginTop: '14px', marginBottom: '6px' }}>Could not load model</div>
        <div style={{ color: '#94a3b8', fontSize: '13px', maxWidth: '320px', lineHeight: 1.6, marginBottom: '20px' }}>
          {loadError}
        </div>
        <button type="button" onClick={startLoad} style={{ ...navBtn(), background: '#2563eb', color: '#fff' }}>Try again</button>
        <Link to={backUrl} onClick={goBackToDish} style={{ ...navBtn(), background: 'transparent', color: '#94a3b8', marginTop: '12px' }}>← Back</Link>
      </div>
    );
  }

  // ── Ready: skip any in-page 3D viewer. model-viewer is mounted invisibly
  //          so AR can activate on it; UI shows only the camera stream (for
  //          the fallback case) and a single tap-to-launch button if the
  //          auto-attempt was blocked by the browser's gesture requirement.
  return (
    <div style={{
      position: 'fixed', inset: 0, width: '100%', height: '100%', overflow: 'hidden',
      background: livePreview ? 'transparent' : 'rgba(15, 23, 42, 0.6)',
      fontFamily: 'Inter, sans-serif', color: '#fff',
    }}>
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

      {/* model-viewer: invisible when not in livePreview — it exists only so
          activateAR() has a mounted element to call on. In the camera
          fallback it renders on top of the video feed with transparent bg. */}
      <model-viewer
        ref={mvRef}
        key={`${dish.id}-${activeVariant?.id || activeVariant?.name || 'base'}`}
        src={modelBlobUrl || glbUrl}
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

      {/* Minimal top-left back control (no full top bar) */}
      <Link
        to={backUrl}
        onClick={goBackToDish}
        style={{
          position: 'fixed', top: '16px', left: '16px', zIndex: 20,
          color: '#fff', textDecoration: 'none',
          background: 'rgba(15,23,42,0.75)', padding: '8px 14px',
          borderRadius: '999px', fontWeight: 600, fontSize: '13px',
          backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.15)',
        }}
      >
        ← Back
      </Link>

      {/* Centered Launch AR / fallback button */}
      <div style={{
        position: 'fixed', inset: 0, display: 'grid', placeItems: 'center',
        zIndex: 10, pointerEvents: 'none',
      }}>
        {!arUnsupported && !livePreview && (
          <button
            type="button"
            onClick={handleManualLaunch}
            style={{
              pointerEvents: 'auto',
              background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
              border: '1px solid rgba(255, 255, 255, 0.25)', color: '#fff',
              padding: '14px 32px', borderRadius: '999px',
              fontSize: '15px', fontWeight: 700,
              display: 'inline-flex', alignItems: 'center', gap: '10px',
              boxShadow: '0 10px 28px rgba(37, 99, 235, 0.55)', cursor: 'pointer',
            }}
          >
            <span style={{ fontSize: '18px' }}>📱</span>
            <span>Launch AR</span>
          </button>
        )}

        {arUnsupported && !livePreview && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', maxWidth: '320px', padding: '0 20px', textAlign: 'center' }}>
            <div style={{
              background: 'rgba(30, 41, 59, 0.95)', color: '#e2e8f0',
              border: '1px solid rgba(148,163,184,0.3)', borderRadius: '12px',
              padding: '12px 14px', fontSize: '13px', display: 'flex', gap: '10px', alignItems: 'flex-start',
              backdropFilter: 'blur(8px)', pointerEvents: 'auto',
            }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px', color: '#fbbf24' }} />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, marginBottom: '2px' }}>Native AR not available</div>
                <div style={{ color: '#94a3b8', fontSize: '12px' }}>Use the live camera preview to view the dish with your camera.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setCameraError(''); setLivePreview(true); }}
              style={{
                pointerEvents: 'auto',
                background: 'linear-gradient(135deg, #059669, #047857)',
                border: '1px solid rgba(255, 255, 255, 0.25)', color: '#fff',
                padding: '12px 26px', borderRadius: '999px',
                fontSize: '14px', fontWeight: 700,
                display: 'inline-flex', alignItems: 'center', gap: '10px',
                boxShadow: '0 8px 24px rgba(5, 150, 105, 0.45)', cursor: 'pointer',
              }}
            >
              <span style={{ fontSize: '18px' }}>📷</span>
              <span>Enable Live Camera Preview</span>
            </button>
          </div>
        )}
      </div>

      {livePreview && (
        <div style={{
          position: 'fixed', bottom: '28px', left: 0, right: 0,
          display: 'flex', justifyContent: 'center', zIndex: 20,
        }}>
          <button
            type="button"
            onClick={() => setLivePreview(false)}
            style={{
              background: 'rgba(15, 23, 42, 0.88)',
              border: '1px solid rgba(255, 255, 255, 0.2)', color: '#fff',
              padding: '8px 16px', borderRadius: '999px',
              fontSize: '12px', fontWeight: 600, cursor: 'pointer',
            }}
          >
            🔄 Exit camera preview
          </button>
        </div>
      )}

      {cameraError && (
        <div style={{
          position: 'fixed', bottom: '80px', left: '16px', right: '16px', zIndex: 30,
          background: 'rgba(220, 38, 38, 0.92)', color: '#fff',
          borderRadius: '12px', padding: '10px 14px', fontSize: '13px',
        }}>
          {cameraError}
        </div>
      )}

    </div>
  );
}

function navBtn() {
  return {
    color: '#fff', textDecoration: 'none',
    background: '#1e293b', padding: '10px 18px',
    borderRadius: '10px', fontWeight: 600, fontSize: '14px',
    display: 'inline-block', border: 'none', cursor: 'pointer',
  };
}
