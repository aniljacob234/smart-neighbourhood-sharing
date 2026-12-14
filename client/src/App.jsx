import { useCallback, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from './api';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import AuthModal from './components/AuthModal';
import AddItemModal from './components/AddItemModal';
import ItemModal from './components/ItemModal';
import RequestsPanel from './components/RequestsPanel';
import HistoryPanel from './components/HistoryPanel';
import NotificationsPanel from './components/NotificationsPanel';

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    listingType: 'All',
    availability: 'all'
  });

  const [requestsData, setRequestsData] = useState({
    incoming: [],
    outgoing: [],
    history: []
  });
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3600);
  }, []);

  const loadPublicData = useCallback(async (currentFilters) => {
    try {
      const [itemsRes, statsRes] = await Promise.all([
        api.getItems(currentFilters),
        api.getStats()
      ]);
      setItems(itemsRes.items);
      setStats(statsRes);
    } catch (err) {
      notify(err.message, 'error');
    }
  }, [notify]);

  const loadUserData = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const [reqRes, notifRes] = await Promise.all([
        api.getMyRequests(),
        api.getNotifications()
      ]);
      setRequestsData(reqRes);
      setNotifications(notifRes.notifications);
      setUnreadCount(notifRes.unreadCount);
    } catch (err) {
      console.error('Failed loading user data:', err);
    }
  }, []);

  // Restore session on mount
  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;

    api
      .me()
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        setStoredToken(null);
      });
  }, []);

  // Load items & stats whenever filters change
  useEffect(() => {
    loadPublicData(filters);
  }, [filters, loadPublicData]);

  // Load user-specific requests & notifications when logged in
  useEffect(() => {
    if (user) {
      loadUserData();
    } else {
      setRequestsData({ incoming: [], outgoing: [], history: [] });
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [user, loadUserData]);

  const refreshAll = useCallback(async () => {
    await loadPublicData(filters);
    if (user) {
      await loadUserData();
    }
  }, [filters, loadPublicData, loadUserData, user]);

  const handleFilterChange = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleAuthSuccess = ({ token, user: loggedInUser }) => {
    setStoredToken(token);
    setUser(loggedInUser);
    setShowAuthModal(false);
    notify(`Signed in as ${loggedInUser.name}`, 'success');
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setActiveTab('dashboard');
    notify('You have been signed out.', 'success');
  };

  const handleBorrowClick = (item) => {
    if (!user) {
      setShowAuthModal(true);
      notify('Please sign in to request an item.', 'error');
      return;
    }
    setSelectedItem(item);
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`Remove "${item.title}" from the neighbourhood catalog?`)) {
      return;
    }
    try {
      await api.deleteItem(item.id);
      notify('Item removed from catalog.', 'success');
      await refreshAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const pendingIncomingCount = requestsData.incoming.filter((r) => r.status === 'pending').length;

  return (
    <div className="app-shell">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadCount={unreadCount}
        pendingIncomingCount={pendingIncomingCount}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpenAddItem={() => (user ? setShowAddItemModal(true) : setShowAuthModal(true))}
        onLogout={handleLogout}
      />

      <main className="main-content">
        {activeTab === 'dashboard' && (
          <Dashboard
            user={user}
            items={items}
            stats={stats}
            filters={filters}
            onFilterChange={handleFilterChange}
            onBorrowClick={handleBorrowClick}
            onDeleteItem={handleDeleteItem}
            onOpenAddItem={() => (user ? setShowAddItemModal(true) : setShowAuthModal(true))}
            onOpenAuth={() => setShowAuthModal(true)}
          />
        )}

        {activeTab === 'requests' && user && (
          <RequestsPanel
            incoming={requestsData.incoming}
            outgoing={requestsData.outgoing}
            onRefresh={refreshAll}
            notify={notify}
          />
        )}

        {activeTab === 'history' && user && (
          <HistoryPanel history={requestsData.history} currentUser={user} />
        )}

        {activeTab === 'notifications' && user && (
          <NotificationsPanel
            notifications={notifications}
            unreadCount={unreadCount}
            onRefresh={loadUserData}
            notify={notify}
          />
        )}
      </main>

      <footer className="footer">
        Smart Neighbourhood Item Sharing Platform • React + Express + SQLite • DevOps Lab OEE Project
      </footer>

      {showAuthModal && (
        <AuthModal onClose={() => setShowAuthModal(false)} onSuccess={handleAuthSuccess} />
      )}

      {showAddItemModal && user && (
        <AddItemModal
          user={user}
          onClose={() => setShowAddItemModal(false)}
          onSuccess={async () => {
            setShowAddItemModal(false);
            notify('Item published to the neighbourhood!', 'success');
            await refreshAll();
          }}
        />
      )}

      {selectedItem && user && (
        <ItemModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onSuccess={async () => {
            setSelectedItem(null);
            notify('Borrow request sent to the owner!', 'success');
            await refreshAll();
          }}
        />
      )}

      {toast && (
        <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
