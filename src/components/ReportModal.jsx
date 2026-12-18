import { useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Sheet } from './parts';
import { submitContentReport } from '../lib/supabaseClient';

const REASONS = [
  { id: 'fake_image', label: 'The photo does not match the dish' },
  { id: 'wrong_dimensions', label: 'The portion size looks wrong' },
  { id: 'misleading_ar', label: 'The 3D dish looks wrong' },
  { id: 'wrong_price', label: 'The price or details are wrong' },
  { id: 'other', label: 'Something else' }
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
      setErrorMsg('We could not tell which restaurant this is. Open the menu again from the code on your table.');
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
      setErrorMsg('Your report was not sent. Check your internet and try again. What you wrote is still here.');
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

  if (submitted) {
    return <Sheet title="Thank you" onClose={onClose}><p>The restaurant will look at this dish.</p></Sheet>;
  }

  return (
    <Sheet title="What is wrong?" onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        {dishName && <p>About <b>{dishName}</b></p>}
        <div className="grs" role="radiogroup" aria-label="What is wrong">
          {REASONS.map((r) => (
            <label key={r.id}>
              <input type="radio" name="reportReason" value={r.id} checked={reason === r.id} onChange={(e) => setReason(e.target.value)} />
              {r.label}
            </label>
          ))}
        </div>
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value.slice(0, 1000))}
          maxLength={1000}
          placeholder="Tell us more (optional)"
          aria-label="Tell us more"
        />
        {errorMsg && <p className="gerr" role="alert"><CircleAlert /><span>{errorMsg}</span></p>}
        <div className="fr2">
          <button type="button" className="gbtn o" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" className="gbtn" disabled={submitting}>{submitting ? 'Sending…' : 'Send to the restaurant'}</button>
        </div>
      </form>
    </Sheet>
  );
}
