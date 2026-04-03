/**
 * ============================================================
 * PhishNix Dashboard - Category Bar Chart
 * ============================================================
 */

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload) return null;
  return (
    <div className="glass-light p-3 text-sm">
      <p className="text-white font-medium">{label}: {payload[0]?.value}</p>
    </div>
  );
};

export default function CategoryBarChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis dataKey="name" tick={{ fill: '#8F9BB3', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.05)' }} />
        <YAxis tick={{ fill: '#8F9BB3', fontSize: 12 }} axisLine={{ stroke: 'rgba(255,255,255,0.05)' }} />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="count" fill="#6C63FF" radius={[6, 6, 0, 0]} maxBarSize={40} />
      </BarChart>
    </ResponsiveContainer>
  );
}
