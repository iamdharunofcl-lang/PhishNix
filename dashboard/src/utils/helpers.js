/**
 * ============================================================
 * PhishNix Dashboard - Utility Helpers
 * ============================================================
 */

/**
 * Format a number with K/M suffixes for large values.
 */
export function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num?.toString() || '0';
}

/**
 * Format ISO date string to human-readable format.
 */
export function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric'
  });
}

/**
 * Format ISO date string with time.
 */
export function formatDateTime(dateStr) {
  if (!dateStr) return 'N/A';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

/**
 * Format relative time (e.g., "2 hours ago").
 */
export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const now = new Date();
  const date = new Date(dateStr);
  const seconds = Math.floor((now - date) / 1000);

  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return formatDate(dateStr);
}

/**
 * Get color for scan status.
 */
export function getStatusColor(status) {
  const colors = {
    safe: '#00D68F',
    suspicious: '#FFAA00',
    phishing: '#FF3D71',
  };
  return colors[status] || '#8F9BB3';
}

/**
 * Get CSS class for status badge.
 */
export function getStatusBadgeClass(status) {
  const classes = {
    safe: 'badge-safe',
    suspicious: 'badge-warning',
    phishing: 'badge-danger',
  };
  return classes[status] || 'badge-safe';
}

/**
 * Truncate a URL to a max length for display.
 */
export function truncateUrl(url, maxLength = 50) {
  if (!url) return '';
  if (url.length <= maxLength) return url;
  return url.substring(0, maxLength - 3) + '...';
}

/**
 * Extract domain from a URL.
 */
export function extractDomain(url) {
  try {
    const parsed = new URL(url.startsWith('http') ? url : `http://${url}`);
    return parsed.hostname;
  } catch {
    return url;
  }
}

/**
 * Get risk level label from score.
 */
export function getRiskLevel(score) {
  if (score <= 30) return 'Safe';
  if (score <= 60) return 'Suspicious';
  return 'Phishing';
}

/**
 * Generate mock data for dashboard when backend is not connected.
 */
export function generateMockStats() {
  return {
    total_scans: 12458,
    total_safe: 11832,
    total_suspicious: 284,
    total_phishing: 342,
    total_blocked: 342,
    avg_score: 12.4,
    safe_percentage: '95%',
    threats_today: 18,
    scan_growth: '+12%',
    block_growth: '+5%',
  };
}

export function generateMockTodayStats() {
  return {
    scans_today: 245,
    blocked_today: 8,
    warnings_today: 12,
    safe_today: 225,
    scan_growth: '+15%',
    block_growth: '+3%',
    threats_today: 20,
  };
}

export function generateMockWeeklyData() {
  const data = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    data.push({
      date: d.toISOString().split('T')[0],
      scans: Math.floor(Math.random() * 200) + 100,
      blocked: Math.floor(Math.random() * 15) + 2,
      warnings: Math.floor(Math.random() * 20) + 5,
      safe: Math.floor(Math.random() * 180) + 80,
    });
  }
  return data;
}

export function generateMockChartData() {
  const trendData = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    trendData.push({
      date: d.toISOString().split('T')[0],
      total: Math.floor(Math.random() * 300) + 100,
      phishing: Math.floor(Math.random() * 20) + 5,
      suspicious: Math.floor(Math.random() * 30) + 10,
      safe: Math.floor(Math.random() * 250) + 80,
    });
  }

  return {
    trend_data: trendData,
    threat_types: { safe: 11832, suspicious: 284, phishing: 342 },
    hourly_distribution: generateMockHeatmap(),
  };
}

export function generateMockHeatmap() {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const data = [];
  for (const day of days) {
    for (let hour = 0; hour < 24; hour++) {
      data.push({
        day,
        hour,
        count: Math.floor(Math.random() * 30),
      });
    }
  }
  return data;
}

export function generateMockRecentScans() {
  const urls = [
    'https://www.google.com/search?q=security',
    'http://faceb00k-login.evil.tk/auth',
    'https://github.com/phishnix/repo',
    'https://www.amazon.com/dp/B09X7JKFH',
    'http://paypa1-verify.ml/secure',
    'https://stackoverflow.com/questions/12345',
    'https://docs.python.org/3/library',
    'http://bank-secure-login.xyz/verify',
  ];
  const statuses = ['safe', 'phishing', 'safe', 'safe', 'phishing', 'safe', 'safe', 'suspicious'];
  const scores = [3, 92, 5, 8, 95, 2, 4, 55];

  return urls.map((url, i) => ({
    id: `mock-${i}`,
    url,
    status: statuses[i],
    score: scores[i],
    confidence: 0.95 + Math.random() * 0.04,
    source: i % 3 === 0 ? 'extension' : 'dashboard',
    timestamp: new Date(Date.now() - i * 3600000).toISOString(),
    reasons: statuses[i] === 'phishing'
      ? ['Suspicious domain', 'No HTTPS', 'Free TLD detected']
      : [],
  }));
}
