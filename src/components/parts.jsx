import { useEffect, useRef } from 'react';
import { Clock, Mail, Phone, WifiOff, X } from 'lucide-react';

/** Green or red mark. Pass `label` where no word beside it says veg or non-veg. */
export function VegMark({ veg, label = false }) {
  const name = veg ? 'Vegetarian' : 'Non-vegetarian';
  return <span className={`veg ${veg ? '' : 'non'}`} {...(label ? { role: 'img', 'aria-label': name, title: name } : { 'aria-hidden': true })} />;
}

export function Contact({ contact }) {
  const { hours, phone, email } = contact;
  if (!hours && !phone && !email) return null;
  return (
    <div className="gct">
      {hours && <span><Clock />{hours}</span>}
      {phone && <a href={`tel:${phone}`} aria-label={`Call ${phone}`}><Phone /><span className="gcs">Call</span><span className="gcl">{phone}</span></a>}
      {email && <a href={`mailto:${email}`} aria-label={`Email ${email}`}><Mail /><span className="gcs">Email</span><span className="gcl">{email}</span></a>}
    </div>
  );
}

export const OfflineNote = () => (
  <p className="goff" role="status"><WifiOff /><span>You are offline. This is the last saved menu.</span></p>
);

/** Full-page message. */
export function Message({ icon: Icon, title, text, children }) {
  return (
    <div className="gs"><main className="gst">
      <Icon />
      <h1>{title}</h1>
      {text && <p>{text}</p>}
      {children}
    </main></div>
  );
}

export function PageSkeleton() {
  return (
    <div className="gs" aria-busy="true" aria-label="Loading the menu">
      <div className="gsk" style={{ height: 210, borderRadius: 0, flex: 'none' }} />
      <div className="gw" style={{ display: 'grid', gap: 14, paddingTop: 18 }}>
        {[50, 50, 40, 210, 210, 210].map((h, i) => <div key={i} className="gsk" style={{ height: h }} />)}
      </div>
    </div>
  );
}

/** Panel that slides up from the bottom. Escape or a tap outside closes it. */
export function Sheet({ title, onClose, children, ...rest }) {
  const panel = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement;
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    panel.current.querySelector('button').focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const items = [...panel.current.querySelectorAll('button, input, textarea, a[href]')].filter((x) => !x.disabled);
      const [first, last] = [items[0], items[items.length - 1]];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <div className="gsc" onClick={onClose} {...rest}>
      <div className="gsheet" role="dialog" aria-modal="true" aria-label={title} ref={panel} onClick={(e) => e.stopPropagation()}>
        <header><h2>{title}</h2><button type="button" className="gx1" onClick={onClose} aria-label="Close"><X /></button></header>
        {children}
      </div>
    </div>
  );
}

/** "Dairy, Nuts" → "Contains Dairy, Nuts". Empty when the owner wrote that there are none. */
export function allergenText(allergens) {
  const text = String(allergens || '').trim();
  if (!text || /^(none|no|nil|n\/?a|-)\.?$/i.test(text)) return '';
  return /^(contains|may contain)\b/i.test(text) ? text : `Contains ${text}`;
}
