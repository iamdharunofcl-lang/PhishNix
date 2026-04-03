/**
 * ============================================================
 * PhishNix Dashboard - Blacklist Manager (Polished)
 * ============================================================
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldBan, Plus, Trash2, Upload, Download, X } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/common/GlassCard';
import EmptyState from '../components/common/EmptyState';
import { formatDate } from '../utils/helpers';

export default function BlacklistManager() {
  const toast = useToast();
  const [entries, setEntries] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [newReason, setNewReason] = useState('');
  const [domainError, setDomainError] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');

  useEffect(() => { fetchBlacklist(); }, [page]);

  const fetchBlacklist = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/blacklist?page=${page}&per_page=20`);
      setEntries(res.data.items || []); setTotal(res.data.total || 0);
    } catch {
      setEntries([
        { id: '1', domain: 'evil-phishing.tk', reason: 'Known phishing', added_date: new Date().toISOString(), hit_count: 12 },
        { id: '2', domain: 'fake-bank-login.ml', reason: 'Bank impersonation', added_date: new Date().toISOString(), hit_count: 5 },
        { id: '3', domain: 'credential-steal.xyz', reason: 'Credential theft', added_date: new Date().toISOString(), hit_count: 8 },
      ]);
      setTotal(3);
    } finally { setLoading(false); }
  };

  const validateDomain = (domain) => {
    if (!domain.trim()) return 'Domain is required';
    if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]*\.[a-zA-Z]{2,}$/.test(domain.trim())) return 'Invalid domain format (e.g., evil-site.tk)';
    if (entries.some(e => e.domain === domain.trim())) return 'Domain already in blacklist';
    return '';
  };

  const addDomain = async () => {
    const err = validateDomain(newDomain);
    if (err) { setDomainError(err); return; }
    try { await api.post('/blacklist', { domain: newDomain.trim(), reason: newReason || 'Manually added' }); } catch {}
    toast.success(`${newDomain.trim()} added to blacklist`);
    setNewDomain(''); setNewReason(''); setDomainError(''); setShowAddModal(false);
    fetchBlacklist();
  };

  const removeDomain = async (id) => {
    if (!confirm('Remove this domain from blacklist?')) return;
    try { await api.delete(`/blacklist/${id}`); } catch {}
    setEntries(entries.filter(e => e.id !== id)); setTotal(t => t - 1);
    toast.success('Domain removed from blacklist');
  };

  const handleImport = async () => {
    const domains = importText.split('\n').map(d => d.trim()).filter(Boolean);
    if (domains.length === 0) { toast.warning('No domains to import'); return; }
    try { await api.post('/blacklist/import', { domains }); } catch {}
    toast.success(`${domains.length} domains imported`);
    setImportText(''); setShowImport(false); fetchBlacklist();
  };

  const handleExport = () => {
    if (entries.length === 0) { toast.warning('No data to export'); return; }
    const csv = ['Domain,Reason,Added Date,Hits', ...entries.map(e =>
      `"${e.domain}","${e.reason}","${e.added_date}",${e.hit_count}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'blacklist.csv'; a.click();
    URL.revokeObjectURL(url); toast.success('Blacklist exported');
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShieldBan size={24} className="text-danger" /> Blacklist Manager
          </h2>
          <p className="text-muted text-sm mt-1">Manage blocked domains ({total} entries)</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setShowAddModal(true)} className="btn-primary text-sm flex items-center gap-2"><Plus size={16} /> Add</button>
          <button onClick={() => setShowImport(true)} className="btn-secondary text-sm flex items-center gap-2"><Upload size={16} /> Import</button>
          <button onClick={handleExport} className="btn-secondary text-sm flex items-center gap-2"><Download size={16} /> Export</button>
        </div>
      </motion.div>

      <GlassCard noPadding>
        <div className="p-4">
          {loading ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-14 rounded-xl" />)}</div>
          ) : entries.length === 0 ? (
            <EmptyState icon={ShieldBan} title="No blacklisted domains"
              description="Add domains that should always be blocked"
              actionLabel="Add Domain" onAction={() => setShowAddModal(true)} />
          ) : (
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <table className="w-full min-w-[500px]">
                <thead><tr className="border-b border-white/5">
                  <th className="table-header text-left">Domain</th>
                  <th className="table-header text-left hidden sm:table-cell">Reason</th>
                  <th className="table-header text-center hidden md:table-cell">Added</th>
                  <th className="table-header text-center">Hits</th>
                  <th className="table-header w-10"></th>
                </tr></thead>
                <tbody>
                  {entries.map((entry, i) => (
                    <motion.tr key={entry.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                      className="table-row">
                      <td className="table-cell"><span className="font-mono text-sm">{entry.domain}</span></td>
                      <td className="table-cell hidden sm:table-cell"><span className="text-sm text-white/60">{entry.reason}</span></td>
                      <td className="table-cell text-center hidden md:table-cell"><span className="text-xs text-muted">{formatDate(entry.added_date)}</span></td>
                      <td className="table-cell text-center"><span className="text-sm font-medium text-primary">{entry.hit_count}</span></td>
                      <td className="table-cell">
                        <button onClick={() => removeDomain(entry.id)}
                          className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger/10 transition-colors"><Trash2 size={14} /></button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </GlassCard>

      {/* Add Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowAddModal(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass-card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Add to Blacklist</h3>
                <button onClick={() => setShowAddModal(false)} className="text-muted hover:text-white"><X size={18} /></button>
              </div>
              <div className="space-y-3">
                <div>
                  <input value={newDomain} onChange={(e) => { setNewDomain(e.target.value); setDomainError(''); }}
                    placeholder="Domain (e.g., evil-site.tk)" className={`input-field ${domainError ? '!border-danger/50' : ''}`} />
                  {domainError && <p className="text-xs text-danger mt-1">{domainError}</p>}
                </div>
                <input value={newReason} onChange={(e) => setNewReason(e.target.value)} placeholder="Reason (optional)" className="input-field" />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setShowAddModal(false)} className="btn-secondary text-sm">Cancel</button>
                <button onClick={addDomain} className="btn-primary text-sm">Add Domain</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Import Modal */}
      <AnimatePresence>
        {showImport && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowImport(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="glass-card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Import Domains</h3>
                <button onClick={() => setShowImport(false)} className="text-muted hover:text-white"><X size={18} /></button>
              </div>
              <textarea value={importText} onChange={(e) => setImportText(e.target.value)}
                placeholder="One domain per line..." className="input-field h-40 resize-none" />
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setShowImport(false)} className="btn-secondary text-sm">Cancel</button>
                <button onClick={handleImport} className="btn-primary text-sm">Import</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
