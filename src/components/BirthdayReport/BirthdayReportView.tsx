import React, { useState, useEffect, useRef } from 'react';
import { BirthdayPerson } from '../../types';
import { api } from '../../services/api';
import { BirthdayCard } from './BirthdayCard';
import { BirthdayCelebrationCard } from './BirthdayCelebrationCard';
import { 
  Download, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  Cake,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  CheckCircle2,
  X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { generateBirthdayPdfBlob, downloadPdfBlob } from '../../utils/pdfGenerator';

interface BirthdayReportViewProps {
  onNavigateToEmployees?: () => void;
}

export const BirthdayReportView: React.FC<BirthdayReportViewProps> = ({ onNavigateToEmployees }) => {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [birthdays, setBirthdays] = useState<BirthdayPerson[]>([]);
  const [loading, setLoading] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfSuccessUrl, setPdfSuccessUrl] = useState<string | null>(null);
  const [pdfBlobData, setPdfBlobData] = useState<Blob | null>(null);

  const printAreaRef = useRef<HTMLDivElement>(null);

  // Available year options (e.g., 2020 to 2035)
  const years = Array.from({ length: 16 }, (_, i) => currentYear - 4 + i);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  // Fetch birthdays for selected year and month
  const fetchBirthdays = async () => {
    setLoading(true);
    try {
      const data = await api.getBirthdays(selectedYear, selectedMonth);
      setBirthdays(data.birthdays);
    } catch (err) {
      console.error('Failed to fetch birthdays:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBirthdays();
  }, [selectedYear, selectedMonth]);

  // Trigger celebration confetti
  const triggerConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#3b82f6', '#ec4899', '#f59e0b', '#10b981', '#8b5cf6'],
    });
  };

  // Robust High-Quality PDF Export
  const handleDownloadPdf = async () => {
    if (birthdays.length === 0) return;
    setGeneratingPdf(true);
    setPdfError(null);
    setPdfSuccessUrl(null);

    const fileName = `${selectedYear}년_${selectedMonth}월_생일자_카드리포트.pdf`;

    try {
      // Generate clean high-resolution PDF Blob
      const { blob, url } = await generateBirthdayPdfBlob(selectedYear, selectedMonth, birthdays);
      setPdfBlobData(blob);
      setPdfSuccessUrl(url);

      // Trigger standard browser download
      downloadPdfBlob(blob, fileName);
      triggerConfetti();
    } catch (err: any) {
      console.error('PDF export failed:', err);
      setPdfError(
        err?.message || 'PDF 생성 중 오류가 발생했습니다. 브라우저 팝업/다운로드 설정을 확인해주세요.'
      );
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleOpenPdfInNewTab = () => {
    if (pdfSuccessUrl) {
      window.open(pdfSuccessUrl, '_blank');
    }
  };

  const lunarCount = birthdays.filter((b) => b.is_lunar).length;
  const solarCount = birthdays.length - lunarCount;
  const isOddCount = birthdays.length % 2 !== 0;

  return (
    <div className="space-y-5">
      {/* Top Controls & Month Selector (Hidden during print) */}
      <div className="no-print space-y-2">
        {/* Year and Month Combined Selector + PDF Export */}
        <div className="bg-white p-3 sm:p-3.5 rounded-lg border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Year / Month Dropdowns Combined */}
            <div className="flex items-center bg-slate-50 p-1 rounded-md border border-slate-200">
              <button
                onClick={() => {
                  if (selectedMonth === 1) {
                    setSelectedYear((y) => Math.max(2020, y - 1));
                    setSelectedMonth(12);
                  } else {
                    setSelectedMonth((m) => m - 1);
                  }
                }}
                className="p-1 hover:bg-white hover:shadow-2xs rounded text-slate-600 transition-all cursor-pointer"
                title="이전 달"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {/* Year Select */}
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                className="bg-transparent font-bold text-slate-900 text-xs sm:text-sm px-1.5 py-0.5 focus:outline-none cursor-pointer"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}년
                  </option>
                ))}
              </select>

              <span className="text-slate-300 mx-0.5">/</span>

              {/* Month Select */}
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
                className="bg-transparent font-bold text-blue-700 text-xs sm:text-sm px-1.5 py-0.5 focus:outline-none cursor-pointer"
              >
                {months.map((m) => (
                  <option key={m} value={m}>
                    {m}월
                  </option>
                ))}
              </select>

              <button
                onClick={() => {
                  if (selectedMonth === 12) {
                    setSelectedYear((y) => Math.min(2035, y + 1));
                    setSelectedMonth(1);
                  } else {
                    setSelectedMonth((m) => m + 1);
                  }
                }}
                className="p-1 hover:bg-white hover:shadow-2xs rounded text-slate-600 transition-all cursor-pointer"
                title="다음 달"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="h-4 w-px bg-slate-200 hidden sm:block" />

            <div className="text-xs sm:text-sm text-slate-600 font-medium flex items-center gap-1.5">
              <span>생일자: <strong className="text-blue-600 font-bold">{birthdays.length}명</strong></span>
            </div>
          </div>

          {/* Action Buttons: Only PDF Export & Confetti */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={handleDownloadPdf}
              disabled={generatingPdf || birthdays.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md shadow-xs transition-all cursor-pointer"
              title="카드형 PDF 리포트 파일로 다운로드"
            >
              {generatingPdf ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>PDF 생성 중...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>PDF 내보내기</span>
                </>
              )}
            </button>

            <button
              onClick={triggerConfetti}
              className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-md border border-slate-200 hover:border-amber-200 bg-white transition-colors cursor-pointer shadow-2xs"
              title="생일 축하 효과 🎉"
            >
              <Sparkles className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* PDF Success Download Banner with Direct Link */}
        {pdfSuccessUrl && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-emerald-800 text-xs flex items-center justify-between gap-2 shadow-xs animate-fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>{selectedYear}년 {selectedMonth}월 생일자 PDF</strong>가 성공적으로 생성되어 다운로드되었습니다.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleOpenPdfInNewTab}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-white border border-emerald-300 hover:bg-emerald-100 rounded transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                <span>새 탭에서 열기</span>
              </button>
              <button
                onClick={() => setPdfSuccessUrl(null)}
                className="p-1 text-emerald-600 hover:text-emerald-900 rounded"
                title="닫기"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {pdfError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-md text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{pdfError}</span>
          </div>
        )}
      </div>

      {/* Printable Report Canvas Area */}
      <div className="flex justify-center">
        <div
          ref={printAreaRef}
          className="print-page-container w-full max-w-[210mm] min-h-[297mm] bg-white p-8 sm:p-12 rounded-xl border border-slate-200 shadow-md relative"
          style={{ boxSizing: 'border-box' }}
        >
          {/* Central Large Header: "{N}월 생일자" */}
          <div className="text-center pb-6 border-b-2 border-slate-900 mb-8 relative">
            <div className="inline-flex items-center justify-center gap-2 mb-1.5">
              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center no-print">
                <Cake className="w-5 h-5" />
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                {selectedMonth}월 생일자
              </h1>
            </div>
            
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              {selectedYear}년도 {selectedMonth}월 생일을 맞이한 임직원을 진심으로 축하합니다
            </p>

            <div className="absolute right-0 bottom-2 text-right hidden sm:block">
              <span className="text-[11px] text-slate-400 font-mono">
                기준: {selectedYear}년 {selectedMonth}월
              </span>
            </div>
          </div>

          {/* Cards Grid or Empty State */}
          {loading ? (
            <div className="py-24 text-center">
              <RefreshCw className="w-7 h-7 text-blue-600 animate-spin mx-auto mb-3" />
              <p className="text-slate-500 text-xs font-medium">생일자 명단을 집계하고 있습니다...</p>
            </div>
          ) : birthdays.length === 0 ? (
            <div className="py-20 text-center border border-dashed border-slate-300 rounded-xl p-8 bg-slate-50/50">
              <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700">
                {selectedYear}년 {selectedMonth}월에는 등록된 생일자가 없습니다.
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                직원 관리 메뉴에서 새로운 직원을 등록하거나 연도/월을 변경해 보세요.
              </p>
              {onNavigateToEmployees && (
                <button
                  onClick={onNavigateToEmployees}
                  className="mt-4 px-3.5 py-1.5 text-xs font-medium text-blue-600 bg-white border border-blue-200 hover:bg-blue-50 rounded-md transition-colors cursor-pointer shadow-xs"
                >
                  직원 등록 바로가기 &rarr;
                </button>
              )}
            </div>
          ) : (
            <div>
              {/* 2-Column Vertical Order (Column-Major: Left column top-to-bottom first, then Right column) */}
              {(() => {
                const totalCount = birthdays.length + (isOddCount ? 1 : 0);
                const halfCount = Math.ceil(totalCount / 2);
                const leftList = birthdays.slice(0, halfCount);
                const rightList = birthdays.slice(halfCount);

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                    {/* Left Column (Earlier dates in the month) */}
                    <div className="flex flex-col gap-3.5 sm:gap-4">
                      {leftList.map((b, idx) => (
                        <BirthdayCard key={b.employee.employee_id} birthdayPerson={b} index={idx} />
                      ))}
                    </div>

                    {/* Right Column (Later dates in the month + Celebration card if odd) */}
                    <div className="flex flex-col gap-3.5 sm:gap-4">
                      {rightList.map((b, idx) => (
                        <BirthdayCard key={b.employee.employee_id} birthdayPerson={b} index={halfCount + idx} />
                      ))}
                      {isOddCount && <BirthdayCelebrationCard />}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


