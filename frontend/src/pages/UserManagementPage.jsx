import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Trash2, Edit2, AlertCircle, Loader,
  Mail, User as UserIcon, X, RefreshCw,
  Users, ChefHat, Utensils, Shield
} from 'lucide-react';
import { APP_CONFIG } from '../config/app.config';
import '../styles/UserManagement.css';

const API = APP_CONFIG.API_BASE_URL;
const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  role: 'waiter'
};

const ROLE_ICONS = {
  admin: Shield,
  waiter: Utensils,
  kitchen_staff: ChefHat
};

const ROLE_COLORS = {
  admin: '#4A0E0E',
  waiter: '#3b82f6',
  kitchen_staff: '#f59e0b'
};

export default function UserManagementPage({ user, business }) {
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [staffSummary, setStaffSummary] = useState(null);
  const [filterRole, setFilterRole] = useState('all');

  const token = localStorage.getItem('authToken');

  // ==================
  // FETCH USERS
  // ==================
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const url = user.role === 'super_admin'
        ? `${API}/users/admin/all`
        : `${API}/users`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();

      if (res.ok) {
        const list = data.filter((u) => u.role !== 'super_admin');
        setUsersList(list);
      } else {
        setError(data.error || 'Failed to fetch users');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  }, [token, user.role]);

  // ==================
  // FETCH STAFF SUMMARY
  // ==================
  const fetchStaffSummary = useCallback(async () => {
    if (user.role === 'super_admin') return;
    try {
      const res = await fetch(`${API}/users/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setStaffSummary(data);
    } catch (err) {
      console.error(err);
    }
  }, [token, user.role]);

  useEffect(() => {
    // defer fetches to avoid sync setState inside effect
    setTimeout(() => {
      fetchUsers();
      fetchStaffSummary();
    }, 0);
  }, [fetchUsers, fetchStaffSummary]);

  const showSuccessMsg = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 3000);
  };

  // ==================
  // CREATE / UPDATE USER
  // ==================
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      if (editingUser) {
        // Update
        const payload = {
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          role: formData.role
        };
        if (formData.password) payload.password = formData.password;

        const res = await fetch(`${API}/users/${editingUser.id}`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (res.ok) {
          showSuccessMsg('User updated successfully!');
        } else {
          setError(data.error || 'Failed to update user');
          return;
        }
      } else {
        // Create
        const payload = { ...formData };
        if (user.role === 'super_admin' && business?.id) {
          payload.businessId = business.id;
        }

        const res = await fetch(`${API}/users`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (res.ok) {
          showSuccessMsg('User created successfully!');
        } else {
          setError(data.error || 'Failed to create user');
          return;
        }
      }

      setFormData(EMPTY_FORM);
      setShowForm(false);
      setEditingUser(null);
      await fetchUsers();
      await fetchStaffSummary();
    } catch {
      setError('Failed to connect to server');
    } finally {
      setSaving(false);
    }
  };

  // ==================
  // EDIT USER
  // ==================
  const startEdit = (u) => {
    setEditingUser(u);
    setFormData({
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      password: '',
      role: u.role
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ==================
  // DELETE USER
  // ==================
  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Deactivate this user?')) return;
    setError('');
    try {
      const res = await fetch(`${API}/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();

      if (res.ok) {
        showSuccessMsg('User deactivated successfully!');
        await fetchUsers();
        await fetchStaffSummary();
      } else {
        setError(data.error || 'Failed to delete user');
      }
    } catch {
      setError('Failed to connect to server');
    }
  };

  // ==================
  // FILTER USERS
  // ==================
  const filteredUsers = filterRole === 'all'
    ? usersList
    : usersList.filter((u) => u.role === filterRole);

  const getRoleCount = (role) =>
    usersList.filter((u) => u.role === role).length;

  return (
    <div className="user-management">

      {/* Header */}
      <div className="management-header">
        <div>
          <h1>Staff Management</h1>
          <p>Create, edit and manage waiter, kitchen and admin accounts</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="btn-icon"
            onClick={() => { fetchUsers(); fetchStaffSummary(); }}
          >
            <RefreshCw size={18} />
          </button>
          <button
            type="button"
            onClick={() => {
              setShowForm(true);
              setEditingUser(null);
              setFormData(EMPTY_FORM);
            }}
            className="btn-primary"
          >
            <Plus size={20} /> Add Staff
          </button>
        </div>
      </div>

      {/* ✅ Staff Limit Summary */}
      {staffSummary && (
        <div className="staff-summary">
          <div className="summary-card">
            <Users size={20} />
            <div>
              <span className="summary-label">Total Staff</span>
              <span className="summary-value">
                {staffSummary.totalStaff}
                <span className="summary-limit">
                  /{staffSummary.staffLimit === 999 ? '∞' : staffSummary.staffLimit}
                </span>
              </span>
            </div>
          </div>
          <div className="summary-card">
            <Utensils size={20} />
            <div>
              <span className="summary-label">Waiters</span>
              <span className="summary-value">{staffSummary.breakdown?.waiters || 0}</span>
            </div>
          </div>
          <div className="summary-card">
            <ChefHat size={20} />
            <div>
              <span className="summary-label">Kitchen</span>
              <span className="summary-value">{staffSummary.breakdown?.kitchenStaff || 0}</span>
            </div>
          </div>
          <div className="summary-card">
            <Shield size={20} />
            <div>
              <span className="summary-label">Admins</span>
              <span className="summary-value">{staffSummary.breakdown?.admins || 0}</span>
            </div>
          </div>
          {/* Limit Bar */}
          <div className="staff-limit-bar">
            <div className="limit-bar-header">
              <span>Staff Slots Used</span>
              <span className={staffSummary.remainingSlots <= 3 ? 'text-warning' : ''}>
                {staffSummary.remainingSlots} slots remaining
              </span>
            </div>
            <div className="limit-bar-track">
              <div
                className="limit-bar-fill"
                style={{
                  width: staffSummary.staffLimit === 999
                    ? '5%'
                    : `${Math.min((staffSummary.totalStaff / staffSummary.staffLimit) * 100, 100)}%`,
                  background: staffSummary.remainingSlots <= 3 ? '#ef4444' : '#10b981'
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Alerts */}
      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} /> {error}
          <button
            onClick={() => setError('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 'auto' }}
          >✕</button>
        </div>
      )}
      {success && (
        <div className="alert alert-success">
          ✅ {success}
        </div>
      )}

      {/* ✅ Create/Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="user-form">
          <div className="form-header">
            <h3>{editingUser ? '✏️ Edit Staff Member' : '➕ Add New Staff'}</h3>
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditingUser(null); setFormData(EMPTY_FORM); }}
            >
              <X size={20} />
            </button>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>First Name *</label>
              <input
                type="text"
                placeholder="First Name"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Last Name *</label>
              <input
                type="text"
                placeholder="Last Name"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Email *</label>
            <input
              type="email"
              placeholder="Email address"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>{editingUser ? 'New Password (leave blank to keep current)' : 'Password *'}</label>
            <input
              type="password"
              placeholder={editingUser ? 'Leave blank to keep current' : 'Password'}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              {...(editingUser ? {} : { required: true })}
            />
          </div>

          <div className="form-group">
            <label>Role *</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            >
              <option value="waiter">👨‍🍽️ Waiter</option>
              <option value="kitchen_staff">👨‍🍳 Kitchen Staff</option>
              <option value="admin">🛡️ Admin</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="submit"
              className="btn-primary"
              disabled={saving}
            >
              {saving
                ? <><Loader size={16} /> Saving...</>
                : editingUser ? '✅ Save Changes' : '➕ Create Staff'
              }
            </button>
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditingUser(null); setFormData(EMPTY_FORM); }}
              style={{ background: '#e5e7eb', border: 'none', borderRadius: '8px', padding: '10px 16px', cursor: 'pointer' }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* ✅ Role Filter Tabs */}
      <div className="role-filter-tabs">
        {[
          { key: 'all', label: `All (${usersList.length})` },
          { key: 'waiter', label: `Waiters (${getRoleCount('waiter')})` },
          { key: 'kitchen_staff', label: `Kitchen (${getRoleCount('kitchen_staff')})` },
          { key: 'admin', label: `Admins (${getRoleCount('admin')})` }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`role-tab ${filterRole === tab.key ? 'active' : ''}`}
            onClick={() => setFilterRole(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Users Grid */}
      {loading ? (
        <div className="loader">
          <Loader size={32} className="spinner" />
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="empty-state">
          <Users size={48} color="#d1d5db" />
          <p>No staff members found</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setShowForm(true)}
          >
            <Plus size={16} /> Add First Staff Member
          </button>
        </div>
      ) : (
        <div className="users-grid">
          {filteredUsers.map((u) => {
            const RoleIcon = ROLE_ICONS[u.role] || UserIcon;
            const roleColor = ROLE_COLORS[u.role] || '#6b7280';

            return (
              <div key={u.id} className="user-card">
                {/* Avatar */}
                <div
                  className="user-avatar"
                  style={{ background: roleColor + '20', color: roleColor }}
                >
                  <RoleIcon size={24} />
                </div>

                {/* Name */}
                <h3>{u.firstName} {u.lastName}</h3>

                {/* Role Badge */}
                <p
                  className="role-badge"
                  style={{
                    background: roleColor + '20',
                    color: roleColor,
                    border: `1px solid ${roleColor}40`
                  }}
                >
                  {APP_CONFIG.ROLE_LABELS[u.role] || u.role}
                </p>

                {/* Email */}
                <div className="user-info">
                  <Mail size={14} />
                  <span>{u.email}</span>
                </div>

                {/* Business (super admin view) */}
                {u.business?.businessName && (
                  <p className="business-tag">🏪 {u.business.businessName}</p>
                )}

                {/* Status */}
                <div className="user-status">
                  <span className={`status-dot ${u.isActive ? 'active' : 'inactive'}`} />
                  <span>{u.isActive ? 'Active' : 'Inactive'}</span>
                </div>

                {/* Actions */}
                <div className="user-actions">
                  <button
                    type="button"
                    className="btn-edit"
                    onClick={() => startEdit(u)}
                    title="Edit"
                  >
                    <Edit2 size={16} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => handleDeleteUser(u.id)}
                    title="Deactivate"
                  >
                    <Trash2 size={16} /> Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}