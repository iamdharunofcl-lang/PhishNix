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
  const stored = await chrome.storage.local.get([
    'phishnix_config', 'phishnix_token', 'phishnix_refresh_token', 'phishnix_email'
  ]);
  const config = stored.phishnix_config || {};

  // Always use live backend as default
  const defaultApiUrl = 'https://phishnix-qi4t.onrender.com';
  apiUrlInput.value = config.apiUrl && config.apiUrl !== 'http://localhost:5000'
    ? config.apiUrl
    : defaultApiUrl;
  if (authTokenInput) authTokenInput.value = stored.phishnix_token || '';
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
      apiUrl: apiUrlInput.value.trim() || defaultApiUrl,
      enabled: true,
      protectionLevel: selectedLevel,
      realTimeScanning: realTimeScanning.checked,
      autoBlock: autoBlock.checked,
      notificationsEnabled: notifications.checked,
      logScans: true,
      scanLinksOnPage: scanLinks.checked,
      showBadges: showBadges.checked,
    };

    const tokenToSave = authTokenInput?.value.trim() || stored.phishnix_token || '';

    await chrome.storage.local.set({
      phishnix_config: newConfig,
      phishnix_token: tokenToSave,
      phishnix_email: stored.phishnix_email || '',
      phishnix_refresh_token: stored.phishnix_refresh_token || '',
    });

    chrome.runtime.sendMessage({ type: 'UPDATE_CONFIG', config: newConfig });

    if (tokenToSave) {
      chrome.runtime.sendMessage({
        type: 'SET_TOKEN',
        token: tokenToSave,
        refreshToken: stored.phishnix_refresh_token || ''
      });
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

    apiUrlInput.value = defaultApiUrl;
    if (authTokenInput) authTokenInput.value = '';
    realTimeScanning.checked = true;
    autoBlock.checked = true;
    notifications.checked = true;
    scanLinks.checked = true;
    showBadges.checked = true;
    levelRadios.forEach(radio => radio.checked = radio.value === 'medium');
  });

  // ── Login / Logout ────────────────────────────────────
  const loginBtn = document.getElementById('loginBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const loginEmail = document.getElementById('loginEmail');
  const loginPassword = document.getElementById('loginPassword');
  const loginStatus = document.getElementById('loginStatus');
  const loggedInView = document.getElementById('loggedInView');
  const loggedOutView = document.getElementById('loggedOutView');
  const loggedInUser = document.getElementById('loggedInUser');

  // Check if already logged in
  const savedEmail = stored.phishnix_email || '';
  const savedToken = stored.phishnix_token || '';
  if (savedToken && savedEmail) {
    showLoggedIn(savedEmail);
  }

  loginBtn.addEventListener('click', async () => {
    const email = loginEmail.value.trim();
    const password = loginPassword.value.trim();
    const apiUrl = apiUrlInput.value.trim() || defaultApiUrl;

    if (!email || !password) {
      loginStatus.textContent = '⚠ Please enter email and password';
      loginStatus.style.color = '#FF3D71';
      return;
    }

    loginBtn.textContent = 'Logging in...';
    loginBtn.disabled = true;

    try {
      const response = await fetch(`${apiUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok && data.access_token) {
        await chrome.storage.local.set({
          phishnix_token: data.access_token,
          phishnix_refresh_token: data.refresh_token || '',
          phishnix_email: email,
        });

        chrome.runtime.sendMessage({
          type: 'SET_TOKEN',
          token: data.access_token,
          refreshToken: data.refresh_token || ''
        });

        loginStatus.textContent = '';
        showLoggedIn(email);
      } else {
        loginStatus.textContent = `✗ ${data.error || 'Login failed'}`;
        loginStatus.style.color = '#FF3D71';
      }
    } catch (err) {
      loginStatus.textContent = '✗ Cannot reach server';
      loginStatus.style.color = '#FF3D71';
    }

    loginBtn.textContent = 'Login';
    loginBtn.disabled = false;
  });

  logoutBtn.addEventListener('click', async () => {
    await chrome.storage.local.remove([
      'phishnix_token',
      'phishnix_refresh_token',
      'phishnix_email'
    ]);
    chrome.runtime.sendMessage({ type: 'SET_TOKEN', token: '', refreshToken: '' });
    loggedInView.style.display = 'none';
    loggedOutView.style.display = 'block';
    loginEmail.value = '';
    loginPassword.value = '';
  });

  function showLoggedIn(email) {
    loggedInUser.textContent = `✓ Logged in as ${email}`;
    loggedInView.style.display = 'block';
    loggedOutView.style.display = 'none';
  }
});