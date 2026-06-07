import { useState, useEffect, useCallback } from 'react';
import { ShoppingCart, Plus, Utensils, Minus, Send, RefreshCw } from 'lucide-react';
import { APP_CONFIG } from '../config/app.config';
import '../styles/RolePages.css';

const API = APP_CONFIG.API_BASE_URL;

export default function WaiterPage({ user, business }) {
  const [tableNo, setTableNo] = useState('1');
  const [cart, setCart] = useState({});
  const [orders, setOrders] = useState([]);
  const [menuByCategory, setMenuByCategory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [expandedDescriptions, setExpandedDescriptions] = useState({});
  const [activeCategory, setActiveCategory] = useState(null);

  const token = localStorage.getItem('authToken');

  // ==================
  // FETCH MENU
  // ==================
  const fetchMenu = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/menu-items/by-category`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setMenuByCategory(data);
        if (data.length > 0) setActiveCategory(data[0].id);
      } else {
        setError(data.error || 'Failed to load menu');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  }, [token]);

  // ==================
  // FETCH ORDERS
  // ==================
  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch(`${API}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setOrders(data);
    } catch (err) {
      console.error(err);
      console.error('Failed to fetch orders');
    }
  }, [token]);

  useEffect(() => {
    // run fetches in microtask to avoid sync setState inside effect
    setTimeout(() => {
      fetchMenu();
      fetchOrders();
    }, 0);
  }, [fetchMenu, fetchOrders]);

  // ==================
  // SOCKET — LISTEN FOR ORDER UPDATES
  // ==================
  useEffect(() => {
    const handleOrderReady = (e) => {
      const { order } = e.detail;
      setOrders((prev) =>
        prev.map((o) => o.id === order.id ? order : o)
      );
      // Show notification
      window.dispatchEvent(new CustomEvent('socket_order_ready', {
        detail: { message: `Order #${order.orderNumber} - Table ${order.tableNumber} is Ready!` }
      }));
    };

    const handleOrderStatusUpdated = (e) => {
      const { order } = e.detail;
      setOrders((prev) =>
        prev.map((o) => o.id === order.id ? order : o)
      );
    };

    window.addEventListener('order_ready', handleOrderReady);
    window.addEventListener('order_status_updated', handleOrderStatusUpdated);

    return () => {
      window.removeEventListener('order_ready', handleOrderReady);
      window.removeEventListener('order_status_updated', handleOrderStatusUpdated);
    };
  }, []);

  // ==================
  // CART FUNCTIONS
  // ==================
  const addItem = (item) => {
    if (!item.isAvailable) return;
    setCart((c) => ({
      ...c,
      [item.id]: {
        ...item,
        qty: (c[item.id]?.qty || 0) + 1
      }
    }));
  };

  const removeItem = (itemId) => {
    setCart((c) => {
      const updated = { ...c };
      if (updated[itemId]?.qty > 1) {
        updated[itemId] = { ...updated[itemId], qty: updated[itemId].qty - 1 };
      } else {
        delete updated[itemId];
      }
      return updated;
    });
  };

  const clearCart = () => setCart({});

  const total = Object.values(cart).reduce((sum, item) => {
    const price = item.discountPrice || item.price;
    return sum + price * item.qty;
  }, 0);

  const tax = parseFloat((total * APP_CONFIG.TAX_RATE).toFixed(2));
  const grandTotal = parseFloat((total + tax).toFixed(2));

  // ==================
  // SEND ORDER TO KITCHEN
  // ==================
  const sendToKitchen = async () => {
    if (!Object.keys(cart).length) return;
    setSending(true);
    setError(null);

    try {
      const items = Object.values(cart).map((item) => ({
        menuItemId: item.id,
        quantity: item.qty,
        specialInstructions: ''
      }));

      const res = await fetch(`${API}/orders`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          tableNumber: tableNo,
          orderType: 'dine_in',
          items,
          specialInstructions
        })
      });

      const data = await res.json();

      if (res.ok) {
        setOrders((prev) => [data.order, ...prev]);
        setCart({});
        setSpecialInstructions('');
        setSent(true);
        setTimeout(() => setSent(false), 3000);

        // Notify via socket event
        window.dispatchEvent(new CustomEvent('socket_new_order', {
          detail: { message: `New Order #${data.order.orderNumber} - Table ${tableNo}` }
        }));
      } else {
        setError(data.error || 'Failed to place order');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to connect to server');
    } finally {
      setSending(false);
    }
  };

  // ==================
  // READ MORE TOGGLE
  // ==================
  const toggleDescription = (itemId) => {
    setExpandedDescriptions((prev) => ({
      ...prev,
      [itemId]: !prev[itemId]
    }));
  };

  // ==================
  // GET STATUS COLOR
  // ==================
  const getStatusStyle = (status) => {
    const statusConfig = APP_CONFIG.ORDER_STATUS[status] || {};
    return { color: statusConfig.color || '#6b7280' };
  };

  // ==================
  // ACTIVE CATEGORY ITEMS
  // ==================
  const activeCategoryData = menuByCategory.find((c) => c.id === activeCategory);

  if (loading) {
    return (
      <div className="role-page">
        <div className="loading-state">
          <div className="loader-spinner" />
          <p>Loading menu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="role-page">

      {/* Header */}
      <div className="role-hero">
        <div>
          <h1><Utensils size={28} /> Waiter Station</h1>
          <p>{business?.businessName || APP_CONFIG.APP_NAME} · {user.firstName}</p>
        </div>
        <div className="table-select">
          <label>Table No:</label>
          <input
            type="number"
            min="1"
            max="100"
            value={tableNo}
            onChange={(e) => setTableNo(e.target.value)}
            className="table-input"
          />
        </div>
      </div>

      {/* Success Toast */}
      {sent && (
        <div className="toast-success">
          ✅ Order sent to kitchen successfully!
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="toast-error">
          ❌ {error}
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      <div className="role-grid">

        {/* LEFT — Menu */}
        <section className="panel">
          <div className="panel-header">
            <h2>Menu</h2>
            <button
              type="button"
              className="btn-icon"
              onClick={fetchMenu}
              title="Refresh menu"
            >
              <RefreshCw size={16} />
            </button>
          </div>

          {/* Category Tabs */}
          {menuByCategory.length === 0 ? (
            <p className="muted">No menu items available</p>
          ) : (
            <>
              <div className="category-tabs">
                {menuByCategory.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    className={`category-tab ${activeCategory === category.id ? 'active' : ''}`}
                    onClick={() => setActiveCategory(category.id)}
                  >
                    {category.name}
                    <span className="category-count">
                      {category.items?.length || 0}
                    </span>
                  </button>
                ))}
              </div>

              {/* Menu Items Grid */}
              <div className="menu-grid">
                {activeCategoryData?.items?.map((item) => (
                  <div
                    key={item.id}
                    className={`menu-item-card ${!item.isAvailable ? 'unavailable' : ''}`}
                  >
                    {/* Veg/Non-veg indicator */}
                    <span className={`veg-indicator ${item.isVeg ? 'veg' : 'nonveg'}`}>
                      {item.isVeg ? '🟢' : '🔴'}
                    </span>

                    <div className="menu-item-info">
                      <span className="menu-name">{item.name}</span>

                      {/* ✅ Read More Description */}
                      {item.description && (
                        <div className="menu-description">
                          <p className={expandedDescriptions[item.id] ? 'expanded' : 'collapsed'}>
                            {item.description}
                          </p>
                          {item.description.length > 80 && (
                            <button
                              type="button"
                              className="read-more-btn"
                              onClick={() => toggleDescription(item.id)}
                            >
                              {expandedDescriptions[item.id] ? 'Read Less ▲' : 'Read More ▼'}
                            </button>
                          )}
                        </div>
                      )}

                      <div className="menu-item-footer">
                        <div className="menu-prices">
                          {item.discountPrice ? (
                            <>
                              <span className="price-original">₹{item.price}</span>
                              <span className="price-discount">₹{item.discountPrice}</span>
                            </>
                          ) : (
                            <span className="menu-price">₹{item.price}</span>
                          )}
                        </div>

                        {/* Spice level */}
                        {item.spiceLevel && (
                          <span className="spice-level">
                            {item.spiceLevel === 'mild' && '🌶️'}
                            {item.spiceLevel === 'medium' && '🌶️🌶️'}
                            {item.spiceLevel === 'hot' && '🌶️🌶️🌶️'}
                            {item.spiceLevel === 'extra_hot' && '🌶️🌶️🌶️🌶️'}
                          </span>
                        )}
                      </div>

                      {!item.isAvailable && (
                        <span className="unavailable-label">Not Available</span>
                      )}
                    </div>

                    {/* Add/Remove buttons */}
                    {item.isAvailable && (
                      <div className="item-controls">
                        {cart[item.id] ? (
                          <div className="qty-controls">
                            <button
                              type="button"
                              className="qty-btn"
                              onClick={() => removeItem(item.id)}
                            >
                              <Minus size={14} />
                            </button>
                            <span className="qty-display">{cart[item.id].qty}</span>
                            <button
                              type="button"
                              className="qty-btn"
                              onClick={() => addItem(item)}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="add-btn"
                            onClick={() => addItem(item)}
                          >
                            <Plus size={16} /> Add
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* RIGHT — Cart */}
        <section className="panel panel-accent">
          <h2><ShoppingCart size={20} /> Cart — Table {tableNo}</h2>

          {Object.keys(cart).length === 0 ? (
            <p className="muted">Tap items to add</p>
          ) : (
            <>
              <ul className="cart-list">
                {Object.values(cart).map((item) => {
                  const price = item.discountPrice || item.price;
                  return (
                    <li key={item.id} className="cart-item">
                      <div className="cart-item-info">
                        <span className={`veg-dot ${item.isVeg ? 'veg' : 'nonveg'}`} />
                        <span className="cart-item-name">{item.name}</span>
                      </div>
                      <div className="cart-item-controls">
                        <button
                          type="button"
                          className="qty-btn small"
                          onClick={() => removeItem(item.id)}
                        >
                          <Minus size={12} />
                        </button>
                        <span>{item.qty}</span>
                        <button
                          type="button"
                          className="qty-btn small"
                          onClick={() => addItem(item)}
                        >
                          <Plus size={12} />
                        </button>
                        <span className="cart-item-price">
                          ₹{price * item.qty}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Special Instructions */}
              <div className="special-instructions">
                <label>Special Instructions:</label>
                <textarea
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="No onion, less spicy..."
                  rows={2}
                />
              </div>

              {/* Bill Summary */}
              <div className="bill-summary">
                <div className="bill-row">
                  <span>Subtotal</span>
                  <span>₹{total.toFixed(2)}</span>
                </div>
                <div className="bill-row">
                  <span>GST (9%)</span>
                  <span>₹{tax}</span>
                </div>
                <div className="bill-row total">
                  <strong>Total</strong>
                  <strong>₹{grandTotal}</strong>
                </div>
              </div>
            </>
          )}

          <div className="cart-actions">
            {Object.keys(cart).length > 0 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={clearCart}
              >
                Clear Cart
              </button>
            )}
            <button
              type="button"
              className="btn-primary"
              onClick={sendToKitchen}
              disabled={!Object.keys(cart).length || sending}
            >
              {sending ? (
                'Sending...'
              ) : (
                <><Send size={18} /> Send to Kitchen</>
              )}
            </button>
          </div>
        </section>
      </div>

      {/* Recent Orders */}
      <section className="panel">
        <div className="panel-header">
          <h2>My Orders Today</h2>
          <button
            type="button"
            className="btn-icon"
            onClick={fetchOrders}
            title="Refresh orders"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {orders.length === 0 ? (
          <p className="muted">No orders placed yet</p>
        ) : (
          <ul className="orders-list">
            {orders.map((o) => (
              <li key={o.id} className="order-row">
                <div className="order-info">
                  <strong>#{o.orderNumber}</strong>
                  <span>Table {o.tableNumber}</span>
                </div>
                <div className="order-meta">
                  <span style={getStatusStyle(o.status)} className="order-status">
                    {o.status}
                  </span>
                  <small className="muted">{new Date(o.createdAt).toLocaleTimeString()}</small>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}