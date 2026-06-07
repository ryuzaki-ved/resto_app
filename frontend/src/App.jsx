import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import LandingPage from './pages/LandingPage';
import SignupPage from './pages/SignupPage';
import SubscriptionPage from './pages/SubscriptionPage';
import PaymentPage from './pages/PaymentPage';
import DashboardPage from './pages/DashboardPage';
import UserManagementPage from './pages/UserManagementPage';
import ThemePage from './pages/ThemePage';
import SuperAdminPage from './pages/SuperAdminPage';
import MenuPage from './pages/MenuPage';
import WaiterPage from './pages/WaiterPage';
import KitchenPage from './pages/KitchenPage';
import Header from './components/Header';
import { APP_CONFIG, applyThemeToDocument, getRedirectPath } from './config/app.config';

// ✅ Import socket
import { initializeSocket, disconnectSocket } from './socket/socket';

import './App.css';

export default function App() {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('user');
    if (!token || !userData) return null;
    try {
      return JSON.parse(userData);
    } catch {
      return null;
    }
  });
  const [business, setBusiness] = useState(() => {
    const token = localStorage.getItem('authToken');
    const businessData = localStorage.getItem('business');
    if (!token || !businessData || businessData === 'null') return null;
    try {
      return JSON.parse(businessData);
    } catch {
      return null;
    }
  });

  const applyBusinessTheme = useCallback((biz) => {
    if (biz?.theme) {
      applyThemeToDocument(biz.theme);
    } else {
      applyThemeToDocument(APP_CONFIG.THEME);
    }
  }, []);

  useEffect(() => {
    if (business) {
      applyBusinessTheme(business);
    } else {
      applyThemeToDocument(APP_CONFIG.THEME);
    }

    if (business?.id && user?.role) {
      initializeSocket(business.id, user.role);
    }
  }, [applyBusinessTheme, business, user]);

  const handleLogin = (token, userData, businessData) => {
    localStorage.setItem('authToken', token);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('business', JSON.stringify(businessData || null));
    setUser(userData);
    setBusiness(businessData || null);
    applyBusinessTheme(businessData);

    // ✅ Initialize socket on login
    if (businessData?.id) {
      initializeSocket(businessData.id, userData.role);
    }
  };

  const handleBusinessUpdate = (updatedBusiness) => {
    localStorage.setItem('business', JSON.stringify(updatedBusiness));
    setBusiness(updatedBusiness);
    applyBusinessTheme(updatedBusiness);
  };

  const handleLogout = () => {
    // ✅ Disconnect socket on logout
    disconnectSocket();

    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    localStorage.removeItem('business');
    setUser(null);
    setBusiness(null);
    applyThemeToDocument(APP_CONFIG.THEME);
  };

  const homeRedirect = getRedirectPath(user, business);

  return (
    <Router>
      <AppContent
        user={user}
        business={business}
        handleLogout={handleLogout}
        handleLogin={handleLogin}
        handleBusinessUpdate={handleBusinessUpdate}
        homeRedirect={homeRedirect}
      />
    </Router>
  );
}

function AppContent({ user, business, handleLogout, handleLogin, handleBusinessUpdate, homeRedirect }) {
  const location = useLocation();
  const isLandingPage = location.pathname === '/';

  return (
    <div className="app-container" style={{ background: 'var(--background-color)' }}>
      {!isLandingPage && user && (
        <Header user={user} business={business} onLogout={handleLogout} />
      )}
      <main className={!isLandingPage ? 'page-content' : ''}>
        <Routes>
          <Route path="/login" element={user ? <Navigate to={homeRedirect} /> : <LoginPage onLogin={handleLogin} />} />
          <Route path="/signup" element={user ? <Navigate to={homeRedirect} /> : <SignupPage onSignup={handleLogin} />} />
          <Route path="/subscription" element={
            user && ['admin', 'super_admin'].includes(user.role)
              ? <SubscriptionPage user={user} business={business} />
              : <Navigate to={user ? homeRedirect : '/login'} />
          } />
          <Route path="/payment" element={
            user?.role === 'admin'
              ? <PaymentPage business={business} onPaymentComplete={handleBusinessUpdate} />
              : <Navigate to={homeRedirect} />
          } />
          <Route path="/dashboard" element={
            user && ['admin', 'super_admin'].includes(user.role)
              ? <DashboardPage user={user} business={business} />
              : <Navigate to={homeRedirect} />
          } />
          <Route path="/users" element={
            user && ['admin', 'super_admin'].includes(user.role)
              ? <UserManagementPage user={user} business={business} />
              : <Navigate to={homeRedirect} />
          } />
          <Route path="/theme" element={
            user && ['admin', 'super_admin'].includes(user.role)
              ? <ThemePage business={business} onThemeUpdate={handleBusinessUpdate} />
              : <Navigate to={homeRedirect} />
          } />
          <Route path="/menus" element={
            user && ['admin', 'super_admin'].includes(user.role)
              ? <MenuPage business={business} />
              : <Navigate to={homeRedirect} />
          } />
          <Route path="/super-admin" element={
            user?.role === 'super_admin'
              ? <SuperAdminPage />
              : <Navigate to={homeRedirect} />
          } />
          <Route path="/waiter" element={
            user?.role === 'waiter'
              ? <WaiterPage user={user} business={business} />
              : <Navigate to={homeRedirect} />
          } />
          <Route path="/kitchen" element={
            user?.role === 'kitchen_staff'
              ? <KitchenPage user={user} business={business} />
              : <Navigate to={homeRedirect} />
          } />
          <Route path="/" element={
            <LandingPage
              onLogin={handleLogin}
              onLogout={handleLogout}
              user={user}
              business={business}
            />
          } />
        </Routes>
      </main>
    </div>
  );
}