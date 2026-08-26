import { Employee, BirthdayPerson, BulkUploadResult } from '../types';

export const api = {
  // Auth
  async login(username: string, password: string) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || '로그인 실패');
    return data;
  },

  async getMe() {
    const res = await fetch('/api/auth/me');
    return res.json();
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || '비밀번호 변경 실패');
    return data;
  },

  // Employees
  async getEmployees(search?: string, birthType?: string, year?: number): Promise<Employee[]> {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (birthType) params.append('birth_type', birthType);
    if (year) params.append('year', String(year));
    const res = await fetch(`/api/employees?${params.toString()}`);
    if (!res.ok) throw new Error('직원 목록을 불러오지 못했습니다.');
    return res.json();
  },

  async createEmployee(formData: FormData): Promise<Employee> {
    const res = await fetch('/api/employees', {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '직원 등록에 실패했습니다.');
    return data;
  },

  async updateEmployee(id: string, formData: FormData): Promise<Employee> {
    const res = await fetch(`/api/employees/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '직원 정보 수정에 실패했습니다.');
    return data;
  },

  async deleteEmployee(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/employees/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '직원 삭제에 실패했습니다.');
    return data;
  },

  async bulkDeleteEmployees(employee_ids: string[]): Promise<{ success: boolean; deleted_count: number; message: string }> {
    const res = await fetch('/api/employees/bulk-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employee_ids }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '직원 일괄 삭제에 실패했습니다.');
    return data;
  },

  // Birthdays
  async getBirthdays(year: number, month: number): Promise<{
    year: number;
    month: number;
    count: number;
    birthdays: BirthdayPerson[];
  }> {
    const res = await fetch(`/api/birthdays?year=${year}&month=${month}`);
    if (!res.ok) throw new Error('생일자 목록을 계산하지 못했습니다.');
    return res.json();
  },

  // Bulk Upload
  async bulkUpload(formData: FormData): Promise<BulkUploadResult> {
    const res = await fetch('/api/employees/bulk-upload', {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '일괄 업로드에 실패했습니다.');
    return data;
  },
};
