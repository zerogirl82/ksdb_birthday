import {
  CommonEmployee,
  Employee,
  SyncChangedItem,
  SyncEmpIdChangeItem,
  SyncMissingItem,
  SyncNewItem,
  SyncPlan,
  SyncResignedItem,
  getEmployeeStatus,
} from '../types';

export function isCommonResigned(row: Pick<CommonEmployee, 'status' | 'leaveDate'>): boolean {
  const s = (row.status || '').trim().toLowerCase();
  const leave = (row.leaveDate || '').trim();

  if (
    s.includes('퇴사') ||
    s.includes('퇴직') ||
    s === 'resigned' ||
    s === 'retired' ||
    s === 'left' ||
    s === 'terminated' ||
    s === 'inactive'
  ) {
    return true;
  }

  // 상태값이 비어 있고 퇴사일만 채워진 경우 퇴사로 간주
  if (!s && Boolean(leave)) {
    return true;
  }

  return false;
}

export function isCommonActive(row: Pick<CommonEmployee, 'status' | 'leaveDate'>): boolean {
  if (isCommonResigned(row)) return false;
  const s = (row.status || '').trim().toLowerCase();
  return s === '재직' || s.includes('재직') || s === 'active';
}

function normalizeId(value: string | null | undefined): string {
  return (value || '').trim();
}

