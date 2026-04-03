/**
 * ============================================================
 * PhishNix Dashboard - Sidebar Navigation
 * ============================================================
 * Collapsible sidebar with navigation links, active states,
 * and the PhishNix brand logo.
 */

import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Search, History, BarChart3, ShieldBan,
  ShieldCheck, FileText, Settings, Puzzle, User, HelpCircle,
  ChevronLeft, ChevronRight, Shield, LogOut, X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/scanner', icon: Search, label: 'URL Scanner' },
  { path: '/history', icon: History, label: 'Scan History' },
  { path: '/analytics', icon: BarChart3, label: 'Threat Analytics' },
  { divider: true },
  { path: '/blacklist', icon: ShieldBan, label: 'Blacklist' },
  { path: '/whitelist', icon: ShieldCheck, label: 'Whitelist' },
  { path: '/reports', icon: FileText, label: 'Reports' },
  { divider: true },
  { path: '/extension-settings', icon: Puzzle, label: 'Extension' },
  { path: '/profile', icon: User, label: 'Profile' },
  { path: '/help', icon: HelpCircle, label: 'Help' },
];

export default function Sidebar({ onClose }) {
  const [collapsed, setCollapsed] = useState(false);
  const { logout } = useAuth();
  const location = useLocation();

  return (
    <motion.aside
      className="fixed left-0 top-0 h-full z-40 flex flex-col bg-surface/80 backdrop-blur-xl border-r border-white/5"
      animate={{ width: collapsed ? 72 : 250 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
    >
      {/* ── Logo Section ────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-white/5">
        <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center flex-shrink-0">
          <Shield size={22} className="text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <h1 className="text-lg font-bold text-white tracking-tight">
                Phish<span className="text-primary">Nix</span>
              </h1>
              <p className="text-[10px] text-muted -mt-1">Anti-Phishing Shield</p>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
        {/* Mobile close button */}
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-muted hover:text-white hover:bg-white/5 transition-colors"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* ── Navigation Links ────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {navItems.map((item, index) => {
          if (item.divider) {
            return <div key={`divider-${index}`} className="h-px bg-white/5 my-3 mx-2" />;
          }

          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative
                ${isActive
                  ? 'bg-primary/15 text-primary'
                  : 'text-muted hover:text-white hover:bg-white/5'
                }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeIndicator"
                  className="absolute left-0 w-1 h-6 bg-primary rounded-r-full"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
              <Icon
                size={20}
                className={`flex-shrink-0 ${isActive ? 'text-primary' : 'text-muted group-hover:text-white'}`}
              />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                    className="text-sm font-medium whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>

              {/* Tooltip for collapsed state */}
              {collapsed && (
                <div className="tooltip left-full ml-3 top-1/2 -translate-y-1/2 whitespace-nowrap">
                  {item.label}
                </div>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* ── Logout Button ────────────────────────────────── */}
      <div className="p-2 border-t border-white/5">
        <button
          onClick={logout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-muted hover:text-danger hover:bg-danger/10 transition-all duration-200"
        >
          <LogOut size={20} className="flex-shrink-0" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-sm font-medium"
              >
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* ── Collapse Toggle ──────────────────────────────── */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-surface-light border border-white/10 flex items-center justify-center text-muted hover:text-white hover:border-primary/30 transition-all z-50"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
    </motion.aside>
  );
}
