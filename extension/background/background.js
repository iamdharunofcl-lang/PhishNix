/**
 * ============================================================
 * PhishNix Extension - Background Service Worker
 * ============================================================
 * Intercepts URL navigation, sends URLs to backend API,
 * manages badge states, and blocks phishing pages.
 */

// ── Configuration ─────────────────────────────────────────
const DEFAULT_CONFIG = {
  apiUrl: 'https://phishnix-qi4t.onrender.com',
  enabled: true,
  protectionLevel: 'medium',
  autoBlock: true,
  realTimeScanning: true,
  notificationsEnabled: true,
  logScans: true,
  scanLinksOnPage: true,
  showBadges: true,
};

// ── State ─────────────────────────────────────────────────
let config = { ...DEFAULT_CONFIG };
let authToken = '';
let refreshToken = '';
let todayStats = { scanned: 0, blocked: 0, warnings: 0 };
let scanCache = new Map(); // URL -> result cache (5 min TTL)

// ── Initialize on Install/Startup ─────────────────────────
chrome.runtime.onInstalled.addListener(async () => {
  await loadConfig();
  updateBadge('enabled');
  console.log('PhishNix Extension installed');
});

chrome.runtime.onStartup.addListener(async () => {
  await loadConfig();
  resetDailyStats();
});

// ── Load Config from Storage ──────────────────────────────
async function loadConfig() {
  try {
    const stored = await chrome.storage.local.get([
      'phishnix_config', 'phishnix_token', 'phishnix_refresh_token', 'phishnix_today_stats'
    ]);
    if (stored.phishnix_config) {
      config = { ...DEFAULT_CONFIG, ...stored.phishnix_config };
    }
    authToken = stored.phishnix_token || '';
    refreshToken = stored.phishnix_refresh_token || '';
    todayStats = stored.phishnix_today_stats || { scanned: 0, blocked: 0, warnings: 0 };
  } catch (e) {
    console.error('Config load error:', e);
  }
}

async function refreshAccessToken() {
  if (!refreshToken) return false;
  try {
    const response = await fetch(`${config.apiUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${refreshToken}`
      }
    });
    if (response.ok) {
      const data = await response.json();
      authToken = data.access_token;
      await chrome.storage.local.set({ phishnix_token: authToken });
      return true;
    }
  } catch (e) {
    console.error('Token refresh failed:', e);
  }
  return false;
}
// ── Save Config ───────────────────────────────────────────
async function saveConfig() {
  await chrome.storage.local.set({ phishnix_config: config });
}

// ── Reset Daily Stats at Midnight ─────────────────────────
function resetDailyStats() {
  const now = new Date();
  const lastReset = localStorage?.getItem?.('lastReset');
  const today = now.toDateString();
  if (lastReset !== today) {
    todayStats = { scanned: 0, blocked: 0, warnings: 0 };
    chrome.storage.local.set({
      phishnix_today_stats: todayStats,
      phishnix_last_reset: today,
    });
  }
}

// ── URL Navigation Interception ───────────────────────────
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  // Only intercept main frame navigations
  if (details.frameId !== 0) return;
  if (!config.enabled || !config.realTimeScanning) return;

  const url = details.url;

  // Skip internal pages, extensions, and data URLs
  if (shouldSkipUrl(url)) return;

  try {
    const result = await scanUrl(url);

    if (result) {
      todayStats.scanned++;

      if (result.status === 'phishing' && config.autoBlock) {
        todayStats.blocked++;
        updateBadge('blocked');

        // Redirect to blocked page
        const blockedUrl = chrome.runtime.getURL('blocked/blocked.html') +
          `?url=${encodeURIComponent(url)}` +
          `&score=${result.score}` +
          `&reasons=${encodeURIComponent(JSON.stringify(result.reasons || []))}`;

        chrome.tabs.update(details.tabId, { url: blockedUrl });

        // Show notification
        if (config.notificationsEnabled) {
          chrome.notifications.create({
            type: 'basic',
            iconUrl: chrome.runtime.getURL('icons/icon128.png'),
            title: '🚫 Phishing Blocked!',
            message: `PhishNix blocked a phishing page (Score: ${result.score}/100)`,
            priority: 2,
          });
        }
      } else if (result.status === 'suspicious') {
        todayStats.warnings++;
        updateBadge('warning');

        if (config.notificationsEnabled) {
          chrome.notifications.create({
            type: 'basic',
            iconUrl: chrome.runtime.getURL('icons/icon128.png'),
            title: '⚠️ Suspicious URL Detected',
            message: `Be cautious: this page has a risk score of ${result.score}/100`,
            priority: 1,
          });
        }
      } else {
        updateBadge('safe');
      }

      // Save today's stats
      chrome.storage.local.set({ phishnix_today_stats: todayStats });

      // Notify popup of scan result
      chrome.runtime.sendMessage({
        type: 'SCAN_RESULT',
        data: { url, ...result },
      }).catch(() => { });
    }
  } catch (error) {
    console.error('Scan error:', error);
  }
});

// ── Tab Update Listener (for badge updates) ───────────────
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab.url && !shouldSkipUrl(tab.url)) {
      const cached = scanCache.get(tab.url);
      if (cached) {
        updateBadge(cached.status === 'phishing' ? 'blocked' :
          cached.status === 'suspicious' ? 'warning' : 'safe');
      } else {
        updateBadge(config.enabled ? 'enabled' : 'disabled');
      }
    }
  } catch { }
});

