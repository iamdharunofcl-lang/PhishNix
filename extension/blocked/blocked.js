/**
 * ============================================================
 * PhishNix Extension - Blocked Page Script
 * ============================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const blockedUrl = params.get('url') || 'Unknown URL';
  const score = params.get('score') || '—';
  let reasons = [];

  try {
    reasons = JSON.parse(params.get('reasons') || '[]');
  } catch {}

  // Populate details
  document.getElementById('blockedUrl').textContent = blockedUrl;
  document.getElementById('riskScore').textContent = `${score}/100`;

  // Populate reasons
  const reasonsContainer = document.getElementById('reasons');
  if (reasons.length > 0) {
    reasons.forEach(reason => {
      const item = document.createElement('div');
      item.className = 'reason-item';
      item.innerHTML = `<span class="reason-icon">⚠️</span> <span>${escapeHtml(reason)}</span>`;
      reasonsContainer.appendChild(item);
    });
  }

  // Go back button
  document.getElementById('goBackBtn').addEventListener('click', () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.close();
    }
  });

  // Proceed anyway - requires double confirmation
  let proceedClicked = false;
  document.getElementById('proceedBtn').addEventListener('click', () => {
    if (!proceedClicked) {
      proceedClicked = true;
      const btn = document.getElementById('proceedBtn');
      btn.textContent = 'Click again to confirm (UNSAFE)';
      btn.style.borderColor = 'rgba(255,61,113,0.5)';
      btn.style.color = '#FF3D71';
      setTimeout(() => {
        proceedClicked = false;
        btn.textContent = 'Proceed Anyway (Unsafe)';
        btn.style.borderColor = '';
        btn.style.color = '';
      }, 5000);
    } else {
      // Actually navigate to the blocked URL
      window.location.href = blockedUrl;
    }
  });

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
});
