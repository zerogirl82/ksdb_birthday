import React, { useState, useRef } from 'react';
import { BulkUploadResult } from '../../types';
import { api } from '../../services/api';
import { downloadEmployeeTemplate } from '../../utils/templateDownloader';
import { 
  X, 
  Upload, 
  FileSpreadsheet, 
  Image as ImageIcon, 
  Archive, 
  CheckCircle2, 
  AlertTriangle, 
  Download, 
  RefreshCw,
  HelpCircle,
  FileCheck
} from 'lucide-react';

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const BulkUploadModal: React.FC<BulkUploadModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'update' | 'new'>('update');
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BulkUploadResult | null>(null);

  const excelInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleExcelChange = (file: File | null) => {
    if (!file) return;
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      setError('엑셀 파일(.xlsx, .xls)만 업로드 가능합니다.');
      return;
    }
    setError(null);
    setExcelFile(file);
  };

  const handleZipChange = (file: File | null) => {
    if (!file) return;
    if (!file.name.match(/\.zip$/i)) {
      setError('압축 파일(.zip)만 업로드 가능합니다.');
      return;
    }
    setError(null);
    setZipFile(file);
    setPhotoFiles([]); // Clear multiple files if zip is used
  };

  const handlePhotosChange = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const validFiles: File[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (f.name.match(/\.(jpg|jpeg|png|webp)$/i)) {
        validFiles.push(f);
      }
    }
    setError(null);
    setPhotoFiles(validFiles);
    setZipFile(null); // Clear zip if multiple files are selected
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!excelFile) {
      setError('엑셀(.xlsx) 파일을 선택해주세요.');
      return;
    }

    const formData = new FormData();
    formData.append('mode', mode);
    formData.append('excel', excelFile);

    if (zipFile) {
      formData.append('zip', zipFile);
    } else if (photoFiles.length > 0) {
      photoFiles.forEach((p) => formData.append('photos', p));
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.bulkUpload(formData);
      setResult(res);
      onSuccess();
    } catch (err: any) {
      setError(err.message || '일괄 업로드 처리 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTemplate = () => {
    downloadEmployeeTemplate();
  };

  const handleReset = () => {
    setExcelFile(null);
    setZipFile(null);
    setPhotoFiles([]);
    setResult(null);
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-lg shadow-xl border border-slate-200 overflow-hidden my-8">
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center font-bold text-xs">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">직원 생일 명단 및 사진 일괄 업로드</h3>
              <p className="text-[11px] text-slate-500">엑셀 명단과 사번으로 명명된 사진을 한번에 등록합니다.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {result ? (
          /* Result Summary Screen */
          <div className="p-5 space-y-5">
            <div className="text-center py-1">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 mx-auto flex items-center justify-center mb-2">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h4 className="text-base font-bold text-slate-900">일괄 업로드 처리 완료</h4>
              <p className="text-xs text-slate-500 mt-0.5">총 {result.total_processed}건의 데이터를 처리하였습니다.</p>
            </div>

            {/* Metric counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-emerald-50/70 border border-emerald-200 p-2.5 rounded-md text-center">
                <span className="text-[11px] text-emerald-700 font-semibold block">신규 등록</span>
                <span className="text-lg font-bold text-emerald-900">{result.success_count}건</span>
              </div>

              <div className="bg-blue-50/70 border border-blue-200 p-2.5 rounded-md text-center">
                <span className="text-[11px] text-blue-700 font-semibold block">기존 갱신</span>
                <span className="text-lg font-bold text-blue-900">{result.updated_count}건</span>
              </div>

              <div className="bg-purple-50/70 border border-purple-200 p-2.5 rounded-md text-center">
                <span className="text-[11px] text-purple-700 font-semibold block">사진 매칭</span>
                <span className="text-lg font-bold text-purple-900">{result.photo_matched_count}건</span>
                <span className="text-[10px] text-purple-600 block mt-0.5 font-mono">(미매칭 {result.photo_missing_count})</span>
              </div>

              <div className={`p-2.5 rounded-md text-center border ${result.error_count > 0 ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                <span className="text-[11px] font-semibold block">오류/실패</span>
                <span className="text-lg font-bold">{result.error_count}건</span>
              </div>
            </div>

            {/* Error table if errors exist */}
            {result.errors.length > 0 && (
              <div className="bg-rose-50/50 border border-rose-200 rounded-md p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                  <span>발생한 오류 내역 ({result.errors.length}건)</span>
                </div>
                <div className="max-h-36 overflow-y-auto divide-y divide-rose-100 text-xs text-rose-700">
                  {result.errors.map((err, i) => (
                    <div key={i} className="py-1 flex items-start justify-between gap-2">
                      <span className="font-mono bg-white px-1.5 py-0.2 rounded border border-rose-200 shrink-0 text-[11px]">
                        행 {err.row} {err.employee_id ? `[${err.employee_id}]` : ''}
                      </span>
                      <span className="flex-1 text-right text-xs">{err.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
              >
                다시 업로드
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-xs transition-all cursor-pointer"
              >
                확인 및 닫기
              </button>
            </div>
          </div>
        ) : (
          /* Upload Form */
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-md text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Mode Selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                업로드 모드 선택
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setMode('update')}
                  className={`p-2.5 rounded-md border text-left transition-all cursor-pointer ${
                    mode === 'update'
                      ? 'bg-blue-50 border-blue-400 text-blue-900 shadow-2xs ring-1 ring-blue-400'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="block text-xs font-bold text-blue-700">기존 데이터 갱신 (권장)</span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">
                    사번 일치 시 덮어쓰고, 사진 미포함 시 기존 사진 유지
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('new')}
                  className={`p-2.5 rounded-md border text-left transition-all cursor-pointer ${
                    mode === 'new'
                      ? 'bg-blue-50 border-blue-400 text-blue-900 shadow-2xs ring-1 ring-blue-400'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="block text-xs font-bold text-slate-800">신규 등록 전용</span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">
                    기존에 존재하는 사번은 오류로 처리하고 건너뜁니다
                  </span>
                </button>
              </div>
            </div>

            {/* 1. Excel File Upload */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  1. 엑셀 파일 (.xlsx) <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>샘플 양식 다운로드</span>
                </button>
              </div>

              <div
                onClick={() => excelInputRef.current?.click()}
                className={`border border-dashed rounded-md p-3.5 text-center cursor-pointer transition-all ${
                  excelFile
                    ? 'border-emerald-400 bg-emerald-50/40 text-emerald-800'
                    : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <FileSpreadsheet className={`w-6 h-6 mx-auto mb-1 ${excelFile ? 'text-emerald-600' : 'text-slate-400'}`} />
                {excelFile ? (
                  <div>
                    <span className="text-xs font-bold text-emerald-800 block">{excelFile.name}</span>
                    <span className="text-[10px] text-emerald-600 block mt-0.5 font-mono">
                      {(excelFile.size / 1024).toFixed(1)} KB (선택 완료)
                    </span>
                  </div>
                ) : (
                  <div>
                    <span className="text-xs font-medium text-slate-700 block">엑셀 파일을 선택하거나 끌어다 놓으세요</span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      권장 컬럼: 사번 | 성명 | 부서명 | 생일구분(양력/음력) | 생년월일
                    </span>
                  </div>
                )}
                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".xlsx, .xls"
                  className="hidden"
                  onChange={(e) => handleExcelChange(e.target.files?.[0] || null)}
                />
              </div>
            </div>

            {/* 2. Photo Files Batch Upload (ZIP or Multi-Files) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                2. 직원 사진 일괄 업로드 (선택 - ZIP 압축 또는 다중 이미지 선택)
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Option A: ZIP Archive */}
                <div
                  onClick={() => zipInputRef.current?.click()}
                  className={`border border-dashed rounded-md p-3 text-center cursor-pointer transition-all ${
                    zipFile
                      ? 'border-purple-400 bg-purple-50/40 text-purple-800'
                      : 'border-slate-300 hover:border-purple-300 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <Archive className={`w-5 h-5 mx-auto mb-1 ${zipFile ? 'text-purple-600' : 'text-slate-400'}`} />
                  {zipFile ? (
                    <div>
                      <span className="text-xs font-bold text-purple-800 block truncate">{zipFile.name}</span>
                      <span className="text-[10px] text-purple-600">ZIP 파일 선택됨</span>
                    </div>
                  ) : (
                    <div>
                      <span className="text-xs font-medium text-slate-700 block">ZIP 압축파일 업로드</span>
                      <span className="text-[10px] text-slate-400">사진들이 담긴 .zip 선택</span>
                    </div>
                  )}
                  <input
                    ref={zipInputRef}
                    type="file"
                    accept=".zip"
                    className="hidden"
                    onChange={(e) => handleZipChange(e.target.files?.[0] || null)}
                  />
                </div>

                {/* Option B: Multi-Image Files Selection */}
                <div
                  onClick={() => photosInputRef.current?.click()}
                  className={`border border-dashed rounded-md p-3 text-center cursor-pointer transition-all ${
                    photoFiles.length > 0
                      ? 'border-blue-400 bg-blue-50/40 text-blue-800'
                      : 'border-slate-300 hover:border-blue-300 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <ImageIcon className={`w-5 h-5 mx-auto mb-1 ${photoFiles.length > 0 ? 'text-blue-600' : 'text-slate-400'}`} />
                  {photoFiles.length > 0 ? (
                    <div>
                      <span className="text-xs font-bold text-blue-800 block">{photoFiles.length}개 사진 선택됨</span>
                      <span className="text-[10px] text-blue-600">개별 이미지 다중 선택됨</span>
                    </div>
                  ) : (
                    <div>
                      <span className="text-xs font-medium text-slate-700 block">다중 사진 파일 선택</span>
                      <span className="text-[10px] text-slate-400">여러 장의 JPG/PNG 동시 선택</span>
                    </div>
                  )}
                  <input
                    ref={photosInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handlePhotosChange(e.target.files)}
                  />
                </div>
              </div>

              {/* Photo matching rule notice */}
              <div className="mt-2 bg-slate-50 border border-slate-200 rounded-md p-2.5 text-xs text-slate-600 flex items-start gap-2">
                <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed text-[11px]">
                  <span className="font-semibold text-slate-700">사진 매칭 규칙:</span> 사진 파일명은 반드시{' '}
                  <strong className="text-blue-600 font-mono">사번과 동일하게 지정</strong>해야 자동 매칭됩니다. (예:{' '}
                  <code className="bg-slate-200 px-1 rounded font-mono text-[10px]">1111.jpg</code>,{' '}
                  <code className="bg-slate-200 px-1 rounded font-mono text-[10px]">E001.png</code>). 사진이 없어도 직원 정보는 정상 등록됩니다.
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={loading || !excelFile}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md shadow-xs transition-all cursor-pointer"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>업로드 처리 중...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>일괄 업로드 시작</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
