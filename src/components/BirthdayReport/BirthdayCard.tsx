import React from 'react';
import { BirthdayPerson } from '../../types';
import { User, Moon } from 'lucide-react';

interface BirthdayCardProps {
  birthdayPerson: BirthdayPerson;
  index: number;
}

export const BirthdayCard: React.FC<BirthdayCardProps> = ({ birthdayPerson, index }) => {
  const { employee, display_date, is_lunar, lunar_original_str } = birthdayPerson;

  return (
    <div
      id={`birthday-card-${employee.employee_id}`}
      className="print-card-item bg-white border border-slate-200 hover:border-slate-300 rounded-lg overflow-hidden shadow-xs hover:shadow-sm transition-all flex items-stretch h-28"
      style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
    >
      {/* Column 1: Portrait Photo (Fixed aspect/width) */}
      <div className="w-24 shrink-0 bg-slate-50 border-r border-slate-200 relative flex items-center justify-center overflow-hidden">
        {employee.photo_url ? (
          <img
            src={employee.photo_url}
            alt={employee.name}
            crossOrigin="anonymous"
            className="w-full h-full object-cover"
            onError={(e) => {
              // fallback to avatar on load error
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-400 p-2">
            <User className="w-7 h-7 stroke-[1.5] text-slate-300" />
            <span className="text-[9px] font-mono text-slate-400 mt-1 uppercase tracking-wider">NO IMAGE</span>
          </div>
        )}
      </div>

      {/* Column 2: Employee Info (Name, ID, Department, Lunar tag) */}
      <div className="flex-1 px-3.5 py-2 flex flex-col justify-center border-r border-slate-200 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
            {employee.name}
          </span>
          {is_lunar && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
              <Moon className="w-2.5 h-2.5 text-amber-600" />
              음력
            </span>
          )}
        </div>
        
        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 flex-wrap">
          <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 text-[11px]">
            {employee.employee_id}
          </span>
          {employee.department && (
            <span className="truncate text-slate-600 text-xs font-medium">
              {employee.department}
            </span>
          )}
        </div>
      </div>

      {/* Column 3: Solar Birthday Date */}
      <div className="w-28 sm:w-32 shrink-0 bg-slate-50/60 px-2 sm:px-3 py-2 flex flex-col items-center justify-center text-center">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          양력생일
        </span>
        <span className="text-sm sm:text-base font-bold text-blue-600 mt-0.5 tracking-tight">
          {display_date}
        </span>
        {is_lunar && lunar_original_str && (
          <span className="text-[10px] text-slate-400 mt-0.5 truncate max-w-full font-mono">
            ({lunar_original_str})
          </span>
        )}
      </div>
    </div>
  );
};
