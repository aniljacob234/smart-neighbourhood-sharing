import { useState } from 'react';

export default function Navbar({
  user,
  activeTab,
  onSelectTab,
  unreadCount,
  pendingIncomingCount,
  onOpenAuth,
  onOpenAddItem,
  onLogout
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNav = (tab) => {
    onSelectTab(tab);
    setMenuOpen(false);
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button className="brand" onClick={() => handleNav('dashboard')}>
          <div className="brand-icon" aria-hidden="true">
            🏘️
          </div>
          <div className="brand-text">
            <strong>ShareHood</strong>
            <span>Smart Neighbourhood Sharing</span>
          </div>
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <button
            className={`nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => handleNav('dashboard')}
          >
            Browse Items
          </button>

          {user && (
            <>
              <button
                className={`nav-btn ${activeTab === 'requests' ? 'active' : ''}`}
                onClick={() => handleNav('requests')}
              >
                Requests &amp; Loans
                {pendingIncomingCount > 0 && (
                  <span className="nav-badge">{pendingIncomingCount}</span>
                )}
              </button>
              <button
                className={`nav-btn ${activeTab === 'history' ? 'active' : ''}`}
                onClick={() => handleNav('history')}
              >
                History
              </button>
              <button
                className={`nav-btn ${activeTab === 'notifications' ? 'active' : ''}`}
                onClick={() => handleNav('notifications')}
              >
                Notifications
                {unreadCount > 0 && <span className="nav-badge">{unreadCount}</span>}
              </button>
            </>
          )}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <button className="btn btn-primary btn-sm" onClick={onOpenAddItem}>
                + Share Item
              </button>
              <div className="user-pill" title={`${user.name} (${user.neighbourhood})`}>
                <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
                <div className="user-meta">
                  <strong>{user.name}</strong>
                  <span>{user.neighbourhood}</span>
                </div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={onLogout}>
                Logout
              </button>
            </>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={onOpenAuth}>
              Sign In / Register
            </button>
          )}

          <button
            className="mobile-menu-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            ☰
          </button>
        </div>
      </div>
    </header>
  );
}
