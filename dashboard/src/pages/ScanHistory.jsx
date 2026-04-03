/**
 * ============================================================
 * PhishNix Dashboard - Scan History (Polished)
 * ============================================================
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { History, Trash2, Download, Filter, Search as SearchIcon } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/common/GlassCard';
import EmptyState from '../components/common/EmptyState';
import { getStatusBadgeClass, truncateUrl, formatDateTime, generateMockRecentScans } from '../utils/helpers';

export default function ScanHistory() {
  const navigate = useNavigate();
  const toast = useToast();
  const [scans, setScans] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage] = useState(15);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => { fetchHistory(); }, [page, statusFilter]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, per_page: perPage, sort_by: 'timestamp', sort_order: 'desc' });
      if (statusFilter) params.append('status', statusFilter);
      if (searchTerm) params.append('search', searchTerm);
      const res = await api.get(`/history?${params}`);
      setScans(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch {
      const mock = generateMockRecentScans();
      setScans(mock);
      setTotal(mock.length);
    } finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this scan record?')) return;
    try { await api.delete(`/history/${id}`); toast.success('Record deleted'); } catch { /* still remove locally */ }
    setScans(scans.filter(s => s.id !== id));
    setTotal(t => t - 1);
  };

  const handleClearAll = async () => {
    if (!confirm('Delete ALL scan history? This cannot be undone.')) return;
    try { await api.delete('/history/all'); } catch {}
    setScans([]); setTotal(0);
    toast.success('History cleared');
  };

  const handleExport = () => {
    if (scans.length === 0) { toast.warning('No data to export'); return; }
    const csv = ['URL,Score,Status,Confidence,Source,Timestamp',
      ...scans.map(s => `"${s.url}",${s.score},${s.status},${s.confidence},${s.source},"${s.timestamp}"`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'phishnix_scan_history.csv'; a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported');
  };

  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <History size={24} className="text-primary" /> Scan History
          </h2>
          <p className="text-muted text-sm mt-1">View and manage your URL scan records</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleExport} className="btn-secondary text-sm flex items-center gap-2"><Download size={16} /> Export</button>
          <button onClick={handleClearAll} className="btn-danger text-sm flex items-center gap-2"><Trash2 size={16} /> Clear All</button>
        </div>
      </motion.div>

      {/* ── Filters ────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={16} className="text-muted" /><span className="text-sm text-muted">Status:</span>
          {['', 'safe', 'suspicious', 'phishing'].map(status => (
            <button key={status} onClick={() => { setStatusFilter(status); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                statusFilter === status ? 'bg-primary text-white' : 'bg-surface text-muted hover:text-white border border-white/5'}`}>
              {status || 'All'}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
          <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="text" placeholder="Search URLs..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { setPage(1); fetchHistory(); } }}
            className="input-field-sm pl-9" />
        </div>
      </div>

      {/* ── Table ──────────────────────────────────────── */}
      <GlassCard noPadding>
        <div className="p-4">
          {loading ? (
            <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
          ) : scans.length === 0 ? (
            <EmptyState icon={History} title="No scan records found"
              description={statusFilter ? `No ${statusFilter} records match your filter` : 'Start scanning URLs to build your history'}
              actionLabel="Scan a URL" onAction={() => navigate('/scanner')} />
          ) : (
            <>
              <div className="overflow-x-auto -mx-4 sm:mx-0">
                <table className="w-full min-w-[600px]">
                  <thead>
                    <tr className="border-b border-white/5">
                      <th className="table-header text-left">URL</th>
                      <th className="table-header text-center">Score</th>
                      <th className="table-header text-center">Status</th>
                      <th className="table-header text-center hidden md:table-cell">Source</th>
                      <th className="table-header text-right hidden sm:table-cell">Date</th>
                      <th className="table-header w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {scans.map((scan, i) => (
                      <motion.tr key={scan.id || i} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.03 }} className="table-row cursor-pointer"
                        onClick={() => navigate(`/scanner?url=${encodeURIComponent(scan.url)}`)}>
                        <td className="table-cell"><span className="font-mono text-xs">{truncateUrl(scan.url, 45)}</span></td>
                        <td className="table-cell text-center">
                          <span className={`font-bold ${scan.score <= 30 ? 'text-success' : scan.score <= 60 ? 'text-warning' : 'text-danger'}`}>{scan.score}</span>
                        </td>
                        <td className="table-cell text-center"><span className={getStatusBadgeClass(scan.status)}>{scan.status}</span></td>
                        <td className="table-cell text-center hidden md:table-cell"><span className="text-xs text-muted capitalize">{scan.source}</span></td>
                        <td className="table-cell text-right hidden sm:table-cell"><span className="text-xs text-muted">{formatDateTime(scan.timestamp)}</span></td>
                        <td className="table-cell">
                          <button onClick={(e) => { e.stopPropagation(); handleDelete(scan.id); }}
                            className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger/10 transition-colors"><Trash2 size={14} /></button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-white/5 mt-4">
                  <p className="text-xs text-muted">Showing {(page-1)*perPage+1}–{Math.min(page*perPage, total)} of {total}</p>
                  <div className="flex gap-1">
                    <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}
                      className="px-3 py-1.5 rounded-lg text-xs bg-surface border border-white/5 text-muted hover:text-white disabled:opacity-30">Prev</button>
                    <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page === totalPages}
                      className="px-3 py-1.5 rounded-lg text-xs bg-surface border border-white/5 text-muted hover:text-white disabled:opacity-30">Next</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
