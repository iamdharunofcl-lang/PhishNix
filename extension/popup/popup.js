/**
 * ============================================================
 * PhishNix Extension - Popup Script
 * ============================================================
 */

document.addEventListener('DOMContentLoaded', async () => {
  const toggleBtn = document.getElementById('toggleBtn');
  const statusSection = document.getElementById('statusSection');
  const statusIcon = document.getElementById('statusIcon');
  const statusLabel = document.getElementById('statusLabel');
  const statusDetail = document.getElementById('statusDetail');
  const pageUrl = document.getElementById('pageUrl');
  const pageScore = document.getElementById('pageScore');
  const pageStatus = document.getElementById('pageStatus');
  const statScanned = document.getElementById('statScanned');
  const statBlocked = document.getElementById('statBlocked');
  const statWarnings = document.getElementById('statWarnings');
  const scanBtn = document.getElementById('scanBtn');
  const dashboardBtn = document.getElementById('dashboardBtn');
  const settingsLink = document.getElementById('settingsLink');

  // ── Get extension status ──────────────────────────────
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_STATUS' });
    if (response) {
      updateProtectionStatus(response.enabled);
      updateStats(response.stats);
    }
  } catch (e) {
    console.log('Could not get status:', e);
  }

  // ── Get current tab info ──────────────────────────────
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      const url = tab.url;
      const domain = extractDomain(url);
      pageUrl.textContent = domain;

      // Check if we have a cached scan result
      try {
        const result = await chrome.runtime.sendMessage({
          type: 'GET_SCAN_RESULT', url: url
        });

        if (result) {
          updatePageResult(result);
        } else {
          pageScore.textContent = '—';
          pageScore.className = 'score-value';
          pageStatus.textContent = 'Not scanned';
        }
      } catch {
        pageScore.textContent = '—';
        pageStatus.textContent = 'Not scanned';
      }
    } else {
      pageUrl.textContent = 'No page loaded';
      pageScore.textContent = '—';
      pageStatus.textContent = '';
    }
  } catch {
    pageUrl.textContent = 'Unable to access tab';
  }

  // ── Toggle Protection ─────────────────────────────────
  toggleBtn.addEventListener('click', async () => {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'TOGGLE_PROTECTION' });
      if (response) {
        updateProtectionStatus(response.enabled);
      }
    } catch {}
  });

  // ── Manual Scan ───────────────────────────────────────
  scanBtn.addEventListener('click', async () => {
    scanBtn.innerHTML = '<span class="loading"></span> Scanning...';
    scanBtn.disabled = true;

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab && tab.url) {
        const result = await chrome.runtime.sendMessage({
          type: 'MANUAL_SCAN', url: tab.url
        });

        if (result && result.success !== false) {
          updatePageResult(result);
        }
      }
    } catch (e) {
      console.error('Scan error:', e);
    }

    scanBtn.innerHTML = '<span class="btn-icon">🔍</span> Scan Current Page';
    scanBtn.disabled = false;
  });

  // ── Open Dashboard ────────────────────────────────────
  dashboardBtn.addEventListener('click', async () => {
    const config = await chrome.storage.local.get('phishnix_config');
    const apiUrl = config?.phishnix_config?.apiUrl || 'http://localhost:5000';
    const dashboardUrl = apiUrl.replace(':5000', ':5173');
    chrome.tabs.create({ url: dashboardUrl });
  });

  // ── Open Settings ─────────────────────────────────────
  settingsLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });

  // ── Helper Functions ──────────────────────────────────
  function updateProtectionStatus(enabled) {
    if (enabled) {
      toggleBtn.classList.add('active');
      statusSection.className = 'status-section safe';
      statusIcon.textContent = '✓';
      statusLabel.textContent = 'Protected';
      statusDetail.textContent = 'Real-time scanning active';
    } else {
      toggleBtn.classList.remove('active');
      statusSection.className = 'status-section disabled';
      statusIcon.textContent = '—';
      statusLabel.textContent = 'Disabled';
      statusDetail.textContent = 'Protection is turned off';
    }
  }

  function updateStats(stats) {
    if (stats) {
      statScanned.textContent = stats.scanned || 0;
      statBlocked.textContent = stats.blocked || 0;
      statWarnings.textContent = stats.warnings || 0;
    }
  }

  function updatePageResult(result) {
    const score = result.score;
    pageScore.textContent = score;

    if (score <= 30) {
      pageScore.className = 'score-value safe';
      pageStatus.textContent = 'Safe';
    } else if (score <= 60) {
      pageScore.className = 'score-value warning';
      pageStatus.textContent = 'Suspicious';
    } else {
      pageScore.className = 'score-value danger';
      pageStatus.textContent = 'Phishing';
    }
  }

  function extractDomain(url) {
    try {
      return new URL(url).hostname;
    } catch {
      return url.substring(0, 30);
    }
  }

  // ── Listen for scan results ───────────────────────────
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'SCAN_RESULT') {
      updatePageResult(message.data);
      // Refresh stats
      chrome.runtime.sendMessage({ type: 'GET_STATUS' }).then(res => {
        if (res) updateStats(res.stats);
      }).catch(() => {});
    }
  });
});
