/**
 * ============================================================
 * PhishNix Dashboard - Stat Card Component
 * ============================================================
 * Glassmorphism stat card with icon, value, label, and trend.
 */

import { motion } from 'framer-motion';

export default function StatCard({ icon: Icon, label, value, trend, color = 'primary', delay = 0 }) {
  const colorClasses = {
    primary: 'from-primary/20 to-primary/5 text-primary border-primary/20',
    success: 'from-success/20 to-success/5 text-success border-success/20',
    warning: 'from-warning/20 to-warning/5 text-warning border-warning/20',
    danger: 'from-danger/20 to-danger/5 text-danger border-danger/20',
  };

  const iconBg = {
    primary: 'bg-primary/15 text-primary',
    success: 'bg-success/15 text-success',
    warning: 'bg-warning/15 text-warning',
    danger: 'bg-danger/15 text-danger',
  };

  const trendPositive = trend && !trend.startsWith('-');

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className={`glass-card p-5 bg-gradient-to-br ${colorClasses[color]}`}
    >
      <div className="flex items-start justify-between">
        <div className={`p-3 rounded-xl ${iconBg[color]}`}>
          <Icon size={22} />
        </div>
        {trend && (
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
            trendPositive
              ? 'bg-success/15 text-success'
              : 'bg-danger/15 text-danger'
          }`}>
            {trend}
          </span>
        )}
      </div>

      <div className="mt-4">
        <h3 className="text-3xl font-bold text-white">{value}</h3>
        <p className="text-sm text-muted mt-1">{label}</p>
      </div>
    </motion.div>
  );
}
