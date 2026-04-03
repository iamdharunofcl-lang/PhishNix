/**
 * ============================================================
 * PhishNix Dashboard - Dashboard Home (Polished)
 * ============================================================
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, ShieldAlert, ShieldCheck, Activity, ExternalLink, Inbox } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/common/StatCard';
import GlassCard from '../components/common/GlassCard';
import EmptyState from '../components/common/EmptyState';
import ThreatTrendChart from '../components/charts/ThreatTrendChart';
import ThreatTypeDonut from '../components/charts/ThreatTypeDonut';
import { formatNumber, getStatusBadgeClass, truncateUrl, timeAgo,
  generateMockStats, generateMockChartData, generateMockRecentScans } from '../utils/helpers';

export default function Dashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [recentScans, setRecentScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(false);
    try {
      const [statsRes, chartRes, historyRes] = await Promise.all([
        api.get('/stats'),
        api.get('/stats/chart?days=30'),
        api.get('/history?per_page=8'),
      ]);
      setStats(statsRes.data);
      setChartData(chartRes.data);
      setRecentScans(historyRes.data.items || []);
    } catch (err) {
      console.log('Using mock data (backend not connected)');
      setStats(generateMockStats());
      setChartData(generateMockChartData());
      setRecentScans(generateMockRecentScans());
      if (err.response) {
        toast.error('Failed to load dashboard data');
        setError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 skeleton h-80 rounded-2xl" />
          <div className="skeleton h-80 rounded-2xl" />
        </div>
        <div className="skeleton h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h2 className="text-2xl font-bold text-white">Dashboard</h2>
        <p className="text-muted text-sm mt-1">Overview of your phishing protection status</p>
      </motion.div>

      {/* ── Stat Cards ──────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Activity} label="Total Scans" value={formatNumber(stats?.total_scans || 0)} trend={stats?.scan_growth} color="primary" delay={0} />
        <StatCard icon={ShieldCheck} label="Safe URLs" value={formatNumber(stats?.total_safe || 0)} trend={stats?.safe_percentage} color="success" delay={0.1} />
        <StatCard icon={ShieldAlert} label="Threats Blocked" value={formatNumber(stats?.total_blocked || 0)} trend={stats?.block_growth} color="danger" delay={0.2} />
        <StatCard icon={Shield} label="Threats Today" value={stats?.threats_today || 0} color="warning" delay={0.3} />
      </div>

      {/* ── Charts Row ──────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard title="Threat Trends" subtitle="Last 30 days" className="lg:col-span-2" delay={0.2}>
          <ThreatTrendChart data={chartData?.trend_data || []} />
        </GlassCard>
        <GlassCard title="Threat Distribution" subtitle="By type" delay={0.3}>
          <ThreatTypeDonut data={chartData?.threat_types || {}} />
        </GlassCard>
      </div>

      {/* ── Recent Activity ─────────────────────────────── */}
      <GlassCard title="Recent Scan Activity" subtitle="Latest scanned URLs" delay={0.4}
        actions={
          <button onClick={() => navigate('/history')}
            className="text-sm text-primary hover:text-primary-light font-medium flex items-center gap-1 transition-colors">
            View All <ExternalLink size={14} />
          </button>
        }>
        {recentScans.length === 0 ? (
          <EmptyState icon={Inbox} title="No scans yet" description="Start scanning URLs to see your activity here"
            actionLabel="Scan a URL" onAction={() => navigate('/scanner')} />
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="table-header text-left">URL</th>
                  <th className="table-header text-center">Score</th>
                  <th className="table-header text-center">Status</th>
                  <th className="table-header text-center hidden sm:table-cell">Source</th>
                  <th className="table-header text-right">Time</th>
                </tr>
              </thead>
              <tbody>
                {recentScans.map((scan, i) => (
                  <motion.tr key={scan.id || i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + i * 0.05 }} className="table-row cursor-pointer"
                    onClick={() => navigate(`/scanner?url=${encodeURIComponent(scan.url)}`)}>
                    <td className="table-cell">
                      <span className="text-sm text-white/80 font-mono">{truncateUrl(scan.url, 40)}</span>
                    </td>
                    <td className="table-cell text-center">
                      <span className={`font-bold text-sm ${scan.score <= 30 ? 'text-success' : scan.score <= 60 ? 'text-warning' : 'text-danger'}`}>{scan.score}</span>
                    </td>
                    <td className="table-cell text-center">
                      <span className={getStatusBadgeClass(scan.status)}>{scan.status}</span>
                    </td>
                    <td className="table-cell text-center hidden sm:table-cell">
                      <span className="text-xs text-muted capitalize">{scan.source}</span>
                    </td>
                    <td className="table-cell text-right">
                      <span className="text-xs text-muted">{timeAgo(scan.timestamp)}</span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
