import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Settings, Home, Users, Shield, Utensils, ChefHat, List, Bell, AlertCircle } from 'lucide-react';
import { APP_CONFIG } from '../config/app.config';
import '../styles/Header.css';

export default function Header({ user, business, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();

  // ✅ New — notification state
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [subscriptionWarning, setSubscriptionWarning] = useState(null);

  // ✅ New — check subscription warning
  useEffect(() => {
    if (business?.subscriptionEndDate) {
      const now = new Date();
      const endDate = new Date(business.subscriptionEndDate);
      const daysLeft = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));

      if (daysLeft <= 7 && daysLeft >= 0) {
        setTimeout(() => setSubscriptionWarning(`⚠️ Subscription expires in ${daysLeft} days!`), 0);
      } else if (daysLeft < 0) {
        setTimeout(() => setSubscriptionWarning('❌ Subscription expired! Please renew.'), 0);
      }
    }
  }, [business]);

  // ✅ New — listen for socket notifications
  const addNotification = (message, type) => {
    const newNotif = {
      id: Date.now(),
      message,
      type,
      time: new Date().toLocaleTimeString()
    };
    setNotifications((prev) => [newNotif, ...prev].slice(0, 10));
  };

  // ✅ New — listen for socket notifications
  useEffect(() => {
    const handleNewOrder = (data) => {
      addNotification('🔔 ' + data.message, 'order');
    };
    const handleOrderReady = (data) => {
      addNotification('✅ ' + data.message, 'ready');
    };
    const handleOrderCancelled = (data) => {
      addNotification('❌ ' + data.message, 'cancelled');
    };
    const handleBillGenerated = (data) => {
      addNotification('💰 ' + data.message, 'bill');
    };

    window.addEventListener('socket_new_order', handleNewOrder);
    window.addEventListener('socket_order_ready', handleOrderReady);
    window.addEventListener('socket_order_cancelled', handleOrderCancelled);
    window.addEventListener('socket_bill_generated', handleBillGenerated);

    return () => {
      window.removeEventListener('socket_new_order', handleNewOrder);
      window.removeEventListener('socket_order_ready', handleOrderReady);
      window.removeEventListener('socket_order_cancelled', handleOrderCancelled);
      window.removeEventListener('socket_bill_generated', handleBillGenerated);
    };
  }, []);

  const clearNotifications = () => {
    setNotifications([]);
    setShowNotifications(false);
  };

  const nav = (path, label, icon) => (
    <button
      type="button"
      onClick={() => navigate(path)}
      className={`nav-item ${location.pathname === path ? 'active' : ''}`}
    >
      {icon} {label}
    </button>
  );

  return (
    <>
      {/* ✅ New — subscription warning banner */}
      {subscriptionWarning && (
        <div className="subscription-warning-banner">
          <AlertCircle size={16} />
          <span>{subscriptionWarning}</span>
          <button
            type="button"
            onClick={() => navigate('/subscription')}
            className="renew-btn"
          >
            Renew Now
          </button>
          <button
            type="button"
            className="close-warning"
            onClick={() => setSubscriptionWarning(null)}
          >
            ✕
          </button>
        </div>
      )}

      <header className="app-header">
        <div className="header-content">

          {/* Logo */}
          <button type="button" className="logo" onClick={() => navigate('/')}>
            <span className="logo-icon">{APP_CONFIG.APP_LOGO}</span>
            <span className="logo-text">
              {business?.businessName || APP_CONFIG.APP_NAME}
            </span>
          </button>

          {/* Navigation */}
          <nav className="nav-menu">
            {nav('/', 'Home', <Home size={18} />)}
            {user.role === 'waiter' && nav('/waiter', 'Orders', <Utensils size={18} />)}
            {user.role === 'kitchen_staff' && nav('/kitchen', 'Kitchen', <ChefHat size={18} />)}
            {['admin', 'super_admin'].includes(user.role) && (
              <>
                {nav('/dashboard', 'Dashboard', <Home size={18} />)}
                {nav('/menus', 'Menu', <List size={18} />)}
                {nav('/users', 'Users', <Users size={18} />)}
                {nav('/theme', 'Settings', <Settings size={18} />)}
              </>
            )}
            {user.role === 'super_admin' && nav('/super-admin', 'Platform', <Shield size={18} />)}
          </nav>

          {/* Right side — notifications + user info */}
          <div className="user-info">

            {/* ✅ New — notification bell */}
            <div className="notification-wrapper">
              <button
                type="button"
                className="notification-btn"
                onClick={() => setShowNotifications(!showNotifications)}
              >
                <Bell size={18} />
                {notifications.length > 0 && (
                  <span className="notification-badge">
                    {notifications.length}
                  </span>
                )}
              </button>

              {/* Notification dropdown */}
              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <span>Notifications</span>
                    <button
                      type="button"
                      onClick={clearNotifications}
                      className="clear-notif-btn"
                    >
                      Clear All
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="no-notifications">
                      No new notifications
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className={`notification-item notif-${notif.type}`}
                      >
                        <span className="notif-message">{notif.message}</span>
                        <span className="notif-time">{notif.time}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <span className="user-role">
              {APP_CONFIG.ROLE_LABELS[user.role] || user.role}
            </span>
            <span className="user-name">{user.firstName}</span>
            <button
              type="button"
              onClick={() => { onLogout(); navigate('/login'); }}
              className="logout-btn"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>
    </>
  );
}