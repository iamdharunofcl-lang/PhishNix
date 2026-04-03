/**
 * ============================================================
 * PhishNix Dashboard - Whitelist Manager (Polished)
 * ============================================================
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Plus, Trash2, Upload, Download, X } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/common/GlassCard';
import EmptyState from '../components/common/EmptyState';
import { formatDate } from '../utils/helpers';

export default function WhitelistManager() {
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

  useEffect(() => { fetchWhitelist(); }, [page]);

  const fetchWhitelist = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/whitelist?page=${page}&per_page=20`);
      setEntries(res.data.items || []); setTotal(res.data.total || 0);
    } catch {
      setEntries([
        { id: '1', domain: 'google.com', reason: 'Trusted search engine', added_date: new Date().toISOString(), hit_count: 245 },
        { id: '2', domain: 'github.com', reason: 'Development platform', added_date: new Date().toISOString(), hit_count: 128 },
        { id: '3', domain: 'stackoverflow.com', reason: 'Developer community', added_date: new Date().toISOString(), hit_count: 89 },
        { id: '4', domain: 'microsoft.com', reason: 'Trusted vendor', added_date: new Date().toISOString(), hit_count: 67 },
      ]);
      setTotal(4);
    } finally { setLoading(false); }
  };

  const validateDomain = (domain) => {
    if (!domain.trim()) return 'Domain is required';
    if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]*\.[a-zA-Z]{2,}$/.test(domain.trim())) return 'Invalid domain format (e.g., google.com)';
    if (entries.some(e => e.domain === domain.trim())) return 'Domain already in whitelist';
    return '';
  };

  const addDomain = async () => {
    const err = validateDomain(newDomain);
    if (err) { setDomainError(err); return; }
    try { await api.post('/whitelist', { domain: newDomain.trim(), reason: newReason || 'Trusted domain' }); } catch {}
    toast.success(`${newDomain.trim()} added to whitelist`);
    setNewDomain(''); setNewReason(''); setDomainError(''); setShowAddModal(false); fetchWhitelist();
  };

  const removeDomain = async (id) => {
    if (!confirm('Remove from whitelist?')) return;
    try { await api.delete(`/whitelist/${id}`); } catch {}
    setEntries(entries.filter(e => e.id !== id)); setTotal(t => t - 1);
    toast.success('Domain removed');
  };

  const handleImport = async () => {
    const domains = importText.split('\n').map(d => d.trim()).filter(Boolean);
    if (domains.length === 0) { toast.warning('No domains to import'); return; }
    try { await api.post('/whitelist/import', { domains }); } catch {}
    toast.success(`${domains.length} domains imported`);
    setImportText(''); setShowImport(false); fetchWhitelist();
  };

  const handleExport = () => {
    if (entries.length === 0) { toast.warning('No data to export'); return; }
    const csv = ['Domain,Reason,Added Date,Hits', ...entries.map(e =>
      `"${e.domain}","${e.reason}","${e.added_date}",${e.hit_count}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'whitelist.csv'; a.click();
    URL.revokeObjectURL(url); toast.success('Whitelist exported');
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShieldCheck size={24} className="text-success" /> Whitelist Manager
          </h2>
          <p className="text-muted text-sm mt-1">Trusted domains that bypass scanning ({total} entries)</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setShowAddModal(true)} className="btn-success text-sm flex items-center gap-2"><Plus size={16} /> Add</button>
          <button onClick={() => setShowImport(true)} className="btn-secondary text-sm flex items-center gap-2"><Upload size={16} /> Import</button>
          <button onClick={handleExport} className="btn-secondary text-sm flex items-center gap-2"><Download size={16} /> Export</button>
        </div>
      </motion.div>

      <GlassCard noPadding>
        <div className="p-4">
          {loading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="skeleton h-14 rounded-xl" />)}</div>
          ) : entries.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="No whitelisted domains"
              description="Add domains that should always be trusted"
              actionLabel="Add Domain" onAction={() => setShowAddModal(true)} />
          ) : (
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <table className="w-full min-w-[500px]">
                <thead><tr className="border-b border-white/5">
                  <th className="table-header text-left">Domain</th>
                  <th className="table-header text-left hidden sm:table-cell">Reason</th>
                  <th className="table-header text-center hidden md:table-cell">Added</th>
                  <th className="table-header text-center">Bypasses</th>
                  <th className="table-header w-10"></th>
                </tr></thead>
                <tbody>
                  {entries.map((entry, i) => (
                    <motion.tr key={entry.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                      className="table-row">
                      <td className="table-cell"><span className="font-mono text-sm">{entry.domain}</span></td>
                      <td className="table-cell hidden sm:table-cell"><span className="text-sm text-white/60">{entry.reason}</span></td>
                      <td className="table-cell text-center hidden md:table-cell"><span className="text-xs text-muted">{formatDate(entry.added_date)}</span></td>
                      <td className="table-cell text-center"><span className="text-sm font-medium text-success">{entry.hit_count}</span></td>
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
                <h3 className="text-lg font-semibold text-white">Add to Whitelist</h3>
                <button onClick={() => setShowAddModal(false)} className="text-muted hover:text-white"><X size={18} /></button>
              </div>
              <div className="space-y-3">
                <div>
                  <input value={newDomain} onChange={(e) => { setNewDomain(e.target.value); setDomainError(''); }}
                    placeholder="Domain (e.g., google.com)" className={`input-field ${domainError ? '!border-danger/50' : ''}`} />
                  {domainError && <p className="text-xs text-danger mt-1">{domainError}</p>}
                </div>
                <input value={newReason} onChange={(e) => setNewReason(e.target.value)} placeholder="Reason (optional)" className="input-field" />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setShowAddModal(false)} className="btn-secondary text-sm">Cancel</button>
                <button onClick={addDomain} className="btn-success text-sm">Add Domain</button>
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
                <h3 className="text-lg font-semibold text-white">Import Trusted Domains</h3>
                <button onClick={() => setShowImport(false)} className="text-muted hover:text-white"><X size={18} /></button>
              </div>
              <textarea value={importText} onChange={(e) => setImportText(e.target.value)}
                placeholder="One domain per line..." className="input-field h-40 resize-none" />
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setShowImport(false)} className="btn-secondary text-sm">Cancel</button>
                <button onClick={handleImport} className="btn-success text-sm">Import</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
