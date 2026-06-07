import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, AlertCircle, Loader, Eye, EyeOff } from 'lucide-react';
import { APP_CONFIG, getRedirectPath } from '../config/app.config';
import '../styles/Auth.css';

const API = APP_CONFIG.API_BASE_URL;

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  // ==================
  // LOGIN
  // ==================
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (res.ok) {
        const { token, user, business } = data;
        onLogin(token, user, business);
        navigate(getRedirectPath(user, business));
      } else {
        setError(data.error || 'Login failed');
      }
    } catch {
      setError('Failed to connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ==================
  // DEMO LOGIN
  // ==================
  const handleDemoLogin = async () => {
    setDemoLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/auth/demo-login`, { method: 'POST' });
      const data = await res.json();

      if (res.ok) {
        const { token, user, business } = data;
        onLogin(token, user, business);
        navigate(getRedirectPath(user, business));
      } else {
        setError(data.error || 'Demo login failed');
      }
    } catch {
      setError('Failed to connect to server.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">

        {/* Header — same UI */}
        <div className="auth-header">
          <div className="auth-logo">{APP_CONFIG.APP_LOGO}</div>
          <h1>{APP_CONFIG.APP_NAME}</h1>
          <p>{APP_CONFIG.APP_TAGLINE}</p>
        </div>

        {/* Error */}
        {error && (
          <div className="error-alert">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* Login Form — same UI */}
        <form onSubmit={handleLogin} className="auth-form">
          <div className="form-group">
            <label>Email</label>
            <div className="input-wrapper">
              <Mail size={18} />
              <input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="input-wrapper">
              <Lock size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {/* ✅ Show/Hide password toggle */}
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="auth-button"
          >
            {loading
              ? <><Loader size={18} className="spinner" /> Signing in...</>
              : 'Sign In'
            }
          </button>
        </form>

        {/* ✅ Demo Login Button */}
        <div className="demo-divider">
          <span>or</span>
        </div>
        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={demoLoading}
          className="demo-login-btn"
        >
          {demoLoading
            ? <><Loader size={16} className="spinner" /> Loading Demo...</>
            : '🎪 Try Free Demo'
          }
        </button>

        {/* Footer — same UI */}
        <div className="auth-footer">
          <p>New restaurant owner? <Link to="/signup">Create account</Link></p>
          <p className="auth-hint">Super Admin: use your configured credentials</p>
        </div>
      </div>
    </div>
  );
}