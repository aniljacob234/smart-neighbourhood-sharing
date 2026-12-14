import { useState } from 'react';
import { api } from '../api';

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export default function ItemModal({ item, onClose, onSuccess }) {
  const [startDate, setStartDate] = useState(addDays(0));
  const [returnDate, setReturnDate] = useState(addDays(3));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const calculateDays = () => {
    const start = new Date(startDate);
    const end = new Date(returnDate);
    const diff = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
    return Number.isFinite(diff) && diff > 0 ? diff : 0;
  };

  const days = calculateDays();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (returnDate < startDate) {
      setError('Return date cannot be earlier than start date.');
      return;
    }

    setLoading(true);
    try {
      await api.createRequest({
        item_id: item.id,
        start_date: startDate,
        return_date: returnDate,
        message
      });
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Request Item</h2>
          <button className="icon-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div style={{ marginBottom: '1rem', padding: '0.85rem', background: 'var(--surface-muted)', borderRadius: '10px', border: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: '1.05rem', marginBottom: '0.25rem' }}>{item.title}</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
            {item.description}
          </p>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-light)', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span>👤 Owner: <strong>{item.owner_name}</strong></span>
            <span>📍 {item.location}</span>
            <span>
              🏷️ {item.listing_type === 'Rent' ? `₹${item.daily_rate}/day` : 'Free Lend'}
            </span>
          </div>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          {error && <div className="error-banner">{error}</div>}

          <div className="form-row">
            <div className="form-group">
              <label>Borrow Start Date</label>
              <input
                className="form-control"
                type="date"
                required
                min={addDays(0)}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Expected Return Date</label>
              <input
                className="form-control"
                type="date"
                required
                min={startDate}
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
              />
            </div>
          </div>

          {item.listing_type === 'Rent' && days > 0 && (
            <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#c2410c', background: '#fff7ed', padding: '0.55rem 0.75rem', borderRadius: '8px' }}>
              Estimated Rent: ₹{item.daily_rate} × {days} day{days > 1 ? 's' : ''} = ₹{item.daily_rate * days}
            </div>
          )}

          <div className="form-group">
            <label>Message to {item.owner_name}</label>
            <textarea
              className="form-control"
              rows={3}
              placeholder="Briefly mention what you need it for and pickup timing..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.25rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Sending Request...' : 'Send Borrow Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
