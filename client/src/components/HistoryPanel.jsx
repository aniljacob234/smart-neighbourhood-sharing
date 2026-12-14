export default function HistoryPanel({ history, currentUser }) {
  return (
    <section className="section-card">
      <div className="section-header">
        <h2>Borrowing &amp; Lending History ({history.length})</h2>
        <span style={{ fontSize: '0.84rem', color: 'var(--text-light)' }}>
          Complete log of your past and active neighbourhood exchanges
        </span>
      </div>

      {history.length === 0 ? (
        <div className="empty-state">
          <h3>No borrowing history yet</h3>
          <p>Your completed, active, and declined requests will appear here.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Role</th>
                <th>Counterparty</th>
                <th>Borrow Period</th>
                <th>Actual Return</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => {
                const isOwner = currentUser && row.owner_id === currentUser.id;
                return (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.item_title}</strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-light)' }}>
                        {row.item_listing_type === 'Rent' ? `₹${row.item_daily_rate}/day` : 'Free Lend'}
                      </div>
                    </td>
                    <td>{row.item_category}</td>
                    <td>{isOwner ? 'Lender' : 'Borrower'}</td>
                    <td>{isOwner ? row.borrower_name : row.owner_name}</td>
                    <td>
                      {row.start_date} → {row.return_date}
                    </td>
                    <td>{row.actual_return_date || '—'}</td>
                    <td>
                      <span className={`status-badge status-${row.status}`}>{row.status}</span>
                      {row.is_overdue && (
                        <span className="status-badge status-overdue" style={{ marginLeft: '0.35rem' }}>
                          Overdue
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
