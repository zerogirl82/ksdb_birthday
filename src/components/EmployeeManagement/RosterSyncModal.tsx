import React, { useEffect, useState } from 'react';
import {
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  UserPlus,
  UserMinus,
  ArrowRight,
  HelpCircle,
  LogOut,
  ShieldCheck,
  EyeOff,
  Link2,
  Ban,
  Undo2,
  FolderLock,
  Unlink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  fetchCommonEmployees,
  signOutCommonRoster,
  getCurrentCommonRosterUser,
} from '../../lib/commonRoster';
import { api } from '../../services/api';
import { buildSyncPlan } from '../../utils/rosterSync';
import {
  CommonEmployee,
  Employee,
  IgnoredNewEmployee,
  LinkEmpIdResult,
  SyncApplyResult,
  SyncCategory,
  SyncEmpIdChangeItem,
  SyncMissingItem,
  SyncNewItem,
  SyncPlan,
} from '../../types';

interface RosterSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplied: () => void;
  onDisconnected: () => void;
}

type TabKey = 'all' | SyncCategory;

export const RosterSyncModal: React.FC<RosterSyncModalProps> = ({
  isOpen,
  onClose,
  onApplied,
  onDisconnected,
}) => {
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<SyncPlan | null>(null);
  const [applyResult, setApplyResult] = useState<SyncApplyResult | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('all');

  // Cached raw rows for fast re-diffing after undo ignore / split
  const [cachedCommonRows, setCachedCommonRows] = useState<CommonEmployee[]>([]);
  const [cachedLocalRows, setCachedLocalRows] = useState<Employee[]>([]);

  // Ignored new hires list (persisted in settings/roster_sync_ignored)
  const [ignoredList, setIgnoredList] = useState<IgnoredNewEmployee[]>([]);
  const [showIgnoredList, setShowIgnoredList] = useState(false);
  const [ignoringId, setIgnoringId] = useState<string | null>(null);
  const [restoringIgnoredId, setRestoringIgnoredId] = useState<string | null>(null);
  const [lastIgnoredNotice, setLastIgnoredNotice] = useState<IgnoredNewEmployee | null>(null);

  // Selection states
  const [selectedNew, setSelectedNew] = useState<Set<string>>(new Set());
  const [selectedResigned, setSelectedResigned] = useState<Set<string>>(new Set());
  const [selectedChanged, setSelectedChanged] = useState<Set<string>>(new Set());
  const [selectedMissing, setSelectedMissing] = useState<Set<string>>(new Set());
  // Staged "별도 관리" IDs from missingItems (applied when clicking [적용])
  const [queuedSeparateManage, setQueuedSeparateManage] = useState<Set<string>>(new Set());

  // Excluding ("관리 제외") state
  const [excludingId, setExcludingId] = useState<string | null>(null);

  // Employee ID change linking state ("사번 변경 확인")
  const [pairSelections, setPairSelections] = useState<
    Record<string, { oldId: string; newId: string }>
  >({});
  const [confirmingLinkKey, setConfirmingLinkKey] = useState<string | null>(null);
  const [linkingKey, setLinkingKey] = useState<string | null>(null);
  const [linkedResults, setLinkedResults] = useState<LinkEmpIdResult[]>([]);

  const applyPlanState = (nextPlan: SyncPlan, preserveSeparate?: Set<string>) => {
    setPlan(nextPlan);
    const validMissingIds = new Set(nextPlan.missingItems.map((i) => i.employee_id));
    const nextSeparate = new Set<string>();
    if (preserveSeparate) {
      preserveSeparate.forEach((id) => {
        if (validMissingIds.has(id)) nextSeparate.add(id);
      });
    }
    setQueuedSeparateManage(nextSeparate);
    setSelectedNew(new Set(nextPlan.newItems.map((i) => i.employee_id)));
    setSelectedResigned(new Set(nextPlan.resignedItems.map((i) => i.employee_id)));
    setSelectedChanged(new Set(nextPlan.changedItems.map((i) => i.employee_id)));
    setSelectedMissing(
      new Set(
        nextPlan.missingItems
          .filter((i) => !i.alreadyMarked && !nextSeparate.has(i.employee_id))
          .map((i) => i.employee_id)
      )
    );

    const nextPairs: Record<string, { oldId: string; newId: string }> = {};
    for (const item of nextPlan.empIdChangeItems) {
      nextPairs[item.matchKey] = {
        oldId: item.missingCandidates[0]?.employee_id || '',
        newId: item.newCandidates[0]?.employee_id || '',
      };
    }
    setPairSelections(nextPairs);
  };

  const loadPlan = async (keepLinkedResults = false) => {
    setLoading(true);
    setError(null);
    setPlan(null);
    setApplyResult(null);
    setConfirmingLinkKey(null);
    setLastIgnoredNotice(null);
    if (!keepLinkedResults) {
      setLinkedResults([]);
    }
    try {
      const [commonRows, localRows, ignoredRows] = await Promise.all([
        fetchCommonEmployees(),
        api.getEmployees(),
        api.getIgnoredNewEmployees(),
      ]);
      setCachedCommonRows(commonRows);
      setCachedLocalRows(localRows);
      setIgnoredList(ignoredRows);

      const ignoredSet = new Set(ignoredRows.map((i) => i.employee_id));
      const nextPlan = buildSyncPlan(localRows, commonRows, ignoredSet);
      applyPlanState(nextPlan);
      setActiveTab('all');
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'permission-denied') {
        setError('공통 인원 명단 읽기 권한이 없습니다. 계정을 확인해주세요. (아무 변경도 하지 않았습니다)');
      } else {
        setError(err?.message || '공통 인원 명단을 읽는 중 오류가 발생했습니다. 아무 변경도 하지 않았습니다.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setShowIgnoredList(false);
      loadPlan(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const connectedEmail = getCurrentCommonRosterUser()?.email || '';

  const toggleId = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string
  ) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleCategoryAll = (
    ids: string[],
    current: Set<string>,
    setter: React.Dispatch<React.SetStateAction<Set<string>>>
  ) => {
    const allSelected = ids.length > 0 && ids.every((id) => current.has(id));
    setter((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        ids.forEach((id) => next.delete(id));
      } else {
        ids.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleDisconnect = async () => {
    try {
      await signOutCommonRoster();
      onDisconnected();
      onClose();
    } catch (err: any) {
      setError(err?.message || '연결 해제 중 오류가 발생했습니다.');
    }
  };

  // --- 1. 사번 변경 확인: 같은 사람으로 연결 / 다른 사람으로 분리 ---
  const handleConfirmLink = async (item: SyncEmpIdChangeItem) => {
    const pair = pairSelections[item.matchKey] || {
      oldId: item.missingCandidates[0]?.employee_id || '',
      newId: item.newCandidates[0]?.employee_id || '',
    };
    const oldCand = item.missingCandidates.find((m) => m.employee_id === pair.oldId);
    const newCand = item.newCandidates.find((n) => n.employee_id === pair.newId);
    if (!oldCand || !newCand) return;

    setLinkingKey(item.matchKey);
    setError(null);
    try {
      const result = await api.linkEmployeeIdChange({
        oldEmployeeId: oldCand.employee_id,
        newEmployeeId: newCand.employee_id,
        afterDepartment: newCand.department ?? null,
      });

      setLinkedResults((prev) => [...prev, result]);
      setConfirmingLinkKey(null);

      // Update cached local rows to reflect the moved doc
      const updatedLocalRows = cachedLocalRows.map((emp) =>
        emp.employee_id === oldCand.employee_id
          ? {
              ...emp,
              employee_id: newCand.employee_id,
              department: newCand.department ?? null,
              needs_check: false,
            }
          : emp
      );
      setCachedLocalRows(updatedLocalRows);

      // Remove linked pair from plan.empIdChangeItems (put any leftover 동명이인 back)
      setPlan((prev) => {
        if (!prev) return prev;
        const remainingMissing = item.missingCandidates.filter(
          (m) => m.employee_id !== oldCand.employee_id
        );
        const remainingNew = item.newCandidates.filter(
          (n) => n.employee_id !== newCand.employee_id
        );

        let nextEmpIdItems = prev.empIdChangeItems.filter((g) => g.matchKey !== item.matchKey);
        let nextMissingItems = prev.missingItems;
        let nextNewItems = prev.newItems;

        if (remainingMissing.length > 0 && remainingNew.length > 0) {
          nextEmpIdItems = [
            ...nextEmpIdItems,
            {
              ...item,
              missingCandidates: remainingMissing,
              newCandidates: remainingNew,
            },
          ].sort((a, b) => a.name.localeCompare(b.name, 'ko'));
          setPairSelections((ps) => ({
            ...ps,
            [item.matchKey]: {
              oldId: remainingMissing[0].employee_id,
              newId: remainingNew[0].employee_id,
            },
          }));
        } else {
          if (remainingMissing.length > 0) {
            nextMissingItems = [...nextMissingItems, ...remainingMissing].sort(
              (a, b) => a.name.localeCompare(b.name, 'ko') || a.employee_id.localeCompare(b.employee_id)
            );
          }
          if (remainingNew.length > 0) {
            nextNewItems = [...nextNewItems, ...remainingNew].sort(
              (a, b) => a.name.localeCompare(b.name, 'ko') || a.employee_id.localeCompare(b.employee_id)
            );
          }
        }

        return {
          ...prev,
          empIdChangeItems: nextEmpIdItems,
          missingItems: nextMissingItems,
          newItems: nextNewItems,
        };
      });

      onApplied();
    } catch (err: any) {
      setError(err?.message || '사번 연결 처리 중 오류가 발생했습니다.');
    } finally {
      setLinkingKey(null);
    }
  };

  const handleSplitAsDifferentPeople = (item: SyncEmpIdChangeItem) => {
    setConfirmingLinkKey(null);
    setPlan((prev) => {
      if (!prev) return prev;
      const nextNew = [...prev.newItems, ...item.newCandidates].sort(
        (a, b) => a.name.localeCompare(b.name, 'ko') || a.employee_id.localeCompare(b.employee_id)
      );
      const nextMissing = [...prev.missingItems, ...item.missingCandidates].sort(
        (a, b) => a.name.localeCompare(b.name, 'ko') || a.employee_id.localeCompare(b.employee_id)
      );
      return {
        ...prev,
        empIdChangeItems: prev.empIdChangeItems.filter((g) => g.matchKey !== item.matchKey),
        newItems: nextNew,
        missingItems: nextMissing,
      };
    });
    // 분리된 직원은 자동으로 체크하지 않고 관리자가 직접 선택하게 둠
  };

  // --- 2. 별도 관리 지정 / 해제 (하단 [적용] 시 저장) ---
  const queueSeparateManage = (ids: string[]) => {
    if (ids.length === 0) return;
    setQueuedSeparateManage((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return next;
    });
    setSelectedMissing((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  };

  const unqueueSeparateManage = (id: string) => {
    setQueuedSeparateManage((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  // --- 2b. 관리 제외 (즉시 숨김, 정보 보존) ---
  const handleExcludeFromModal = async (employeeId: string) => {
    setExcludingId(employeeId);
    try {
      await api.setEmployeeExcluded(employeeId, true);
      setPlan((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          missingItems: prev.missingItems.filter((item) => item.employee_id !== employeeId),
        };
      });
      setSelectedMissing((prev) => {
        const next = new Set(prev);
        next.delete(employeeId);
        return next;
      });
      setQueuedSeparateManage((prev) => {
        const next = new Set(prev);
        next.delete(employeeId);
        return next;
      });
      setCachedLocalRows((prev) =>
        prev.map((emp) =>
          emp.employee_id === employeeId
            ? { ...emp, employment_status: 'excluded', needs_check: false }
            : emp
        )
      );
      onApplied();
    } catch (err: any) {
      setError(err?.message || '관리 제외 처리 중 오류가 발생했습니다.');
    } finally {
      setExcludingId(null);
    }
  };

  // --- 3. 신규 직원 '추가 안 함' 및 되돌리기 ---
  const handleIgnoreNewEmployee = async (item: SyncNewItem) => {
    setIgnoringId(item.employee_id);
    setError(null);
    try {
      const nextIgnored = await api.addIgnoredNewEmployee(item);
      setIgnoredList(nextIgnored);
      const addedEntry = nextIgnored.find((x) => x.employee_id === item.employee_id) || null;
      setLastIgnoredNotice(addedEntry);

      setPlan((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          skippedIgnoredNewCount: prev.skippedIgnoredNewCount + 1,
          newItems: prev.newItems.filter((n) => n.employee_id !== item.employee_id),
        };
      });
      setSelectedNew((prev) => {
        const next = new Set(prev);
        next.delete(item.employee_id);
        return next;
      });
    } catch (err: any) {
      setError(err?.message || '추가 안 함 처리 중 오류가 발생했습니다.');
    } finally {
      setIgnoringId(null);
    }
  };

  const handleRestoreIgnoredEmployee = async (employeeId: string) => {
    setRestoringIgnoredId(employeeId);
    setError(null);
    try {
      const nextIgnored = await api.removeIgnoredNewEmployee(employeeId);
      setIgnoredList(nextIgnored);
      if (lastIgnoredNotice?.employee_id === employeeId) {
        setLastIgnoredNotice(null);
      }

      if (cachedCommonRows.length > 0) {
        const ignoredSet = new Set(nextIgnored.map((i) => i.employee_id));
        const nextPlan = buildSyncPlan(cachedLocalRows, cachedCommonRows, ignoredSet);
        applyPlanState(nextPlan, queuedSeparateManage);
      }
    } catch (err: any) {
      setError(err?.message || '추가 안 함 되돌리기 중 오류가 발생했습니다.');
    } finally {
      setRestoringIgnoredId(null);
    }
  };

  const totalSelected =
    selectedNew.size +
    selectedResigned.size +
    selectedChanged.size +
    queuedSeparateManage.size +
    selectedMissing.size;

  const totalDiffCount = plan
    ? plan.empIdChangeItems.length +
      plan.newItems.length +
      plan.resignedItems.length +
      plan.changedItems.length +
      plan.missingItems.length
    : 0;

  const selectableMissingIds = plan
    ? plan.missingItems
        .filter((i) => !queuedSeparateManage.has(i.employee_id))
        .map((i) => i.employee_id)
    : [];

  const handleApply = async () => {
    if (!plan || totalSelected === 0) return;
    setApplying(true);
    setError(null);
    try {
      const separateManageItems: SyncMissingItem[] = plan.missingItems.filter((i) =>
        queuedSeparateManage.has(i.employee_id)
      );
      const needsCheckItems: SyncMissingItem[] = plan.missingItems.filter(
        (i) => selectedMissing.has(i.employee_id) && !queuedSeparateManage.has(i.employee_id)
      );

      const result = await api.applyRosterSync({
        newItems: plan.newItems.filter((i) => selectedNew.has(i.employee_id)),
        resignedItems: plan.resignedItems.filter((i) => selectedResigned.has(i.employee_id)),
        changedItems: plan.changedItems.filter((i) => selectedChanged.has(i.employee_id)),
        separateManageItems,
        missingItems: needsCheckItems,
      });
      setApplyResult(result);
      onApplied();
    } catch (err: any) {
      setError(err?.message || '동기화 적용 중 오류가 발생했습니다.');
    } finally {
      setApplying(false);
    }
  };

  const showSection = (cat: SyncCategory) => activeTab === 'all' || activeTab === cat;

  const formatDateShort = (iso: string) => {
    if (!iso) return '-';
    return iso.slice(0, 10);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-lg shadow-xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-indigo-50 text-indigo-600 border border-indigo-200/70 flex items-center justify-center shrink-0">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm sm:text-base text-slate-900">인원 동기화</h3>
              <p className="text-[11px] text-slate-500 truncate">
                공통 인원 명단(읽기 전용)과 비교하여 체크한 항목만 반영합니다. 생일·양음력·사진은 변경되지 않습니다.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {connectedEmail && (
              <span className="hidden sm:inline text-[11px] text-slate-500 font-mono bg-white border border-slate-200 px-2 py-1 rounded">
                {connectedEmail}
              </span>
            )}
            <button
              type="button"
              onClick={handleDisconnect}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-rose-600 bg-white border border-slate-200 hover:border-rose-200 rounded transition-colors cursor-pointer"
              title="이 기기에서 공통 인원 명단 연결 해제"
            >
              <LogOut className="w-3 h-3" />
              <span className="hidden sm:inline">연결 해제</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-1.5 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading && (
            <div className="py-16 text-center">
              <RefreshCw className="w-7 h-7 text-indigo-600 animate-spin mx-auto mb-3" />
              <p className="text-xs sm:text-sm font-medium text-slate-600">
                공통 인원 명단을 읽고 사번 기준으로 비교하는 중입니다...
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 space-y-2">
              <div className="flex items-start gap-2.5 text-xs sm:text-sm font-medium">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p>{error}</p>
                  <p className="text-xs text-rose-600 mt-1">
                    기존 직원 정보와 생일 데이터는 그대로 유지되었습니다.
                  </p>
                </div>
              </div>
              <div className="pl-7 pt-1">
                <button
                  type="button"
                  onClick={() => loadPlan(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-rose-700 bg-white border border-rose-300 hover:bg-rose-100 rounded transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>다시 조회</span>
                </button>
              </div>
            </div>
          )}

          {!loading && applyResult && (
            <div className="space-y-4 py-4">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold text-emerald-900">인원 동기화가 적용되었습니다.</h4>
                  <p className="text-xs sm:text-sm text-emerald-900">
                    신규 <strong>{applyResult.addedCount}명</strong> · 퇴사{' '}
                    <strong>{applyResult.resignedCount}명</strong> · 변경{' '}
                    <strong>{applyResult.updatedCount}명</strong> · 별도 관리{' '}
                    <strong>{applyResult.separateManageCount}명</strong>
                  </p>
                  {(applyResult.markedNeedsCheckCount > 0 || linkedResults.length > 0) && (
                    <p className="text-xs text-emerald-800">
                      {linkedResults.length > 0 && (
                        <span>
                          사번 변경 연결 <strong>{linkedResults.length}명</strong>
                        </span>
                      )}
                      {linkedResults.length > 0 && applyResult.markedNeedsCheckCount > 0 && ' · '}
                      {applyResult.markedNeedsCheckCount > 0 && (
                        <span>
                          확인 필요 표시 <strong>{applyResult.markedNeedsCheckCount}명</strong>
                        </span>
                      )}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>기존 직원 데이터 보존 검증</span>
                </div>
                {applyResult.preservationIssues.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    변경·퇴사·별도 관리·확인 필요 대상 기존 직원{' '}
                    <strong className="text-slate-900">{applyResult.verifiedPreservedCount}명</strong>의
                    생일, 음력/양력, 사진 값이 동기화 전과 동일함을 확인했습니다.
                  </p>
                ) : (
                  <div className="text-xs text-rose-700 space-y-1">
                    {applyResult.preservationIssues.map((msg) => (
                      <p key={msg}>• {msg}</p>
                    ))}
                  </div>
                )}
              </div>

              {applyResult.addedCount > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900">
                  신규로 추가된 {applyResult.addedCount}명은 생일·음력/양력·사진이 비어 있습니다. 직원 관리의{' '}
                  <strong>&ldquo;생일 입력 필요&rdquo;</strong> 필터에서 개별 입력할 수 있습니다.
                </div>
              )}
            </div>
          )}

          {!loading && !applyResult && plan && (
            <>
              {/* Linked Results Banner */}
              {linkedResults.length > 0 && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-md space-y-1">
                  {linkedResults.map((lr) => (
                    <div
                      key={`${lr.oldEmployeeId}-${lr.newEmployeeId}`}
                      className="flex items-center justify-between gap-2 text-xs text-indigo-900 flex-wrap"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>
                          <strong>{lr.name}</strong> 연결 완료: 사번{' '}
                          <span className="font-mono line-through text-indigo-400">{lr.oldEmployeeId}</span>{' '}
                          → <span className="font-mono font-bold">{lr.newEmployeeId}</span>
                          {lr.beforeDepartment !== lr.afterDepartment && (
                            <>
                              {' '}(부서: {lr.beforeDepartment || '-'} → {lr.afterDepartment || '-'})
                            </>
                          )}
                        </span>
                      </span>
                      <span className={`text-[11px] font-semibold ${lr.preserved ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {lr.preserved ? '생일·음양력·사진 보존 확인됨' : (lr.preservationIssue || '검증 주의')}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Undo toast for last ignored new employee */}
              {lastIgnoredNotice && (
                <div className="px-3.5 py-2 bg-slate-100 border border-slate-200 rounded-md flex items-center justify-between gap-2 text-xs text-slate-700">
                  <span>
                    <strong>{lastIgnoredNotice.name}</strong> ({lastIgnoredNotice.employee_id}) 직원을{' '}
                    <strong>추가 안 함</strong> 목록에 넣었습니다. 다음 동기화부터 나오지 않습니다.
                  </span>
                  <button
                    type="button"
                    disabled={restoringIgnoredId === lastIgnoredNotice.employee_id}
                    onClick={() => handleRestoreIgnoredEmployee(lastIgnoredNotice.employee_id)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 rounded cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    <Undo2 className="w-3 h-3" />
                    <span>되돌리기</span>
                  </button>
                </div>
              )}

              {/* Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>
                    공통 명단 조회: <strong className="text-slate-900">{plan.commonCount}명</strong>
                  </span>
                  {plan.skippedPastResignedCount > 0 && (
                    <span className="text-slate-400">
                      (예전 퇴사자 {plan.skippedPastResignedCount}명 제외)
                    </span>
                  )}
                  {plan.skippedNoEmpNoCount > 0 && (
                    <span className="text-slate-400">
                      (사번 없음 {plan.skippedNoEmpNoCount}명 제외)
                    </span>
                  )}
                  {plan.skippedSeparateManageCount > 0 && (
                    <span className="text-violet-700">
                      (별도 관리 {plan.skippedSeparateManageCount}명 비교 제외)
                    </span>
                  )}
                  {plan.skippedIgnoredNewCount > 0 && (
                    <span className="text-slate-500">
                      (추가 안 함 {plan.skippedIgnoredNewCount}명 제외)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowIgnoredList((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                      showIgnoredList || ignoredList.length > 0
                        ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        : 'bg-white text-slate-400 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Ban className="w-3 h-3" />
                    <span>추가 안 함 목록 ({ignoredList.length}명)</span>
                    {showIgnoredList ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => loadPlan(true)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>새로 비교</span>
                  </button>
                </div>
              </div>

              {/* Ignored New Employees Collapsible Panel */}
              {showIgnoredList && (
                <section className="border border-slate-300 rounded-lg overflow-hidden bg-slate-50/60">
                  <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                      <Ban className="w-3.5 h-3.5 text-slate-600" />
                      <span>추가 안 함 목록 ({ignoredList.length}명)</span>
                      <span className="text-[11px] font-normal text-slate-500">
                        · 되돌리기를 누르면 다시 신규 후보에 표시됩니다
                      </span>
                    </div>
                  </div>
                  {ignoredList.length === 0 ? (
                    <p className="px-4 py-5 text-center text-xs text-slate-500">
                      추가 안 함으로 제외된 신규 직원이 없습니다.
                    </p>
                  ) : (
                    <div className="overflow-x-auto bg-white">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-50/60 border-b border-slate-100 text-slate-500">
                          <tr>
                            <th className="py-2 px-3">사번</th>
                            <th className="py-2 px-3">이름</th>
                            <th className="py-2 px-3">부서</th>
                            <th className="py-2 px-3">입사일(참고)</th>
                            <th className="py-2 px-3">제외일</th>
                            <th className="py-2 px-3 text-right">복원</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {ignoredList.map((ig) => (
                            <tr key={ig.employee_id} className="hover:bg-slate-50">
                              <td className="py-2 px-3 font-mono font-semibold text-slate-700">
                                {ig.employee_id}
                              </td>
                              <td className="py-2 px-3 font-bold text-slate-900">{ig.name}</td>
                              <td className="py-2 px-3 text-slate-600">{ig.department || '-'}</td>
                              <td className="py-2 px-3 font-mono text-slate-500">
                                {ig.joinDate || '-'}
                              </td>
                              <td className="py-2 px-3 font-mono text-slate-400">
                                {formatDateShort(ig.ignored_at)}
                              </td>
                              <td className="py-2 px-3 text-right">
                                <button
                                  type="button"
                                  disabled={restoringIgnoredId === ig.employee_id}
                                  onClick={() => handleRestoreIgnoredEmployee(ig.employee_id)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded transition-colors disabled:opacity-50 cursor-pointer"
                                >
                                  <Undo2 className="w-3 h-3" />
                                  <span>{restoringIgnoredId === ig.employee_id ? '복원 중...' : '되돌리기'}</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {totalDiffCount === 0 ? (
                <div className="py-14 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <h4 className="text-sm font-bold text-slate-800">반영할 변경 사항이 없습니다.</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    현재 직원 명단이 공통 인원 명단과 일치합니다.
                  </p>
                </div>
              ) : (
                <>
                  {/* Category Tabs */}
                  <div className="flex items-center gap-1.5 flex-wrap border-b border-slate-200 pb-2.5">
                    {(
                      [
                        { key: 'all', label: `전체 (${totalDiffCount})` },
                        ...(plan.empIdChangeItems.length > 0
                          ? [{ key: 'emp_id_change' as TabKey, label: `사번 변경 확인 (${plan.empIdChangeItems.length})` }]
                          : []),
                        { key: 'new', label: `신규 (${plan.newItems.length})` },
                        { key: 'resigned', label: `퇴사 (${plan.resignedItems.length})` },
                        { key: 'changed', label: `이름·부서 변경 (${plan.changedItems.length})` },
                        {
                          key: 'missing',
                          label: `확인 필요 (${plan.missingItems.length})${
                            queuedSeparateManage.size > 0 ? ` · 별도 관리 예정 ${queuedSeparateManage.size}` : ''
                          }`,
                        },
                      ] as { key: TabKey; label: string }[]
                    ).map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setActiveTab(t.key)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          activeTab === t.key
                            ? 'bg-slate-800 text-white'
                            : t.key === 'emp_id_change'
                              ? 'bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {/* 0. 사번 변경 확인 (신규와 공통 명단에 없음에 같은 이름이 있을 때 따로 표시) */}
                  {showSection('emp_id_change') && plan.empIdChangeItems.length > 0 && (
                    <section className="border border-indigo-300 rounded-lg overflow-hidden">
                      <div className="bg-indigo-50 px-3.5 py-2 flex items-center justify-between border-b border-indigo-200 flex-wrap gap-1">
                        <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                          <Link2 className="w-4 h-4 text-indigo-600" />
                          <span>사번 변경 확인 ({plan.empIdChangeItems.length}건)</span>
                          <span className="text-[11px] font-normal text-indigo-700">
                            · 이름이 같은 다른 사람일 수 있어 자동 연결하지 않습니다
                          </span>
                        </div>
                      </div>
                      <div className="divide-y divide-indigo-100 bg-white">
                        {plan.empIdChangeItems.map((item) => {
                          const pair = pairSelections[item.matchKey] || {
                            oldId: item.missingCandidates[0]?.employee_id || '',
                            newId: item.newCandidates[0]?.employee_id || '',
                          };
                          const oldCand = item.missingCandidates.find((m) => m.employee_id === pair.oldId) || item.missingCandidates[0];
                          const newCand = item.newCandidates.find((n) => n.employee_id === pair.newId) || item.newCandidates[0];
                          const hasMultiple =
                            item.missingCandidates.length > 1 || item.newCandidates.length > 1;
                          const isConfirming = confirmingLinkKey === item.matchKey;
                          const isLinking = linkingKey === item.matchKey;

                          return (
                            <div key={item.matchKey} className="p-3.5 space-y-2.5 hover:bg-indigo-50/20">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div className="space-y-1.5 flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-bold text-slate-900">{item.name}</span>
                                    {hasMultiple && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                        동명이인 확인 필요
                                      </span>
                                    )}
                                  </div>

                                  {hasMultiple ? (
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                                      <label className="flex items-center gap-1.5">
                                        <span className="text-slate-500 shrink-0">기존:</span>
                                        <select
                                          value={oldCand?.employee_id || ''}
                                          onChange={(e) =>
                                            setPairSelections((prev) => ({
                                              ...prev,
                                              [item.matchKey]: { ...pair, oldId: e.target.value },
                                            }))
                                          }
                                          className="border border-slate-300 rounded px-2 py-1 text-xs bg-white font-mono"
                                        >
                                          {item.missingCandidates.map((m) => (
                                            <option key={m.employee_id} value={m.employee_id}>
                                              {m.employee_id} ({m.department || '부서 없음'})
                                            </option>
                                          ))}
                                        </select>
                                      </label>
                                      <ArrowRight className="w-3.5 h-3.5 text-indigo-500 hidden sm:inline shrink-0" />
                                      <label className="flex items-center gap-1.5">
                                        <span className="text-slate-500 shrink-0">신규:</span>
                                        <select
                                          value={newCand?.employee_id || ''}
                                          onChange={(e) =>
                                            setPairSelections((prev) => ({
                                              ...prev,
                                              [item.matchKey]: { ...pair, newId: e.target.value },
                                            }))
                                          }
                                          className="border border-slate-300 rounded px-2 py-1 text-xs bg-white font-mono"
                                        >
                                          {item.newCandidates.map((n) => (
                                            <option key={n.employee_id} value={n.employee_id}>
                                              {n.employee_id} ({n.department || '부서 없음'})
                                            </option>
                                          ))}
                                        </select>
                                      </label>
                                    </div>
                                  ) : (
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                      <span className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded px-2 py-1">
                                        <span className="text-slate-400">기존</span>
                                        <span className="font-mono font-bold text-slate-800">{oldCand?.employee_id}</span>
                                        <span className="text-slate-500">{oldCand?.department || '(부서 없음)'}</span>
                                      </span>
                                      <ArrowRight className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                      <span className="inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-200 rounded px-2 py-1">
                                        <span className="text-indigo-500">새 정보</span>
                                        <span className="font-mono font-bold text-indigo-900">{newCand?.employee_id}</span>
                                        <span className="text-indigo-800">{newCand?.department || '(부서 없음)'}</span>
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {!isConfirming && (
                                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                                    <button
                                      type="button"
                                      disabled={isLinking}
                                      onClick={() => setConfirmingLinkKey(item.matchKey)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                      <Link2 className="w-3.5 h-3.5" />
                                      <span>같은 사람으로 연결</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isLinking}
                                      onClick={() => handleSplitAsDifferentPeople(item)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded transition-colors cursor-pointer disabled:opacity-50"
                                      title="동명이인 등 다른 사람인 경우 신규와 공통 명단에 없음 항목으로 분리합니다"
                                    >
                                      <Unlink className="w-3.5 h-3.5" />
                                      <span>다른 사람으로 분리</span>
                                    </button>
                                  </div>
                                )}
                              </div>

                              {isConfirming && oldCand && newCand && (
                                <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                                  <p className="text-indigo-950 leading-relaxed">
                                    기존 <strong>{oldCand.name}</strong>(<span className="font-mono">{oldCand.employee_id}</span>)의
                                    사번을 <span className="font-mono font-bold">{newCand.employee_id}</span>,
                                    부서를 <strong>{newCand.department || '(없음)'}</strong>으로만 변경합니다.{' '}
                                    <span className="text-indigo-800">
                                      생일·음력/양력·사진은 그대로 유지되고 새 직원은 추가되지 않습니다.
                                    </span>
                                  </p>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      disabled={isLinking}
                                      onClick={() => setConfirmingLinkKey(null)}
                                      className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded cursor-pointer"
                                    >
                                      취소
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isLinking}
                                      onClick={() => handleConfirmLink(item)}
                                      className="px-2.5 py-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded cursor-pointer disabled:opacity-50"
                                    >
                                      {isLinking ? '연결 중...' : '연결 확정'}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* 1. 신규 */}
                  {showSection('new') && plan.newItems.length > 0 && (
                    <section className="border border-emerald-200 rounded-lg overflow-hidden">
                      <div className="bg-emerald-50 px-3.5 py-2 flex items-center justify-between border-b border-emerald-200">
                        <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                          <UserPlus className="w-4 h-4 text-emerald-600" />
                          <span>신규 입사자 ({plan.newItems.length}명)</span>
                          <span className="text-[11px] font-normal text-emerald-700">
                            · 생일·음력/양력·사진은 비워 두고 추가
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            toggleCategoryAll(
                              plan.newItems.map((i) => i.employee_id),
                              selectedNew,
                              setSelectedNew
                            )
                          }
                          className="text-[11px] font-semibold text-emerald-800 hover:underline cursor-pointer"
                        >
                          전체 선택/해제
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-white border-b border-slate-100 text-slate-500">
                            <tr>
                              <th className="py-2 px-3 w-9 text-center">선택</th>
                              <th className="py-2 px-3">사번</th>
                              <th className="py-2 px-3">이름</th>
                              <th className="py-2 px-3">부서</th>
                              <th className="py-2 px-3">입사일(참고)</th>
                              <th className="py-2 px-3">생일 처리</th>
                              <th className="py-2 px-3 text-right">제외</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {plan.newItems.map((item) => (
                              <tr key={item.employee_id} className="hover:bg-emerald-50/30">
                                <td className="py-2 px-3 text-center">
                                  <input
                                    type="checkbox"
                                    checked={selectedNew.has(item.employee_id)}
                                    onChange={() => toggleId(setSelectedNew, item.employee_id)}
                                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 cursor-pointer"
                                  />
                                </td>
                                <td className="py-2 px-3 font-mono font-semibold text-slate-800">
                                  {item.employee_id}
                                </td>
                                <td className="py-2 px-3 font-bold text-slate-900">{item.name}</td>
                                <td className="py-2 px-3 text-slate-600">{item.department || '-'}</td>
                                <td className="py-2 px-3 font-mono text-slate-500">
                                  {item.joinDate || '-'}
                                </td>
                                <td className="py-2 px-3">
                                  <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                    생일 입력 필요
                                  </span>
                                </td>
                                <td className="py-2 px-3 text-right">
                                  <button
                                    type="button"
                                    disabled={ignoringId === item.employee_id}
                                    onClick={() => handleIgnoreNewEmployee(item)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 rounded transition-colors disabled:opacity-50 cursor-pointer"
                                    title="다음 동기화부터 신규 목록에 나오지 않게 제외합니다 (되돌리기 가능)"
                                  >
                                    <Ban className="w-3 h-3" />
                                    <span>{ignoringId === item.employee_id ? '처리 중...' : '추가 안 함'}</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* 2. 퇴사 */}
                  {showSection('resigned') && plan.resignedItems.length > 0 && (
                    <section className="border border-rose-200 rounded-lg overflow-hidden">
                      <div className="bg-rose-50 px-3.5 py-2 flex items-center justify-between border-b border-rose-200">
                        <div className="flex items-center gap-2 text-xs font-bold text-rose-900">
                          <UserMinus className="w-4 h-4 text-rose-600" />
                          <span>퇴사 처리 ({plan.resignedItems.length}명)</span>
                          <span className="text-[11px] font-normal text-rose-700">
                            · 삭제하지 않고 퇴사로 표시 (생일·사진 보존)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            toggleCategoryAll(
                              plan.resignedItems.map((i) => i.employee_id),
                              selectedResigned,
                              setSelectedResigned
                            )
                          }
                          className="text-[11px] font-semibold text-rose-800 hover:underline cursor-pointer"
                        >
                          전체 선택/해제
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-white border-b border-slate-100 text-slate-500">
                            <tr>
                              <th className="py-2 px-3 w-9 text-center">선택</th>
                              <th className="py-2 px-3">사번</th>
                              <th className="py-2 px-3">이름</th>
                              <th className="py-2 px-3">부서</th>
                              <th className="py-2 px-3">퇴사일(참고)</th>
                              <th className="py-2 px-3">상태</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {plan.resignedItems.map((item) => (
                              <tr key={item.employee_id} className="hover:bg-rose-50/30">
                                <td className="py-2 px-3 text-center">
                                  <input
                                    type="checkbox"
                                    checked={selectedResigned.has(item.employee_id)}
                                    onChange={() => toggleId(setSelectedResigned, item.employee_id)}
                                    className="w-4 h-4 rounded border-slate-300 text-rose-600 cursor-pointer"
                                  />
                                </td>
                                <td className="py-2 px-3 font-mono font-semibold text-slate-800">
                                  {item.employee_id}
                                </td>
                                <td className="py-2 px-3 font-bold text-slate-900">{item.name}</td>
                                <td className="py-2 px-3 text-slate-600">{item.department || '-'}</td>
                                <td className="py-2 px-3 font-mono text-slate-500">
                                  {item.leaveDate || '-'}
                                </td>
                                <td className="py-2 px-3 text-rose-700 font-semibold">{item.status}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* 3. 이름·부서 변경 */}
                  {showSection('changed') && plan.changedItems.length > 0 && (
                    <section className="border border-blue-200 rounded-lg overflow-hidden">
                      <div className="bg-blue-50 px-3.5 py-2 flex items-center justify-between border-b border-blue-200">
                        <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                          <ArrowRight className="w-4 h-4 text-blue-600" />
                          <span>이름·부서 변경 ({plan.changedItems.length}명)</span>
                          <span className="text-[11px] font-normal text-blue-700">
                            · 생일·음력/양력·사진 보존
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            toggleCategoryAll(
                              plan.changedItems.map((i) => i.employee_id),
                              selectedChanged,
                              setSelectedChanged
                            )
                          }
                          className="text-[11px] font-semibold text-blue-800 hover:underline cursor-pointer"
                        >
                          전체 선택/해제
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-white border-b border-slate-100 text-slate-500">
                            <tr>
                              <th className="py-2 px-3 w-9 text-center">선택</th>
                              <th className="py-2 px-3">사번</th>
                              <th className="py-2 px-3">이름 (이전 → 이후)</th>
                              <th className="py-2 px-3">부서 (이전 → 이후)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {plan.changedItems.map((item) => (
                              <tr key={item.employee_id} className="hover:bg-blue-50/30">
                                <td className="py-2 px-3 text-center">
                                  <input
                                    type="checkbox"
                                    checked={selectedChanged.has(item.employee_id)}
                                    onChange={() => toggleId(setSelectedChanged, item.employee_id)}
                                    className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                                  />
                                </td>
                                <td className="py-2 px-3 font-mono font-semibold text-slate-800">
                                  {item.employee_id}
                                </td>
                                <td className="py-2 px-3">
                                  {item.nameChanged ? (
                                    <span className="inline-flex items-center gap-1.5 flex-wrap">
                                      <span className="text-slate-400 line-through">{item.beforeName}</span>
                                      <ArrowRight className="w-3 h-3 text-blue-500" />
                                      <span className="font-bold text-blue-800">{item.afterName}</span>
                                    </span>
                                  ) : (
                                    <span className="font-medium text-slate-700">{item.afterName}</span>
                                  )}
                                  {item.clearsNeedsCheck && !item.nameChanged && !item.departmentChanged && (
                                    <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      확인 필요 해제
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-3">
                                  {item.departmentChanged ? (
                                    <span className="inline-flex items-center gap-1.5 flex-wrap">
                                      <span className="text-slate-400 line-through">
                                        {item.beforeDepartment || '(없음)'}
                                      </span>
                                      <ArrowRight className="w-3 h-3 text-blue-500" />
                                      <span className="font-bold text-blue-800">
                                        {item.afterDepartment || '(없음)'}
                                      </span>
                                    </span>
                                  ) : (
                                    <span className="text-slate-600">{item.afterDepartment || '-'}</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* 4. 공통 명단에 없음 (확인 필요 / 별도 관리 / 관리 제외) */}
                  {showSection('missing') && plan.missingItems.length > 0 && (
                    <section className="border border-amber-200 rounded-lg overflow-hidden">
                      <div className="bg-amber-50 px-3.5 py-2.5 flex flex-col gap-2 border-b border-amber-200">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                            <HelpCircle className="w-4 h-4 text-amber-600" />
                            <span>공통 명단에 없음 · 확인 필요 ({plan.missingItems.length}명)</span>
                            {queuedSeparateManage.size > 0 && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-violet-100 text-violet-800 border border-violet-200">
                                별도 관리 예정 {queuedSeparateManage.size}명
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {selectedMissing.size > 0 && (
                              <button
                                type="button"
                                onClick={() => queueSeparateManage(Array.from(selectedMissing))}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded transition-colors cursor-pointer"
                              >
                                <FolderLock className="w-3 h-3" />
                                <span>선택 항목 별도 관리 ({selectedMissing.size}명)</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                toggleCategoryAll(
                                  selectableMissingIds,
                                  selectedMissing,
                                  setSelectedMissing
                                )
                              }
                              className="text-[11px] font-semibold text-amber-800 hover:underline cursor-pointer"
                            >
                              전체 선택/해제
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-amber-800">
                          <span>
                            <strong className="text-violet-800">별도 관리</strong>: 목록·생일자 출력은 유지하고, 다음 동기화부터 비교에서 제외(이 앱에서 직접 수정)
                          </span>
                          <span>
                            <strong className="text-slate-700">관리 제외</strong>: 목록·생일자 출력에서 숨김(정보는 보존)
                          </span>
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-white border-b border-slate-100 text-slate-500">
                            <tr>
                              <th className="py-2 px-3 w-9 text-center">선택</th>
                              <th className="py-2 px-3">사번</th>
                              <th className="py-2 px-3">이름</th>
                              <th className="py-2 px-3">부서</th>
                              <th className="py-2 px-3">상태</th>
                              <th className="py-2 px-3 text-right">관리</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {plan.missingItems.map((item) => {
                              const isQueuedSeparate = queuedSeparateManage.has(item.employee_id);
                              return (
                                <tr
                                  key={item.employee_id}
                                  className={
                                    isQueuedSeparate
                                      ? 'bg-violet-50/60 hover:bg-violet-50'
                                      : 'hover:bg-amber-50/30'
                                  }
                                >
                                  <td className="py-2 px-3 text-center">
                                    <input
                                      type="checkbox"
                                      disabled={isQueuedSeparate}
                                      checked={!isQueuedSeparate && selectedMissing.has(item.employee_id)}
                                      onChange={() => toggleId(setSelectedMissing, item.employee_id)}
                                      className="w-4 h-4 rounded border-slate-300 text-amber-600 cursor-pointer disabled:opacity-40"
                                    />
                                  </td>
                                  <td className="py-2 px-3 font-mono font-semibold text-slate-800">
                                    {item.employee_id}
                                  </td>
                                  <td className="py-2 px-3 font-bold text-slate-900">{item.name}</td>
                                  <td className="py-2 px-3 text-slate-600">{item.department || '-'}</td>
                                  <td className="py-2 px-3">
                                    {isQueuedSeparate ? (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-violet-100 text-violet-800 border border-violet-200">
                                        별도 관리 예정 (적용 시 저장)
                                      </span>
                                    ) : (
                                      <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                        {item.alreadyMarked ? '이미 확인 필요' : '확인 필요 표시'}
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 px-3 text-right">
                                    <div className="inline-flex items-center gap-1 justify-end flex-wrap">
                                      {isQueuedSeparate ? (
                                        <button
                                          type="button"
                                          onClick={() => unqueueSeparateManage(item.employee_id)}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-violet-700 bg-white border border-violet-300 hover:bg-violet-50 rounded transition-colors cursor-pointer"
                                        >
                                          <Undo2 className="w-3 h-3" />
                                          <span>별도 관리 취소</span>
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => queueSeparateManage([item.employee_id])}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-violet-700 bg-violet-50 border border-violet-200 hover:bg-violet-100 rounded transition-colors cursor-pointer"
                                          title="목록·생일자 출력은 유지하고, 다음 동기화부터 비교에서 제외합니다"
                                        >
                                          <FolderLock className="w-3 h-3" />
                                          <span>별도 관리</span>
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        disabled={excludingId === item.employee_id}
                                        onClick={() => handleExcludeFromModal(item.employee_id)}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded transition-colors disabled:opacity-50 cursor-pointer"
                                        title="목록·생일자 출력에서 숨기고 정보는 보존합니다"
                                      >
                                        <EyeOff className="w-3 h-3" />
                                        <span>
                                          {excludingId === item.employee_id
                                            ? '처리 중...'
                                            : '관리 제외 (숨김)'}
                                        </span>
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            {!loading && !applyResult && plan && totalDiffCount > 0 && (
              <span>
                선택된 <strong className="text-slate-900">{totalSelected}건</strong>만 저장됩니다.
                {queuedSeparateManage.size > 0 && (
                  <span className="ml-1.5 text-violet-700 font-medium">
                    (별도 관리 {queuedSeparateManage.size}명 포함)
                  </span>
                )}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
            >
              {applyResult ? '닫기' : '취소'}
            </button>
            {!loading && !applyResult && plan && totalDiffCount > 0 && (
              <button
                type="button"
                disabled={applying || totalSelected === 0}
                onClick={handleApply}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-md shadow-xs transition-all cursor-pointer"
              >
                {applying ? '적용 중...' : `적용 (${totalSelected}건)`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
