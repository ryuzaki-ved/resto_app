import { useState } from 'react';
import { Palette, Save, Loader, Check, AlertCircle } from 'lucide-react';
import { APP_CONFIG, applyThemeToDocument } from '../config/app.config';
import '../styles/Theme.css';

const API = APP_CONFIG.API_BASE_URL;

export default function ThemePage({ business: businessData, onThemeUpdate }) {
  const [backgroundColor, setBackgroundColor] = useState(
    businessData?.theme?.backgroundColor || APP_CONFIG.THEME.background
  );
  const [primaryColor, setPrimaryColor] = useState(
    businessData?.theme?.primaryColor || APP_CONFIG.THEME.primary
  );
  const [accentColor, setAccentColor] = useState(
    businessData?.theme?.accentColor || APP_CONFIG.THEME.accent
  );
  const [businessName, setBusinessName] = useState(businessData?.businessName || '');
  const [logoUrl, setLogoUrl] = useState(businessData?.theme?.logo || '');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const token = localStorage.getItem('authToken');

  // ==================
  // LIVE PREVIEW
  // ==================
  const previewTheme = () => {
    applyThemeToDocument({ backgroundColor, primaryColor, accentColor });
  };

  // ==================
  // SAVE THEME
  // ==================
  const handleSave = async () => {
    setLoading(true);
    setError('');
    try {
      // Update business name if changed
      if (businessName !== businessData?.businessName) {
        const settingsRes = await fetch(`${API}/business/settings`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ businessName })
        });
        const settingsData = await settingsRes.json();
        if (!settingsRes.ok) {
          setError(settingsData.error || 'Failed to update business name');
          return;
        }
      }

      // Update theme
      const themeRes = await fetch(`${API}/business/theme`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          backgroundColor,
          primaryColor,
          accentColor,
          logo: logoUrl
        })
      });
      const themeData = await themeRes.json();

      if (themeRes.ok) {
        const updatedBusiness = {
          ...businessData,
          businessName,
          theme: themeData.theme
        };
        localStorage.setItem('business', JSON.stringify(updatedBusiness));
        onThemeUpdate(updatedBusiness);
        applyThemeToDocument(themeData.theme);
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setError(themeData.error || 'Failed to update theme');
      }
    } catch {
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  // ==================
  // RESET TO DEFAULT
  // ==================
  const handleReset = () => {
    setBackgroundColor(APP_CONFIG.THEME.background);
    setPrimaryColor(APP_CONFIG.THEME.primary);
    setAccentColor(APP_CONFIG.THEME.accent);
    applyThemeToDocument(APP_CONFIG.THEME);
  };

  return (
    <div className="theme-container">

      {/* Header — same UI */}
      <div className="theme-header">
        <h1><Palette size={32} /> Customize Your Brand</h1>
        <p>Set background, primary & accent colors — applied across the whole app</p>
      </div>

      {/* Alerts */}
      {success && (
        <div className="alert alert-success">
          <Check size={18} /> Theme saved and applied successfully!
        </div>
      )}
      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} /> {error}
          <button
            onClick={() => setError('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 'auto' }}
          >✕</button>
        </div>
      )}

      <div className="theme-settings">

        {/* Branding Details — same UI */}
        <div className="setting-group">
          <h2>Branding Details</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 500 }}>
                Restaurant Name
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}
                placeholder="Enter restaurant name"
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: 500 }}>
                Logo URL
              </label>
              <input
                type="text"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}
                placeholder="https://example.com/logo.png"
              />
              {logoUrl && (
                <img
                  src={logoUrl}
                  alt="Logo Preview"
                  style={{ marginTop: '8px', maxHeight: '50px', borderRadius: '6px' }}
                  onError={(e) => e.target.style.display = 'none'}
                />
              )}
            </div>
          </div>
        </div>

        {/* Color Settings — same UI */}
        {[
          {
            label: 'Background Color',
            value: backgroundColor,
            set: setBackgroundColor,
            presets: APP_CONFIG.COLOR_PRESETS.backgrounds
          },
          {
            label: 'Primary Color (Burgundy)',
            value: primaryColor,
            set: setPrimaryColor,
            presets: APP_CONFIG.COLOR_PRESETS.primary
          },
          {
            label: 'Accent Color (Gold)',
            value: accentColor,
            set: setAccentColor,
            presets: APP_CONFIG.COLOR_PRESETS.accent
          }
        ].map((field) => (
          <div key={field.label} className="setting-group">
            <h2>{field.label}</h2>
            <div className="color-input-group">
              <input
                type="color"
                value={field.value}
                onChange={(e) => { field.set(e.target.value); previewTheme(); }}
                className="color-picker"
              />
              <input
                type="text"
                value={field.value}
                onChange={(e) => { field.set(e.target.value); previewTheme(); }}
                className="color-text"
              />
            </div>
            <div className="preset-colors">
              <div className="color-grid">
                {field.presets.map((color) => (
                  <button
                    key={color}
                    type="button"
                    style={{ backgroundColor: color }}
                    className={`color-btn ${field.value === color ? 'active' : ''}`}
                    onClick={() => { field.set(color); previewTheme(); }}
                    title={color}
                  />
                ))}
              </div>
            </div>
          </div>
        ))}

        {/* Live Preview — same UI */}
        <div className="preview-section">
          <h2>Live Preview</h2>
          <div
            className="preview-box"
            style={{
              backgroundColor,
              borderColor: primaryColor,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
          >
            {logoUrl && (
              <img
                src={logoUrl}
                alt="Logo"
                style={{ maxHeight: '60px', marginBottom: '15px', borderRadius: '8px' }}
                onError={(e) => e.target.style.display = 'none'}
              />
            )}
            <h3 style={{ color: primaryColor, marginBottom: '15px' }}>
              {businessName || 'Your Restaurant'}
            </h3>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                style={{ backgroundColor: primaryColor, color: accentColor, padding: '8px 16px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
              >
                Primary Button
              </button>
              <button
                type="button"
                style={{ backgroundColor: accentColor, color: primaryColor, padding: '8px 16px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
              >
                Accent Button
              </button>
            </div>

            {/* ✅ New — Menu item preview with Read More */}
            <div style={{ marginTop: '16px', background: 'white', borderRadius: '8px', padding: '12px', width: '100%', maxWidth: '300px', textAlign: 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 'bold', color: primaryColor }}>🟢 Paneer Tikka</span>
                <span style={{ color: accentColor, fontWeight: 'bold' }}>₹220</span>
              </div>
              <p style={{ fontSize: '12px', color: '#6b7280', margin: '4px 0 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                Soft paneer cubes marinated in spiced yogurt, grilled to perfection in a tandoor. A classic North Indian starter loved by everyone.
              </p>
              <button type="button" style={{ background: 'none', border: 'none', color: primaryColor, fontSize: '11px', cursor: 'pointer', padding: 0, fontWeight: 600 }}>
                Read More ▼
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className="save-button"
          style={{ flex: 1 }}
        >
          {loading
            ? <><Loader size={20} className="spinner" /> Saving...</>
            : <><Save size={20} /> Save & Apply Theme</>
          }
        </button>
        <button
          type="button"
          onClick={handleReset}
          disabled={loading}
          className="reset-button"
        >
          Reset Default
        </button>
      </div>
    </div>
  );
}