import React, { useState, useEffect, useRef } from 'react';
import { Employee, BirthType, hasBirthday } from '../../types';
import { api } from '../../services/api';
import { X, Upload, Trash2, User, AlertCircle, Sun, Moon, Sparkles } from 'lucide-react';

interface EmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  employeeToEdit?: Employee | null;
  onSuccess: () => void;
}

export const EmployeeModal: React.FC<EmployeeModalProps> = ({
  isOpen,
  onClose,
  employeeToEdit,
  onSuccess,
}) => {
  const isEdit = Boolean(employeeToEdit);

  const [employeeId, setEmployeeId] = useState('');
  const [name, setName] = useState('');
  const [birthType, setBirthType] = useState<BirthType | ''>('solar');
  const [birthYear, setBirthYear] = useState<string>('');
  const [birthMonth, setBirthMonth] = useState<string>('1');
  const [birthDay, setBirthDay] = useState<string>('1');
  const [department, setDepartment] = useState('');
  
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editingWithoutBirthday = Boolean(isEdit && employeeToEdit && !hasBirthday(employeeToEdit));

  useEffect(() => {
    if (employeeToEdit) {
      setEmployeeId(employeeToEdit.employee_id);
      setName(employeeToEdit.name);
      if (hasBirthday(employeeToEdit)) {
        setBirthType(employeeToEdit.birth_type || 'solar');
        setBirthYear(employeeToEdit.birth_year ? String(employeeToEdit.birth_year) : '');
        setBirthMonth(String(employeeToEdit.birth_month));
        setBirthDay(String(employeeToEdit.birth_day));
      } else {
        setBirthType(employeeToEdit.birth_type || '');
        setBirthYear(employeeToEdit.birth_year ? String(employeeToEdit.birth_year) : '');
        setBirthMonth(employeeToEdit.birth_month ? String(employeeToEdit.birth_month) : '');
        setBirthDay(employeeToEdit.birth_day ? String(employeeToEdit.birth_day) : '');
      }
      setDepartment(employeeToEdit.department || '');
      setPhotoPreview(employeeToEdit.photo_url || null);
      setPhotoFile(null);
      setRemovePhoto(false);
    } else {
      setEmployeeId('');
      setName('');
      setBirthType('solar');
      setBirthYear('1995');
      setBirthMonth('10');
      setBirthDay('1');
      setDepartment('');
      setPhotoPreview(null);
      setPhotoFile(null);
      setRemovePhoto(false);
    }
    setError(null);
  }, [employeeToEdit, isOpen]);

  if (!isOpen) return null;

  // Handle Photo selection & validation (5MB, jpg/png)
  const handleFileChange = (file: File | null) => {
    if (!file) return;

    // Check size <= 5MB
    if (file.size > 5 * 1024 * 1024) {
      setError('사진 파일 용량은 5MB 이하여야 합니다.');
      return;
    }

    // Check format
    const validFormats = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg'];
    if (!validFormats.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp|gif)$/i)) {
      setError('JPG, PNG 형식의 이미지만 업로드 가능합니다.');
      return;
    }

    setError(null);
    setPhotoFile(file);
    setRemovePhoto(false);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const hasAnyBirthField = Boolean(birthType || birthMonth || birthDay);

    if (!editingWithoutBirthday || hasAnyBirthField) {
      if (birthType !== 'solar' && birthType !== 'lunar') {
        setError('생일 구분(양력/음력)을 선택해주세요.');
        return;
      }
      const m = parseInt(birthMonth, 10);
      const d = parseInt(birthDay, 10);
      if (isNaN(m) || m < 1 || m > 12) {
        setError('올바른 생월(1~12)을 입력해주세요.');
        return;
      }
      if (isNaN(d) || d < 1 || d > 31) {
        setError('올바른 생일(1~31)을 입력해주세요.');
        return;
      }
    }

    const formData = new FormData();
    formData.append('name', name.trim());
    if (editingWithoutBirthday && !hasAnyBirthField) {
      formData.append('birth_type', '');
      formData.append('birth_month', '');
      formData.append('birth_day', '');
    } else {
      formData.append('birth_type', birthType || 'solar');
      formData.append('birth_month', String(parseInt(birthMonth, 10)));
      formData.append('birth_day', String(parseInt(birthDay, 10)));
    }
    formData.append('birth_year', birthYear.trim());
    formData.append('department', department.trim());

    if (photoFile) {
      formData.append('photo', photoFile);
    }
    if (removePhoto) {
      formData.append('remove_photo', 'true');
    }

    setLoading(true);
    try {
      if (isEdit && employeeToEdit) {
        await api.updateEmployee(employeeToEdit.employee_id, formData);
      } else {
        if (!employeeId.trim()) {
          setError('사번은 필수입니다.');
          setLoading(false);
          return;
        }
        formData.append('employee_id', employeeId.trim());
        await api.createEmployee(formData);
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || '직원 저장 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // Day options based on month
  const getDaysInMonth = (month: number) => {
    if ([4, 6, 9, 11].includes(month)) return 30;
    if (month === 2) return 29;
    return 31;
  };

  const daysCount = getDaysInMonth(parseInt(birthMonth, 10) || 1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-xl rounded-lg shadow-xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-blue-50 text-blue-600 border border-blue-200/60 flex items-center justify-center font-bold text-xs">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                {isEdit ? `직원 정보 수정 (${employeeToEdit?.name})` : '신규 직원 등록'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isEdit ? '사번을 제외한 모든 정보를 수정할 수 있습니다.' : '사번 및 생일(양력/음력) 정보를 입력하세요.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-md text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Employee ID */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                사번 (Employee ID) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                disabled={isEdit}
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="예: 1111 또는 E001"
                className={`w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-mono focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:bg-white transition-all ${
                  isEdit ? 'opacity-60 cursor-not-allowed bg-slate-100' : ''
                }`}
              />
            </div>

            {/* Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                성명 (Name) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 홍길동"
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Birth Type Toggle (Solar vs Lunar) */}
          <div>
            {editingWithoutBirthday && (
              <div className="mb-3 p-2.5 bg-amber-50 border border-amber-200 rounded-md text-[11px] text-amber-800">
                공통 인원 명단에서 추가된 직원입니다. 양력/음력 구분과 생월·생일을 입력하면 생일자 출력에 반영됩니다. (지금은 사진·부서만 수정해도 됩니다.)
              </div>
            )}
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              생일 구분 (양력 / 음력){' '}
              {!editingWithoutBirthday && <span className="text-rose-500">*</span>}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setBirthType('solar')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md border text-xs font-semibold transition-all cursor-pointer ${
                  birthType === 'solar'
                    ? 'bg-blue-50 border-blue-400 text-blue-700 shadow-2xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>양력 (Solar)</span>
              </button>

              <button
                type="button"
                onClick={() => setBirthType('lunar')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md border text-xs font-semibold transition-all cursor-pointer ${
                  birthType === 'lunar'
                    ? 'bg-amber-50 border-amber-400 text-amber-800 shadow-2xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-amber-600" />
                <span>음력 (Lunar)</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              * 음력 생일은 조회 연도 기준 음력→양력 변환 날짜로 리포트에 표기됩니다.
            </p>
          </div>

          {/* Birthday (Year, Month, Day) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              생년월일 (매칭 기준: 월/일){' '}
              {!editingWithoutBirthday && <span className="text-rose-500">*</span>}
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <input
                  type="number"
                  placeholder="연도 (선택)"
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-center focus:outline-none focus:ring-1 focus:ring-blue-600 focus:bg-white"
                />
                <span className="text-[10px] text-slate-400 block text-center mt-0.5">출생연도 (선택)</span>
              </div>

              <div>
                <select
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-center focus:outline-none focus:ring-1 focus:ring-blue-600 focus:bg-white cursor-pointer"
                >
                  {editingWithoutBirthday && <option value="">선택 안 함</option>}
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <option key={m} value={m}>
                      {m}월
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-400 block text-center mt-0.5">
                  생월 {editingWithoutBirthday ? '(입력 필요)' : '(필수)'}
                </span>
              </div>

              <div>
                <select
                  value={birthDay}
                  onChange={(e) => setBirthDay(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-semibold text-center focus:outline-none focus:ring-1 focus:ring-blue-600 focus:bg-white cursor-pointer"
                >
                  {editingWithoutBirthday && <option value="">선택 안 함</option>}
                  {Array.from({ length: daysCount }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {d}일
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-400 block text-center mt-0.5">
                  생일 {editingWithoutBirthday ? '(입력 필요)' : '(필수)'}
                </span>
              </div>
            </div>
          </div>

          {/* Department */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              소속 부서 (선택)
            </label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="예: 인사기획팀, 개발본부 등"
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:bg-white transition-all"
            />
          </div>

          {/* Photo Upload with Drag & Drop & Size check */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              직원 사진 (JPG/PNG, 최대 5MB)
            </label>

            <div className="flex items-center gap-3">
              {/* Photo Preview */}
              <div className="w-16 h-20 rounded-md border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0 relative group">
                {photoPreview ? (
                  <>
                    <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoPreview(null);
                        setPhotoFile(null);
                        setRemovePhoto(true);
                      }}
                      className="absolute inset-0 bg-slate-900/60 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                      title="사진 삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <div className="text-slate-400 text-center p-1">
                    <User className="w-5 h-5 mx-auto mb-0.5 stroke-[1.5] text-slate-300" />
                    <span className="text-[9px] block text-slate-400 font-mono">미등록</span>
                  </div>
                )}
              </div>

              {/* Upload Drop Zone */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 border border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/20 rounded-md p-3 text-center cursor-pointer transition-all"
              >
                <Upload className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                <p className="text-xs font-medium text-slate-700">
                  사진 파일을 드래그하거나 클릭하여 선택
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  JPG, PNG 형식 (권장 비율 3:4 세로 인물사진)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileChange(e.target.files[0]);
                    }
                  }}
                />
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
              disabled={loading}
              className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md shadow-xs transition-all cursor-pointer"
            >
              {loading ? '저장 중...' : isEdit ? '수정 완료' : '직원 등록'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
