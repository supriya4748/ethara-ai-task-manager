import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { Mail, Lock, User, Loader2 } from 'lucide-react';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'MEMBER'>('MEMBER');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [nameTouched, setNameTouched] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  const isEmailValid = (val: string) => /\S+@\S+\.\S+/.test(val);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setNameTouched(true);
    setEmailTouched(true);
    setPasswordTouched(true);

    if (!name.trim() || !email.trim() || !isEmailValid(email) || !password.trim()) {
      showToast('Please correct validation errors before registering.', 'warning');
      return;
    }

    if (password.length < 6) {
      showToast('Password must be at least 6 characters long.', 'warning');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/register', {
        name,
        email,
        password,
        role,
      });

      setSuccess('Account created successfully! Redirecting to login...');
      showToast('Account registered successfully! Redirecting you...', 'success');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Registration failed. This email might already be taken.';
      setError(msg);
      showToast(msg, 'error');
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
            <User className="h-6 w-6" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white to-primary-400 bg-clip-text text-transparent">
            Join the Team
          </h2>
          <p className="text-slate-400 text-sm">
            Create an account to begin managing and collaborating on tasks
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Teammate Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setNameTouched(true)}
                placeholder="e.g. John Doe"
                className={`w-full pl-11 pr-4 py-3 bg-slate-900/60 border ${
                  nameTouched && !name.trim()
                    ? 'border-rose-500 focus:ring-rose-500/10 focus:border-rose-500'
                    : 'border-slate-800 focus:border-primary-500 focus:ring-primary-500/10'
                } rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 transition-all`}
                disabled={loading}
              />
            </div>
            {nameTouched && !name.trim() && (
              <span className="text-rose-400 text-xs mt-1.5 block">Name is required.</span>
            )}
          </div>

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
                placeholder="Min 6 characters"
                className={`w-full pl-11 pr-4 py-3 bg-slate-900/60 border ${
                  passwordTouched && (!password.trim() || password.length < 6)
                    ? 'border-rose-500 focus:ring-rose-500/10 focus:border-rose-500'
                    : 'border-slate-800 focus:border-primary-500 focus:ring-primary-500/10'
                } rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 transition-all`}
                disabled={loading}
              />
            </div>
            {passwordTouched && !password.trim() && (
              <span className="text-rose-400 text-xs mt-1.5 block">Password is required.</span>
            )}
            {passwordTouched && password.trim() && password.length < 6 && (
              <span className="text-rose-400 text-xs mt-1.5 block">Password must be at least 6 characters.</span>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Platform Role Scope
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className={`flex items-center justify-center gap-2 p-3 border rounded-xl cursor-pointer select-none transition-all text-xs font-semibold ${role === 'MEMBER' ? 'bg-slate-900 border-primary-500/50 text-slate-100 shadow-md shadow-primary-500/5' : 'bg-slate-950/20 border-slate-800 text-slate-500'}`}>
                <input
                  type="radio"
                  name="role"
                  value="MEMBER"
                  checked={role === 'MEMBER'}
                  onChange={() => setRole('MEMBER')}
                  className="hidden"
                  disabled={loading}
                />
                Member Scope
              </label>

              <label className={`flex items-center justify-center gap-2 p-3 border rounded-xl cursor-pointer select-none transition-all text-xs font-semibold ${role === 'ADMIN' ? 'bg-slate-900 border-primary-500/50 text-slate-100 shadow-md shadow-primary-500/5' : 'bg-slate-950/20 border-slate-800 text-slate-500'}`}>
                <input
                  type="radio"
                  name="role"
                  value="ADMIN"
                  checked={role === 'ADMIN'}
                  onChange={() => setRole('ADMIN')}
                  className="hidden"
                  disabled={loading}
                />
                Admin Scope
              </label>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl p-3 text-center">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl p-3 text-center">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary-600 hover:bg-primary-700 active:bg-primary-800 disabled:bg-primary-700/60 text-white font-bold rounded-xl shadow-lg shadow-primary-500/10 hover:shadow-primary-500/20 transition-all flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="h-5 w-5 animate-spin" />}
            Register
          </button>
        </form>

        {/* Login Route Link */}
        <div className="text-center text-sm text-slate-400">
          Already registered?{' '}
          <Link to="/login" className="text-primary-400 font-bold hover:underline">
            Sign In Here
          </Link>
        </div>

      </div>
    </div>
  );
};
