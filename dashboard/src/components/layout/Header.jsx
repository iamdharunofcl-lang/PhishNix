/**
 * ============================================================
 * PhishNix Dashboard - Header Bar
 * ============================================================
 * Top bar with search, notifications, and user menu.
 */

import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Bell, ChevronDown, User, Settings, LogOut, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const userMenuRef = useRef(null);
  const notifRef = useRef(null);

  // Close menus on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/scanner?url=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const mockNotifications = [
    { id: 1, type: 'danger', message: 'Phishing URL blocked: evil-login.tk', time: '2m ago' },
    { id: 2, type: 'warning', message: 'Suspicious URL detected on browsing', time: '15m ago' },
    { id: 3, type: 'success', message: 'Daily scan report ready', time: '1h ago' },
    { id: 4, type: 'info', message: 'Extension synced successfully', time: '3h ago' },
  ];

  return (
    <div className="flex items-center justify-between w-full">
      {/* ── Search Bar ───────────────────────────────────── */}
      <form onSubmit={handleSearch} className="flex-1 max-w-lg">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Quick scan a URL..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface/60 border border-white/5 text-white placeholder-muted rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:border-primary/30 focus:ring-1 focus:ring-primary/20 transition-all"
          />
        </div>
      </form>

      {/* ── Right Side Actions ───────────────────────────── */}
      <div className="flex items-center gap-2 sm:gap-3 ml-2 sm:ml-4">
        {/* Protection Status */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-success/10 border border-success/20">
          <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
          <span className="text-xs font-medium text-success">Protected</span>
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2.5 rounded-xl bg-surface/60 border border-white/5 text-muted hover:text-white hover:border-primary/20 transition-all"
          >
            <Bell size={18} />
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-danger text-[10px] font-bold text-white flex items-center justify-center">
              4
            </span>
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="absolute right-0 top-full mt-2 w-80 glass rounded-xl overflow-hidden z-50"
              >
                <div className="px-4 py-3 border-b border-white/5">
                  <h3 className="text-sm font-semibold text-white">Notifications</h3>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {mockNotifications.map((notif) => (
                    <div key={notif.id} className="px-4 py-3 border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer">
                      <div className="flex items-start gap-3">
                        <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                          notif.type === 'danger' ? 'bg-danger' :
                          notif.type === 'warning' ? 'bg-warning' :
                          notif.type === 'success' ? 'bg-success' : 'bg-primary'
                        }`} />
                        <div>
                          <p className="text-sm text-white/80">{notif.message}</p>
                          <p className="text-xs text-muted mt-0.5">{notif.time}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="px-4 py-2 border-t border-white/5">
                  <button className="text-xs text-primary hover:text-primary-light font-medium">
                    View all notifications
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface/60 border border-white/5 hover:border-primary/20 transition-all"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center">
              <span className="text-sm font-bold text-white">
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-medium text-white">{user?.name || 'User'}</p>
              <p className="text-[10px] text-muted">{user?.role || 'user'}</p>
            </div>
            <ChevronDown size={14} className={`text-muted transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {showUserMenu && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="absolute right-0 top-full mt-2 w-48 glass rounded-xl overflow-hidden z-50"
              >
                <div className="py-1">
                  <button onClick={() => { navigate('/profile'); setShowUserMenu(false); }}
                    className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-muted hover:text-white hover:bg-white/5 transition-colors">
                    <User size={16} /> Profile
                  </button>
                  <button onClick={() => { navigate('/extension-settings'); setShowUserMenu(false); }}
                    className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-muted hover:text-white hover:bg-white/5 transition-colors">
                    <Settings size={16} /> Settings
                  </button>
                  <div className="h-px bg-white/5 my-1" />
                  <button onClick={() => { logout(); setShowUserMenu(false); }}
                    className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-danger hover:bg-danger/10 transition-colors">
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
