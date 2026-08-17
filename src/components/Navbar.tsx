import React from 'react';
import { 
  LogOut, 
  ShieldCheck, 
  Activity,
  Sparkles
} from 'lucide-react';
import type { UserProfile, UsageStats } from '../types';

interface NavbarProps {
  user: UserProfile;
  usage: UsageStats;
  onLogout: () => void;
  onOpenPrivacy: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  usage,
  onLogout,
  onOpenPrivacy
}) => {
  return (
    <header className="h-16 bg-white border-b border-slate-200/80 flex items-center justify-between px-4 sm:px-8 shrink-0 shadow-xs sticky top-0 z-30 font-['Kalimati','Mukta',sans-serif]">
      
      {/* Logo & Branding */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 bg-gradient-to-tr from-indigo-700 to-indigo-500 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-sm shrink-0">
          <span className="text-xl">🙏</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 flex items-center">
            Pawan's AI Agent
          </h1>
          <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100/60 hidden xs:inline-flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5" />
            नेपाली शुद्धाशुद्धि AI
          </span>
        </div>
      </div>

      {/* Right Action Bar */}
      <div className="flex items-center gap-3 sm:gap-5">
        
        {/* Daily Usage Counter */}
        <div 
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700"
          title={`आजको प्रयोग: ${usage.count} / ${usage.maxDailyLimit} पटक`}
        >
          <Activity className="w-3.5 h-3.5 text-indigo-600" />
          <span className="text-slate-500 hidden md:inline">दैनिक कोटा:</span>
          <span className="font-bold text-slate-900">{usage.count}</span>
          <span className="text-slate-400">/</span>
          <span className="text-slate-600">{usage.maxDailyLimit}</span>
        </div>

        {/* Privacy Policy */}
        <button
          onClick={onOpenPrivacy}
          className="p-1.5 sm:px-3 sm:py-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors flex items-center gap-1.5 border border-transparent hover:border-indigo-100 cursor-pointer"
          title="डेटा गोपनीयता नीति (Privacy Policy)"
        >
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          <span className="hidden lg:inline">गोपनीयता</span>
        </button>

        {/* User Profile & Logout */}
        <div className="h-5 w-px bg-slate-200 hidden sm:block" />

        <div className="flex items-center gap-3">
          <div className="text-right hidden md:block">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              सक्रिय प्रयोगकर्ता
            </p>
            <p className="text-xs font-semibold text-slate-700 truncate max-w-[170px]">
              {user.email}
            </p>
          </div>

          <button
            onClick={onLogout}
            className="bg-slate-100 hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-slate-700 px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
            title="लगआउट गर्नुहोस्"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>लगआउट</span>
          </button>
        </div>

      </div>

    </header>
  );
};


