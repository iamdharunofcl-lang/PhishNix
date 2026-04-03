/**
 * ============================================================
 * PhishNix Extension - Settings Page Script
 * ============================================================
 */

document.addEventListener('DOMContentLoaded', async () => {
  const apiUrlInput = document.getElementById('apiUrl');
  const authTokenInput = document.getElementById('authToken');
  const testBtn = document.getElementById('testConnection');
  const connStatus = document.getElementById('connectionStatus');
  const saveBtn = document.getElementById('saveBtn');
  const resetBtn = document.getElementById('resetBtn');

  // Toggles
  const realTimeScanning = document.getElementById('realTimeScanning');
  const autoBlock = document.getElementById('autoBlock');
  const notifications = document.getElementById('notifications');
  const scanLinks = document.getElementById('scanLinks');
  const showBadges = document.getElementById('showBadges');

  // Protection level
  const levelRadios = document.querySelectorAll('input[name="level"]');

  // ── Load saved settings ───────────────────────────────
  const stored = await chrome.storage.local.get(['phishnix_config', 'phishnix_token']);
  const config = stored.phishnix_config || {};

  apiUrlInput.value = config.apiUrl || 'http://localhost:5000';
  authTokenInput.value = stored.phishnix_token || '';
  realTimeScanning.checked = config.realTimeScanning !== false;
  autoBlock.checked = config.autoBlock !== false;
  notifications.checked = config.notificationsEnabled !== false;
  scanLinks.checked = config.scanLinksOnPage !== false;
  showBadges.checked = config.showBadges !== false;

  const savedLevel = config.protectionLevel || 'medium';
  levelRadios.forEach(radio => {
    radio.checked = radio.value === savedLevel;
  });

  // ── Test Connection ───────────────────────────────────
  testBtn.addEventListener('click', async () => {
    const apiUrl = apiUrlInput.value.trim();
    connStatus.textContent = 'Testing...';
    connStatus.className = 'status-msg';

    try {
      const response = await fetch(`${apiUrl}/api/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'https://google.com' }),
      });

      if (response.ok) {
        connStatus.textContent = '✓ Connected successfully!';
        connStatus.className = 'status-msg success';
      } else {
        connStatus.textContent = `⚠ Server responded with ${response.status}`;
        connStatus.className = 'status-msg error';
      }
    } catch (err) {
      connStatus.textContent = '✗ Cannot reach server';
      connStatus.className = 'status-msg error';
    }
  });

  // ── Save Settings ─────────────────────────────────────
  saveBtn.addEventListener('click', async () => {
    let selectedLevel = 'medium';
    levelRadios.forEach(radio => {
      if (radio.checked) selectedLevel = radio.value;
    });

    const newConfig = {
      apiUrl: apiUrlInput.value.trim() || 'http://localhost:5000',
      enabled: true,
      protectionLevel: selectedLevel,
      realTimeScanning: realTimeScanning.checked,
      autoBlock: autoBlock.checked,
      notificationsEnabled: notifications.checked,
      logScans: true,
      scanLinksOnPage: scanLinks.checked,
      showBadges: showBadges.checked,
    };

    await chrome.storage.local.set({
      phishnix_config: newConfig,
      phishnix_token: authTokenInput.value.trim(),
    });

    // Notify background to update config
    chrome.runtime.sendMessage({ type: 'UPDATE_CONFIG', config: newConfig });

    if (authTokenInput.value.trim()) {
      chrome.runtime.sendMessage({ type: 'SET_TOKEN', token: authTokenInput.value.trim() });
    }

    saveBtn.textContent = '✓ Saved!';
    saveBtn.style.background = '#00D68F';
    setTimeout(() => {
      saveBtn.textContent = 'Save Settings';
      saveBtn.style.background = '';
    }, 2000);
  });

  // ── Reset Defaults ────────────────────────────────────
  resetBtn.addEventListener('click', () => {
    if (!confirm('Reset all settings to defaults?')) return;

    apiUrlInput.value = 'http://localhost:5000';
    authTokenInput.value = '';
    realTimeScanning.checked = true;
    autoBlock.checked = true;
    notifications.checked = true;
    scanLinks.checked = true;
    showBadges.checked = true;
    levelRadios.forEach(radio => radio.checked = radio.value === 'medium');
  });
});
