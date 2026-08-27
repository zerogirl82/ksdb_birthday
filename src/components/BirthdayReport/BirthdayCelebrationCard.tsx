import React from 'react';
import { Sparkles, Cake } from 'lucide-react';

export const BirthdayCelebrationCard: React.FC = () => {
  return (
    <div
      id="birthday-celebration-card"
      className="print-card-item bg-amber-50/80 border border-amber-200 hover:border-amber-300 rounded-lg overflow-hidden shadow-xs hover:shadow-sm transition-all flex flex-col justify-between items-center text-center px-4 py-3 h-28"
      style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
    >
      {/* 1. Header Title */}
      <div className="flex items-center gap-1.5 text-amber-950 font-black text-sm sm:text-base tracking-tight">
        <Cake className="w-4 h-4 text-amber-600 shrink-0" />
        <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        <span>Happy Birthday!</span>
      </div>

      {/* 2. Celebration Message */}
      <p className="text-xs sm:text-sm text-amber-900 font-semibold leading-snug break-keep">
        소중하고 행복한 한 달 되시기를<br />
        임직원 모두의 마음을 담아 기원합니다.
      </p>

      {/* 3. Footer Organization Tag */}
      <div className="text-xs sm:text-sm font-extrabold text-amber-700 tracking-tight">
        🎉 횡성양조장 임직원 🎉
      </div>
    </div>
  );
};
