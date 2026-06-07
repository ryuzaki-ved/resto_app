import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Mail, Lock, User, Building2,
  AlertCircle, Loader, Eye, EyeOff, Check
} from 'lucide-react';
import { APP_CONFIG } from '../config/app.config';
import '../styles/Auth.css';

const API = APP_CONFIG.API_BASE_URL;

export default function SignupPage({ onSignup }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    businessName: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // ==================
  // PASSWORD STRENGTH
  // ==================
  const getPasswordStrength = (pwd) => {
    if (!pwd) return null;
    if (pwd.length < 6) return { label: 'Too Short', color: '#ef4444', width: '25%' };
    if (pwd.length < 8) return { label: 'Weak', color: '#f59e0b', width: '50%' };
    if (!/[A-Z]/.test(pwd) || !/[0-9]/.test(pwd)) return { label: 'Medium', color: '#3b82f6', width: '75%' };
    return { label: 'Strong', color: '#10b981', width: '100%' };
  };

  const strength = getPasswordStrength(formData.password);

  // ==================
  // SIGNUP
  // ==================
  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (res.ok) {
        const { token, user, business } = data;
        onSignup(token, user, business);
        navigate('/subscription');
      } else {
        setError(data.error || 'Signup failed');
      }
    } catch {
      setError('Failed to connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">

        {/* Header — same UI */}
        <div className="auth-header">
          <div className="auth-logo">{APP_CONFIG.APP_LOGO}</div>
          <h1>Register Your Restaurant</h1>
          <p>Admin account — then choose a subscription plan</p>
        </div>

        {/* ✅ Package info banner */}
        <div className="signup-info-banner">
          <div className="signup-info-item">
            <Check size={14} color="#10b981" />
            <span>Package A — 20 staff, 50 menu items</span>
          </div>
          <div className="signup-info-item">
            <Check size={14} color="#10b981" />
            <span>Kitchen Display System included</span>
          </div>
          <div className="signup-info-item">
            <Check size={14} color="#10b981" />
            <span>Upgrade anytime to Package B or C</span>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="error-alert">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* Form — same UI */}
        <form onSubmit={handleSignup} className="auth-form">

          {/* Name Row */}
          <div className="form-row">
            <div className="form-group">
              <label>First Name</label>
              <div className="input-wrapper">
                <User size={18} />
                <input
                  type="text"
                  name="firstName"
                  placeholder="John"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label>Last Name</label>
              <div className="input-wrapper">
                <User size={18} />
                <input
                  type="text"
                  name="lastName"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Business Name */}
          <div className="form-group">
            <label>Business Name</label>
            <div className="input-wrapper">
              <Building2 size={18} />
              <input
                type="text"
                name="businessName"
                placeholder="My Restaurant"
                value={formData.businessName}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Email */}
          <div className="form-group">
            <label>Email</label>
            <div className="input-wrapper">
              <Mail size={18} />
              <input
                type="email"
                name="email"
                placeholder="admin@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Password */}
          <div className="form-group">
            <label>Password</label>
            <div className="input-wrapper">
              <Lock size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
              />
              {/* ✅ Show/Hide toggle */}
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {/* ✅ Password strength bar */}
            {strength && (
              <div className="password-strength">
                <div className="strength-bar-track">
                  <div
                    className="strength-bar-fill"
                    style={{
                      width: strength.width,
                      background: strength.color
                    }}
                  />
                </div>
                <span style={{ color: strength.color, fontSize: '12px' }}>
                  {strength.label}
                </span>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="auth-button"
          >
            {loading
              ? <><Loader size={18} className="spinner" /> Creating account...</>
              : '🚀 Create Account'
            }
          </button>
        </form>

        {/* Footer — same UI */}
        <div className="auth-footer">
          <p>Already have an account? <Link to="/login">Login</Link></p>
        </div>
      </div>
    </div>
  );
}