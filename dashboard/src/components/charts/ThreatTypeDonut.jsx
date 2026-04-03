/**
 * ============================================================
 * PhishNix Dashboard - Threat Type Donut Chart
 * ============================================================
 * Recharts donut/pie chart showing threat type distribution.
 */

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const COLORS = {
  safe: '#00D68F',
  suspicious: '#FFAA00',
  phishing: '#FF3D71',
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { name, value } = payload[0];
  return (
    <div className="glass-light p-3 text-sm">
      <div className="flex items-center gap-2">
        <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[name.toLowerCase()] || '#8F9BB3' }} />
        <span className="text-white font-medium">{name}: {value}</span>
      </div>
    </div>
  );
};

const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={600}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

export default function ThreatTypeDonut({ data = {} }) {
  const chartData = [
    { name: 'Safe', value: data.safe || 0 },
    { name: 'Suspicious', value: data.suspicious || 0 },
    { name: 'Phishing', value: data.phishing || 0 },
  ].filter(d => d.value > 0);

  if (chartData.length === 0) {
    chartData.push({ name: 'No Data', value: 1 });
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%" cy="50%"
          innerRadius={65}
          outerRadius={110}
          paddingAngle={3}
          dataKey="value"
          labelLine={false}
          label={renderCustomLabel}
          strokeWidth={0}
        >
          {chartData.map((entry, index) => (
            <Cell
              key={`cell-${index}`}
              fill={COLORS[entry.name.toLowerCase()] || '#8F9BB3'}
            />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ fontSize: 12, color: '#8F9BB3' }}
          formatter={(value) => <span className="text-muted text-sm">{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