function normalizeDept(value: string | null | undefined): string | null {
  const trimmed = (value || '').trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeNameKey(value: string | null | undefined): string {
  return (value || '').trim().replace(/\s+/g, '');
}

/**
 * 공통 명단(common_employees)과 현재 직원 목록(employees)을 사번(empNo ↔ employee_id) 기준으로 비교해
 * 저장 전 미리보기 계획(SyncPlan)을 생성합니다.
 * - 생일, 양력/음력, 사진은 비교/변경 대상에서 완전히 제외됩니다.
 * - 신규 추가는 '재직'이고 사번이 있는 직원만 포함하며, 예전 퇴사자와 '추가 안 함' 지정 사번은 제외합니다.
 * - 별도 관리(managed_separately === true) 직원은 모든 비교 항목에서 제외됩니다.
 * - 신규와 '공통 명단에 없음'에 같은 이름이 있으면 '사번 변경 확인' 항목으로 따로 분류합니다(자동 연결 안 함).
 */
export function buildSyncPlan(
  localEmployees: Employee[],
  commonEmployees: CommonEmployee[],
  ignoredEmpNos: Set<string> = new Set()
): SyncPlan {
  if (commonEmployees.length === 0) {
    throw new Error('공통 인원 명단 조회 결과가 0명입니다. 기존 데이터를 보호하기 위해 아무것도 변경하지 않았습니다.');
  }

  const localById = new Map<string, Employee>();
  for (const emp of localEmployees) {
    const id = normalizeId(emp.employee_id);
    if (id) localById.set(id, emp);
  }

  const commonById = new Map<string, CommonEmployee>();
  let skippedNoEmpNoCount = 0;
  let skippedPastResignedCount = 0;
  let skippedSeparateManageCount = 0;
  let skippedIgnoredNewCount = 0;

  for (const row of commonEmployees) {
    const empNo = normalizeId(row.empNo);
    if (!empNo) {
      skippedNoEmpNoCount++;
      continue;
    }

    const existingRow = commonById.get(empNo);
    if (!existingRow) {
      commonById.set(empNo, { ...row, empNo });
    } else {
      // 동일 사번 중복 시 재직 상태 우선, 아니면 최신 데이터 유지
      if (!isCommonActive(existingRow) && isCommonActive(row)) {
        commonById.set(empNo, { ...row, empNo });
      }
    }
  }

  const rawNewItems: SyncNewItem[] = [];
  const resignedItems: SyncResignedItem[] = [];
  const changedItems: SyncChangedItem[] = [];
  const rawMissingItems: SyncMissingItem[] = [];

  for (const [empNo, common] of commonById.entries()) {
    const local = localById.get(empNo);
    const commonIsResigned = isCommonResigned(common);
    const commonIsActive = isCommonActive(common);

    if (!local) {
      // 신규: 재직이고 사번이 있는 직원만 추가. 예전 퇴사자와 '추가 안 함' 지정 사번은 제외.
      if (commonIsActive) {
        if (ignoredEmpNos.has(empNo)) {
          skippedIgnoredNewCount++;
          continue;
        }
        rawNewItems.push({
          category: 'new',
          employee_id: empNo,
          name: (common.name || '').trim() || empNo,
          department: normalizeDept(common.team),
          joinDate: (common.joinDate || '').trim(),
          status: (common.status || '').trim() || '재직',
        });
      } else if (commonIsResigned) {
        skippedPastResignedCount++;
      }
      continue;
    }

    const localStatus = getEmployeeStatus(local);
    // 이미 관리 제외된 직원은 건드리지 않음 (정보 보존)
    if (localStatus === 'excluded') {
      continue;
    }

    // 별도 관리 직원은 다음 동기화부터 모든 비교에서 제외
    if (local.managed_separately) {
      skippedSeparateManageCount++;
      continue;
    }

    if (commonIsResigned) {
      // 기존 재직자가 공통 명단에서 퇴사 처리됨 → 퇴사 표시 후보
      if (localStatus !== 'resigned') {
        resignedItems.push({
          category: 'resigned',
          employee_id: local.employee_id,
          name: local.name,
          department: local.department ?? null,
          leaveDate: (common.leaveDate || '').trim(),
          status: (common.status || '').trim() || '퇴사',
          existing: local,
        });
      }
      continue;
    }

    // 공통 명단에 재직(또는 비퇴사) 상태로 존재 → 이름/부서 차이 및 확인필요 해제 확인
    if (localStatus === 'active') {
      const beforeName = (local.name || '').trim();
      const afterName = (common.name || '').trim() || beforeName;
      const beforeDept = normalizeDept(local.department);
      const afterDept = normalizeDept(common.team);

      const nameChanged = beforeName !== afterName;
      const departmentChanged = beforeDept !== afterDept;
      const clearsNeedsCheck = Boolean(local.needs_check);

      if (nameChanged || departmentChanged || clearsNeedsCheck) {
        changedItems.push({
          category: 'changed',
          employee_id: local.employee_id,
          beforeName,
          afterName,
          beforeDepartment: beforeDept,
          afterDepartment: afterDept,
          nameChanged,
          departmentChanged,
          clearsNeedsCheck,
          existing: local,
        });
      }
    }
  }

  // 공통 명단에 없는 기존 직원 → 삭제하지 않고 "확인 필요" 표시 후보 (별도 관리·관리 제외·퇴사 제외)
  for (const [id, local] of localById.entries()) {
    if (commonById.has(id)) continue;
    const localStatus = getEmployeeStatus(local);
    if (localStatus !== 'active') continue;
    if (local.managed_separately) {
      skippedSeparateManageCount++;
      continue;
    }

    rawMissingItems.push({
      category: 'missing',
      employee_id: local.employee_id,
      name: local.name,
      department: local.department ?? null,
      alreadyMarked: Boolean(local.needs_check),
      existing: local,
    });
  }

  // 신규와 '공통 명단에 없음'에 같은 이름이 있으면 '사번 변경 확인' 항목으로 따로 분리 (자동 연결 안 함)
  const newByName = new Map<string, SyncNewItem[]>();
  for (const item of rawNewItems) {
    const key = normalizeNameKey(item.name);
    if (!key) continue;
    const list = newByName.get(key) || [];
    list.push(item);
    newByName.set(key, list);
  }

  const missingByName = new Map<string, SyncMissingItem[]>();
  for (const item of rawMissingItems) {
    const key = normalizeNameKey(item.name);
    if (!key) continue;
    const list = missingByName.get(key) || [];
    list.push(item);
    missingByName.set(key, list);
  }

  const matchedNameKeys = new Set<string>();
  const empIdChangeItems: SyncEmpIdChangeItem[] = [];

  for (const [matchKey, newCandidates] of newByName.entries()) {
    const missingCandidates = missingByName.get(matchKey);
    if (missingCandidates && missingCandidates.length > 0) {
      matchedNameKeys.add(matchKey);
      empIdChangeItems.push({
        category: 'emp_id_change',
        matchKey,
        name: missingCandidates[0].name || newCandidates[0].name,
        missingCandidates: [...missingCandidates].sort((a, b) => a.employee_id.localeCompare(b.employee_id)),
        newCandidates: [...newCandidates].sort((a, b) => a.employee_id.localeCompare(b.employee_id)),
      });
    }
  }

  const newItems = rawNewItems.filter((item) => !matchedNameKeys.has(normalizeNameKey(item.name)));
  const missingItems = rawMissingItems.filter((item) => !matchedNameKeys.has(normalizeNameKey(item.name)));

  // 보기 좋게 이름/사번 순 정렬
  empIdChangeItems.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  newItems.sort((a, b) => a.name.localeCompare(b.name, 'ko') || a.employee_id.localeCompare(b.employee_id));
  resignedItems.sort((a, b) => a.name.localeCompare(b.name, 'ko') || a.employee_id.localeCompare(b.employee_id));
  changedItems.sort((a, b) => a.afterName.localeCompare(b.afterName, 'ko') || a.employee_id.localeCompare(b.employee_id));
  missingItems.sort((a, b) => a.name.localeCompare(b.name, 'ko') || a.employee_id.localeCompare(b.employee_id));

  return {
    commonCount: commonById.size,
    skippedPastResignedCount,
    skippedNoEmpNoCount,
    skippedSeparateManageCount,
    skippedIgnoredNewCount,
    empIdChangeItems,
    newItems,
    resignedItems,
    changedItems,
    missingItems,
  };
}
