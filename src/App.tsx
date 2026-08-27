import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { BirthdayReportView } from './components/BirthdayReport/BirthdayReportView';
import { EmployeeManagementView } from './components/EmployeeManagement/EmployeeManagementView';
import { LoginView } from './components/Auth/LoginView';

export default function App() {
  const [currentTab, setCurrentTab] = useState<'report' | 'employees'>('report');
  const [user, setUser] = useState<{ username: string } | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    // Clear legacy localStorage if any
    try {
      localStorage.removeItem('birthday_app_auth');
    } catch (_) {}

    // Check current session only (cleared when browser/tab is closed)
    const saved = sessionStorage.getItem('birthday_app_auth');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed?.username) {
          setUser({ username: parsed.username });
        }
      } catch {
        sessionStorage.removeItem('birthday_app_auth');
      }
    }
    setCheckingAuth(false);
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem('birthday_app_auth');
    try {
      localStorage.removeItem('birthday_app_auth');
    } catch (_) {}
    setUser(null);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <LoginView onLoginSuccess={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans flex flex-col selection:bg-blue-600 selection:text-white">
      <Navbar
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        user={user}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {currentTab === 'report' ? (
          <BirthdayReportView onNavigateToEmployees={() => setCurrentTab('employees')} />
        ) : (
          <EmployeeManagementView />
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-3.5 px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span>사내 인사 시스템 정상 가동 중</span>
        </div>
        <div className="font-mono text-[11px]">
          직원 생일자 관리 및 월별 카드 리포트 &copy; {new Date().getFullYear()}
        </div>
      </footer>
    </div>
  );
}
