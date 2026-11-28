import React from 'react';
import { 
  Compass, LayoutDashboard, Navigation, Map, ShieldAlert, GitCompare, 
  Settings2, BarChart3, Info, Moon, Sun, RefreshCw, GraduationCap
} from 'lucide-react';

export type PageId = 
  | 'dashboard' 
  | 'navigator' 
  | 'map' 
  | 'traffic' 
  | 'comparison' 
  | 'admin' 
  | 'analytics' 
  | 'about';

interface SidebarProps {
  currentPage: PageId;
  setCurrentPage: (page: PageId) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  onResetDemo: () => void;
  isResetting?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  setCurrentPage,
  darkMode,
  setDarkMode,
  onResetDemo,
  isResetting = false,
}) => {
  const menuItems: { id: PageId; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'navigator', label: 'Campus Navigator', icon: <Navigation className="w-5 h-5 text-indigo-500" />, badge: 'Core' },
    { id: 'map', label: 'Interactive Map', icon: <Map className="w-5 h-5" /> },
    { id: 'traffic', label: 'Traffic & Closures', icon: <ShieldAlert className="w-5 h-5" /> },
    { id: 'comparison', label: 'Route Comparison', icon: <GitCompare className="w-5 h-5" /> },
    { id: 'admin', label: 'Campus Management', icon: <Settings2 className="w-5 h-5" /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'about', label: 'About Project', icon: <Info className="w-5 h-5" /> },
  ];

  return (
    <aside className="w-64 h-screen flex-shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-colors z-30">
      {/* Top Branding */}
      <div>
        <div className="p-5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center text-white shadow-md shadow-indigo-500/25">
              <Compass className="w-6 h-6 animate-spin-slow" />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                Campus Quest
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Smart Campus Navigation
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1">
          {menuItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={isActive ? 'text-white' : ''}>{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Actions & User Profile */}
      <div className="p-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
        {/* Load Demo Campus Button */}
        <button
          onClick={onResetDemo}
          disabled={isResetting}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-300 transition"
          title="Restore official sample campus data and pathway weights"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin text-indigo-500' : ''}`} />
          <span>{isResetting ? 'Restoring Demo...' : 'Load Demo Campus'}</span>
        </button>

        {/* Theme & Campus Info Card */}
        <div className="pt-2 flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate w-32">
                Apex Institute
              </p>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Graph Live
              </p>
            </div>
          </div>

          {/* Dark / Light Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
};
