import { useState, useEffect, useCallback } from 'react';
import { ChefHat, Clock, CheckCircle, RefreshCw, History } from 'lucide-react';
import { APP_CONFIG } from '../config/app.config';
import '../styles/RolePages.css';

const API = APP_CONFIG.API_BASE_URL;

export default function KitchenPage({ user, business }) {
  const [activeOrders, setActiveOrders] = useState([]);
  const [historyOrders, setHistoryOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [error, setError] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [kitchenNote, setKitchenNote] = useState({});
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const token = localStorage.getItem('authToken');

  // ==================
  // FETCH ACTIVE ORDERS
  // ==================
  const fetchActiveOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/orders/kitchen/active`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setActiveOrders(data);
      else setError(data.error || 'Failed to load orders');
    } catch (err) {
      console.error(err);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  }, [token]);

  // ==================
  // FETCH KITCHEN HISTORY
  // ==================
  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch(
        `${API}/orders/kitchen/history?date=${selectedDate}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (res.ok) setHistoryOrders(data);
    } catch (err) {
      console.error(err);
      console.error('Failed to fetch history');
    }
  }, [token, selectedDate]);

  useEffect(() => {
    // defer to avoid synchronous setState inside effect
    setTimeout(() => fetchActiveOrders(), 0);
  }, [fetchActiveOrders]);

  useEffect(() => {
    if (showHistory) setTimeout(() => fetchHistory(), 0);
  }, [showHistory, fetchHistory, selectedDate]);

  // ==================
  // SOCKET — LISTEN FOR NEW ORDERS
  // ==================
  useEffect(() => {
    const handleNewOrder = (e) => {
      const { order } = e.detail || {};
      if (order) {
        setActiveOrders((prev) => {
          const exists = prev.find((o) => o.id === order.id);
          if (exists) return prev;
          return [order, ...prev];
        });
        // Play notification sound
        try {
          const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQoGAACBhYqFbF1fdJivrJBhS0pqm7Grl2FJTHOiuLShbVFRdqO6vbJ4');
          audio.play().catch(() => {});
        } catch (err) {
          console.error(err);
        }
      }
    };

    window.addEventListener('new_order', handleNewOrder);
    return () => window.removeEventListener('new_order', handleNewOrder);
  }, []);

  // ==================
  // UPDATE ORDER STATUS
  // ==================
  const updateStatus = async (orderId, newStatus, orderNumber) => {
    setUpdating(orderId);
    setError(null);
    try {
      const res = await fetch(`${API}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: newStatus,
          kitchenNotes: kitchenNote[orderId] || ''
        })
      });

      const data = await res.json();

      if (res.ok) {
        if (newStatus === 'ready' || newStatus === 'served') {
          // Move to history
          setActiveOrders((prev) => prev.filter((o) => o.id !== orderId));
          setHistoryOrders((prev) => [data.order, ...prev]);

          // Notify admin via socket event
          window.dispatchEvent(new CustomEvent('socket_order_ready', {
            detail: {
              message: `Order #${orderNumber} is Ready! Table ${data.order?.tableNumber}`
            }
          }));
        } else {
          // Update in active list
          setActiveOrders((prev) =>
            prev.map((o) => (o.id === orderId ? data.order : o))
          );
          window.dispatchEvent(new CustomEvent('socket_order_status_updated', {
            detail: { order: data.order }
          }));
        }
        // Clear kitchen note
        setKitchenNote((prev) => {
          const updated = { ...prev };
          delete updated[orderId];
          return updated;
        });
      } else {
        setError(data.error || 'Failed to update status');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to connect to server');
    } finally {
      setUpdating(null);
    }
  };

  // ==================
  // STATUS COLUMNS
  // ==================
  const columns = [
    {
      status: 'pending',
      label: 'New Orders',
      color: '#f59e0b',
      nextStatus: 'confirmed',
      nextLabel: 'Confirm Order'
    },
    {
      status: 'confirmed',
      label: 'Confirmed',
      color: '#3b82f6',
      nextStatus: 'preparing',
      nextLabel: 'Start Preparing'
    },
    {
      status: 'preparing',
      label: 'Preparing',
      color: '#8b5cf6',
      nextStatus: 'ready',
      nextLabel: 'Mark Ready ✅'
    }
  ];

  const getColumnOrders = (status) =>
    activeOrders.filter((o) => o.status === status);

  const getTimeDiff = (createdAt) => {
    const diff = Math.floor((new Date() - new Date(createdAt)) / 60000);
    if (diff < 1) return 'Just now';
    if (diff === 1) return '1 min ago';
    return `${diff} mins ago`;
  };

  if (loading) {
    return (
      <div className="role-page">
        <div className="loading-state">
          <div className="loader-spinner" />
          <p>Loading kitchen orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="role-page">

      {/* Header */}
      <div className="role-hero">
        <div>
          <h1><ChefHat size={28} /> Kitchen Display</h1>
          <p>{business?.businessName || APP_CONFIG.APP_NAME} · {user.firstName}</p>
        </div>
        <div className="kitchen-actions">
          <div className="kpi-badge">{activeOrders.length} active orders</div>
          <button
            type="button"
            className="btn-icon"
            onClick={fetchActiveOrders}
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
          <button
            type="button"
            className={`history-btn ${showHistory ? 'active' : ''}`}
            onClick={() => setShowHistory(!showHistory)}
          >
            <History size={16} />
            {showHistory ? 'Hide History' : 'Order History'}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="toast-error">
          ❌ {error}
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* ✅ Kitchen History Section */}
      {showHistory && (
        <section className="panel history-panel">
          <div className="panel-header">
            <h2><History size={20} /> Order History</h2>
            <div className="history-controls">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="date-input"
              />
              <button
                type="button"
                className="btn-icon"
                onClick={fetchHistory}
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          {historyOrders.length === 0 ? (
            <p className="muted">No completed orders for this date</p>
          ) : (
            <div className="history-list">
              {historyOrders.map((order) => (
                <div key={order.id} className="history-card">
                  <div className="history-card-head">
                    <span className="order-number">#{order.orderNumber}</span>
                    <span>Table {order.tableNumber}</span>
                    <span
                      className="status-badge"
                      style={{
                        background: APP_CONFIG.ORDER_STATUS[order.status]?.color + '20',
                        color: APP_CONFIG.ORDER_STATUS[order.status]?.color
                      }}
                    >
                      {APP_CONFIG.ORDER_STATUS[order.status]?.label || order.status}
                    </span>
                    <span className="order-time">
                      {order.readyAt
                        ? `Ready at ${new Date(order.readyAt).toLocaleTimeString()}`
                        : new Date(order.createdAt).toLocaleTimeString()
                      }
                    </span>
                  </div>
                  <div className="history-items">
                    {order.items?.map((item, i) => (
                      <span key={i} className="history-item-chip">
                        {item.quantity}× {item.name}
                      </span>
                    ))}
                  </div>
                  {order.kitchenNotes && (
                    <p className="kitchen-note-display">
                      📝 {order.kitchenNotes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Active Orders — 3 Column Layout */}
      <div className="kitchen-columns">
        {columns.map((col) => {
          const colOrders = getColumnOrders(col.status);
          return (
            <section key={col.status} className="panel kitchen-col">
              <h2
                className="col-title"
                style={{ borderBottom: `3px solid ${col.color}`, color: col.color }}
              >
                {col.label}
                <span className="col-count">{colOrders.length}</span>
              </h2>

              {colOrders.length === 0 ? (
                <p className="muted">No orders</p>
              ) : (
                colOrders.map((order) => (
                  <div
                    key={order.id}
                    className="kitchen-card"
                    style={{ borderLeft: `4px solid ${col.color}` }}
                  >
                    {/* Card Header */}
                    <div className="kitchen-card-head">
                      <strong>Table {order.tableNumber}</strong>
                      <span className="order-num">#{order.orderNumber}</span>
                      <span className="order-time-ago">
                        <Clock size={12} />
                        {getTimeDiff(order.createdAt)}
                      </span>
                    </div>

                    {/* Waiter Info */}
                    {order.waiter && (
                      <div className="waiter-info">
                        👨‍🍳 {order.waiter.firstName} {order.waiter.lastName}
                      </div>
                    )}

                    {/* Order Items */}
                    <ul className="kitchen-items">
                      {order.items?.map((item, i) => (
                        <li key={i} className="kitchen-item">
                          <span className={`veg-dot ${item.isVeg ? 'veg' : 'nonveg'}`} />
                          <span>{item.quantity}× {item.name}</span>
                          {item.specialInstructions && (
                            <span className="item-note">
                              📝 {item.specialInstructions}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>

                    {/* Special Instructions */}
                    {order.specialInstructions && (
                      <div className="order-special-note">
                        ⚠️ {order.specialInstructions}
                      </div>
                    )}

                    {/* Kitchen Note Input */}
                    <input
                      type="text"
                      placeholder="Add kitchen note..."
                      value={kitchenNote[order.id] || ''}
                      onChange={(e) =>
                        setKitchenNote((prev) => ({
                          ...prev,
                          [order.id]: e.target.value
                        }))
                      }
                      className="kitchen-note-input"
                    />

                    {/* Action Button */}
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() =>
                        updateStatus(order.id, col.nextStatus, order.orderNumber)
                      }
                      disabled={updating === order.id}
                      style={{ background: col.color }}
                    >
                      {updating === order.id ? (
                        'Updating...'
                      ) : col.status === 'preparing' ? (
                        <><CheckCircle size={16} /> {col.nextLabel}</>
                      ) : (
                        col.nextLabel
                      )}
                    </button>
                  </div>
                ))
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}