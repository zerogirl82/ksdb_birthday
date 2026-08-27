import React, { useState, useEffect } from 'react';
import { Employee } from '../../types';
import { api } from '../../services/api';
import { EmployeeModal } from './EmployeeModal';
import { BulkUploadModal } from './BulkUploadModal';
import { downloadEmployeeTemplate } from '../../utils/templateDownloader';
import { 
  UserPlus, 
  Upload, 
  Download, 
  Search, 
  Filter, 
  Edit3, 
  Trash2, 
  User, 
  Moon, 
  Sun, 
  LayoutGrid, 
  Table as TableIcon,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Image as ImageIcon,
  CheckSquare,
  Square
} from 'lucide-react';

export const EmployeeManagementView: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState('');
  const [birthTypeFilter, setBirthTypeFilter] = useState<'all' | 'solar' | 'lunar'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [loading, setLoading] = useState(false);

  // Multi-select state for bulk deletion
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Clear all data state
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);
  const [clearAllDeleting, setClearAllDeleting] = useState(false);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [employeeToEdit, setEmployeeToEdit] = useState<Employee | null>(null);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  
  // Single Delete confirm state
  const [employeeToDelete, setEmployeeToDelete] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState(false);

  const currentYear = new Date().getFullYear();

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const data = await api.getEmployees(
        search,
        birthTypeFilter === 'all' ? undefined : birthTypeFilter,
        currentYear
      );
      setEmployees(data);
    } catch (err) {
      console.error('Failed to fetch employees:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [search, birthTypeFilter]);

  // Handle select all / toggle
  const isAllSelected = employees.length > 0 && employees.every((e) => selectedIds.has(e.employee_id));
  const isSomeSelected = employees.some((e) => selectedIds.has(e.employee_id)) && !isAllSelected;

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      // Clear selection
      const newSet = new Set(selectedIds);
      employees.forEach((e) => newSet.delete(e.employee_id));
      setSelectedIds(newSet);
    } else {
      // Select all visible
      const newSet = new Set(selectedIds);
      employees.forEach((e) => newSet.add(e.employee_id));
      setSelectedIds(newSet);
    }
  };

  const handleToggleSelectRow = (empId: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(empId)) {
      newSet.delete(empId);
    } else {
      newSet.add(empId);
    }
    setSelectedIds(newSet);
  };

  const handleOpenAdd = () => {
    setEmployeeToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (emp: Employee) => {
    setEmployeeToEdit(emp);
    setIsModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!employeeToDelete) return;
    setDeleting(true);
    try {
      await api.deleteEmployee(employeeToDelete.employee_id);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(employeeToDelete.employee_id);
        return next;
      });
      setEmployeeToDelete(null);
      fetchEmployees();
    } catch (err: any) {
      alert(err.message || '직원 삭제에 실패했습니다.');
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDeleteConfirm = async () => {
    if (selectedIds.size === 0) return;
    setBulkDeleting(true);
    try {
      const idsArray = Array.from<string>(selectedIds);
      await api.bulkDeleteEmployees(idsArray);
      setSelectedIds(new Set());
      setIsBulkDeleteModalOpen(false);
      fetchEmployees();
    } catch (err: any) {
      alert(err.message || '직원 일괄 삭제에 실패했습니다.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleClearAllConfirm = async () => {
    setClearAllDeleting(true);
    try {
      const res = await api.clearAllEmployees();
      setSelectedIds(new Set());
      setIsClearAllModalOpen(false);
      await fetchEmployees();
      alert(res.message || '모든 직원 데이터가 삭제되었습니다.');
    } catch (err: any) {
      alert(err.message || '전체 데이터 삭제에 실패했습니다.');
    } finally {
      setClearAllDeleting(false);
    }
  };

  const handleDownloadTemplate = () => {
    downloadEmployeeTemplate();
  };

  // Stats calculation
  const totalCount = employees.length;
  const solarCount = employees.filter((e) => e.birth_type === 'solar').length;
  const lunarCount = employees.filter((e) => e.birth_type === 'lunar').length;
  const photoCount = employees.filter((e) => Boolean(e.photo_url)).length;
  const photoRate = totalCount > 0 ? Math.round((photoCount / totalCount) * 100) : 0;

  const selectedEmployeesList = employees.filter((e) => selectedIds.has(e.employee_id));

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Stat Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-4 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-blue-50 text-blue-600 border border-blue-200/50 flex items-center justify-center font-bold">
            <User className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">전체 등록 직원</span>
            <span className="text-lg sm:text-xl font-bold text-slate-900">{totalCount}명</span>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-sky-50 text-sky-600 border border-sky-200/50 flex items-center justify-center font-bold">
            <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">양력 생일</span>
            <span className="text-lg sm:text-xl font-bold text-slate-900">{solarCount}명</span>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-amber-50 text-amber-700 border border-amber-200/50 flex items-center justify-center font-bold">
            <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">음력 생일</span>
            <span className="text-lg sm:text-xl font-bold text-slate-900">{lunarCount}명</span>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200/50 flex items-center justify-center font-bold">
            <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">사진 등록 완료율</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg sm:text-xl font-bold text-slate-900">{photoRate}%</span>
              <span className="text-[10px] text-slate-400 font-mono">({photoCount}/{totalCount})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Controls & Search Bar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-lg border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="flex-1 relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="사번, 이름, 부서 검색..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-md text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:bg-white transition-all"
            />
          </div>

          {/* Action Buttons with Bulk Delete */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Bulk Delete Button */}
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              disabled={selectedIds.size === 0}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md shadow-xs transition-all cursor-pointer ${
                selectedIds.size > 0
                  ? 'text-white bg-rose-600 hover:bg-rose-700'
                  : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed opacity-60'
              }`}
              title={selectedIds.size > 0 ? `${selectedIds.size}명 선택 삭제` : '삭제할 직원을 먼저 선택해주세요'}
            >
              <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>선택 삭제 {selectedIds.size > 0 && `(${selectedIds.size})`}</span>
            </button>

            {/* Clear All Button */}
            <button
              onClick={() => setIsClearAllModalOpen(true)}
              disabled={totalCount === 0}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-all cursor-pointer ${
                totalCount > 0
                  ? 'text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100'
                  : 'text-slate-400 bg-slate-100 border border-slate-200 cursor-not-allowed opacity-60'
              }`}
              title="등록된 모든 기존 직원 데이터를 삭제하고 초기화합니다"
            >
              <RefreshCw className="w-3.5 h-3.5 text-rose-500" />
              <span>전체 데이터 초기화</span>
            </button>

            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-xs transition-all cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>직원 개별 등록</span>
            </button>

            <button
              onClick={() => setIsBulkModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-md transition-all cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
              <span>일괄 업로드</span>
            </button>

            <button
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-all cursor-pointer shadow-2xs"
              title="엑셀 업로드용 양식 파일 다운로드"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">양식 다운로드</span>
            </button>
          </div>
        </div>

        {/* Filter Pills & View Switcher */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3 flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center gap-1">
              <Filter className="w-3 h-3" /> 구분:
            </span>
            {(['all', 'solar', 'lunar'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setBirthTypeFilter(type)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                  birthTypeFilter === type
                    ? 'bg-slate-800 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {type === 'all' && '전체'}
                {type === 'solar' && '양력만'}
                {type === 'lunar' && '음력만'}
              </button>
            ))}
          </div>

          {/* View Mode Toggle & Selection count badge */}
          <div className="flex items-center gap-3">
            {selectedIds.size > 0 && (
              <span className="text-xs font-medium text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                {selectedIds.size}명 선택됨
              </span>
            )}

            <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1 px-2 rounded text-xs font-medium flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-500 hover:text-slate-900'
                }`}
                title="테이블 보기"
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">목록</span>
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`p-1 px-2 rounded text-xs font-medium flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'cards' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-500 hover:text-slate-900'
                }`}
                title="카드형 보기"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">카드</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Employees Content: Table or Cards */}
      {loading ? (
        <div className="bg-white p-16 rounded-lg border border-slate-200 text-center">
          <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto mb-2" />
          <p className="text-slate-500 text-xs font-medium">직원 목록을 조회하고 있습니다...</p>
        </div>
      ) : employees.length === 0 ? (
        <div className="bg-white p-16 rounded-lg border border-slate-200 text-center">
          <User className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700">등록된 직원이 없거나 검색 결과가 없습니다.</h3>
          <p className="text-xs text-slate-400 mt-1">
            새로운 직원을 등록하거나 일괄 업로드를 진행해보세요.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              onClick={handleOpenAdd}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors cursor-pointer"
            >
              직원 등록
            </button>
            <button
              onClick={() => setIsBulkModalOpen(true)}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
            >
              일괄 업로드
            </button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        /* Table View with exact requested columns:
           1. 전체선택 체크박스
           2. 사번
           3. 부서명
           4. 성명
           5. 생일구분(양력/음력)
           6. 생년월일
           7. 해당년도 생일 월일(변환)
           8. 관리(수정/삭제)
        */
        <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px] font-bold tracking-tight select-none">
                  {/* Col 1: Checkbox */}
                  <th className="py-3 px-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = isSomeSelected;
                      }}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      title="전체 선택 / 해제"
                    />
                  </th>
                  {/* Col 2: 사번 */}
                  <th className="py-3 px-3">사번</th>
                  {/* Col 3: 부서명 */}
                  <th className="py-3 px-3">부서명</th>
                  {/* Col 4: 성명 */}
                  <th className="py-3 px-3">성명</th>
                  {/* Col 5: 생일구분(양력/음력) */}
                  <th className="py-3 px-3">생일구분(양력/음력)</th>
                  {/* Col 6: 생년월일 */}
                  <th className="py-3 px-3">생년월일</th>
                  {/* Col 7: 해당년도 생일 월일(변환) */}
                  <th className="py-3 px-3">
                    해당년도 생일 월일(변환)
                    <span className="ml-1 text-[10px] text-blue-600 font-normal">[{currentYear}년]</span>
                  </th>
                  {/* Col 8: 관리(수정/삭제) */}
                  <th className="py-3 px-3.5 text-right">관리(수정/삭제)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {employees.map((emp) => {
                  const isSelected = selectedIds.has(emp.employee_id);
                  return (
                    <tr
                      key={emp.employee_id}
                      className={`transition-colors ${
                        isSelected ? 'bg-blue-50/50 hover:bg-blue-50/80' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {/* Col 1: Checkbox */}
                      <td className="py-2.5 px-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectRow(emp.employee_id)}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>

                      {/* Col 2: 사번 */}
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900 text-xs sm:text-sm">
                        {emp.employee_id}
                      </td>

                      {/* Col 3: 부서명 */}
                      <td className="py-2.5 px-3 font-medium text-slate-700">
                        {emp.department || <span className="text-slate-300">-</span>}
                      </td>

                      {/* Col 4: 성명 (with photo thumbnail) */}
                      <td className="py-2 px-3 font-semibold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-9 rounded bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                            {emp.photo_url ? (
                              <img
                                src={emp.photo_url}
                                alt={emp.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User className="w-4 h-4 text-slate-400 stroke-[1.5]" />
                            )}
                          </div>
                          <span className="font-bold text-slate-900">{emp.name}</span>
                        </div>
                      </td>

                      {/* Col 5: 생일구분(양력/음력) */}
                      <td className="py-2.5 px-3">
                        {emp.birth_type === 'lunar' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            <Moon className="w-3 h-3 text-amber-600" />
                            음력
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            <Sun className="w-3 h-3 text-amber-500" />
                            양력
                          </span>
                        )}
                      </td>

                      {/* Col 6: 생년월일 */}
                      <td className="py-2.5 px-3 font-medium">
                        <span className="text-slate-900">
                          {emp.birth_year ? `${emp.birth_year}년 ` : ''}
                          {emp.birth_month}월 {emp.birth_day}일
                        </span>
                        {emp.birth_type === 'lunar' && (
                          <span className="text-[11px] text-amber-700 ml-1 block sm:inline font-mono">
                            (음력)
                          </span>
                        )}
                      </td>

                      {/* Col 7: 해당년도 생일 월일(변환) */}
                      <td className="py-2.5 px-3 font-medium">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">
                            {emp.converted_birthday || `${emp.birth_month}월 ${emp.birth_day}일`}
                          </span>
                          {emp.birth_type === 'lunar' ? (
                            <span className="text-[10px] font-semibold text-amber-800 bg-amber-100/70 border border-amber-200 px-1.5 py-0.2 rounded">
                              음력환산
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-normal">
                              양력
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Col 8: 관리(수정/삭제) */}
                      <td className="py-2.5 px-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEdit(emp)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 hover:text-blue-600 hover:bg-blue-50 rounded border border-slate-200 hover:border-blue-200 transition-colors cursor-pointer"
                            title="수정"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>수정</span>
                          </button>
                          <button
                            onClick={() => setEmployeeToDelete(emp)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded border border-rose-200 hover:border-rose-300 transition-colors cursor-pointer"
                            title="삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>삭제</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Cards View with multi-select checkbox */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {employees.map((emp) => {
            const isSelected = selectedIds.has(emp.employee_id);
            return (
              <div
                key={emp.employee_id}
                className={`bg-white border rounded-lg p-3.5 shadow-xs flex flex-col justify-between transition-all relative ${
                  isSelected ? 'border-blue-400 ring-1 ring-blue-300 bg-blue-50/20' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Select Checkbox at top-right */}
                <div className="absolute top-3 right-3 z-10">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleSelectRow(emp.employee_id)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-start gap-3 pr-6">
                  <div className="w-12 h-14 rounded bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {emp.photo_url ? (
                      <img src={emp.photo_url} alt={emp.name} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-6 h-6 text-slate-400 stroke-[1.5]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm text-slate-900 truncate">{emp.name}</span>
                      {emp.birth_type === 'lunar' ? (
                        <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                          <Moon className="w-2.5 h-2.5 text-amber-600" />
                          음력
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                          <Sun className="w-2.5 h-2.5 text-amber-500" />
                          양력
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">사번 {emp.employee_id}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {emp.department || '-'}
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 space-y-1 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-[11px] text-slate-400">생년월일:</span>
                    <span className="font-medium text-slate-800">
                      {emp.birth_year ? `${emp.birth_year}.` : ''}{emp.birth_month}.{emp.birth_day}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-[11px] text-slate-400">올해 생일:</span>
                    <span className="font-bold text-blue-700">
                      {emp.converted_birthday || `${emp.birth_month}월 ${emp.birth_day}일`}
                    </span>
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-end gap-1">
                  <button
                    onClick={() => handleOpenEdit(emp)}
                    className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                  >
                    수정
                  </button>
                  <button
                    onClick={() => setEmployeeToDelete(emp)}
                    className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                  >
                    삭제
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <EmployeeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        employeeToEdit={employeeToEdit}
        onSuccess={fetchEmployees}
      />

      {/* Bulk Upload Modal */}
      <BulkUploadModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        onSuccess={fetchEmployees}
      />

      {/* Single Delete Confirmation Modal */}
      {employeeToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-sm rounded-lg shadow-xl border border-slate-200 p-5 space-y-4">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
              <Trash2 className="w-5 h-5" />
            </div>
            
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">직원 정보 삭제</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                정말로 <strong className="text-slate-900">{employeeToDelete.name}</strong> (사번:{' '}
                {employeeToDelete.employee_id}) 직원의 정보를 삭제하시겠습니까? 등록된 사진 파일도 함께 삭제됩니다.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEmployeeToDelete(null)}
                className="flex-1 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteConfirm}
                className="flex-1 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
              >
                {deleting ? '삭제 중...' : '삭제'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-lg shadow-xl border border-slate-200 p-5 space-y-4">
            <div className="w-11 h-11 rounded-full bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">선택된 직원 일괄 삭제</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                선택하신 총 <strong className="text-rose-600 font-bold">{selectedIds.size}명</strong>의 직원 정보를 일괄 삭제하시겠습니까?
                삭제 시 해당 직원의 프로필 사진 파일도 함께 영구 삭제됩니다.
              </p>
            </div>

            {/* List preview */}
            <div className="max-h-40 overflow-y-auto bg-slate-50 rounded-md border border-slate-200 p-2.5 text-xs space-y-1">
              {selectedEmployeesList.slice(0, 15).map((emp) => (
                <div key={emp.employee_id} className="flex items-center justify-between text-slate-700 py-0.5">
                  <span className="font-semibold">{emp.name} ({emp.department || '소속없음'})</span>
                  <span className="font-mono text-slate-400">사번: {emp.employee_id}</span>
                </div>
              ))}
              {selectedEmployeesList.length > 15 && (
                <div className="text-center text-slate-400 pt-1">
                  ... 외 {selectedEmployeesList.length - 15}명
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="flex-1 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={bulkDeleting}
                onClick={handleBulkDeleteConfirm}
                className="flex-1 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {bulkDeleting ? '일괄 삭제 중...' : `총 ${selectedIds.size}명 영구 삭제`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Confirmation Modal */}
      {isClearAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-lg shadow-xl border border-slate-200 p-5 space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">전체 직원 데이터 초기화</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                현재 등록된 <strong className="text-rose-600 font-bold">{totalCount}명</strong>의 모든 직원 정보와 프로필 사진을 전부 삭제하시겠습니까?
              </p>
              <div className="mt-2.5 p-2.5 bg-rose-50 border border-rose-200 rounded-md text-[11px] text-rose-700 text-left">
                ⚠️ 이 작업은 되돌릴 수 없으며, 모든 사원 정보와 업로드된 사진 파일이 완전히 삭제됩니다. 신규 엑셀 일괄 등록을 처음부터 진행할 때 사용하세요.
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsClearAllModalOpen(false)}
                className="flex-1 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={clearAllDeleting}
                onClick={handleClearAllConfirm}
                className="flex-1 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {clearAllDeleting ? '전체 삭제 진행 중...' : `전체 데이터 영구 삭제`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

