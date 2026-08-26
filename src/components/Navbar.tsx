import React, { useState } from 'react';
import { Cake, Users, Printer, Shield, KeyRound, LogOut } from 'lucide-react';
import { ChangePasswordModal } from './Auth/ChangePasswordModal';

interface NavbarProps {
  currentTab: 'report' | 'employees';
  onTabChange: (tab: 'report' | 'employees') => void;
  user: { username: string } | null;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onTabChange,
  user,
  onLogout,
}) => {
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  return (
    <>
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            {/* Left: App Logo & Title + Main Nav Tabs */}
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="flex items-center gap-2.5 cursor-pointer select-none" onClick={() => onTabChange('report')}>
                <div className="w-8 h-8 rounded-md bg-blue-600 flex items-center justify-center text-white font-bold shadow-xs">
                  <Cake className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm sm:text-base text-slate-900 tracking-tight">
                      직원 생일자 관리
                    </span>
                    <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold px-1 py-0.2 rounded-xs">
                      사내 HR
                    </span>
                  </div>
                </div>
              </div>

              {/* Main Nav Tabs moved to left */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
                <button
                  onClick={() => onTabChange('report')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all cursor-pointer ${
                    currentTab === 'report'
                      ? 'bg-white text-blue-700 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  <Printer className="w-3.5 h-3.5 text-blue-600" />
                  <span>생일자 출력</span>
                </button>

                <button
                  onClick={() => onTabChange('employees')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all cursor-pointer ${
                    currentTab === 'employees'
                      ? 'bg-white text-blue-700 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  <span>직원 관리</span>
                </button>
              </div>
            </div>

            {/* Admin Profile & Actions */}
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-md">
                <Shield className="w-3.5 h-3.5 text-blue-600" />
                <span className="text-xs font-semibold text-slate-700 font-mono">
                  {user?.username || 'admin'}
                </span>
              </div>

              <button
                onClick={() => setIsPasswordModalOpen(true)}
                className="p-1.5 sm:px-2.5 sm:py-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                title="비밀번호 변경"
              >
                <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden md:inline">비밀번호 변경</span>
              </button>

              <button
                onClick={onLogout}
                className="p-1.5 sm:px-2.5 sm:py-1.5 text-rose-600 hover:text-rose-700 border border-rose-200 hover:border-rose-300 bg-rose-50/50 hover:bg-rose-50 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                title="로그아웃"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">로그아웃</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </>
  );
};
