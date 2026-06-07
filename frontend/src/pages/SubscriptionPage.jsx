import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Loader, Check, Database, Crown, Sparkles,
  AlertCircle, Users, Utensils, LayoutList
} from 'lucide-react';
import { APP_CONFIG } from '../config/app.config';
import '../styles/Subscription.css';

const API = APP_CONFIG.API_BASE_URL;

const PLAN_ICONS = {
  'Package A': Database,
  'Package B': Crown,
  'Package C': Sparkles
};

export default function SubscriptionPage({ user, business }) {
  // keep reference to avoid unused prop warning
  void user;
  const navigate = useNavigate();
  const [dbPlans, setDbPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [error, setError] = useState(null);
  const [demoLoading, setDemoLoading] = useState(false);

  const token = localStorage.getItem('authToken');

  // ==================
  // FETCH PLANS FROM DB
  // ==================
  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const res = await fetch(`${API}/subscriptions`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) setDbPlans(data);
        } catch (err) {
          console.error(err);
          setError('Failed to load plans. Please check your connection.');
        }
    };
    fetchPlans();
  }, [token]);

  // ==================
  // SELECT PLAN
  // ==================
  const handleSelectPlan = async (plan) => {
    setSelectedPlan(plan.name);
    setLoading(true);
    setError(null);
    try {
      // Find matching plan from DB
      const match = dbPlans.find(
        (s) => s.packageType === plan.packageType ||
               s.name === plan.name
      );

      if (match) {
        navigate('/payment', { state: { subscription: match } });
      } else {
        setError(
          'Plan not found in database. Please run the seed command first:\n' +
          'POST /api/subscriptions/seed/packages'
        );
      }
    } finally {
      setLoading(false);
      setSelectedPlan(null);
    }
  };

  // ==================
  // DEMO MODE
  // ==================
  const handleDemo = async () => {
    setDemoLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API}/business/activate-demo`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('business', JSON.stringify(data.business));
        window.location.href = '/dashboard';
      } else {
        setError(data.error || 'Error activating demo mode.');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to connect to server.');
    } finally {
      setDemoLoading(false);
    }
  };

  const hasSub = business?.currentSubscription?.name;
  const currentPackage = business?.currentSubscription?.packageType;

  // ==================
  // SUBSCRIPTION WARNING
  // ==================
  const getDaysLeft = () => {
    if (!business?.subscriptionEndDate) return null;
    return Math.ceil(
      (new Date(business.subscriptionEndDate) - new Date()) /
      (1000 * 60 * 60 * 24)
    );
  };

  const daysLeft = getDaysLeft();

  return (
    <div className="subscription-container">

      {/* Header */}
      <div className="subscription-header">
        <h1>Choose Your Plan</h1>
        <p>Restaurant management — pick what fits your business</p>

        {/* Current Plan Notice */}
        {hasSub && (
          <div className="current-plan-note">
            <Check size={16} />
            Current plan: <strong>{hasSub}</strong>
            {daysLeft !== null && (
              <span className={daysLeft <= 7 ? 'expiry-warning' : 'expiry-ok'}>
                {daysLeft < 0
                  ? ' — ❌ Expired!'
                  : ` — ${daysLeft} days left`}
              </span>
            )}
          </div>
        )}

        {/* Subscription Expiry Warning */}
        {daysLeft !== null && daysLeft <= 7 && (
          <div className="expiry-alert">
            <AlertCircle size={18} />
            {daysLeft < 0
              ? '❌ Your subscription has expired. Please renew to restore access.'
              : `⚠️ Your subscription expires in ${daysLeft} days. Renew now to avoid interruption.`}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="error-alert">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* Demo Button */}
        <div style={{ marginTop: '20px' }}>
          <button
            type="button"
            className="select-button demo-btn"
            onClick={handleDemo}
            disabled={demoLoading}
          >
            {demoLoading
              ? <Loader size={18} className="spinner" />
              : <><Sparkles size={18} /> Explore Free Demo</>
            }
          </button>
          <p style={{ marginTop: '8px', fontSize: '0.9rem', color: '#6b5b4f' }}>
            Experience features in read-only mode — no credit card required.
          </p>
        </div>
      </div>

      {/* Plans Grid */}
      <div className="subscription-grid">
        {APP_CONFIG.SUBSCRIPTION_PLANS.map((plan) => {
          const Icon = PLAN_ICONS[plan.name] || Database;
          const isCurrentPlan = currentPackage === plan.packageType;
          const isExpired = daysLeft !== null && daysLeft < 0;

          return (
            <div
              key={plan.name}
              className={`subscription-card ${plan.recommended ? 'recommended' : ''} ${isCurrentPlan ? 'current-plan' : ''}`}
            >
              {/* Badges */}
              {plan.recommended && !isCurrentPlan && (
                <div className="badge">Most Popular</div>
              )}
              {isCurrentPlan && (
                <div className="badge current-badge">
                  {isExpired ? '❌ Expired' : '✅ Current Plan'}
                </div>
              )}

              {/* Icon */}
              <div className="card-icon"><Icon size={32} /></div>

              {/* Header */}
              <div className="card-header">
                <h2>{plan.name}</h2>
                <p className="plan-tagline">{plan.tagline}</p>
                <div className="price">
                  {plan.price === null ? (
                    <span className="amount">Price TBD</span>
                  ) : (
                    <>
                      <span className="amount">₹{plan.price}</span>
                      <span className="period">/{plan.period}</span>
                    </>
                  )}
                </div>
              </div>

              {/* ✅ Package Limits */}
              <div className="plan-limits">
                <div className="limit-item">
                  <Users size={14} />
                  <span>
                    {plan.limits.userLimit === 999
                      ? 'Unlimited Staff'
                      : `Up to ${plan.limits.userLimit} Staff`}
                  </span>
                </div>
                <div className="limit-item">
                  <Utensils size={14} />
                  <span>
                    {plan.limits.menuItemLimit === 999
                      ? 'Unlimited Menu Items'
                      : `Up to ${plan.limits.menuItemLimit} Menu Items`}
                  </span>
                </div>
                <div className="limit-item">
                  <LayoutList size={14} />
                  <span>
                    {plan.limits.tableLimit === 999
                      ? 'Unlimited Tables'
                      : `Up to ${plan.limits.tableLimit} Tables`}
                  </span>
                </div>
              </div>

              {/* Features */}
              <div className="features-list">
                {plan.features.map((feature, idx) => (
                  <div key={idx} className="feature-item">
                    <Check size={16} />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              {/* ✅ Feature Highlights */}
              <div className="highlights-grid">
                <div className={`highlight-item ${plan.highlights.hasReports ? 'active' : 'inactive'}`}>
                  📊 Reports
                </div>
                <div className={`highlight-item ${plan.highlights.hasInventory ? 'active' : 'inactive'}`}>
                  📦 Inventory
                </div>
                <div className={`highlight-item ${plan.highlights.hasOnlineOrdering ? 'active' : 'inactive'}`}>
                  🛵 Online Orders
                </div>
                <div className={`highlight-item ${plan.highlights.hasPrioritySupport ? 'active' : 'inactive'}`}>
                  🎯 Priority Support
                </div>
              </div>

              {/* Select Button */}
              <button
                type="button"
                onClick={() => handleSelectPlan(plan)}
                disabled={loading || (isCurrentPlan && !isExpired)}
                className={`select-button ${isCurrentPlan && !isExpired ? 'current-btn' : ''}`}
              >
                {loading && selectedPlan === plan.name ? (
                  <Loader size={18} className="spinner" />
                ) : isCurrentPlan && !isExpired ? (
                  '✅ Current Plan'
                ) : isCurrentPlan && isExpired ? (
                  '🔄 Renew Plan'
                ) : (
                  'Choose Plan →'
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Compare Plans */}
      <div className="compare-section">
        <h2>Package Comparison</h2>
        <div className="compare-table">
          <table>
            <thead>
              <tr>
                <th>Feature</th>
                <th>Package A</th>
                <th>Package B</th>
                <th>Package C</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>👥 Staff Members</td>
                <td>20</td>
                <td>50</td>
                <td>Unlimited</td>
              </tr>
              <tr>
                <td>🍕 Menu Items</td>
                <td>50</td>
                <td>150</td>
                <td>Unlimited</td>
              </tr>
              <tr>
                <td>🪑 Tables</td>
                <td>10</td>
                <td>30</td>
                <td>Unlimited</td>
              </tr>
              <tr>
                <td>🍳 Kitchen Display</td>
                <td>✅</td>
                <td>✅</td>
                <td>✅</td>
              </tr>
              <tr>
                <td>📊 Reports</td>
                <td>❌</td>
                <td>✅</td>
                <td>✅</td>
              </tr>
              <tr>
                <td>📦 Inventory</td>
                <td>❌</td>
                <td>✅</td>
                <td>✅</td>
              </tr>
              <tr>
                <td>🛵 Online Orders</td>
                <td>❌</td>
                <td>❌</td>
                <td>✅</td>
              </tr>
              <tr>
                <td>🎯 Priority Support</td>
                <td>❌</td>
                <td>❌</td>
                <td>✅</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}