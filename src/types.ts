export type BirthType = 'solar' | 'lunar';
export type EmployeeStatus = 'active' | 'resigned' | 'excluded';

export interface Employee {
  employee_id: string; // 사번 (PK, unique)
  name: string; // 이름
  birth_type?: BirthType | null; // 'solar' (양력) | 'lunar' (음력) | null (미입력)
  birth_month?: number | null; // 1-12 | null (미입력)
  birth_day?: number | null; // 1-31 | null (미입력)
  birth_year?: number | null; // 출생연도 (참고용)
  photo_url?: string | null; // 사진 경로 or Base64/URL
  department?: string | null; // 부서 (선택적)
  converted_birthday?: string; // 해당년도 환산된 양력 생일 월일
  created_at: string;
  updated_at: string;

  // 공통 인원명단 동기화 메타 필드 (기존 문서는 없어도 active로 간주)
  employment_status?: EmployeeStatus; // 'active' (재직, 기본값) | 'resigned' (퇴사) | 'excluded' (관리 제외)
  managed_separately?: boolean; // 별도 관리 (목록·출력 유지, 공통 명단 비교 제외)
  managed_separately_at?: string | null;
  leave_date?: string | null; // 퇴사일 (참고용, 생일에 절대 사용 안 함)
  needs_check?: boolean; // 공통 명단에 없어 확인 필요 표시
  resigned_at?: string | null;
  excluded_at?: string | null;
  last_synced_at?: string | null;
}

export function getEmployeeStatus(emp: Partial<Employee>): EmployeeStatus {
  if (emp.employment_status === 'resigned') return 'resigned';
  if (emp.employment_status === 'excluded') return 'excluded';
  return 'active';
}

export function hasBirthday(emp: Partial<Employee>): boolean {
  return (
    (emp.birth_type === 'solar' || emp.birth_type === 'lunar') &&
    typeof emp.birth_month === 'number' &&
    emp.birth_month >= 1 &&
    emp.birth_month <= 12 &&
    typeof emp.birth_day === 'number' &&
    emp.birth_day >= 1 &&
    emp.birth_day <= 31
  );
}

export interface CommonEmployee {
  empNo: string;
  name: string;
  team: string;
  joinDate: string;
  leaveDate: string;
  status: string;
}

export interface IgnoredNewEmployee {
  employee_id: string;
  name: string;
  department: string | null;
  joinDate: string;
  ignored_at: string;
}

export type SyncCategory = 'emp_id_change' | 'new' | 'resigned' | 'changed' | 'missing';

export interface SyncNewItem {
  category: 'new';
  employee_id: string;
  name: string;
  department: string | null;
  joinDate: string;
  status: string;
}

export interface SyncResignedItem {
  category: 'resigned';
  employee_id: string;
  name: string;
  department: string | null;
  leaveDate: string;
  status: string;
  existing: Employee;
}

export interface SyncChangedItem {
  category: 'changed';
  employee_id: string;
  beforeName: string;
  afterName: string;
  beforeDepartment: string | null;
  afterDepartment: string | null;
  nameChanged: boolean;
  departmentChanged: boolean;
  clearsNeedsCheck: boolean;
  existing: Employee;
}

export interface SyncMissingItem {
  category: 'missing';
  employee_id: string;
  name: string;
  department: string | null;
  alreadyMarked: boolean;
  existing: Employee;
}

export interface SyncEmpIdChangeItem {
  category: 'emp_id_change';
  matchKey: string; // 정규화된 이름 키
  name: string;
  missingCandidates: SyncMissingItem[];
  newCandidates: SyncNewItem[];
}

export type SyncPreviewItem =
  | SyncNewItem
  | SyncResignedItem
  | SyncChangedItem
  | SyncMissingItem;

export interface SyncPlan {
  commonCount: number;
  skippedPastResignedCount: number;
  skippedNoEmpNoCount: number;
  skippedSeparateManageCount: number;
  skippedIgnoredNewCount: number;
  empIdChangeItems: SyncEmpIdChangeItem[];
  newItems: SyncNewItem[];
  resignedItems: SyncResignedItem[];
  changedItems: SyncChangedItem[];
  missingItems: SyncMissingItem[];
}

export interface SyncApplyResult {
  addedCount: number;
  resignedCount: number;
  updatedCount: number;
  separateManageCount: number;
  markedNeedsCheckCount: number;
  verifiedPreservedCount: number;
  preservationIssues: string[];
}

export interface LinkEmpIdResult {
  oldEmployeeId: string;
  newEmployeeId: string;
  name: string;
  beforeDepartment: string | null;
  afterDepartment: string | null;
  preserved: boolean;
  preservationIssue?: string;
}

export interface BirthdayPerson {
  employee: Employee;
  solar_month: number; // 해당 연도 양력 생월
  solar_day: number; // 해당 연도 양력 생일
  solar_date_str: string; // "YYYY-MM-DD"
  display_date: string; // "10월 1일"
  is_lunar: boolean;
  lunar_original_str?: string; // "음력 8월 15일"
  is_out_of_range?: boolean;
}

export interface BulkUploadResult {
  total_processed: number;
  success_count: number;
  updated_count: number;
  photo_matched_count: number;
  photo_missing_count: number;
  error_count: number;
  errors: { row: number; employee_id?: string; name?: string; message: string }[];
}

export interface AdminUser {
  username: string;
  last_login?: string;
}