// ── Scan URL via Backend API ──────────────────────────────
async function scanUrl(url) {
  // Check cache first (5 minute TTL)
  const cached = scanCache.get(url);
  if (cached && (Date.now() - cached.timestamp) < 300000) {
    return cached;
  }

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch(`${config.apiUrl}/api/scan`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ url, source: 'extension' }),
    });

    if (response.status === 401) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        const retry = await fetch(`${config.apiUrl}/api/scan`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
          },
          body: JSON.stringify({ url, source: 'extension' }),
        });
        if (retry.ok) {
          const data = await retry.json();
          const result = {
            score: data.score,
            status: data.status,
            confidence: data.confidence,
            reasons: data.reasons || [],
            features: data.features || {},
            timestamp: Date.now(),
          };
          scanCache.set(url, result);
          return result;
        }
      }
    }
    if (response.ok) {
      const data = await response.json();
      const result = {
        score: data.score,
        status: data.status,
        confidence: data.confidence,
        reasons: data.reasons || [],
        features: data.features || {},
        timestamp: Date.now(),
      };

      // Cache the result
      scanCache.set(url, result);

      // Limit cache size
      if (scanCache.size > 500) {
        const firstKey = scanCache.keys().next().value;
        scanCache.delete(firstKey);
      }

      return result;
    }
  } catch (error) {
    console.log('API unavailable, using local analysis');
  }

  // Fallback: basic local analysis when API is down
  return localAnalysis(url);
}

// ── Local Fallback Analysis ───────────────────────────────
function localAnalysis(url) {
  let score = 0;
  const reasons = [];
  const urlLower = url.toLowerCase();

  // Check for IP address
  if (/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(url)) {
    score += 20;
    reasons.push('URL contains IP address');
  }

  // No HTTPS
  if (!url.startsWith('https://')) {
    score += 10;
    reasons.push('No HTTPS encryption');
  }

  // Free/suspicious TLDs
  const freeTlds = ['.tk', '.ml', '.ga', '.cf', '.gq', '.xyz', '.buzz', '.click'];
  if (freeTlds.some(tld => urlLower.includes(tld))) {
    score += 15;
    reasons.push('Free/suspicious domain TLD');
  }

  // Suspicious keywords
  const keywords = ['login', 'verify', 'secure', 'update', 'confirm', 'password', 'account'];
  const found = keywords.filter(kw => urlLower.includes(kw));
  if (found.length > 0) {
    score += found.length * 5;
    reasons.push(`Suspicious keywords: ${found.join(', ')}`);
  }

  // Long URL
  if (url.length > 100) {
    score += 10;
    reasons.push('Unusually long URL');
  }

  // Number replacement
  if (/[a-z]+\d+[a-z]+/.test(urlLower)) {
    score += 15;
    reasons.push('Number substitution detected');
  }

  // Many subdomains
  const dots = (url.match(/\./g) || []).length;
  if (dots > 4) {
    score += 10;
    reasons.push(`Excessive subdomains (${dots} dots)`);
  }

  // @ symbol
  if (url.includes('@')) {
    score += 15;
    reasons.push('URL contains @ redirect');
  }

  score = Math.min(score, 100);
  const status = score <= 30 ? 'safe' : score <= 60 ? 'suspicious' : 'phishing';

  return { score, status, confidence: 0.7, reasons, features: {}, timestamp: Date.now() };
}

// ── URLs to Skip ──────────────────────────────────────────
function shouldSkipUrl(url) {
  return !url ||
    url.startsWith('chrome://') ||
    url.startsWith('chrome-extension://') ||
    url.startsWith('about:') ||
    url.startsWith('data:') ||
    url.startsWith('blob:') ||
    url.startsWith('file://') ||
    url.startsWith('devtools://') ||
    url.startsWith('edge://') ||
    url.startsWith('brave://');
}

// ── Badge Management ──────────────────────────────────────
function updateBadge(state) {
  const badges = {
    enabled: { text: '', color: '#6C63FF' },
    safe: { text: '✓', color: '#00D68F' },
    warning: { text: '!', color: '#FFAA00' },
    blocked: { text: '✗', color: '#FF3D71' },
    disabled: { text: '—', color: '#666666' },
  };

  const badge = badges[state] || badges.enabled;
  chrome.action.setBadgeText({ text: badge.text });
  chrome.action.setBadgeBackgroundColor({ color: badge.color });
}

// ── Message Handlers ──────────────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'GET_STATUS':
      sendResponse({
        enabled: config.enabled,
        stats: todayStats,
        config: config,
      });
      return true;

    case 'TOGGLE_PROTECTION':
      config.enabled = !config.enabled;
      updateBadge(config.enabled ? 'enabled' : 'disabled');
      saveConfig();
      sendResponse({ enabled: config.enabled });
      return true;

    case 'MANUAL_SCAN':
      scanUrl(message.url).then(result => {
        sendResponse({ success: true, ...result });
      }).catch(err => {
        sendResponse({ success: false, error: err.message });
      });
      return true;

    case 'UPDATE_CONFIG':
      config = { ...config, ...message.config };
      saveConfig();
      sendResponse({ success: true, config });
      return true;

    case 'SET_TOKEN':
      authToken = message.token;
      refreshToken = message.refreshToken || refreshToken;
      chrome.storage.local.set({ phishnix_token: message.token, phishnix_refresh_token: message.refreshToken || '' });
      sendResponse({ success: true });
      return true;

    case 'GET_SCAN_RESULT':
      const cached = scanCache.get(message.url);
      sendResponse(cached || null);
      return true;

    case 'SCAN_PAGE_LINKS':
      // Trigger content script scan
      if (sender.tab?.id) {
        chrome.tabs.sendMessage(sender.tab.id, { type: 'SCAN_LINKS' });
      }
      sendResponse({ success: true });
      return true;
  }
});
