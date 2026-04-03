/**
 * ============================================================
 * PhishNix Dashboard - Reports Page
 * ============================================================
 */

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Trash2, Plus, FileJson, FileSpreadsheet, File } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/common/GlassCard';
import EmptyState from '../components/common/EmptyState';
import { formatDateTime } from '../utils/helpers';

export default function Reports() {
  const toast = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reportType, setReportType] = useState('weekly');
  const [reportFormat, setReportFormat] = useState('pdf');

  useEffect(() => { fetchReports(); }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await api.get('/report');
      setReports(res.data.items || []);
    } catch {
      setReports([
        { id: '1', type: 'weekly', format: 'pdf', file_name: 'phishnix_report_weekly_20240120.pdf',
          summary: { total_scans: 1245, total_phishing: 23 }, created_at: new Date(Date.now() - 86400000).toISOString() },
        { id: '2', type: 'monthly', format: 'csv', file_name: 'phishnix_report_monthly_20240113.csv',
          summary: { total_scans: 5432, total_phishing: 89 }, created_at: new Date(Date.now() - 604800000).toISOString() },
      ]);
    } finally { setLoading(false); }
  };

  const generateReport = async () => {
    setGenerating(true);
    try {
      await api.post('/report', { type: reportType, format: reportFormat });
      fetchReports();
    } catch {
      setReports(prev => [{
        id: `new-${Date.now()}`, type: reportType, format: reportFormat,
        file_name: `phishnix_report_${reportType}_${Date.now()}.${reportFormat}`,
        summary: { total_scans: Math.floor(Math.random() * 5000), total_phishing: Math.floor(Math.random() * 100) },
        created_at: new Date().toISOString()
      }, ...prev]);
    } finally {
      setGenerating(false);
      toast.success('Report generated successfully');
    }
  };

  const downloadReport = async (id) => {
    try {
      const res = await api.get(`/report/${id}`, { responseType: 'blob' });
      const report = reports.find(r => r.id === id);
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a'); a.href = url;
      a.download = report?.file_name || 'report'; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.warning('Report download not available in demo mode'); }
  };

  const deleteReport = async (id) => {
    if (!confirm('Delete this report?')) return;
    try { await api.delete(`/report/${id}`); } catch {}
    setReports(reports.filter(r => r.id !== id));
    toast.success('Report deleted');
  };

  const formatIcons = { pdf: File, csv: FileSpreadsheet, json: FileJson };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <FileText size={24} className="text-primary" /> Reports
        </h2>
        <p className="text-muted text-sm mt-1">Generate and download security reports</p>
      </motion.div>

      {/* ── Generate Report Card ────────────────────────── */}
      <GlassCard title="Generate New Report" delay={0.1}>
        <div className="flex items-end gap-4 flex-wrap">
          <div className="flex-1 min-w-[150px]">
            <label className="block text-sm text-muted mb-2">Report Type</label>
            <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="input-field">
              <option value="weekly">Weekly Report</option>
              <option value="monthly">Monthly Report</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="block text-sm text-muted mb-2">Format</label>
            <div className="flex gap-2">
              {['pdf', 'csv', 'json'].map(fmt => (
                <button key={fmt} onClick={() => setReportFormat(fmt)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all uppercase ${
                    reportFormat === fmt ? 'bg-primary text-white' : 'bg-surface text-muted border border-white/5 hover:text-white'
                  }`}>{fmt}</button>
              ))}
            </div>
          </div>
          <button onClick={generateReport} disabled={generating}
            className="btn-primary flex items-center gap-2 !py-3">
            {generating ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> :
              <><Plus size={16} /> Generate</>}
          </button>
        </div>
      </GlassCard>

      {/* ── Reports List ────────────────────────────────── */}
      <GlassCard title="Previous Reports" subtitle={`${reports.length} reports available`} delay={0.2}>
        {loading ? <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-16 rounded-xl" />)}</div> :
          reports.length === 0 ? <EmptyState icon={FileText} title="No reports generated yet" description="Generate your first security report above" /> :
          <div className="space-y-3">
            {reports.map((report, i) => {
              const FormatIcon = formatIcons[report.format] || File;
              return (
                <motion.div key={report.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center justify-between p-4 rounded-xl bg-surface/40 border border-white/5 hover:border-primary/20 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
                      <FormatIcon size={20} className="text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{report.file_name}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-muted capitalize">{report.type}</span>
                        <span className="text-xs text-muted">•</span>
                        <span className="text-xs text-muted">{formatDateTime(report.created_at)}</span>
                        {report.summary && (
                          <>
                            <span className="text-xs text-muted">•</span>
                            <span className="text-xs text-muted">{report.summary.total_scans} scans</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => downloadReport(report.id)}
                      className="p-2 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors">
                      <Download size={16} />
                    </button>
                    <button onClick={() => deleteReport(report.id)}
                      className="p-2 rounded-lg text-muted hover:text-danger hover:bg-danger/10 transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        }
      </GlassCard>
    </div>
  );
}
