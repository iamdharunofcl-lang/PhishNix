/**
 * ============================================================
 * PhishNix Dashboard - Heatmap Chart
 * ============================================================
 * Grid-based heatmap showing scan activity by day and hour.
 */

import { useMemo } from 'react';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function HeatmapChart({ data = [] }) {
  const { grid, maxCount } = useMemo(() => {
    const map = {};
    let max = 0;
    data.forEach(d => {
      const key = `${d.day}-${d.hour}`;
      map[key] = (map[key] || 0) + d.count;
      if (map[key] > max) max = map[key];
    });
    return { grid: map, maxCount: max || 1 };
  }, [data]);

  const getColor = (count) => {
    if (count === 0) return 'rgba(255,255,255,0.03)';
    const intensity = count / maxCount;
    if (intensity < 0.25) return 'rgba(108, 99, 255, 0.15)';
    if (intensity < 0.5) return 'rgba(108, 99, 255, 0.35)';
    if (intensity < 0.75) return 'rgba(108, 99, 255, 0.6)';
    return 'rgba(108, 99, 255, 0.9)';
  };

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[600px]">
        {/* Hour labels */}
        <div className="flex ml-12 mb-1">
          {HOURS.filter((_, i) => i % 3 === 0).map(h => (
            <div key={h} className="text-[10px] text-muted" style={{ width: `${(3 / 24) * 100}%` }}>
              {h.toString().padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {/* Grid */}
        {DAYS.map(day => (
          <div key={day} className="flex items-center gap-1 mb-1">
            <span className="text-xs text-muted w-10 text-right pr-2">{day}</span>
            <div className="flex-1 flex gap-[2px]">
              {HOURS.map(hour => {
                const count = grid[`${day}-${hour}`] || 0;
                return (
                  <div
                    key={hour}
                    className="flex-1 h-6 rounded-sm cursor-pointer transition-all hover:ring-1 hover:ring-primary/50 group relative"
                    style={{ backgroundColor: getColor(count) }}
                    title={`${day} ${hour}:00 - ${count} scans`}
                  >
                    <div className="tooltip -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
                      {day} {hour}:00 — {count} scans
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {/* Legend */}
        <div className="flex items-center gap-2 mt-3 ml-12">
          <span className="text-xs text-muted">Less</span>
          {[0.03, 0.15, 0.35, 0.6, 0.9].map((opacity, i) => (
            <div
              key={i}
              className="w-4 h-4 rounded-sm"
              style={{ backgroundColor: i === 0 ? 'rgba(255,255,255,0.03)' : `rgba(108, 99, 255, ${opacity})` }}
            />
          ))}
          <span className="text-xs text-muted">More</span>
        </div>
      </div>
    </div>
  );
}
