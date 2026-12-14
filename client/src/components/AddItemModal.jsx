import { useState } from 'react';
import { api } from '../api';

const CATEGORIES = [
  'Tools',
  'Books',
  'Sports Equipment',
  'Electronics',
  'Household Appliances'
];

export default function AddItemModal({ user, onClose, onSuccess }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Tools');
  const [listingType, setListingType] = useState('Lend');
  const [dailyRate, setDailyRate] = useState('50');
  const [condition, setCondition] = useState('Good');
  const [location, setLocation] = useState(user?.neighbourhood || 'Block A - Greenwoods');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.createItem({
        title,
        description,
        category,
        listing_type: listingType,
        daily_rate: listingType === 'Rent' ? Number(dailyRate) : 0,
        condition,
        location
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
          <h2>Share an Item with Neighbours</h2>
          <button className="icon-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          {error && <div className="error-banner">{error}</div>}

          <div className="form-group">
            <label>Item Title</label>
            <input
              className="form-control"
              type="text"
              required
              placeholder="e.g. Bosch Cordless Drill, Cricket Kit, Study Desk Lamp"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Category</label>
              <select
                className="form-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Condition</label>
              <select
                className="form-control"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
              >
                <option value="Like New">Like New</option>
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Listing Type</label>
              <select
                className="form-control"
                value={listingType}
                onChange={(e) => setListingType(e.target.value)}
              >
                <option value="Lend">Free Lend</option>
                <option value="Rent">Rent (Daily Fee)</option>
              </select>
            </div>

            {listingType === 'Rent' ? (
              <div className="form-group">
                <label>Daily Rate (₹ / day)</label>
                <input
                  className="form-control"
                  type="number"
                  min={1}
                  required
                  value={dailyRate}
                  onChange={(e) => setDailyRate(e.target.value)}
                />
              </div>
            ) : (
              <div className="form-group">
                <label>Pickup Location</label>
                <input
                  className="form-control"
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            )}
          </div>

          {listingType === 'Rent' && (
            <div className="form-group">
              <label>Pickup Location</label>
              <input
                className="form-control"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          )}

          <div className="form-group">
            <label>Description &amp; Usage Notes</label>
            <textarea
              className="form-control"
              rows={3}
              required
              placeholder="Describe accessories included, pickup availability, or care instructions..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.25rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Publishing...' : 'Publish Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
