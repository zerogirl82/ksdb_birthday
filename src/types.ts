export type BirthType = 'solar' | 'lunar';

export interface Employee {
  employee_id: string; // 사번 (PK, unique)
  name: string; // 이름
  birth_type: BirthType; // 'solar' (양력) | 'lunar' (음력)
  birth_month: number; // 1-12
  birth_day: number; // 1-31
  birth_year?: number | null; // 출생연도 (참고용)
  photo_url?: string | null; // 사진 경로 or Base64/URL
  department?: string | null; // 부서 (선택적)
  converted_birthday?: string; // 해당년도 환산된 양력 생일 월일
  created_at: string;
  updated_at: string;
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
