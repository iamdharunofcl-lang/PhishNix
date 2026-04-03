/**
 * ============================================================
 * PhishNix Extension - Content Script
 * ============================================================
 * Scans links on pages and adds safety badges.
 */

(function() {
  'use strict';

  const BADGE_ATTR = 'data-phishnix-scanned';
  let config = { scanLinksOnPage: true, showBadges: true };

  // ── Load extension config ─────────────────────────────
  chrome.storage.local.get('phishnix_config', (result) => {
    if (result.phishnix_config) {
      config = { ...config, ...result.phishnix_config };
    }
    if (config.scanLinksOnPage) {
      scanPageLinks();
    }
  });

  // ── Listen for scan requests from background ──────────
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'SCAN_LINKS') {
      scanPageLinks();
    }
  });

  // ── Scan All Links on the Page ────────────────────────
  async function scanPageLinks() {
    const links = document.querySelectorAll('a[href]');
    const externalLinks = [];

    links.forEach(link => {
      if (link.hasAttribute(BADGE_ATTR)) return;

      const href = link.href;
      if (!href || href.startsWith('javascript:') || href.startsWith('#') ||
          href.startsWith('mailto:') || href.startsWith('tel:')) return;

      try {
        const url = new URL(href);
        if (url.hostname !== window.location.hostname) {
          externalLinks.push({ element: link, url: href });
        }
      } catch {}
    });

    // Batch scan (limit to 20 links at a time)
    const toScan = externalLinks.slice(0, 20);

    for (const { element, url } of toScan) {
      element.setAttribute(BADGE_ATTR, 'true');

      try {
        const result = await chrome.runtime.sendMessage({
          type: 'GET_SCAN_RESULT', url: url
        });

        if (result && config.showBadges) {
          addBadge(element, result);
        } else if (config.showBadges) {
          // Quick local check for obvious phishing
          const quickResult = quickCheck(url);
          if (quickResult.score > 30) {
            addBadge(element, quickResult);
          }
        }
      } catch {}
    }
  }

  // ── Quick Local Check ─────────────────────────────────
  function quickCheck(url) {
    let score = 0;
    const urlLower = url.toLowerCase();

    const freeTlds = ['.tk', '.ml', '.ga', '.cf', '.gq', '.xyz'];
    if (freeTlds.some(tld => urlLower.includes(tld))) score += 25;
    if (!url.startsWith('https://')) score += 10;
    if (/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(url)) score += 20;
    if (url.includes('@')) score += 15;

    const status = score <= 30 ? 'safe' : score <= 60 ? 'suspicious' : 'phishing';
    return { score, status };
  }

  // ── Add Safety Badge to Link ──────────────────────────
  function addBadge(element, result) {
    const badge = document.createElement('span');
    badge.className = 'phishnix-badge';

    if (result.status === 'phishing') {
      badge.classList.add('phishnix-badge-danger');
      badge.textContent = '⚠';
      badge.title = `PhishNix: PHISHING DETECTED (Score: ${result.score}/100)`;
    } else if (result.status === 'suspicious') {
      badge.classList.add('phishnix-badge-warning');
      badge.textContent = '!';
      badge.title = `PhishNix: Suspicious URL (Score: ${result.score}/100)`;
    }

    // Only show badges for dangerous links
    if (result.status !== 'safe') {
      element.style.position = element.style.position || 'relative';
      element.appendChild(badge);
    }
  }

  // ── Observe DOM for dynamically added links ───────────
  const observer = new MutationObserver((mutations) => {
    let hasNewLinks = false;
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1) {
          if (node.tagName === 'A' || node.querySelector?.('a')) {
            hasNewLinks = true;
            break;
          }
        }
      }
      if (hasNewLinks) break;
    }

    if (hasNewLinks && config.scanLinksOnPage) {
      setTimeout(scanPageLinks, 500);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
})();
