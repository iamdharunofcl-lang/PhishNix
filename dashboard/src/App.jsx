/**
 * ============================================================
 * PhishNix Dashboard - App Root with Routing
 * ============================================================
 */

import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layout
import Layout from './components/layout/Layout';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import UrlScanner from './pages/UrlScanner';
import ScanHistory from './pages/ScanHistory';
import ThreatAnalytics from './pages/ThreatAnalytics';
import BlacklistManager from './pages/BlacklistManager';
import WhitelistManager from './pages/WhitelistManager';
import Reports from './pages/Reports';
import ExtensionSettings from './pages/ExtensionSettings';
import ProfileSettings from './pages/ProfileSettings';
import Help from './pages/Help';

/**
 * Protected Route wrapper.
 * Redirects to login if not authenticated.
 */
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-surface-light border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

/**
 * Public Route wrapper.
 * Redirects to dashboard if already authenticated.
 */
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return null;

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default function App() {
  return (
    <Routes>
      {/* ── Public Routes ──────────────────────────────── */}
      <Route path="/login" element={
        <PublicRoute><Login /></PublicRoute>
      } />
      <Route path="/register" element={
        <PublicRoute><Register /></PublicRoute>
      } />

      {/* ── Protected Routes (with Layout) ─────────────── */}
      <Route element={
        <ProtectedRoute><Layout /></ProtectedRoute>
      }>
        <Route path="/" element={<Dashboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/scanner" element={<UrlScanner />} />
        <Route path="/history" element={<ScanHistory />} />
        <Route path="/analytics" element={<ThreatAnalytics />} />
        <Route path="/blacklist" element={<BlacklistManager />} />
        <Route path="/whitelist" element={<WhitelistManager />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/extension-settings" element={<ExtensionSettings />} />
        <Route path="/profile" element={<ProfileSettings />} />
        <Route path="/help" element={<Help />} />
      </Route>

      {/* ── Catch-all redirect ─────────────────────────── */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
