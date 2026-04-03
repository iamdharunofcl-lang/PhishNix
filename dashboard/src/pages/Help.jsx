/**
 * ============================================================
 * PhishNix Dashboard - Help & Documentation Page
 * ============================================================
 */

import { motion } from 'framer-motion';
import { HelpCircle, Shield, Search, BarChart3, Puzzle, ExternalLink, BookOpen, MessageCircle, Mail } from 'lucide-react';
import GlassCard from '../components/common/GlassCard';

const sections = [
  {
    icon: Shield, title: 'Getting Started',
    items: [
      'Register your account and log in to the dashboard',
      'Install the PhishNix Chrome extension from the Extension page',
      'Connect the extension to your dashboard using your API key',
      'The extension will automatically scan URLs as you browse',
    ],
  },
  {
    icon: Search, title: 'URL Scanning',
    items: [
      'Navigate to URL Scanner to manually analyze any URL',
      'The ML model extracts 15 features and predicts phishing probability',
      'Scores 0-30 are Safe, 31-60 are Suspicious, 61-100 are Phishing',
      'Scan results are saved to your history for later review',
    ],
  },
  {
    icon: BarChart3, title: 'Analytics & Reports',
    items: [
      'View threat trends, categories, and peak hours in Analytics',
      'Generate weekly/monthly reports in PDF, CSV, or JSON format',
      'Export your scan history for external analysis',
      'Track which brands are most commonly targeted by phishing',
    ],
  },
  {
    icon: Puzzle, title: 'Browser Extension',
    items: [
      'Real-time scanning intercepts URLs before pages load',
      'Color-coded badges on links: Green=Safe, Yellow=Warning, Red=Phishing',
      'Phishing pages are blocked with a full-page warning',
      'Configure protection level: Low, Medium, or High sensitivity',
    ],
  },
];

const faqs = [
  { q: 'How accurate is the phishing detection?', a: 'Our Random Forest ML model achieves 95%+ accuracy on known phishing patterns. Combined with blacklist/whitelist checks and feature analysis, false positive rates are minimal.' },
  { q: 'Does the extension slow down my browsing?', a: 'No. URL analysis takes <100ms on average. The extension runs asynchronously and does not block page loading unless a phishing threat is detected.' },
  { q: 'Can I use PhishNix without the extension?', a: 'Yes! The dashboard provides manual URL scanning, analytics, and blacklist/whitelist management independently of the extension.' },
  { q: 'How is my data stored?', a: 'All data is stored in MongoDB with your user account. Passwords are hashed with bcrypt. JWT tokens are used for stateless authentication.' },
  { q: 'What happens when the ML model is wrong?', a: 'You can add false positives to your whitelist and false negatives to your blacklist. These lists override ML predictions for your account.' },
];

export default function Help() {
  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <HelpCircle size={24} className="text-primary" /> Help & Documentation
        </h2>
        <p className="text-muted text-sm mt-1">Learn how to use PhishNix effectively</p>
      </motion.div>

      {/* ── How-To Sections ────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sections.map((section, i) => {
          const Icon = section.icon;
          return (
            <GlassCard key={section.title} delay={i * 0.1}>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 rounded-xl bg-primary/15">
                  <Icon size={20} className="text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-white">{section.title}</h3>
              </div>
              <ul className="space-y-2.5">
                {section.items.map((item, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm text-white/70">
                    <span className="text-primary mt-1">•</span>{item}
                  </li>
                ))}
              </ul>
            </GlassCard>
          );
        })}
      </div>

      {/* ── FAQ ────────────────────────────────────────── */}
      <GlassCard title="Frequently Asked Questions" delay={0.4}>
        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <div key={i} className="bg-surface/40 rounded-xl p-4 border border-white/5">
              <h4 className="text-sm font-semibold text-white mb-2">{faq.q}</h4>
              <p className="text-sm text-white/60">{faq.a}</p>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* ── Contact ────────────────────────────────────── */}
      <GlassCard delay={0.5}>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Need more help?</h3>
            <p className="text-sm text-muted mt-1">Contact our support team or check the documentation</p>
          </div>
          <div className="flex gap-3">
            <button className="btn-secondary text-sm flex items-center gap-2">
              <BookOpen size={16} /> Documentation
            </button>
            <button className="btn-primary text-sm flex items-center gap-2">
              <Mail size={16} /> Contact Support
            </button>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
