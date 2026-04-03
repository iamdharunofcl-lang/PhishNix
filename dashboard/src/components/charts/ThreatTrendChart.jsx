/**
 * ============================================================
 * PhishNix Dashboard - Threat Trend Line Chart
 * ============================================================
 * Recharts line chart showing scan activity over time.
 */

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload) return null;
  return (
    <div className="glass-light p-3 text-sm">
      <p className="text-white font-medium mb-1">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
          <span className="text-muted">{entry.name}:</span>
          <span className="text-white font-medium">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function ThreatTrendChart({ data = [] }) {
  const formattedData = data.map(d => ({
    ...d,
    date: d.date?.substring(5) || d.date, // Show MM-DD format
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={formattedData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis dataKey="date" tick={{ fill: '#8F9BB3', fontSize: 12 }} axisLine={{ stroke: 'rgba(255,255,255,0.05)' }} />
        <YAxis tick={{ fill: '#8F9BB3', fontSize: 12 }} axisLine={{ stroke: 'rgba(255,255,255,0.05)' }} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12, color: '#8F9BB3' }} />
        <Line
          type="monotone" dataKey="total" stroke="#6C63FF" strokeWidth={2}
          dot={false} name="Total Scans"
          activeDot={{ r: 4, fill: '#6C63FF', stroke: '#0F0F1A', strokeWidth: 2 }}
        />
        <Line
          type="monotone" dataKey="phishing" stroke="#FF3D71" strokeWidth={2}
          dot={false} name="Phishing"
          activeDot={{ r: 4, fill: '#FF3D71', stroke: '#0F0F1A', strokeWidth: 2 }}
        />
        <Line
          type="monotone" dataKey="suspicious" stroke="#FFAA00" strokeWidth={2}
          dot={false} name="Suspicious"
          activeDot={{ r: 4, fill: '#FFAA00', stroke: '#0F0F1A', strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
