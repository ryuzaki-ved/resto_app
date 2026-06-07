import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Shield, TrendingUp, Palette,
  CreditCard, ShoppingBag, ChefHat, AlertCircle,
  RefreshCw, List
} from 'lucide-react';
import { APP_CONFIG } from '../config/app.config';
import '../styles/Dashboard.css';

const API = APP_CONFIG.API_BASE_URL;

// Limit progress bar component
const LimitBar = ({ label, current, limit, icon }) => {
  const percentage = limit > 0 ? Math.min((current / limit) * 100, 100) : 0;
  const isWarning = percentage >= 80;
  const isFull = percentage >= 100;

  return (
    <div className="limit-bar-wrapper">
      <div className="limit-bar-header">
        <span>{icon} {label}</span>
        <span className={isFull ? 'limit-full' : isWarning ? 'limit-warning' : ''}>
          {current}/{limit === 999 ? '∞' : limit}
        </span>
      </div>
      <div className="limit-bar-track">
        <div
          className="limit-bar-fill"
          style={{
            width: `${limit === 999 ? 10 : percentage}%`,
            background: isFull ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981'
          }}
        />
      </div>
    </div>
  );
};

export default function DashboardPage({ user, business }) {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem('authToken');
  const sub = business?.currentSubscription;

  const daysLeft = business?.subscriptionEndDate
    ? Math.ceil(
        (new Date(business.subscriptionEndDate) - new Date()) /
        (1000 * 60 * 60 * 24)
      )
    : 0;

  // ==================
  // FETCH DASHBOARD DATA
  // ==================
  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);

      // Fetch dashboard summary
      const dashRes = await fetch(`${API}/business/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const dashData = await dashRes.json();
      if (dashRes.ok) setDashboardData(dashData.summary);

      // Fetch recent orders
      const ordersRes = await fetch(`${API}/orders/admin/history?status=billed`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const ordersData = await ordersRes.json();
      if (ordersRes.ok) {
        setRecentOrders(ordersData.orders?.slice(0, 5) || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    setTimeout(() => fetchDashboard(), 0);
  }, [fetchDashboard]);

  // ==================
  // SUBSCRIPTION WARNING
  // ==================
  const getSubscriptionStatus = () => {
    if (!business?.subscriptionEndDate) return null;
    if (daysLeft < 0) return { type: 'expired', message: '❌ Subscription expired! Please renew immediately.' };
    if (daysLeft <= 7) return { type: 'warning', message: `⚠️ Subscription expires in ${daysLeft} days!` };
    return { type: 'ok', message: `✅ Subscription active — ${daysLeft} days left` };
  };

  const subStatus = getSubscriptionStatus();

  // ==================
  // RESPONSIVE HELPERS
  // ==================
  const getStatsGridClasses = () => {
    return 'stats-grid';
  };

  const getActionsGridClasses = () => {
    return 'actions-grid';
  };

  return (
    <div className="dashboard">
      <div className="dashboard-container">

        {/* Welcome Header - Responsive */}
        <div className="dash-welcome responsive-header">
          <div className="welcome-content">
            <h1>Welcome back, {user.firstName}! 👋</h1>
            <p>{business?.businessName} — Admin Dashboard</p>
          </div>
          <button
            type="button"
            className="btn-icon refresh-btn"
            onClick={fetchDashboard}
            title="Refresh"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {/* ✅ Subscription Warning Banner - Responsive */}
        {subStatus && subStatus.type !== 'ok' && (
          <div className={`sub-alert sub-alert-${subStatus.type} responsive-alert`}>
            <AlertCircle size={18} />
            <span className="alert-message">{subStatus.message}</span>
            <button
              type="button"
              className="renew-link"
              onClick={() => navigate('/subscription')}
            >
              Renew Now →
            </button>
          </div>
        )}

        {/* Stats Grid - Responsive */}
        <div className={getStatsGridClasses()}>
          <div className="stat-card responsive-stat">
            <Users size={32} />
            <div>
              <h3>Staff Members</h3>
              <p className="stat-value">
                {dashboardData?.totalStaff ?? business?.totalUsers ?? 0}
                <span className="stat-limit">
                  /{dashboardData?.staffLimit === 999 ? '∞' : dashboardData?.staffLimit || 20}
                </span>
              </p>
            </div>
          </div>

          <div className="stat-card highlight responsive-stat">
            <TrendingUp size={32} />
            <div>
              <h3>Current Plan</h3>
              <p className="stat-value">
                {sub?.name || 'No Plan'}
              </p>
            </div>
          </div>

          <div className="stat-card responsive-stat">
            <List size={32} />
            <div>
              <h3>Menu Items</h3>
              <p className="stat-value">
                {dashboardData?.totalMenuItems ?? business?.totalMenuItems ?? 0}
                <span className="stat-limit">
                  /{dashboardData?.menuItemLimit === 999 ? '∞' : dashboardData?.menuItemLimit || 50}
                </span>
              </p>
            </div>
          </div>

          <div className="stat-card responsive-stat">
            <CreditCard size={32} />
            <div>
              <h3>Days Remaining</h3>
              <p className={`stat-value ${daysLeft <= 7 ? 'text-warning' : ''} ${daysLeft < 0 ? 'text-danger' : ''}`}>
                {daysLeft < 0 ? 'Expired' : `${daysLeft} days`}
              </p>
            </div>
          </div>
        </div>

        {/* ✅ Package Limits Section - Responsive */}
        {dashboardData && (
          <div className="panel limits-panel responsive-panel">
            <h2>Package {sub?.packageType || 'A'} — Usage Limits</h2>
            <div className="limits-grid">
              <LimitBar
                label="Staff Members"
                current={dashboardData.totalStaff}
                limit={dashboardData.staffLimit}
                icon="👥"
              />
              <LimitBar
                label="Menu Items"
                current={dashboardData.totalMenuItems}
                limit={dashboardData.menuItemLimit}
                icon="🍕"
              />
            </div>
            {dashboardData.remainingStaffSlots <= 3 && dashboardData.staffLimit !== 999 && (
              <p className="limit-notice">
                ⚠️ Only {dashboardData.remainingStaffSlots} staff slot(s) remaining!
                <button
                  type="button"
                  className="upgrade-link"
                  onClick={() => navigate('/subscription')}
                >
                  Upgrade Plan
                </button>
              </p>
            )}
          </div>
        )}

        {/* Action Buttons - Responsive */}
        <div className={getActionsGridClasses()}>
          <button
            type="button"
            onClick={() => navigate('/users')}
            className="action-button primary responsive-action"
          >
            <Users size={24} /> Manage Staff
          </button>
          <button
            type="button"
            onClick={() => navigate('/menus')}
            className="action-button primary responsive-action"
          >
            <ChefHat size={24} /> Manage Menu
          </button>
          <button
            type="button"
            onClick={() => navigate('/theme')}
            className="action-button primary responsive-action"
          >
            <Palette size={24} /> Customize Theme
          </button>
          <button
            type="button"
            onClick={() => navigate('/subscription')}
            className="action-button accent responsive-action"
          >
            <TrendingUp size={24} /> Upgrade Plan
          </button>
          {user.role === 'super_admin' && (
            <button
              type="button"
              onClick={() => navigate('/super-admin')}
              className="action-button success responsive-action"
            >
              <Shield size={24} /> Platform Admin
            </button>
          )}
        </div>

        {/* ✅ Recent Orders Section - Responsive */}
        <div className="panel recent-orders-panel responsive-panel">
          <div className="panel-header responsive-header">
            <h2><ShoppingBag size={20} /> Recent Orders</h2>
            <button
              type="button"
              className="btn-link"
              onClick={() => navigate('/orders')}
            >
              View All →
            </button>
          </div>

          {loading ? (
            <p className="muted">Loading orders...</p>
          ) : recentOrders.length === 0 ? (
            <p className="muted">No orders yet today</p>
          ) : (
            <div className="recent-orders-list responsive-table">
              {recentOrders.map((order) => (
                <div key={order.id} className="recent-order-row responsive-row">
                  <span className="order-number">#{order.orderNumber}</span>
                  <span>Table {order.tableNumber}</span>
                  <span className="order-items-preview">
                    {order.items?.slice(0, 2).map((item) => item.name).join(', ')}
                    {order.items?.length > 2 && ` +${order.items.length - 2} more`}
                  </span>
                  <span className="order-amount">₹{order.totalAmount}</span>
                  <span
                    className="status-badge"
                    style={{
                      background: APP_CONFIG.ORDER_STATUS[order.status]?.color + '20',
                      color: APP_CONFIG.ORDER_STATUS[order.status]?.color
                    }}
                  >
                    {APP_CONFIG.ORDER_STATUS[order.status]?.label || order.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Account Overview - Responsive */}
        <div className="info-section responsive-section">
          <h2>Account Overview</h2>
          <div className="info-boxes responsive-grid">
            <div className="info-box responsive-box">
              <h3>Your Profile</h3>
              <p><strong>Email:</strong> {user.email}</p>
              <p>
                <strong>Role:</strong>
                <span className="badge">{APP_CONFIG.ROLE_LABELS[user.role]}</span>
              </p>
            </div>
            {business && (
              <div className="info-box responsive-box">
                <h3>Subscription</h3>
                <p><strong>Plan:</strong> {sub?.name || 'Not subscribed'}</p>
                <p>
                  <strong>Package:</strong>
                  {sub?.packageType
                    ? <span className="package-badge">Package {sub.packageType}</span>
                    : ' —'
                  }
                </p>
                {business.subscriptionEndDate && (
                  <p>
                    <strong>Valid until:</strong>{' '}
                    {new Date(business.subscriptionEndDate).toLocaleDateString()}
                  </p>
                )}
                <p>
                  <strong>Status:</strong>{' '}
                  <span className={`status-text ${daysLeft < 0 ? 'text-danger' : 'text-success'}`}>
                    {daysLeft < 0 ? '❌ Expired' : '✅ Active'}
                  </span>
                </p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}