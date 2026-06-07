import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Trash, Edit2, Check, Loader, LayoutList,
  AlertCircle, RefreshCw
} from 'lucide-react';
import { APP_CONFIG } from '../config/app.config';

const API = APP_CONFIG.API_BASE_URL;

// Category and spice lists removed (not referenced)

const DEFAULT_ITEM_FORM = {
  name: '',
  description: '',
  price: '',
  discountPrice: '',
  imageUrl: '',
  isVeg: true,
  spiceLevel: '',
  preparationTime: '',
  calories: '',
  allergens: [],
  tags: [],
  isAvailable: true
};

const DEFAULT_MENU_FORM = {
  name: '',
  description: ''
};

export default function MenuPage({ business }) {
  // ── Menu Categories ──
  const [menus, setMenus] = useState([]);
  const [loadingMenus, setLoadingMenus] = useState(true);
  const [menuForm, setMenuForm] = useState(DEFAULT_MENU_FORM);
  const [editingMenuId, setEditingMenuId] = useState(null);
  const [savingMenu, setSavingMenu] = useState(false);
  const [showMenuForm, setShowMenuForm] = useState(false);

  // ── Menu Items ──
  const [menuItems, setMenuItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [itemForm, setItemForm] = useState(DEFAULT_ITEM_FORM);
  const [editingItemId, setEditingItemId] = useState(null);
  const [savingItem, setSavingItem] = useState(false);
  const [showItemForm, setShowItemForm] = useState(false);
  const [selectedMenuId, setSelectedMenuId] = useState(null);
  const [activeMenuTab, setActiveMenuTab] = useState(null);

  // ── UI State ──
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [expandedDescriptions, setExpandedDescriptions] = useState({});
  const [limits, setLimits] = useState(null);

  const token = localStorage.getItem('authToken');

  // ==================
  // FETCH MENUS
  // ==================
  const fetchMenus = useCallback(async () => {
    setLoadingMenus(true);
    try {
      const res = await fetch(`${API}/menus`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setMenus(data);
        if (data.length > 0 && !activeMenuTab) {
          setActiveMenuTab(data[0].id);
        }
      } else {
        setError(data.error || 'Failed to load menus');
      }
    } catch {
      setError('Failed to connect to server');
    } finally {
      setLoadingMenus(false);
    }
  }, [token, activeMenuTab]);

  // ==================
  // FETCH MENU ITEMS
  // ==================
  const fetchMenuItems = useCallback(async (menuId) => {
    if (!menuId) return;
    setLoadingItems(true);
    try {
      const res = await fetch(`${API}/menu-items?menuId=${menuId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setMenuItems(data);
      else setError(data.error || 'Failed to load items');
    } catch {
      setError('Failed to connect to server');
    } finally {
      setLoadingItems(false);
    }
  }, [token]);

  // ==================
  // FETCH LIMITS
  // ==================
  const fetchLimits = useCallback(async () => {
    try {
      const res = await fetch(`${API}/users/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setLimits(data);
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  useEffect(() => {
    // defer fetches to avoid sync setState inside effect
    setTimeout(() => {
      fetchMenus();
      fetchLimits();
    }, 0);
  }, [fetchMenus, fetchLimits]);

  useEffect(() => {
    if (activeMenuTab) {
      setTimeout(() => fetchMenuItems(activeMenuTab), 0);
    }
  }, [activeMenuTab, fetchMenuItems]);

  // silence unused selectedMenuId and its setter (kept for future use)
  void selectedMenuId;
  void setSelectedMenuId;

  const showSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3000);
  };

  // ==================
  // MENU CATEGORY CRUD
  // ==================
  const handleMenuSubmit = async (e) => {
    e.preventDefault();
    setSavingMenu(true);
    setError(null);
    try {
      const url = editingMenuId
        ? `${API}/menus/${editingMenuId}`
        : `${API}/menus`;
      const method = editingMenuId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(menuForm)
      });
      const data = await res.json();

      if (res.ok) {
        showSuccess(editingMenuId ? 'Category updated!' : 'Category created!');
        setMenuForm(DEFAULT_MENU_FORM);
        setEditingMenuId(null);
        setShowMenuForm(false);
        await fetchMenus();
      } else {
        setError(data.error || 'Failed to save category');
      }
    } catch {
      setError('Failed to connect to server');
    } finally {
      setSavingMenu(false);
    }
  };

  const handleMenuEdit = (menu) => {
    setEditingMenuId(menu.id);
    setMenuForm({ name: menu.name, description: menu.description || '' });
    setShowMenuForm(true);
  };

  const handleMenuDelete = async (id) => {
    if (!window.confirm('Delete this category? All items must be removed first.')) return;
    setError(null);
    try {
      const res = await fetch(`${API}/menus/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess('Category deleted!');
        await fetchMenus();
        if (activeMenuTab === id) setActiveMenuTab(null);
      } else {
        setError(data.error || 'Failed to delete category');
      }
    } catch {
      setError('Failed to connect to server');
    }
  };

  // ==================
  // MENU ITEM CRUD
  // ==================
  const handleItemSubmit = async (e) => {
    e.preventDefault();
    setSavingItem(true);
    setError(null);
    try {
      const url = editingItemId
        ? `${API}/menu-items/${editingItemId}`
        : `${API}/menu-items`;
      const method = editingItemId ? 'PUT' : 'POST';

      const body = {
        ...itemForm,
        menuId: activeMenuTab,
        price: parseFloat(itemForm.price),
        discountPrice: itemForm.discountPrice
          ? parseFloat(itemForm.discountPrice)
          : null,
        preparationTime: itemForm.preparationTime
          ? parseInt(itemForm.preparationTime)
          : null,
        calories: itemForm.calories
          ? parseInt(itemForm.calories)
          : null,
        spiceLevel: itemForm.spiceLevel || null
      };

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const data = await res.json();

      if (res.ok) {
        showSuccess(editingItemId ? 'Item updated!' : 'Item added!');
        setItemForm(DEFAULT_ITEM_FORM);
        setEditingItemId(null);
        setShowItemForm(false);
        await fetchMenuItems(activeMenuTab);
        await fetchLimits();
      } else {
        setError(data.error || 'Failed to save item');
      }
    } catch {
      setError('Failed to connect to server');
    } finally {
      setSavingItem(false);
    }
  };

  const handleItemEdit = (item) => {
    setEditingItemId(item.id);
    setItemForm({
      name: item.name || '',
      description: item.description || '',
      price: item.price || '',
      discountPrice: item.discountPrice || '',
      imageUrl: item.imageUrl || '',
      isVeg: item.isVeg !== undefined ? item.isVeg : true,
      spiceLevel: item.spiceLevel || '',
      preparationTime: item.preparationTime || '',
      calories: item.calories || '',
      allergens: item.allergens || [],
      tags: item.tags || [],
      isAvailable: item.isAvailable !== undefined ? item.isAvailable : true
    });
    setShowItemForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleItemDelete = async (id) => {
    if (!window.confirm('Delete this menu item?')) return;
    setError(null);
    try {
      const res = await fetch(`${API}/menu-items/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess('Item deleted!');
        await fetchMenuItems(activeMenuTab);
        await fetchLimits();
      } else {
        setError(data.error || 'Failed to delete item');
      }
    } catch {
      setError('Failed to connect to server');
    }
  };

  const handleToggleAvailability = async (id) => {
    try {
      const res = await fetch(`${API}/menu-items/${id}/toggle-availability`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        await fetchMenuItems(activeMenuTab);
        showSuccess(data.message);
      } else {
        setError(data.error);
      }
    } catch {
      setError('Failed to connect to server');
    }
  };

  const toggleDescription = (id) => {
    setExpandedDescriptions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // ==================
  // ACTIVE MENU
  // ==================
  const activeMenu = menus.find((m) => m.id === activeMenuTab);

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '20px' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <LayoutList size={32} color="var(--primary-color)" />
          <h1 style={{ margin: 0, color: 'var(--primary-color)' }}>Restaurant Menu</h1>
        </div>
        <button
          type="button"
          onClick={fetchMenus}
          style={{ background: 'none', border: '1px solid #e5e7eb', borderRadius: '6px', padding: '6px', cursor: 'pointer' }}
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* ✅ Package Limit Warning */}
      {limits && (
        <div style={{
          background: limits.remainingSlots <= 5 ? '#fef3c7' : '#f0fdf4',
          border: `1px solid ${limits.remainingSlots <= 5 ? '#f59e0b' : '#10b981'}`,
          borderRadius: '8px',
          padding: '10px 16px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '14px'
        }}>
          <AlertCircle size={16} color={limits.remainingSlots <= 5 ? '#f59e0b' : '#10b981'} />
          <span>
            Menu Items: <strong>{business?.totalMenuItems || 0}</strong> used of{' '}
            <strong>{limits.menuItemLimit === 999 ? '∞' : limits.menuItemLimit || 50}</strong>
            {limits.remainingSlots <= 5 && limits.menuItemLimit !== 999 && (
              <span style={{ color: '#f59e0b' }}> — Only {limits.remainingSlots} slots left!</span>
            )}
          </span>
        </div>
      )}

      {/* Alerts */}
      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #ef4444', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#dc2626' }}>
          ❌ {error}
          <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
        </div>
      )}
      {success && (
        <div style={{ background: '#f0fdf4', border: '1px solid #10b981', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px', color: '#065f46' }}>
          ✅ {success}
        </div>
      )}

      {/* =================== MENU CATEGORIES =================== */}
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', marginBottom: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ margin: 0, color: 'var(--primary-color)' }}>Menu Categories</h2>
          <button
            type="button"
            onClick={() => { setShowMenuForm(!showMenuForm); setEditingMenuId(null); setMenuForm(DEFAULT_MENU_FORM); }}
            style={{ background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={16} /> Add Category
          </button>
        </div>

        {/* Category Form */}
        {showMenuForm && (
          <form onSubmit={handleMenuSubmit} style={{ background: '#f9fafb', borderRadius: '8px', padding: '16px', marginBottom: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div style={{ flex: '1 1 200px' }}>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '600' }}>Category Name *</label>
              <input
                required
                type="text"
                value={menuForm.name}
                onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                placeholder="e.g. Starters, Main Course"
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd' }}
              />
            </div>
            <div style={{ flex: '2 1 300px' }}>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '600' }}>Description</label>
              <input
                type="text"
                value={menuForm.description}
                onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                placeholder="Short description (optional)"
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="submit"
                disabled={savingMenu}
                style={{ background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '6px', padding: '8px 16px', cursor: 'pointer' }}
              >
                {savingMenu ? 'Saving...' : editingMenuId ? 'Update' : 'Create'}
              </button>
              <button
                type="button"
                onClick={() => { setShowMenuForm(false); setEditingMenuId(null); setMenuForm(DEFAULT_MENU_FORM); }}
                style={{ background: '#e5e7eb', border: 'none', borderRadius: '6px', padding: '8px 16px', cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Category Tabs */}
        {loadingMenus ? (
          <div style={{ textAlign: 'center', padding: '20px' }}><Loader size={24} className="spinner" color="var(--primary-color)" /></div>
        ) : menus.length === 0 ? (
          <p style={{ color: '#6b7280' }}>No categories yet. Add your first category!</p>
        ) : (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {menus.map((menu) => (
              <div
                key={menu.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '20px',
                  border: `2px solid ${activeMenuTab === menu.id ? 'var(--primary-color)' : '#e5e7eb'}`,
                  background: activeMenuTab === menu.id ? 'var(--primary-color)' : 'white',
                  color: activeMenuTab === menu.id ? 'white' : '#1a1a1a',
                  cursor: 'pointer'
                }}
                onClick={() => setActiveMenuTab(menu.id)}
              >
                <span style={{ fontSize: '14px' }}>{menu.name}</span>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); handleMenuEdit(menu); }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0', color: 'inherit', opacity: 0.8 }}
                >
                  <Edit2 size={12} />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); handleMenuDelete(menu.id); }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0', color: activeMenuTab === menu.id ? '#fca5a5' : '#ef4444' }}
                >
                  <Trash size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* =================== MENU ITEMS =================== */}
      {activeMenuTab && (
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>

          {/* LEFT — Add/Edit Item Form */}
          <div style={{ flex: '1 1 300px', background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', alignSelf: 'flex-start' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', color: 'var(--primary-color)' }}>
                {editingItemId ? 'Edit Item' : `Add to ${activeMenu?.name}`}
              </h2>
              {!showItemForm && (
                <button
                  type="button"
                  onClick={() => setShowItemForm(true)}
                  style={{ background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '8px', padding: '6px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px' }}
                >
                  <Plus size={14} /> Add Item
                </button>
              )}
            </div>

            {showItemForm && (
              <form onSubmit={handleItemSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

                {/* Name */}
                <div>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '600' }}>Name *</label>
                  <input
                    required
                    type="text"
                    value={itemForm.name}
                    onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd' }}
                  />
                </div>

                {/* Description */}
                <div>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '600' }}>Description</label>
                  <textarea
                    value={itemForm.description}
                    onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                    placeholder="Describe the dish — shown with Read More on menu"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd', minHeight: '70px', resize: 'vertical' }}
                  />
                </div>

                {/* Price + Discount */}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '600' }}>Price (₹) *</label>
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={itemForm.price}
                      onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd' }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '600' }}>Discount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={itemForm.discountPrice}
                      onChange={(e) => setItemForm({ ...itemForm, discountPrice: e.target.value })}
                      placeholder="Optional"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd' }}
                    />
                  </div>
                </div>

                {/* Veg + Spice */}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '600' }}>Type</label>
                    <select
                      value={itemForm.isVeg ? 'veg' : 'nonveg'}
                      onChange={(e) => setItemForm({ ...itemForm, isVeg: e.target.value === 'veg' })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd' }}
                    >
                      <option value="veg">🟢 Veg</option>
                      <option value="nonveg">🔴 Non-Veg</option>
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '600' }}>Spice Level</label>
                    <select
                      value={itemForm.spiceLevel}
                      onChange={(e) => setItemForm({ ...itemForm, spiceLevel: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd' }}
                    >
                      <option value="">None</option>
                      <option value="mild">🌶️ Mild</option>
                      <option value="medium">🌶️🌶️ Medium</option>
                      <option value="hot">🌶️🌶️🌶️ Hot</option>
                      <option value="extra_hot">🌶️🌶️🌶️🌶️ Extra Hot</option>
                    </select>
                  </div>
                </div>

                {/* Prep Time + Calories */}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '600' }}>Prep Time (mins)</label>
                    <input
                      type="number"
                      min="0"
                      value={itemForm.preparationTime}
                      onChange={(e) => setItemForm({ ...itemForm, preparationTime: e.target.value })}
                      placeholder="e.g. 15"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd' }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '600' }}>Calories</label>
                    <input
                      type="number"
                      min="0"
                      value={itemForm.calories}
                      onChange={(e) => setItemForm({ ...itemForm, calories: e.target.value })}
                      placeholder="e.g. 350"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd' }}
                    />
                  </div>
                </div>

                {/* Image URL */}
                <div>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '600' }}>Image URL</label>
                  <input
                    type="text"
                    value={itemForm.imageUrl}
                    onChange={(e) => setItemForm({ ...itemForm, imageUrl: e.target.value })}
                    placeholder="https://example.com/food.jpg"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #ddd' }}
                  />
                </div>

                {/* Available */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox"
                    checked={itemForm.isAvailable}
                    onChange={(e) => setItemForm({ ...itemForm, isAvailable: e.target.checked })}
                    id="available"
                  />
                  <label htmlFor="available" style={{ fontSize: '13px' }}>Available in Menu</label>
                </div>

                {/* Buttons */}
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <button
                    type="submit"
                    disabled={savingItem}
                    style={{ flex: 1, padding: '10px', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    {savingItem ? <Loader size={16} /> : editingItemId ? <><Check size={16} /> Update</> : <><Plus size={16} /> Add Item</>}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowItemForm(false); setEditingItemId(null); setItemForm(DEFAULT_ITEM_FORM); }}
                    style={{ padding: '10px 16px', background: '#e5e7eb', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* RIGHT — Menu Items List */}
          <div style={{ flex: '2 1 500px', background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', color: 'var(--primary-color)' }}>
                {activeMenu?.name} Items
                <span style={{ fontSize: '13px', color: '#6b7280', marginLeft: '8px' }}>
                  ({menuItems.length} items)
                </span>
              </h2>
            </div>

            {loadingItems ? (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <Loader size={24} className="spinner" color="var(--primary-color)" />
              </div>
            ) : menuItems.length === 0 ? (
              <p style={{ color: '#6b7280' }}>No items in this category yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {menuItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      border: '1px solid #e5e7eb',
                      borderRadius: '10px',
                      padding: '14px',
                      opacity: item.isAvailable ? 1 : 0.6,
                      borderLeft: `4px solid ${item.isVeg ? '#10b981' : '#ef4444'}`
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>

                      {/* Item Image */}
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }}
                        />
                      ) : (
                        <div style={{ width: '60px', height: '60px', background: '#f5f5f5', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <LayoutList size={20} color="#ccc" />
                        </div>
                      )}

                      {/* Item Info */}
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '14px', fontWeight: '700' }}>{item.isVeg ? '🟢' : '🔴'}</span>
                          <strong style={{ fontSize: '15px' }}>{item.name}</strong>
                          {!item.isAvailable && (
                            <span style={{ background: '#fef2f2', color: '#dc2626', fontSize: '11px', padding: '2px 8px', borderRadius: '10px' }}>
                              Unavailable
                            </span>
                          )}
                          {item.tags?.includes('bestseller') && (
                            <span style={{ background: '#fef3c7', color: '#92400e', fontSize: '11px', padding: '2px 8px', borderRadius: '10px' }}>
                              ⭐ Bestseller
                            </span>
                          )}
                        </div>

                        {/* ✅ Read More Description */}
                        {item.description && (
                          <div style={{ marginTop: '4px' }}>
                            <p style={{
                              margin: 0,
                              fontSize: '13px',
                              color: '#6b7280',
                              display: expandedDescriptions[item.id] ? 'block' : '-webkit-box',
                              WebkitLineClamp: expandedDescriptions[item.id] ? 'unset' : 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: expandedDescriptions[item.id] ? 'visible' : 'hidden'
                            }}>
                              {item.description}
                            </p>
                            {item.description.length > 80 && (
                              <button
                                type="button"
                                onClick={() => toggleDescription(item.id)}
                                style={{ background: 'none', border: 'none', color: 'var(--primary-color)', fontSize: '12px', cursor: 'pointer', padding: '0', fontWeight: '600' }}
                              >
                                {expandedDescriptions[item.id] ? '▲ Read Less' : '▼ Read More'}
                              </button>
                            )}
                          </div>
                        )}

                        {/* Price + Extra Info */}
                        <div style={{ display: 'flex', gap: '12px', marginTop: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                          {item.discountPrice ? (
                            <>
                              <span style={{ textDecoration: 'line-through', color: '#9ca3af', fontSize: '13px' }}>₹{item.price}</span>
                              <span style={{ color: '#10b981', fontWeight: 'bold', fontSize: '15px' }}>₹{item.discountPrice}</span>
                            </>
                          ) : (
                            <span style={{ fontWeight: 'bold', color: 'var(--primary-color)', fontSize: '15px' }}>₹{item.price}</span>
                          )}
                          {item.spiceLevel && (
                            <span style={{ fontSize: '12px' }}>
                              {item.spiceLevel === 'mild' && '🌶️ Mild'}
                              {item.spiceLevel === 'medium' && '🌶️🌶️ Medium'}
                              {item.spiceLevel === 'hot' && '🌶️🌶️🌶️ Hot'}
                              {item.spiceLevel === 'extra_hot' && '🌶️🌶️🌶️🌶️ Extra Hot'}
                            </span>
                          )}
                          {item.preparationTime && (
                            <span style={{ fontSize: '12px', color: '#6b7280' }}>⏱️ {item.preparationTime} mins</span>
                          )}
                          {item.calories && (
                            <span style={{ fontSize: '12px', color: '#6b7280' }}>🔥 {item.calories} cal</span>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => handleItemEdit(item)}
                          style={{ background: 'none', border: '1px solid #3b82f6', color: '#3b82f6', borderRadius: '6px', padding: '4px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}
                        >
                          <Edit2 size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleAvailability(item.id)}
                          style={{ background: 'none', border: `1px solid ${item.isAvailable ? '#10b981' : '#6b7280'}`, color: item.isAvailable ? '#10b981' : '#6b7280', borderRadius: '6px', padding: '4px 8px', cursor: 'pointer', fontSize: '12px' }}
                        >
                          {item.isAvailable ? '✅ Available' : '❌ Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleItemDelete(item.id)}
                          style={{ background: 'none', border: '1px solid #ef4444', color: '#ef4444', borderRadius: '6px', padding: '4px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}
                        >
                          <Trash size={12} /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}