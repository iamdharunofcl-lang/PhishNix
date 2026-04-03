/**
 * ============================================================
 * PhishNix Dashboard - Glass Card Component
 * ============================================================
 * Reusable glassmorphism container with title and optional actions.
 */

import { motion } from 'framer-motion';

export default function GlassCard({ title, subtitle, actions, children, className = '', delay = 0, noPadding = false }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className={`glass-card ${noPadding ? '' : 'p-6'} ${className}`}
    >
      {(title || actions) && (
        <div className={`flex items-center justify-between ${noPadding ? 'px-6 pt-6' : ''} ${title ? 'mb-4' : ''}`}>
          <div>
            {title && <h3 className="text-lg font-semibold text-white">{title}</h3>}
            {subtitle && <p className="text-sm text-muted mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </motion.div>
  );
}
