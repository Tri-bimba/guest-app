import { useState } from 'react';
import { Flag, X, CheckCircle2 } from 'lucide-react';
import { submitContentReport } from '../lib/supabaseClient';

const REASONS = [
  { id: 'fake_image', label: 'Photo does not match dish' },
  { id: 'wrong_dimensions', label: 'Serving dimensions look incorrect' },
  { id: 'misleading_ar', label: 'AR model scale or appearance is misleading' },
  { id: 'wrong_price', label: 'Inaccurate price or wrong information' },
  { id: 'other', label: 'Other issue' }
];

export default function ReportModal({ isOpen, onClose, hotelId, dishId, dishName }) {
  const [reason, setReason] = useState('fake_image');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!hotelId) {
      setErrorMsg('Hotel identifier is missing.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    const { error } = await submitContentReport({
      hotelId,
      dishId: dishId || null,
      reason,
      details: details.trim()
    });

    setSubmitting(false);

    if (error) {
      setErrorMsg('Unable to submit report. Please try again.');
      return;
    }

    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setDetails('');
      setReason('fake_image');
      onClose();
    }, 2200);
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 150,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'center',
        padding: '20px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '420px',
          boxShadow: '0 20px 40px -8px rgba(15, 23, 42, 0.25)',
          overflow: 'hidden',
          border: '1px solid var(--border, #e2e8f0)',
          animation: 'fadeIn 0.2s ease-out'
        }}
      >
        {/* Header */}
        <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border-subtle, #f1f5f9)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'var(--danger-subtle, #fef2f2)', color: 'var(--danger, #dc2626)', display: 'grid', placeItems: 'center' }}>
              <Flag size={14} />
            </div>
            <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text, #0f172a)' }}>
              Report an Issue
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted, #64748b)',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '6px',
              display: 'grid',
              placeItems: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        {submitted ? (
          <div style={{ padding: '40px 24px', textAlign: 'center' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--success-subtle, #f0fdf4)', color: 'var(--success, #16a34a)', display: 'grid', placeItems: 'center', margin: '0 auto 16px' }}>
              <CheckCircle2 size={28} />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 8px', color: 'var(--text, #0f172a)' }}>
              Thank You
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', margin: 0, lineHeight: 1.5 }}>
              Your feedback has been received. Our team and the hotel owner will review this dish presentation.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
            {dishName && (
              <div style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', marginBottom: '16px', background: 'var(--bg-muted, #f8fafc)', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border, #e2e8f0)' }}>
                Reporting for: <strong style={{ color: 'var(--text, #0f172a)' }}>{dishName}</strong>
              </div>
            )}

            {errorMsg && (
              <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'var(--danger-subtle, #fef2f2)', border: '1px solid var(--danger-border, #fecaca)', color: 'var(--danger-fg, #991b1b)', fontSize: '12px', marginBottom: '14px' }}>
                {errorMsg}
              </div>
            )}

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted, #475569)', marginBottom: '8px' }}>
                What seems to be the problem?
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {REASONS.map((r) => (
                  <label key={r.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text, #0f172a)', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="reportReason"
                      value={r.id}
                      checked={reason === r.id}
                      onChange={(e) => setReason(e.target.value)}
                    />
                    <span>{r.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted, #475569)', marginBottom: '6px' }}>
                Additional Details (optional)
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value.slice(0, 1000))}
                maxLength={1000}
                rows={3}
                placeholder="e.g. The plate shown is twice the size of what arrived, or model does not scale correctly."
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border, #cbd5e1)',
                  background: '#ffffff',
                  color: 'var(--text, #0f172a)',
                  fontSize: '13px',
                  outline: 'none',
                  resize: 'vertical',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                style={{
                  padding: '9px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--border, #cbd5e1)',
                  background: 'transparent',
                  color: 'var(--text-muted, #475569)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                style={{
                  padding: '9px 18px',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'var(--primary, #0f172a)',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: submitting ? 'wait' : 'pointer'
                }}
              >
                {submitting ? 'Submitting…' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
