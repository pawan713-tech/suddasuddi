import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { PrivacyModal } from './components/PrivacyModal';
import { subscribeToAuthState, logoutUser } from './firebase/config';
import { getUserUsageStats } from './services/orthographyService';
import type { UserProfile, UsageStats } from './types';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [usage, setUsage] = useState<UsageStats>({
    date: new Date().toISOString().split('T')[0],
    count: 0,
    maxDailyLimit: 50,
    remaining: 50
  });

  // Subscribe to Firebase Auth state
  useEffect(() => {
    document.title = "Pawan's AI Agent";
    const unsubscribe = subscribeToAuthState((authUser) => {
      setUser(authUser);
      if (authUser) {
        setUsage(getUserUsageStats(authUser.uid));
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleUsageUpdate = () => {
    if (user) {
      setUsage(getUserUsageStats(user.uid));
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-500">पोर्टल लोड हुँदैछ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-['Kalimati','Mukta',sans-serif]">
      
      {/* If user is logged in, show Navbar */}
      {user && (
        <Navbar
          user={user}
          usage={usage}
          onLogout={handleLogout}
          onOpenPrivacy={() => setIsPrivacyOpen(true)}
        />
      )}

      {/* Main Content: Protected Dashboard or Login */}
      <main className="flex-1">
        {!user ? (
          <Login
            onLoginSuccess={(loggedUser) => {
              setUser(loggedUser);
              setUsage(getUserUsageStats(loggedUser.uid));
            }}
          />
        ) : (
          <Dashboard
            user={user}
            usage={usage}
            onUsageUpdate={handleUsageUpdate}
            onOpenPrivacy={() => setIsPrivacyOpen(true)}
          />
        )}
      </main>

      {/* Modals */}
      <PrivacyModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
      />

      {/* Footer for authenticated Dashboard */}
      {user && (
        <footer className="border-t border-slate-200/80 bg-white py-6 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500 space-y-1">
            <p className="font-bold text-slate-800">
              Pawan's AI Agent • © 2026 सबै अधिकार सुरक्षित।
            </p>
            <p className="text-[11px] text-slate-400">
              नेपाल प्रज्ञा-प्रतिष्ठान एवं बृहत् नेपाली शब्दकोशका मानक नियमहरूमा आधारित नेपाली शुद्धाशुद्धि AI पोर्टल
            </p>
          </div>
        </footer>
      )}

    </div>
  );
}

