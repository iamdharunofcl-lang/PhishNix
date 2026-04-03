/**
 * ============================================================
 * PhishNix Dashboard - Threat Analytics Page
 * ============================================================
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Calendar } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/common/GlassCard';
import ThreatTrendChart from '../components/charts/ThreatTrendChart';
import ThreatTypeDonut from '../components/charts/ThreatTypeDonut';
import CategoryBarChart from '../components/charts/CategoryBarChart';
import HeatmapChart from '../components/charts/HeatmapChart';
import { generateMockChartData } from '../utils/helpers';

export default function ThreatAnalytics() {
  const toast = useToast();
  const [chartData, setChartData] = useState(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchChartData(); }, [days]);

  const fetchChartData = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/stats/chart?days=${days}`);
      setChartData(res.data);
    } catch (err) {
      setChartData(generateMockChartData());
      if (err.response) toast.error('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const categoryData = [
    { name: 'Credential Theft', count: 145 },
    { name: 'Brand Impersonation', count: 98 },
    { name: 'Malware Distribution', count: 67 },
    { name: 'URL Obfuscation', count: 54 },
    { name: 'Social Engineering', count: 43 },
    { name: 'Domain Spoofing', count: 38 },
    { name: 'Data Harvesting', count: 28 },
  ];

  const topTargetedBrands = [
    { name: 'PayPal', count: 45, pct: 18 },
    { name: 'Microsoft', count: 38, pct: 15 },
    { name: 'Apple', count: 32, pct: 13 },
    { name: 'Google', count: 28, pct: 11 },
    { name: 'Amazon', count: 25, pct: 10 },
    { name: 'Netflix', count: 22, pct: 9 },
    { name: 'Facebook', count: 18, pct: 7 },
    { name: 'Chase Bank', count: 15, pct: 6 },
  ];

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <BarChart3 size={24} className="text-primary" /> Threat Analytics
          </h2>
          <p className="text-muted text-sm mt-1">Deep dive into threat patterns and trends</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Calendar size={16} className="text-muted" />
          {[7, 14, 30, 60, 90].map(d => (
            <button key={d} onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                days === d ? 'bg-primary text-white' : 'bg-surface text-muted hover:text-white border border-white/5'
              }`}>
              {d}d
            </button>
          ))}
        </div>
      </motion.div>

      {/* ── Trend + Distribution ─────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard title="Threat Trends" subtitle={`Last ${days} days`} className="lg:col-span-2" delay={0.1}>
          {loading ? <div className="skeleton h-72 rounded-xl" /> :
            <ThreatTrendChart data={chartData?.trend_data || []} />}
        </GlassCard>
        <GlassCard title="Threat Types" delay={0.2}>
          {loading ? <div className="skeleton h-72 rounded-xl" /> :
            <ThreatTypeDonut data={chartData?.threat_types || {}} />}
        </GlassCard>
      </div>

      {/* ── Category + Brands ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard title="Threat Categories" delay={0.3}>
          <CategoryBarChart data={categoryData} />
        </GlassCard>

        <GlassCard title="Top Targeted Brands" delay={0.35}>
          <div className="space-y-3">
            {topTargetedBrands.map((brand, i) => (
              <div key={brand.name} className="flex items-center gap-3">
                <span className="text-xs text-muted w-5 text-right">{i + 1}</span>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-white">{brand.name}</span>
                    <span className="text-xs text-muted">{brand.count} ({brand.pct}%)</span>
                  </div>
                  <div className="h-1.5 bg-surface rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${brand.pct * 5}%` }}
                      transition={{ duration: 0.8, delay: 0.3 + i * 0.05 }}
                      className="h-full bg-gradient-to-r from-primary to-primary-light rounded-full"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* ── Heatmap ──────────────────────────────────────── */}
      <GlassCard title="Peak Activity Hours" subtitle="Scan activity heatmap by day and hour" delay={0.4}>
        {loading ? <div className="skeleton h-48 rounded-xl" /> :
          <HeatmapChart data={chartData?.hourly_distribution || []} />}
      </GlassCard>
    </div>
  );
}
