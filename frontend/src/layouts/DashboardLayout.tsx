import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FolderGit, LogOut, Shield, User, LayoutDashboard } from 'lucide-react';

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    {
      label: 'Dashboard & Analytics',
      path: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'Projects Workspace',
      path: '/projects',
      icon: FolderGit,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      
      {/* Sidebar Navigation Panel */}
      <aside className="w-full md:w-64 bg-slate-900 text-white shrink-0 flex flex-col justify-between border-r border-slate-800 md:h-screen sticky top-0 z-40">
        
        {/* Top Header Branding */}
        <div>
          <div className="p-6 border-b border-slate-800/60 flex items-center gap-3">
            <div className="h-9 w-9 bg-primary-600 rounded-xl flex items-center justify-center text-white font-extrabold text-lg shadow-md shadow-primary-500/20">
              E
            </div>
            <div>
              <h2 className="font-extrabold text-sm tracking-wide text-slate-100 uppercase">Ethara AI</h2>
              <span className="text-[10px] text-slate-500 font-semibold tracking-wider uppercase">Task Manager</span>
            </div>
          </div>

          {/* Navigation Links list */}
          <nav className="p-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname.startsWith(item.path);

              return (
                <button
                  key={item.label}
                  onClick={() => navigate(item.path)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all text-left ${
                    isActive
                      ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/10'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Lower User Controls Badge */}
        <div className="p-4 border-t border-slate-800/60 space-y-3">
          {user && (
            <div className="flex items-center gap-3 bg-slate-950/40 p-3 rounded-2xl border border-slate-800/40">
              <div className="h-10 w-10 bg-slate-800 text-primary-400 border border-slate-700 rounded-xl flex items-center justify-center font-bold text-lg uppercase">
                {user.name.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <h4 className="text-xs font-bold text-slate-200 truncate">{user.name}</h4>
                <div className="flex items-center gap-1 mt-0.5">
                  {user.role === 'ADMIN' ? (
                    <Shield className="h-3 w-3 text-primary-400" />
                  ) : (
                    <User className="h-3 w-3 text-slate-500" />
                  )}
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wide leading-none">{user.role}</span>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-red-400 hover:bg-red-500/5 rounded-xl text-sm font-semibold transition-all text-left"
          >
            <LogOut className="h-5 w-5" />
            <span>Sign Out</span>
          </button>
        </div>

      </aside>

      {/* Main Content Workspace Frame */}
      <main className="flex-1 p-6 md:p-10 max-h-screen overflow-y-auto">
        <div className="max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-3 duration-300">
          {children}
        </div>
      </main>

    </div>
  );
};
