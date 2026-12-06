import { useCallback, useEffect, useRef, useState } from 'react';

// ---------------------------------------------------------------------------
// Dish media gallery
//  • The display box spans the full screen width. Its height follows the
//    most portrait item (clamped 3:4 … 16:9) so every allowed upload ratio —
//    1:1, 4:3, 3:4, 16:9, 4:5, 5:4 — fits completely without cropping.
//  • Swipe left / right through an infinite, animated carousel (dots below);
//    no arrow buttons on the image itself.
//  • Loads just ahead of the guest: the visible photo first, then (once it
//    has finished) the next photo in the background so swiping is instant.
//    Videos stream only when their slide is shown; the next video only
//    fetches its first frame/metadata.
//  • No zoom / full-screen viewer: the box already shows the COMPLETE image
//    (contain, never cropped), so tapping a photo does nothing.
//  • Videos autoplay on a loop with sound, without controls, download,
//    picture-in-picture or the long-press save menu.
// ---------------------------------------------------------------------------

const SWIPE_THRESHOLD = 50;
const ANIM_MS = 320;

function mod(n, m) {
  return ((n % m) + m) % m;
}

/** Infinite carousel state: renders [prev, current, next] and animates. */
function useInfiniteCarousel(count, { onIndexChange } = {}) {
  const [index, setIndex] = useState(0);
  const [dragPx, setDragPx] = useState(0);
  const [phase, setPhase] = useState('idle'); // idle | dragging | to-next | to-prev | reset
  const startX = useRef(null);
  const startY = useRef(null);
  const horizontal = useRef(false);
  const moved = useRef(false);

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  const go = useCallback((dir) => {
    if (count < 2 || phase === 'to-next' || phase === 'to-prev') return;
    setDragPx(0);
    setPhase(dir > 0 ? 'to-next' : 'to-prev');
  }, [count, phase]);

  const goTo = useCallback((target) => {
    setIndex(mod(target, Math.max(count, 1)));
    setPhase('reset');
    setDragPx(0);
  }, [count]);

  function onTransitionEnd() {
    if (phase === 'to-next' || phase === 'to-prev') {
      const next = mod(index + (phase === 'to-next' ? 1 : -1), count);
      setIndex(next);
      setPhase('reset');
      setDragPx(0);
      if (onIndexChange) onIndexChange(next);
    } else if (phase === 'idle') {
      setDragPx(0);
    }
  }

  // After an instant re-centre, re-enable transitions on the next frame
  useEffect(() => {
    if (phase !== 'reset') return undefined;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setPhase('idle')));
    return () => cancelAnimationFrame(id);
  }, [phase]);

  const handlers = {
    onTouchStart(e) {
      if (count < 2) return;
      startX.current = e.touches[0].clientX;
      startY.current = e.touches[0].clientY;
      horizontal.current = false;
      moved.current = false;
    },
    onTouchMove(e) {
      if (startX.current === null) return;
      const dx = e.touches[0].clientX - startX.current;
      const dy = e.touches[0].clientY - startY.current;
      if (!horizontal.current && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) horizontal.current = true;
      if (horizontal.current) {
        moved.current = true;
        setPhase('dragging');
        setDragPx(dx);
      }
    },
    onTouchEnd() {
      if (startX.current === null) return;
      const dx = dragPx;
      startX.current = null;
      if (!horizontal.current) return;
      if (dx <= -SWIPE_THRESHOLD) go(1);
      else if (dx >= SWIPE_THRESHOLD) go(-1);
      else { setPhase('idle'); setDragPx(0); }
    },
  };

  if (count < 2) {
    return {
      index: 0,
      slides: count ? [0] : [],
      trackStyle: { display: 'flex', width: '100%', height: '100%' },
      onTransitionEnd: () => {},
      handlers: {},
      go: () => {},
      goTo: () => {},
      wasSwipe: () => false,
      isAnimating: false,
    };
  }

  let transform = `translate3d(calc(-100% + ${dragPx}px), 0, 0)`;
  if (phase === 'to-next') transform = 'translate3d(-200%, 0, 0)';
  if (phase === 'to-prev') transform = 'translate3d(0%, 0, 0)';
  const transition = phase === 'dragging' || phase === 'reset'
    ? 'none'
    : `transform ${ANIM_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1)`;

  return {
    index,
    slides: count ? [mod(index - 1, count), index, mod(index + 1, count)] : [],
    trackStyle: { display: 'flex', width: '100%', height: '100%', transform, transition, willChange: 'transform' },
    onTransitionEnd,
    handlers,
    go,
    goTo,
    wasSwipe: () => moved.current,
    isAnimating: phase === 'to-next' || phase === 'to-prev',
  };
}

