import { useEffect, useRef, useState } from 'react';

/**
 * Image that starts downloading shortly BEFORE it scrolls into view.
 *
 * `rootMargin` is how far ahead of the screen loading begins (default
 * 800px ≈ 3–4 menu cards), so by the time the guest scrolls there the photo
 * is already loaded — smooth scrolling without downloading the whole menu
 * up front. Fades in when ready over a soft placeholder.
 */
export default function LazyImage({ src, alt = '', rootMargin = '800px 0px', style, ...rest }) {
  const holderRef = useRef(null);
  const [visible, setVisible] = useState(
    () => typeof window === 'undefined' || typeof window.IntersectionObserver === 'undefined'
  );
  const [loaded, setLoaded] = useState(false);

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

  useEffect(() => { setLoaded(false); }, [src]);

  return (
    <span ref={holderRef} style={{ display: 'block', width: '100%', height: '100%', background: 'linear-gradient(135deg, #F5EFE6, #EFE7D8)' }}>
      {visible && (
        <img
          src={src}
          alt={alt}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          style={{ ...style, opacity: loaded ? 1 : 0, transition: 'opacity 0.25s ease' }}
          {...rest}
        />
      )}
    </span>
  );
}
