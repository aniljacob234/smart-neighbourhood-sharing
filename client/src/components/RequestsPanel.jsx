import { useState } from 'react';
import { api } from '../api';

export default function RequestsPanel({ incoming, outgoing, onRefresh, notify }) {
  const [busyId, setBusyId] = useState(null);
  const [extendingId, setExtendingId] = useState(null);
  const [newReturnDate, setNewReturnDate] = useState('');

  const runAction = async (id, fn, successMessage) => {
    setBusyId(id);
    try {
      await fn();
      notify(successMessage, 'success');
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleExtendSave = async (reqId) => {
    if (!newReturnDate) return;
    await runAction(
      reqId,
      () => api.extendReturnDate(reqId, newReturnDate),
      'Return date updated successfully.'
    );
    setExtendingId(null);
    setNewReturnDate('');
  };

  return (
    <div>
      <section className="section-card">
        <div className="section-header">
          <h2>Incoming Requests &amp; Active Lending ({incoming.length})</h2>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-light)' }}>
            Approve/reject requests for your items and manage return dates
          </span>
        </div>

        {incoming.length === 0 ? (
          <div className="empty-state">
            <h3>No incoming requests or active loans</h3>
            <p>When neighbours request your shared items, they will appear here.</p>
          </div>
        ) : (
          <div className="request-list">
            {incoming.map((req) => (
              <div className="request-row" key={req.id}>
                <div className="request-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <h3>{req.item_title}</h3>
                    <span className={`status-badge status-${req.status}`}>{req.status}</span>
                    {req.is_overdue && <span className="status-badge status-overdue">Overdue</span>}
                  </div>
                  <div className="request-details">
                    <span>👤 Borrower: <strong>{req.borrower_name}</strong> ({req.borrower_neighbourhood})</span>
                    <span>📅 Borrow: {req.start_date}</span>
                    <span>🔁 Return By: <strong>{req.return_date}</strong></span>
                  </div>
                  {req.message && <div className="request-message">“{req.message}”</div>}

                  {extendingId === req.id && (
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.65rem', flexWrap: 'wrap' }}>
                      <input
                        type="date"
                        className="filter-select"
                        min={req.start_date}
                        value={newReturnDate}
                        onChange={(e) => setNewReturnDate(e.target.value)}
                      />
                      <button
                        className="btn btn-primary btn-sm"
                        disabled={busyId === req.id}
                        onClick={() => handleExtendSave(req.id)}
                      >
                        Save Date
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setExtendingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                <div className="request-actions">
                  {req.status === 'pending' && (
                    <>
                      <button
                        className="btn btn-success btn-sm"
                        disabled={busyId === req.id}
                        onClick={() =>
                          runAction(req.id, () => api.approveRequest(req.id), 'Borrow request approved!')
                        }
                      >
                        Approve
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        disabled={busyId === req.id}
                        onClick={() =>
                          runAction(req.id, () => api.rejectRequest(req.id), 'Borrow request rejected.')
                        }
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {req.status === 'approved' && (
                    <>
                      <button
                        className="btn btn-secondary btn-sm"
                        disabled={busyId === req.id}
                        onClick={() => {
                          setExtendingId(req.id);
                          setNewReturnDate(req.return_date);
                        }}
                      >
                        Edit Return Date
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        disabled={busyId === req.id}
                        onClick={() =>
                          runAction(req.id, () => api.returnItem(req.id), 'Item marked as returned and available!')
                        }
                      >
                        Mark as Returned
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section-card">
        <div className="section-header">
          <h2>My Outgoing Borrow Requests &amp; Active Borrowings ({outgoing.length})</h2>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-light)' }}>
            Track items you requested or are currently borrowing
          </span>
        </div>

        {outgoing.length === 0 ? (
          <div className="empty-state">
            <h3>No active borrowing requests</h3>
            <p>Browse available neighbourhood items to send a borrow request.</p>
          </div>
        ) : (
          <div className="request-list">
            {outgoing.map((req) => (
              <div className="request-row" key={req.id}>
                <div className="request-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <h3>{req.item_title}</h3>
                    <span className={`status-badge status-${req.status}`}>{req.status}</span>
                    {req.is_overdue && <span className="status-badge status-overdue">Overdue</span>}
                  </div>
                  <div className="request-details">
                    <span>👤 Owner: <strong>{req.owner_name}</strong> ({req.item_location})</span>
                    <span>📅 Start: {req.start_date}</span>
                    <span>🔁 Return By: <strong>{req.return_date}</strong></span>
                  </div>
                  {req.message && <div className="request-message">“{req.message}”</div>}
                </div>

                <div className="request-actions">
                  {req.status === 'pending' && (
                    <button
                      className="btn btn-secondary btn-sm"
                      disabled={busyId === req.id}
                      onClick={() =>
                        runAction(req.id, () => api.cancelRequest(req.id), 'Request cancelled.')
                      }
                    >
                      Cancel Request
                    </button>
                  )}

                  {req.status === 'approved' && (
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={busyId === req.id}
                      onClick={() =>
                        runAction(req.id, () => api.returnItem(req.id), 'Thank you! Item marked as returned.')
                      }
                    >
                      Mark Returned
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
