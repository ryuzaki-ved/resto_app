import { useCallback, useEffect, useState } from 'react';
import {
  Shield,
  RefreshCw,
  Building2,
  Users,
  CreditCard,
  AlertCircle,
  Check,
  TrendingUp,
  Search,
  PlusCircle,
  Pencil,
  Loader
} from 'lucide-react';
import { APP_CONFIG } from '../config/app.config';
import '../styles/SuperAdmin.css';

const API = APP_CONFIG.API_BASE_URL;

export default function SuperAdminPage() {
  const [tab, setTab] = useState('businesses');
  const [businesses, setBusinesses] = useState([]);
  const [users, setUsers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [stats, setStats] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchJson = async (path) => {
    const response = await fetch(`${API}${path}`, {
      headers: { 'Content-Type': 'application/json' }
    });
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    return response.json();
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const [businessResponse, userResponse, packageResponse, statsResponse] = await Promise.all([
        fetchJson('/admin/businesses').catch(() => ({ businesses: [] })),
        fetchJson('/admin/users').catch(() => ({ users: [] })),
        fetchJson('/admin/packages').catch(() => ({ packages: [] })),
        fetchJson('/admin/stats').catch(() => ({ stats: null }))
      ]);

      setBusinesses(businessResponse.businesses || []);
      setUsers(userResponse.users || []);
      setPackages(packageResponse.packages || []);
      setStats(statsResponse.stats || null);
      setSuccess('Admin data refreshed successfully.');
      setTimeout(() => setSuccess(''), 2500);
    } catch {
      setError('Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      await loadData();
    };
    void init();
  }, [loadData]);

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    setSearchTerm('');
  };

  const filteredBusinesses = businesses.filter((item) =>
    item.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredUsers = users.filter((item) =>
    item.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredPackages = packages.filter((item) =>
    item.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const renderBusinessTab = () => (
    <div className="tab-panel">
      <div className="tab-panel-header">
        <h2>Business Directory</h2>
        <span>{businesses.length} businesses</span>
      </div>
      {filteredBusinesses.length === 0 ? (
        <div className="empty-state">No businesses found.</div>
      ) : (
        <div className="grid-list">
          {filteredBusinesses.map((business) => (
            <div key={business._id || business.id} className="list-card">
              <div className="card-row">
                <strong>{business.name || business.businessName || 'Untitled Business'}</strong>
                <button type="button" className="icon-btn" title="Impersonate">
                  <Users size={16} />
                </button>
              </div>
              <p>{business.email || business.contact || 'No contact provided'}</p>
              <div className="card-badges">
                <span>{business.status || 'Active'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderUsersTab = () => (
    <div className="tab-panel">
      <div className="tab-panel-header">
        <h2>User Accounts</h2>
        <span>{users.length} users</span>
      </div>
      {filteredUsers.length === 0 ? (
        <div className="empty-state">No users found.</div>
      ) : (
        <div className="grid-list">
          {filteredUsers.map((user) => (
            <div key={user._id || user.id} className="list-card">
              <div className="card-row">
                <strong>{user.name || user.email}</strong>
                <button type="button" className="icon-btn" title="Edit user">
                  <Pencil size={16} />
                </button>
              </div>
              <p>{user.email}</p>
              <div className="card-badges">
                <span>{user.role || 'Staff'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderPackagesTab = () => (
    <div className="tab-panel">
      <div className="tab-panel-header">
        <h2>Subscription Packages</h2>
        <span>{packages.length} packages</span>
      </div>
      {filteredPackages.length === 0 ? (
        <div className="empty-state">No packages found.</div>
      ) : (
        <div className="grid-list">
          {filteredPackages.map((pkg) => (
            <div key={pkg._id || pkg.id} className="list-card">
              <div className="card-row">
                <strong>{pkg.name || 'Package'}</strong>
                <button type="button" className="icon-btn" title="Edit package">
                  <Pencil size={16} />
                </button>
              </div>
              <p>{pkg.description || 'Standard feature set'}</p>
              <div className="card-badges">
                <span>{pkg.price ? `$${pkg.price}` : 'Free'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderTabContent = () => {
    if (loading) {
      return (
        <div className="loading-state">
          <Loader size={20} className="spinner" /> Loading admin data...
        </div>
      );
    }

    switch (tab) {
      case 'users':
        return renderUsersTab();
      case 'subscriptions':
        return renderPackagesTab();
      default:
        return renderBusinessTab();
    }
  };

  return (
    <div className="super-admin">
      <div className="super-admin-header">
        <div>
          <h1><Shield size={28} /> Super Admin Console</h1>
          <p>Manage businesses, users and subscription packages across the platform.</p>
        </div>
        <button type="button" className="refresh-btn" onClick={loadData}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} /> {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success">
          <Check size={16} /> {success}
        </div>
      )}

      {stats && (
        <div className="stats-bar">
          <div className="stats-card">
            <Building2 size={18} />
            <div>
              <span>Total Businesses</span>
              <strong>{stats.totalBusinesses ?? 0}</strong>
            </div>
          </div>
          <div className="stats-card">
            <Users size={18} />
            <div>
              <span>Total Users</span>
              <strong>{stats.totalUsers ?? 0}</strong>
            </div>
          </div>
          <div className="stats-card">
            <CreditCard size={18} />
            <div>
              <span>Active Packages</span>
              <strong>{stats.activePackages ?? 0}</strong>
            </div>
          </div>
          <div className="stats-card">
            <TrendingUp size={18} />
            <div>
              <span>Monthly Growth</span>
              <strong>{stats.growthPercentage ?? 'N/A'}%</strong>
            </div>
          </div>
        </div>
      )}

      <div className="super-admin-tabs">
        <button type="button" className={tab === 'businesses' ? 'active' : ''} onClick={() => handleTabChange('businesses')}>
          <Building2 size={16} /> Businesses
        </button>
        <button type="button" className={tab === 'users' ? 'active' : ''} onClick={() => handleTabChange('users')}>
          <Users size={16} /> Users
        </button>
        <button type="button" className={tab === 'subscriptions' ? 'active' : ''} onClick={() => handleTabChange('subscriptions')}>
          <CreditCard size={16} /> Packages
        </button>
      </div>

      <div className="tab-search-row">
        <div className="search-input">
          <Search size={16} />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search current tab..."
          />
        </div>
        <button type="button" className="primary-btn">
          <PlusCircle size={16} /> Add item
        </button>
      </div>

      <div className="tab-content">
        {renderTabContent()}
      </div>
    </div>
  );
}
