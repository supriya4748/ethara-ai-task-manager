import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { Shield, Mail, Lock, Loader2, Users } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  const isEmailValid = (val: string) => /\S+@\S+\.\S+/.test(val);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setEmailTouched(true);
    setPasswordTouched(true);

    if (!email.trim() || !isEmailValid(email) || !password.trim()) {
      showToast('Please resolve validation errors before submitting.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, user } = response.data.data;
      login(token, user);
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate('/dashboard');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Invalid email or password.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Recruiter One-click Demo Assistant
  const handleQuickDemo = async (role: 'ADMIN' | 'MEMBER') => {
    setError('');
    setLoading(true);

    const demoEmail = role === 'ADMIN' ? 'admin@ethara.ai' : 'member@ethara.ai';
    const demoPassword = 'password123';

    try {
      // 1. Try to log in directly
      const response = await api.post('/auth/login', { email: demoEmail, password: demoPassword });
      const { token, user } = response.data.data;
      login(token, user);
      showToast(`Logged in successfully as Demo ${role === 'ADMIN' ? 'Admin' : 'Member'}!`, 'success');
      navigate('/dashboard');
    } catch (err) {
      // 2. If user doesn't exist, automatically register it first for a seamless demo experience!
      try {
        await api.post('/auth/register', {
          name: role === 'ADMIN' ? 'Demo Admin' : 'Demo Member',
          email: demoEmail,
          password: demoPassword,
          role: role,
        });

        // Retry login
        const response = await api.post('/auth/login', { email: demoEmail, password: demoPassword });
        const { token, user } = response.data.data;
        login(token, user);
        showToast(`Auto-registered and logged in as Demo ${role === 'ADMIN' ? 'Admin' : 'Member'}!`, 'success');
        navigate('/dashboard');
      } catch (regErr: any) {
        const msg = regErr.response?.data?.message || 'Demo automation failed. Please register manually.';
        setError(msg);
        showToast(msg, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary-600/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/10 blur-[120px] pointer-events-none"></div>

      <div className="max-w-md w-full bg-slate-950/40 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10 space-y-8">
        
        {/* Header Title */}
        <div className="text-center space-y-2">
          <div className="mx-auto h-12 w-12 bg-primary-500/10 border border-primary-500/30 rounded-2xl flex items-center justify-center text-primary-400 mb-2">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white to-primary-400 bg-clip-text text-transparent">
            Welcome Back
          </h2>
          <p className="text-slate-400 text-sm">
            Sign in to access your team collaboration workspace
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setEmailTouched(true)}
                placeholder="you@example.com"
                className={`w-full pl-11 pr-4 py-3 bg-slate-900/60 border ${
                  emailTouched && (!email.trim() || !isEmailValid(email))
                    ? 'border-rose-500 focus:ring-rose-500/10 focus:border-rose-500'
                    : 'border-slate-800 focus:border-primary-500 focus:ring-primary-500/10'
                } rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 transition-all`}
                disabled={loading}
              />
            </div>
            {emailTouched && !email.trim() && (
              <span className="text-rose-400 text-xs mt-1.5 block">Email is required.</span>
            )}
            {emailTouched && email.trim() && !isEmailValid(email) && (
              <span className="text-rose-400 text-xs mt-1.5 block">Please enter a valid email address.</span>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setPasswordTouched(true)}
                placeholder="••••••••"
                className={`w-full pl-11 pr-4 py-3 bg-slate-900/60 border ${
                  passwordTouched && !password.trim()
                    ? 'border-rose-500 focus:ring-rose-500/10 focus:border-rose-500'
                    : 'border-slate-800 focus:border-primary-500 focus:ring-primary-500/10'
                } rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 transition-all`}
                disabled={loading}
              />
            </div>
            {passwordTouched && !password.trim() && (
              <span className="text-rose-400 text-xs mt-1.5 block">Password is required.</span>
            )}
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl p-3 text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary-600 hover:bg-primary-700 active:bg-primary-800 disabled:bg-primary-700/60 text-white font-bold rounded-xl shadow-lg shadow-primary-500/10 hover:shadow-primary-500/20 transition-all flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="h-5 w-5 animate-spin" />}
            Sign In
          </button>
        </form>

        {/* Recruiter Quick Audits Panel */}
        <div className="border-t border-slate-800 pt-6 space-y-4">
          <div className="text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Recruiter Demo Quick Sign-in
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleQuickDemo('ADMIN')}
              type="button"
              disabled={loading}
              className="flex items-center justify-center gap-2 py-2.5 px-3 bg-slate-900 border border-slate-800 hover:border-primary-500/30 text-slate-200 text-xs font-semibold rounded-xl transition-all disabled:opacity-50"
            >
              <Shield className="h-4 w-4 text-primary-400" />
              Admin Portal
            </button>
            <button
              onClick={() => handleQuickDemo('MEMBER')}
              type="button"
              disabled={loading}
              className="flex items-center justify-center gap-2 py-2.5 px-3 bg-slate-900 border border-slate-800 hover:border-primary-500/30 text-slate-200 text-xs font-semibold rounded-xl transition-all disabled:opacity-50"
            >
              <Users className="h-4 w-4 text-primary-400" />
              Member Board
            </button>
          </div>
        </div>

        {/* Registration Route Link */}
        <div className="text-center text-sm text-slate-400">
          New teammate?{' '}
          <Link to="/signup" className="text-primary-400 font-bold hover:underline">
            Register an Account
          </Link>
        </div>

      </div>
    </div>
  );
};
