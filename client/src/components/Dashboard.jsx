import ItemCard from './ItemCard';

const CATEGORIES = [
  'All',
  'Tools',
  'Books',
  'Sports Equipment',
  'Electronics',
  'Household Appliances'
];

export default function Dashboard({
  user,
  items,
  stats,
  filters,
  onFilterChange,
  onBorrowClick,
  onDeleteItem,
  onOpenAddItem,
  onOpenAuth
}) {
  return (
    <div>
      <section className="hero-banner">
        <div className="hero-copy">
          <h1>Share More. Buy Less. Know Your Neighbours.</h1>
          <p>
            Borrow tools, books, electronics, sports gear, and home appliances right from your
            apartment block or neighbourhood — free lending or affordable daily rentals.
          </p>
          <div className="hero-cta">
            {user ? (
              <button className="btn btn-light" onClick={onOpenAddItem}>
                + Lend or Rent an Item
              </button>
            ) : (
              <button className="btn btn-light" onClick={onOpenAuth}>
                Sign In / Quick Demo Login
              </button>
            )}
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-tile">
            <div className="stat-value">{stats?.availableItems ?? 0}</div>
            <div className="stat-label">Items Available Now</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">{stats?.totalItems ?? 0}</div>
            <div className="stat-label">Total Shared Items</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">{stats?.activeLoans ?? 0}</div>
            <div className="stat-label">Active Borrowings</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">{stats?.totalNeighbours ?? 0}</div>
            <div className="stat-label">Active Neighbours</div>
          </div>
        </div>
      </section>

      <section className="filter-panel" aria-label="Search and filter items">
        <div className="filter-top">
          <div className="search-input-wrap">
            <span className="search-icon" aria-hidden="true">
              🔍
            </span>
            <input
              type="text"
              placeholder="Search items by title, description, owner, or block..."
              value={filters.search}
              onChange={(e) => onFilterChange({ search: e.target.value })}
            />
          </div>

          <select
            className="filter-select"
            aria-label="Filter by listing type"
            value={filters.listingType}
            onChange={(e) => onFilterChange({ listingType: e.target.value })}
          >
            <option value="All">All Types (Lend &amp; Rent)</option>
            <option value="Lend">Free Lend Only</option>
            <option value="Rent">Rent Only</option>
          </select>

          <select
            className="filter-select"
            aria-label="Filter by availability"
            value={filters.availability}
            onChange={(e) => onFilterChange({ availability: e.target.value })}
          >
            <option value="all">All Statuses</option>
            <option value="available">Available Now</option>
            <option value="borrowed">Currently Borrowed</option>
          </select>
        </div>

        <div className="category-pills" role="tablist" aria-label="Item categories">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              className={`pill ${filters.category === category ? 'active' : ''}`}
              onClick={() => onFilterChange({ category })}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <div className="items-header">
        <h2>
          {filters.category === 'All' ? 'All Neighbourhood Items' : filters.category}
        </h2>
        <span className="items-count">
          Showing {items.length} item{items.length === 1 ? '' : 's'}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="section-card empty-state">
          <h3>No matching items found</h3>
          <p>Try clearing your search or selecting a different category.</p>
        </div>
      ) : (
        <div className="items-grid">
          {items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              currentUser={user}
              onBorrowClick={onBorrowClick}
              onDeleteItem={onDeleteItem}
            />
          ))}
        </div>
      )}
    </div>
  );
}
