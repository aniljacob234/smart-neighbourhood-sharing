import { api } from '../api';

export default function NotificationsPanel({ notifications, unreadCount, onRefresh, notify }) {
  const handleMarkRead = async (id) => {
    try {
      await api.markNotificationRead(id);
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      notify('All notifications marked as read.', 'success');
      await onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <section className="section-card">
      <div className="section-header">
        <h2>Notifications ({unreadCount} unread)</h2>
        {unreadCount > 0 && (
          <button className="btn btn-secondary btn-sm" onClick={handleMarkAllRead}>
            Mark All as Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="empty-state">
          <h3>You are all caught up!</h3>
          <p>Notifications about borrow requests, approvals, and returns will appear here.</p>
        </div>
      ) : (
        <div className="request-list">
          {notifications.map((notif) => (
            <div key={notif.id} className={`notif-item ${notif.is_read ? '' : 'unread'}`}>
              <div>
                <h4>{notif.title}</h4>
                <p>{notif.message}</p>
                <div className="notif-time">
                  {new Date(notif.created_at).toLocaleString()}
                </div>
              </div>
              {!notif.is_read && (
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleMarkRead(notif.id)}
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
