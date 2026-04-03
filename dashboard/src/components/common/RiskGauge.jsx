/**
 * ============================================================
 * PhishNix Dashboard - Risk Gauge Component
 * ============================================================
 * Animated SVG semicircle gauge displaying risk score 0-100.
 * Color transitions from green (safe) → yellow → red (phishing).
 */

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export default function RiskGauge({ score = 0, size = 220, strokeWidth = 16 }) {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    // Animate score from 0 to target
    const timer = setTimeout(() => setAnimatedScore(score), 300);
    return () => clearTimeout(timer);
  }, [score]);

  const radius = (size - strokeWidth) / 2;
  const circumference = Math.PI * radius; // Semicircle
  const center = size / 2;
  const progress = (animatedScore / 100) * circumference;

  // Color interpolation based on score
  const getColor = (s) => {
    if (s <= 30) return '#00D68F';
    if (s <= 60) return '#FFAA00';
    return '#FF3D71';
  };

  const getGlowColor = (s) => {
    if (s <= 30) return 'rgba(0, 214, 143, 0.3)';
    if (s <= 60) return 'rgba(255, 170, 0, 0.3)';
    return 'rgba(255, 61, 113, 0.3)';
  };

  const getLabel = (s) => {
    if (s <= 30) return 'Safe';
    if (s <= 60) return 'Suspicious';
    return 'Phishing';
  };

  const color = getColor(animatedScore);
  const label = getLabel(animatedScore);

  return (
    <div className="relative inline-flex flex-col items-center">
      <svg
        width={size}
        height={size / 2 + 30}
        viewBox={`0 0 ${size} ${size / 2 + 30}`}
      >
        {/* Glow filter */}
        <defs>
          <filter id="gaugeGlow">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00D68F" />
            <stop offset="50%" stopColor="#FFAA00" />
            <stop offset="100%" stopColor="#FF3D71" />
          </linearGradient>
        </defs>

        {/* Background arc */}
        <path
          d={`M ${strokeWidth / 2} ${center} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${center}`}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* Progress arc */}
        <path
          d={`M ${strokeWidth / 2} ${center} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${center}`}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - progress}
          className="gauge-circle"
          filter="url(#gaugeGlow)"
          style={{ filter: `drop-shadow(0 0 8px ${getGlowColor(animatedScore)})` }}
        />

        {/* Scale marks */}
        {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((mark) => {
          const angle = Math.PI - (mark / 100) * Math.PI;
          const x1 = center + (radius - strokeWidth) * Math.cos(angle);
          const y1 = center - (radius - strokeWidth) * Math.sin(angle);
          const x2 = center + (radius + 2) * Math.cos(angle);
          const y2 = center - (radius + 2) * Math.sin(angle);
          return (
            <line
              key={mark}
              x1={x1} y1={y1} x2={x2} y2={y2}
              stroke="rgba(255,255,255,0.15)"
              strokeWidth={mark % 50 === 0 ? 2 : 1}
            />
          );
        })}
      </svg>

      {/* Score Display */}
      <div className="absolute" style={{ top: size / 2 - 30, left: '50%', transform: 'translateX(-50%)' }}>
        <div className="text-center">
          <motion.span
            className="text-5xl font-bold"
            style={{ color }}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            {animatedScore}
          </motion.span>
          <motion.p
            className="text-sm font-semibold mt-1"
            style={{ color }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            {label}
          </motion.p>
        </div>
      </div>

      {/* Scale Labels */}
      <div className="flex justify-between w-full px-2 -mt-2">
        <span className="text-xs text-muted">0</span>
        <span className="text-xs text-muted">50</span>
        <span className="text-xs text-muted">100</span>
      </div>
    </div>
  );
}
