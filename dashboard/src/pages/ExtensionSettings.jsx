/**
 * ============================================================
 * PhishNix Dashboard - Extension Settings Page
 * ============================================================
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Puzzle, Shield, Bell, Volume2, RefreshCw, Eye, Zap, Ban, Download } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/common/GlassCard';

function Toggle({ enabled, onChange, label, description, icon: Icon }) {
  return (
    <div className="flex items-center justify-between py-3">
      <div className="flex items-center gap-3">
        {Icon && <Icon size={18} className="text-muted" />}
        <div>
          <p className="text-sm font-medium text-white">{label}</p>
          {description && <p className="text-xs text-muted mt-0.5">{description}</p>}
        </div>
      </div>
      <button onClick={() => onChange(!enabled)}
        className={`relative w-11 h-6 rounded-full transition-colors duration-300 ${enabled ? 'bg-primary' : 'bg-surface-light'}`}>
        <motion.div
          className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md"
          animate={{ left: enabled ? '22px' : '2px' }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        />
      </button>
    </div>
  );
}

export default function ExtensionSettings() {
  const toast = useToast();
  const [settings, setSettings] = useState({
    protection_level: 'medium',
    real_time_scanning: true,
    notifications_enabled: true,
    auto_block: true,
    log_scans: true,
    sound_alerts: false,
    dark_mode: true,
    sync_enabled: true,
    scan_links_on_page: true,
    show_badges: true,
  });
  const [synced, setSynced] = useState(false);

  useEffect(() => { fetchSettings(); }, []);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/settings');
      if (res.data.settings) {
        setSettings(prev => ({ ...prev, ...res.data.settings }));
      }
    } catch { }
  };

  const updateSetting = async (key, value) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    try { await api.put('/settings', { [key]: value }); } catch { }
    toast.success('Setting updated');
  };

  const syncNow = () => {
    setSynced(true);
    toast.success('Synced successfully!');
    setTimeout(() => setSynced(false), 2000);
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Puzzle size={24} className="text-primary" /> Extension
        </h2>
        <p className="text-muted text-sm mt-1">Install and configure your browser extension</p>
      </motion.div>

      {/* ── Install Section ─────────────────────────────── */}
      <GlassCard title="Install Chrome Extension" delay={0}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary/15 flex items-center justify-center">
              <Shield size={28} className="text-primary" />
            </div>
            <div>
              <p className="text-white font-semibold text-lg">PhishNix Extension</p>
              <p className="text-muted text-sm">Real-time phishing protection for Chrome</p>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-xs bg-success/15 text-success px-2 py-0.5 rounded-full">v1.0.0</span>
                <span className="text-xs bg-primary/15 text-primary px-2 py-0.5 rounded-full">Manifest V3</span>
                <span className="text-xs bg-surface-light text-muted px-2 py-0.5 rounded-full">Chrome</span>
              </div>
            </div>
          </div>

          href="https://github.com/iamdharunofcl-lang/phishnix/archive/refs/heads/main.zip"
          target="_blank"
          rel="noreferrer"
          className="btn-primary flex items-center gap-2 whitespace-nowrap"
          >
          <Download size={16} />
          Download Extension
        </a>
    </div>

        {/* Install Steps */ }
  <div className="mt-6 border-t border-white/5 pt-6">
    <p className="text-sm font-medium text-white mb-4">Installation Steps:</p>
    <div className="space-y-3">
      {[
        { step: '1', text: 'Download the extension ZIP file above' },
        { step: '2', text: 'Extract the ZIP file on your computer' },
        { step: '3', text: 'Open Chrome and go to chrome://extensions/' },
        { step: '4', text: 'Enable "Developer Mode" (top right toggle)' },
        { step: '5', text: 'Click "Load unpacked" and select the extension folder' },
        { step: '6', text: 'Open extension settings and login with your account' },
      ].map(item => (
        <div key={item.step} className="flex items-center gap-3">
          <div className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-bold flex-shrink-0">
            {item.step}
          </div>
          <p className="text-sm text-muted">{item.text}</p>
        </div>
      ))}
    </div>
  </div>
      </GlassCard >

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Protection Level */}
      <GlassCard title="Protection Level" delay={0.1}>
        <div className="space-y-3">
          {[
            { value: 'low', label: 'Low', desc: 'Block only confirmed phishing (score > 80)', color: 'text-success' },
            { value: 'medium', label: 'Medium', desc: 'Block phishing + warn suspicious (default)', color: 'text-warning' },
            { value: 'high', label: 'High', desc: 'Strict mode - increased sensitivity', color: 'text-danger' },
          ].map(level => (
            <button key={level.value} onClick={() => updateSetting('protection_level', level.value)}
              className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all ${settings.protection_level === level.value
                ? 'bg-primary/10 border-primary/30' : 'bg-surface/40 border-white/5 hover:border-white/10'}`}>
              <div className={`w-3 h-3 rounded-full ${settings.protection_level === level.value ? 'bg-primary' : 'bg-surface-light'}`} />
              <div className="text-left">
                <p className={`text-sm font-medium ${level.color}`}>{level.label}</p>
                <p className="text-xs text-muted">{level.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Feature Toggles */}
      <GlassCard title="Features" delay={0.2}>
        <div className="divide-y divide-white/5">
          <Toggle icon={Zap} enabled={settings.real_time_scanning}
            onChange={(v) => updateSetting('real_time_scanning', v)}
            label="Real-Time Scanning" description="Scan URLs automatically as you browse" />
          <Toggle icon={Bell} enabled={settings.notifications_enabled}
            onChange={(v) => updateSetting('notifications_enabled', v)}
            label="Notifications" description="Show alerts for threats" />
          <Toggle icon={Ban} enabled={settings.auto_block}
            onChange={(v) => updateSetting('auto_block', v)}
            label="Auto-Block" description="Automatically block phishing pages" />
          <Toggle icon={Eye} enabled={settings.log_scans}
            onChange={(v) => updateSetting('log_scans', v)}
            label="Log Scans" description="Save scan history" />
          <Toggle icon={Volume2} enabled={settings.sound_alerts}
            onChange={(v) => updateSetting('sound_alerts', v)}
            label="Sound Alerts" description="Play sound on threat detection" />
          <Toggle icon={Shield} enabled={settings.scan_links_on_page}
            onChange={(v) => updateSetting('scan_links_on_page', v)}
            label="Scan Page Links" description="Scan all links on web pages" />
          <Toggle enabled={settings.show_badges}
            onChange={(v) => updateSetting('show_badges', v)}
            label="Show Badges" description="Display safety badges on links" />
        </div>
      </GlassCard>

      {/* Sync Status */}
      <GlassCard title="Dashboard Sync" delay={0.3} className="lg:col-span-2">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${settings.sync_enabled ? 'bg-success/15' : 'bg-surface-light'}`}>
              <RefreshCw size={22} className={settings.sync_enabled ? 'text-success' : 'text-muted'} />
            </div>
            <div>
              <p className="text-sm font-medium text-white">
                {settings.sync_enabled ? 'Sync Enabled' : 'Sync Disabled'}
              </p>
              <p className="text-xs text-muted">Extension data syncs with dashboard in real-time</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Toggle enabled={settings.sync_enabled}
              onChange={(v) => updateSetting('sync_enabled', v)} label="" />
            <button onClick={syncNow}
              className={`btn-secondary text-sm flex items-center gap-2 ${synced ? '!bg-success/15 !text-success !border-success/20' : ''}`}>
              <RefreshCw size={14} />
              {synced ? 'Synced!' : 'Sync Now'}
            </button>
          </div>
        </div>
      </GlassCard>
    </div>
    </div >
  );
}