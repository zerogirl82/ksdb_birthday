import React from 'react';
import { BirthdayPerson } from '../../types';
import { User, Calendar } from 'lucide-react';

interface BirthdayCardProps {
  birthdayPerson: BirthdayPerson;
  index: number;
}

export const BirthdayCard: React.FC<BirthdayCardProps> = ({ birthdayPerson }) => {
  const { employee, display_date } = birthdayPerson;

  return (
    <div
      id={`birthday-card-${employee.employee_id}`}
      className="print-card-item bg-white border border-slate-200 hover:border-slate-300 rounded-lg overflow-hidden shadow-xs hover:shadow-sm transition-all flex items-stretch h-28"
      style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
    >
      {/* Column 1: Portrait Photo */}
      <div className="w-24 shrink-0 bg-slate-50 border-r border-slate-200 relative flex items-center justify-center overflow-hidden">
        {employee.photo_url ? (
          <img
            src={employee.photo_url}
            alt={employee.name}
            crossOrigin="anonymous"
            className="w-full h-full object-cover"
            onError={(e) => {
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

      {/* Column 2: Name & Department (Maximized width, word-wrap support for long department names) */}
      <div className="flex-1 px-3 sm:px-4 py-2 flex flex-col justify-center border-r border-slate-200 min-w-0">
        <span className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate">
          {employee.name}
        </span>
        {employee.department ? (
          <span className="mt-0.5 text-xs sm:text-sm text-slate-600 font-medium leading-snug line-clamp-2 break-keep">
            {employee.department}
          </span>
        ) : (
          <span className="mt-0.5 text-xs text-slate-400 italic">
            부서 미지정
          </span>
        )}
      </div>

      {/* Column 3: Birthday Date (Compact width, font size matching name) */}
      <div className="w-20 sm:w-24 shrink-0 bg-blue-50/40 px-2 py-2 flex flex-col items-center justify-center text-center">
        <span className="text-base sm:text-lg font-bold text-blue-700 tracking-tight">
          {display_date}
        </span>
      </div>
    </div>
  );
};

