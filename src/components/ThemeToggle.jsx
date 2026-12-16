import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

// Reads the theme the no-flash script (index.html) already set on <html>.
function currentTheme() {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
  }
  return 'light';
}

/**
 * Light/dark switch. The page starts in the device's preferred theme (or the
 * guest's last choice); tapping this overrides it and remembers the choice.
 */
export default function ThemeToggle({ style }) {
  const [theme, setTheme] = useState(currentTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('guest-theme', theme); } catch (_) { /* private mode */ }
  }, [theme]);

  const dark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      style={{
        width: '38px',
        height: '38px',
        borderRadius: '50%',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(255,255,255,0.08)',
        border: '1px solid rgba(197,154,88,0.4)',
        color: 'var(--gold-light, #E9D6B5)',
        cursor: 'pointer',
        flexShrink: 0,
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        touchAction: 'manipulation',
        ...style,
      }}
    >
      {dark ? <Sun size={17} strokeWidth={2} /> : <Moon size={17} strokeWidth={2} />}
    </button>
  );
}