/**
 * Looping, control-less video with sound (falls back to muted until tapped).
 * Nothing is downloaded until the slide is actually shown (`active`); once
 * loaded it stays mounted so swiping back doesn't re-download it.
 */
function DishVideo({ src, active, warm = false, fit = 'cover', onRatio }) {
  const ref = useRef(null);
  const [needsTap, setNeedsTap] = useState(false);
  // `warm` = next slide: mount with preload="metadata" (first frame only, a
  // few KB) so it starts instantly when swiped to.
  const [activated, setActivated] = useState(active || warm);
  useEffect(() => { if (active || warm) setActivated(true); }, [active, warm]);

  useEffect(() => {
    const video = ref.current;
    if (!video || !activated) return undefined;
    if (!active) {
      video.pause();
      return undefined;
    }
    let cleanup = () => {};
    video.muted = false;
    video.volume = 1;
    const attempt = video.play();
    if (attempt && typeof attempt.catch === 'function') {
      attempt.then(() => setNeedsTap(false)).catch(() => {
        // Browsers block autoplay with sound until the guest interacts once
        video.muted = true;
        video.play().catch(() => {});
        setNeedsTap(true);
        const unmute = () => {
          video.muted = false;
          video.play().catch(() => {});
          setNeedsTap(false);
          cleanup();
        };
        window.addEventListener('pointerdown', unmute, { once: true });
        window.addEventListener('keydown', unmute, { once: true });
        cleanup = () => {
          window.removeEventListener('pointerdown', unmute);
          window.removeEventListener('keydown', unmute);
        };
      });
    }
    return () => cleanup();
  }, [active, activated, src]);

  if (!activated) {
    // Not shown yet → placeholder only, zero bytes downloaded
    return (
      <div aria-label="Video" style={{ width: '100%', height: '100%', background: '#1E140E', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.75)', fontSize: '28px' }}>
        ▶
      </div>
    );
  }

  return (
    <>
      <video
        ref={ref}
        src={src}
        loop
        playsInline
        preload={active ? 'auto' : 'metadata'}
        onLoadedMetadata={(e) => onRatio?.(e.currentTarget.videoWidth, e.currentTarget.videoHeight)}
        controls={false}
        controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
        disablePictureInPicture
        disableRemotePlayback
        onContextMenu={(e) => e.preventDefault()}
        style={{ width: '100%', height: '100%', objectFit: fit, display: 'block', pointerEvents: 'none', background: '#000' }}
      />
      {active && needsTap && (
        <span style={{ position: 'absolute', bottom: '10px', left: '50%', transform: 'translateX(-50%)', background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: '11px', fontWeight: 600, padding: '4px 10px', borderRadius: '999px', pointerEvents: 'none' }}>
          🔊 Tap anywhere for sound
        </span>
      )}
    </>
  );
}

// Box aspect (width / height) limits: 3:4 portrait … 16:9 landscape
const MIN_BOX_RATIO = 3 / 4;
const MAX_BOX_RATIO = 16 / 9;

export default function MediaGallery({ media = [], alt = '', overlay = null, placeholder = null }) {
  const carousel = useInfiniteCarousel(media.length);
  // Neighbouring slides load after the current one has finished (or as soon
  // as the guest starts swiping) — the visible photo always gets the bandwidth first.
  const [interacted, setInteracted] = useState(false);
  const [currentReady, setCurrentReady] = useState(false);
  useEffect(() => { setCurrentReady(false); }, [carousel.index]);
  // Box shape comes from the FIRST item once it has loaded (no extra
  // downloads just to measure); other items are fitted inside it.
  const [firstRatio, setFirstRatio] = useState(null);
  const recordRatio = (mediaIdx) => (w, h) => {
    if (mediaIdx === 0 && w && h) setFirstRatio(w / h);
  };
  const boxRatio = firstRatio
    ? Math.min(MAX_BOX_RATIO, Math.max(MIN_BOX_RATIO, firstRatio))
    : (media[0]?.type === 'video' ? 4 / 5 : 1);
  const markInteracted = () => { if (!interacted) setInteracted(true); };
  const viewportHandlers = {
    ...carousel.handlers,
    onTouchStart: (e) => { markInteracted(); carousel.handlers.onTouchStart?.(e); },
  };

  if (!media.length) {
    return (
      <div style={{ position: 'relative', width: '100%', aspectRatio: '1 / 1', overflow: 'hidden' }}>
        {placeholder}
        {overlay}
      </div>
    );
  }

  return (
    <div>
      {/* Viewport: full screen width; height from the media's own ratio */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: `${boxRatio}`,
          maxHeight: '78vh',
          overflow: 'hidden',
          background: '#F5EFE6',
          touchAction: 'pan-y',
          transition: 'aspect-ratio 0.2s ease'
        }}
        {...viewportHandlers}
      >
        <div style={carousel.trackStyle} onTransitionEnd={carousel.onTransitionEnd}>
          {carousel.slides.map((mediaIdx, pos) => {
            const item = media[mediaIdx];
            const isCurrent = media.length < 2 || pos === 1;
            // Visible slide first; neighbours once it's loaded or the guest swipes
            const shouldLoad = isCurrent || interacted || currentReady;
            return (
              <div
                key={`${pos}-${mediaIdx}`}
                style={{ flex: '0 0 100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                {item.type === 'video' ? (
                  <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                    <DishVideo
                      src={item.url}
                      fit="contain"
                      onRatio={(w, h) => { recordRatio(mediaIdx)(w, h); if (isCurrent) setCurrentReady(true); }}
                      warm={!isCurrent && (interacted || currentReady)}
                      active={isCurrent && !carousel.isAnimating}
                    />
                  </div>
                ) : shouldLoad ? (
                  <img
                    src={item.url}
                    alt={alt}
                    draggable={false}
                    decoding="async"
                    fetchpriority={isCurrent ? 'high' : 'low'}
                    onLoad={(e) => {
                      recordRatio(mediaIdx)(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight);
                      if (isCurrent) setCurrentReady(true);
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', userSelect: 'none' }}
                  />
                ) : (
                  <span aria-hidden="true" style={{ width: '100%', height: '100%', display: 'block' }} />
                )}
              </div>
            );
          })}
        </div>

        {overlay}
      </div>

      {/* Position dots */}
      {media.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '10px' }}>
          {media.map((m, i) => (
            <button
              key={`${m.url}-${i}`}
              type="button"
              aria-label={`Show ${m.type} ${i + 1}`}
              onClick={() => { markInteracted(); carousel.goTo(i); }}
              style={{
                width: carousel.index === i ? '18px' : '7px',
                height: '7px',
                borderRadius: '999px',
                border: 'none',
                padding: 0,
                background: carousel.index === i ? 'var(--gold-dark, #9F7534)' : 'rgba(30,20,14,0.2)',
                transition: 'all 0.2s ease',
                cursor: 'pointer'
              }}
            />
          ))}
        </div>
      )}

    </div>
  );
}
