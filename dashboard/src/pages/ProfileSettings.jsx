/**
 * ============================================================
 * PhishNix Dashboard - Profile Settings Page
 * ============================================================
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Lock, Shield, Save, Camera } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import GlassCard from '../components/common/GlassCard';

export default function ProfileSettings() {
  const { user, updateProfile, changePassword } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) { toast.warning('Name cannot be empty'); return; }
    setSaving(true); setSaveMsg('');
    const result = await updateProfile({ name });
    setSaving(false);
    if (result.success) {
      toast.success('Profile updated!');
      setSaveMsg('Profile updated!');
    } else {
      toast.error(result.error || 'Failed to update profile');
      setSaveMsg(result.error);
    }
    if (result.success) setTimeout(() => setSaveMsg(''), 3000);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError(''); setPwMsg('');
    if (newPw !== confirmPw) { setPwError('Passwords do not match'); toast.warning('Passwords do not match'); return; }
    if (newPw.length < 8) { setPwError('Password must be at least 8 characters'); toast.warning('Password too short'); return; }
    const result = await changePassword(oldPw, newPw);
    if (result.success) {
      toast.success('Password changed successfully!');
      setPwMsg('Password changed successfully!');
      setOldPw(''); setNewPw(''); setConfirmPw('');
      setTimeout(() => setPwMsg(''), 3000);
    } else {
      setPwError(result.error);
      toast.error(result.error || 'Failed to change password');
    }
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <User size={24} className="text-primary" /> Profile Settings
        </h2>
        <p className="text-muted text-sm mt-1">Manage your account information</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <GlassCard delay={0.1} className="flex flex-col items-center py-8">
          <div className="relative">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-3xl font-bold text-white shadow-lg shadow-primary/30">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <button className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-surface-light border border-white/10 flex items-center justify-center text-muted hover:text-primary transition-colors">
              <Camera size={14} />
            </button>
          </div>
          <h3 className="text-lg font-bold text-white mt-4">{user?.name || 'User'}</h3>
          <p className="text-sm text-muted">{user?.email || 'user@example.com'}</p>
          <div className="flex items-center gap-2 mt-3 px-3 py-1.5 rounded-full bg-success/10 border border-success/20">
            <Shield size={14} className="text-success" />
            <span className="text-xs font-medium text-success">Account Active</span>
          </div>
          <div className="w-full mt-6 space-y-2 text-sm">
            <div className="flex justify-between py-2 border-b border-white/5">
              <span className="text-muted">Role</span>
              <span className="text-white capitalize">{user?.role || 'user'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-white/5">
              <span className="text-muted">2FA</span>
              <span className={user?.two_factor_enabled ? 'text-success' : 'text-muted'}>
                {user?.two_factor_enabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-muted">Joined</span>
              <span className="text-white">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</span>
            </div>
          </div>
        </GlassCard>

        {/* Edit Profile + Change Password */}
        <div className="lg:col-span-2 space-y-6">
          <GlassCard title="Edit Profile" delay={0.2}>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-sm text-muted mb-2">Full Name</label>
                <div className="relative">
                  <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                    className="input-field pl-10" />
                </div>
              </div>
              <div>
                <label className="block text-sm text-muted mb-2">Email</label>
                <div className="relative">
                  <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input type="email" value={user?.email || ''} disabled
                    className="input-field pl-10 opacity-50 cursor-not-allowed" />
                </div>
              </div>
              {saveMsg && <p className={`text-sm ${saveMsg.includes('!') ? 'text-success' : 'text-danger'}`}>{saveMsg}</p>}
              <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
                {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> :
                  <><Save size={16} /> Save Changes</>}
              </button>
            </form>
          </GlassCard>

          <GlassCard title="Change Password" delay={0.3}>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-sm text-muted mb-2">Current Password</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input type="password" value={oldPw} onChange={(e) => setOldPw(e.target.value)}
                    className="input-field pl-10" required />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-muted mb-2">New Password</label>
                  <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)}
                    className="input-field" placeholder="Min. 8 characters" required />
                </div>
                <div>
                  <label className="block text-sm text-muted mb-2">Confirm Password</label>
                  <input type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)}
                    className="input-field" required />
                </div>
              </div>
              {pwError && <p className="text-sm text-danger">{pwError}</p>}
              {pwMsg && <p className="text-sm text-success">{pwMsg}</p>}
              <button type="submit" className="btn-primary flex items-center gap-2">
                <Lock size={16} /> Update Password
              </button>
            </form>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
