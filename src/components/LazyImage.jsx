import { useEffect, useRef, useState } from 'react';

/**
 * Image that starts downloading shortly BEFORE it scrolls into view.
 *
 * `rootMargin` is how far ahead of the screen loading begins (default
 * 800px ≈ 3–4 menu cards), so by the time the guest scrolls there the photo
 * is already loaded — smooth scrolling without downloading the whole menu
 * up front. Fades in when ready; `fallback` shows if the photo fails.
 */
export default function LazyImage({ src, alt = '', rootMargin = '800px 0px', style, fallback = null, ...rest }) {
  const holderRef = useRef(null);
  const [visible, setVisible] = useState(
    () => typeof window === 'undefined' || typeof window.IntersectionObserver === 'undefined'
  );
  const [state, setState] = useState('loading'); // loading | loaded | failed

  useEffect(() => {
    if (visible) return undefined;
    const el = holderRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setVisible(true);
        io.disconnect();
      }
    }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [visible, rootMargin]);

  useEffect(() => { setState('loading'); }, [src]);

  return (
    <span ref={holderRef} style={{ display: 'grid', placeItems: 'center', width: '100%', height: '100%' }}>
      {visible && state !== 'failed' && (
        <img
          src={src}
          alt={alt}
          decoding="async"
          onLoad={() => setState('loaded')}
          onError={() => setState('failed')}
          style={{ ...style, opacity: state === 'loaded' ? 1 : 0, transition: 'opacity 0.25s ease, scale 0.6s ease' }}
          {...rest}
        />
      )}
      {state === 'failed' && fallback}
    </span>
  );
}
