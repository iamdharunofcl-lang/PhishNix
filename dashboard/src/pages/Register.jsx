/**
 * ============================================================
 * PhishNix Dashboard - Register Page (Polished)
 * ============================================================
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Mail, Lock, User, Eye, EyeOff, Globe, Code } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const clearField = (field) => setFieldErrors(f => ({ ...f, [field]: '' }));

  const validate = () => {
    const errors = {};
    if (!name.trim()) errors.name = 'Name is required';
    else if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
    if (!email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Invalid email format';
    if (!password) errors.password = 'Password is required';
    else if (password.length < 8) errors.password = 'Password must be at least 8 characters';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) errors.password = 'Must include uppercase, lowercase, and number';
    if (!confirmPassword) errors.confirmPassword = 'Please confirm your password';
    else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setLoading(true);
    const result = await register(name, email, password);
    setLoading(false);

    if (result.success) {
      toast.success('Account created successfully!');
      navigate('/');
    } else {
      setError(result.error);
      toast.error(result.error || 'Registration failed');
    }
  };

  const FieldInput = ({ label, icon: Icon, type = 'text', value, onChange, placeholder, error: fieldErr, ...props }) => (
    <div>
      <label className="block text-sm font-medium text-muted mb-2">{label}</label>
      <div className="relative">
        <Icon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input type={type} value={value} onChange={onChange} placeholder={placeholder}
          className={`input-field pl-10 ${props.className || ''} ${fieldErr ? '!border-danger/50' : ''}`} required {...props} />
        {props.children}
      </div>
      {fieldErr && <p className="text-xs text-danger mt-1">{fieldErr}</p>}
    </div>
  );

  return (
    <div className="min-h-screen bg-background bg-mesh flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 right-1/3 w-64 h-64 bg-success/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      </div>

      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
        className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary-dark mb-4 shadow-lg shadow-primary/30">
            <Shield size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">Phish<span className="text-primary">Nix</span></h1>
          <p className="text-muted mt-1">Create your account</p>
        </div>

        <div className="glass-card p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                className="bg-danger/10 border border-danger/20 rounded-xl px-4 py-3 text-sm text-danger">{error}</motion.div>
            )}

            <FieldInput label="Full Name" icon={User} value={name} placeholder="John Doe"
              onChange={(e) => { setName(e.target.value); clearField('name'); }} error={fieldErrors.name} />

            <FieldInput label="Email" icon={Mail} type="email" value={email} placeholder="you@example.com"
              onChange={(e) => { setEmail(e.target.value); clearField('email'); }} error={fieldErrors.email} />

            <div>
              <label className="block text-sm font-medium text-muted mb-2">Password</label>
              <div className="relative">
                <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input type={showPassword ? 'text' : 'password'} value={password}
                  onChange={(e) => { setPassword(e.target.value); clearField('password'); }}
                  placeholder="Min. 8 characters" className={`input-field pl-10 pr-10 ${fieldErrors.password ? '!border-danger/50' : ''}`} required />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && <p className="text-xs text-danger mt-1">{fieldErrors.password}</p>}
              {/* Password strength indicator */}
              {password && (
                <div className="flex gap-1 mt-2">
                  {[1,2,3,4].map(i => (
                    <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${
                      password.length >= i * 3 ?
                        (password.length >= 12 ? 'bg-success' : password.length >= 8 ? 'bg-warning' : 'bg-danger') :
                        'bg-surface-light'
                    }`} />
                  ))}
                </div>
              )}
            </div>

            <FieldInput label="Confirm Password" icon={Lock} type="password" value={confirmPassword} placeholder="Confirm password"
              onChange={(e) => { setConfirmPassword(e.target.value); clearField('confirmPassword'); }} error={fieldErrors.confirmPassword} />

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 !py-3 !mt-6">
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Create Account'}
            </button>
          </form>

          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-white/10" /><span className="text-xs text-muted">or continue with</span><div className="flex-1 h-px bg-white/10" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button className="btn-secondary flex items-center justify-center gap-2 !py-2.5 text-sm"><Globe size={18} /> Google</button>
            <button className="btn-secondary flex items-center justify-center gap-2 !py-2.5 text-sm"><Code size={18} /> GitHub</button>
          </div>
        </div>

        <p className="text-center text-muted text-sm mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-primary hover:text-primary-light font-medium transition-colors">Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}
