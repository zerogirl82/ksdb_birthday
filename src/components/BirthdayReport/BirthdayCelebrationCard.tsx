import React from 'react';
import { Sparkles, Cake } from 'lucide-react';

export const BirthdayCelebrationCard: React.FC = () => {
  return (
    <div
      id="birthday-celebration-card"
      className="print-card-item bg-amber-50/40 border border-dashed border-amber-300 rounded-lg overflow-hidden shadow-xs flex flex-col justify-center items-center text-center px-4 py-3 min-h-[112px]"
      style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
    >
      <div className="flex items-center gap-1.5 text-amber-900 font-extrabold text-xs sm:text-sm">
        <Cake className="w-4 h-4 text-amber-600" />
        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
        <span>Happy Birthday!</span>
      </div>
      <p className="text-[11px] sm:text-xs text-amber-800 mt-1 font-medium leading-relaxed">
        소중하고 행복한 한 달 되시기를 임직원 모두의 마음을 담아 기원합니다.
      </p>
      <div className="mt-1.5 text-[11px] font-bold text-amber-700">
        🎉 횡성양조장 임직원 🎉
      </div>
    </div>
  );
};
