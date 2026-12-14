const CATEGORY_ICONS = {
  Tools: '🛠️',
  Books: '📚',
  'Sports Equipment': '🏸',
  Electronics: '🔌',
  'Household Appliances': '🏠'
};

function getCategoryClass(category) {
  if (category.startsWith('Sports')) return 'cat-Sports';
  if (category.startsWith('Household')) return 'cat-Household';
  return `cat-${category}`;
}

export default function ItemCard({ item, currentUser, onBorrowClick, onDeleteItem }) {
  const isOwner = currentUser && currentUser.id === item.owner_id;
  const isAvailable = Boolean(item.is_available);

  return (
    <article className="item-card">
      <div className="item-card-banner">
        <span className={`category-tag ${getCategoryClass(item.category)}`}>
          <span>{CATEGORY_ICONS[item.category] || '📦'}</span>
          {item.category}
        </span>
        <span className={`status-badge ${isAvailable ? 'status-available' : 'status-borrowed'}`}>
          {isAvailable ? 'Available' : 'Borrowed'}
        </span>
      </div>

      <div className="item-card-body">
        <div className="item-title-row">
          <h3 className="item-title">{item.title}</h3>
          <span
            className={`price-badge ${
              item.listing_type === 'Rent' ? 'price-rent' : 'price-lend'
            }`}
          >
            {item.listing_type === 'Rent' ? `₹${item.daily_rate}/day` : 'Free Lend'}
          </span>
        </div>

        <p className="item-desc">{item.description}</p>

        <div className="item-meta">
          <span>
            👤 Owner: <strong>{item.owner_name}</strong> {isOwner ? '(You)' : ''}
          </span>
          <span>📍 {item.location}</span>
          <span>✨ Condition: {item.condition}</span>
          {!isAvailable && item.current_return_date && (
            <span>📅 Expected Return: {item.current_return_date}</span>
          )}
        </div>
      </div>

      <div className="item-card-footer">
        {isOwner ? (
          <>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-light)', fontWeight: 600 }}>
              Your Listing
            </span>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => onDeleteItem(item)}
              disabled={!isAvailable}
              title={!isAvailable ? 'Cannot delete while currently borrowed' : 'Remove item'}
            >
              Remove
            </button>
          </>
        ) : (
          <button
            className="btn btn-primary btn-sm"
            style={{ width: '100%' }}
            disabled={!isAvailable}
            onClick={() => onBorrowClick(item)}
          >
            {isAvailable
              ? item.listing_type === 'Rent'
                ? 'Request to Rent'
                : 'Request to Borrow'
              : 'Currently Borrowed'}
          </button>
        )}
      </div>
    </article>
  );
}
