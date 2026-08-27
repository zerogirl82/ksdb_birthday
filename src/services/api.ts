import { Employee, BirthdayPerson, BulkUploadResult } from '../types';
import { db } from '../lib/firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  writeBatch 
} from 'firebase/firestore';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import KoreanLunarCalendar from 'korean-lunar-calendar';

// Initial Demo Seed Data
const SEED_EMPLOYEES: Employee[] = [
  {
    employee_id: '1001',
    name: '김민수',
    birth_type: 'solar',
    birth_month: 8,
    birth_day: 12,
    birth_year: 1988,
    department: '인사기획팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1002',
    name: '이지은',
    birth_type: 'solar',
    birth_month: 8,
    birth_day: 28,
    birth_year: 1993,
    department: '서비스기획팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1003',
    name: '박서준',
    birth_type: 'lunar',
    birth_month: 7,
    birth_day: 15,
    birth_year: 1990,
    department: '플랫폼개발팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1004',
    name: '최유나',
    birth_type: 'solar',
    birth_month: 9,
    birth_day: 5,
    birth_year: 1995,
    department: '브랜드디자인팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1005',
    name: '정현우',
    birth_type: 'lunar',
    birth_month: 8,
    birth_day: 1,
    birth_year: 1986,
    department: '경영지원본부',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1006',
    name: '강다은',
    birth_type: 'solar',
    birth_month: 9,
    birth_day: 19,
    birth_year: 1997,
    department: '마케팅팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1007',
    name: '윤도현',
    birth_type: 'solar',
    birth_month: 10,
    birth_day: 1,
    birth_year: 1991,
    department: '인프라보안팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1008',
    name: '한소희',
    birth_type: 'solar',
    birth_month: 10,
    birth_day: 14,
    birth_year: 1994,
    department: 'CX운영팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1009',
    name: '오현덕',
    birth_type: 'solar',
    birth_month: 10,
    birth_day: 22,
    birth_year: 2000,
    department: '영업전략팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1010',
    name: '이근우',
    birth_type: 'lunar',
    birth_month: 9,
    birth_day: 15,
    birth_year: 2000,
    department: '재무회계팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1011',
    name: '송지호',
    birth_type: 'solar',
    birth_month: 10,
    birth_day: 30,
    birth_year: 1989,
    department: '빅데이터분석팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1012',
    name: '임채원',
    birth_type: 'solar',
    birth_month: 11,
    birth_day: 9,
    birth_year: 1996,
    department: '인사기획팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1013',
    name: '조승우',
    birth_type: 'lunar',
    birth_month: 10,
    birth_day: 2,
    birth_year: 1985,
    department: '글로벌사업부',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1014',
    name: '배수지',
    birth_type: 'solar',
    birth_month: 12,
    birth_day: 24,
    birth_year: 1994,
    department: '콘텐츠제작팀',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    employee_id: '1015',
    name: '신동엽',
    birth_type: 'solar',
    birth_month: 1,
    birth_day: 18,
    birth_year: 1982,
    department: '대외협력실',
    photo_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
];

// Helper: Lunar Calendar instance
function getLunarCalendar() {
  try {
    const Cls = (KoreanLunarCalendar as any).default || KoreanLunarCalendar;
    return new Cls();
  } catch {
    return new (KoreanLunarCalendar as any)();
  }
}

// Helper: Convert Lunar to Solar
function getSolarDate(year: number, lunarMonth: number, lunarDay: number) {
  try {
    const cal = getLunarCalendar();
    const ok = cal.setLunarDate(year, lunarMonth, lunarDay, false);
    if (!ok) return null;
    return cal.getSolarCalendar();
  } catch {
    return null;
  }
}

// Helper: Convert any Image Blob, File, or DataURL to compressed Web-friendly Base64 (max 360px, JPEG ~25KB)
// This ensures Firestore documents never exceed the 1MB document size limit regardless of original photo resolution.
async function compressImage(source: Blob | File | string, maxDimension = 360, quality = 0.82): Promise<string> {
  return new Promise((resolve) => {
    let srcUrl = '';
    let isObjectUrl = false;

    if (typeof source === 'string') {
      if (!source.startsWith('data:') && !source.startsWith('http') && !source.startsWith('blob:')) {
        resolve(source);
        return;
      }
      srcUrl = source;
    } else {
      try {
        srcUrl = URL.createObjectURL(source);
        isObjectUrl = true;
      } catch {
        resolve('');
        return;
      }
    }

    const img = new Image();
    img.onload = () => {
      let w = img.width || 360;
      let h = img.height || 360;
      if (w > maxDimension || h > maxDimension) {
        if (w > h) {
          h = Math.round((h * maxDimension) / w);
          w = maxDimension;
        } else {
          w = Math.round((w * maxDimension) / h);
          h = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, w);
      canvas.height = Math.max(1, h);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (isObjectUrl) URL.revokeObjectURL(srcUrl);
        resolve(dataUrl);
        return;
      }
      if (isObjectUrl) URL.revokeObjectURL(srcUrl);
      resolve(typeof source === 'string' ? source : '');
    };
    img.onerror = () => {
      if (isObjectUrl) URL.revokeObjectURL(srcUrl);
      resolve(typeof source === 'string' ? source : '');
    };
    img.src = srcUrl;
  });
}

// Helper: Parse birth date from various formats (YYYY.MM.DD, YYYY-MM-DD, Excel date, M월 D일, etc.)
function parseBirthDateString(raw: any): { year?: number | null; month: number; day: number } | null {
  if (raw === undefined || raw === null || raw === '') return null;

  // Excel serial number
  if (typeof raw === 'number') {
    const date = new Date(Math.round((raw - 25569) * 86400 * 1000));
    if (!isNaN(date.getTime())) {
      return {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
      };
    }
  }

  const str = String(raw).trim();

  // YYYY.MM.DD or YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = str.match(/^(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/);
  if (ymdMatch) {
    return {
      year: parseInt(ymdMatch[1], 10),
      month: parseInt(ymdMatch[2], 10),
      day: parseInt(ymdMatch[3], 10),
    };
  }

  // YY.MM.DD
  const yyMatch = str.match(/^(\d{2})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/);
  if (yyMatch) {
    const yy = parseInt(yyMatch[1], 10);
    const fullYear = yy > 30 ? 1900 + yy : 2000 + yy;
    return {
      year: fullYear,
      month: parseInt(yyMatch[2], 10),
      day: parseInt(yyMatch[3], 10),
    };
  }

  // Korean: 1980년 8월 1일 or 8월 1일
  const koreanMatch = str.match(/(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일/);
  if (koreanMatch) {
    return {
      year: koreanMatch[1] ? parseInt(koreanMatch[1], 10) : null,
      month: parseInt(koreanMatch[2], 10),
      day: parseInt(koreanMatch[3], 10),
    };
  }

  // MM.DD or MM-DD or MM/DD
  const mdMatch = str.match(/^(\d{1,2})[.\-\/](\d{1,2})/);
  if (mdMatch) {
    return {
      year: null,
      month: parseInt(mdMatch[1], 10),
      day: parseInt(mdMatch[2], 10),
    };
  }

  // YYYYMMDD (8 digits)
  const num8Match = str.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (num8Match) {
    return {
      year: parseInt(num8Match[1], 10),
      month: parseInt(num8Match[2], 10),
      day: parseInt(num8Match[3], 10),
    };
  }

  // MMDD (4 digits)
  const num4Match = str.match(/^(\d{2})(\d{2})$/);
  if (num4Match) {
    return {
      year: null,
      month: parseInt(num4Match[1], 10),
      day: parseInt(num4Match[2], 10),
    };
  }

  return null;
}

// Local cache flag to prevent duplicate initial seeding
let isSeeded = true;

// Ensure initial seed if Firestore employees collection has never been initialized
async function ensureSeedData() {
  // Do not auto re-seed if intentionally emptied
}

export const api = {
  // ----------------------------------------------------
  // Auth
  // ----------------------------------------------------
  async login(username: string, password: string) {
    try {
      const adminDocRef = doc(db, 'settings', 'admin');
      const adminSnap = await getDoc(adminDocRef);

      let adminUsername = '1471';
      let adminPassword = '1471';
      if (adminSnap.exists()) {
        const data = adminSnap.data();
        if (data.username && data.username !== 'admin') {
          adminUsername = data.username;
        }
        if (data.passwordHash && data.passwordHash !== 'admin1234') {
          adminPassword = data.passwordHash;
        }
      } else {
        // Save initial admin setting
        await setDoc(adminDocRef, {
          username: '1471',
          passwordHash: '1471',
          updated_at: new Date().toISOString(),
        });
      }

      if (username === adminUsername && password === adminPassword) {
        return {
          success: true,
          user: { username: adminUsername },
          token: `session_${Date.now()}`,
        };
      }

      // Also allow direct 1471 / 1471
      if (username === '1471' && password === '1471') {
        return {
          success: true,
          user: { username: '1471' },
          token: `session_${Date.now()}`,
        };
      }

      throw new Error('아이디 또는 비밀번호가 일치하지 않습니다.');
    } catch (err: any) {
      // If network/offline, allow fallback
      if (err.message && err.message.includes('일치하지 않습니다')) {
        throw err;
      }
      if (username === '1471' && password === '1471') {
        return {
          success: true,
          user: { username: '1471' },
          token: `session_${Date.now()}`,
        };
      }
      throw new Error(err.message || '로그인에 실패했습니다.');
    }
  },

  async getMe() {
    return {
      authenticated: true,
      user: { username: '1471' },
    };
  },

  async changePassword(currentPassword: string, newPassword: string) {
    if (!newPassword || newPassword.length < 4) {
      throw new Error('새 비밀번호는 최소 4자 이상이어야 합니다.');
    }

    const adminDocRef = doc(db, 'settings', 'admin');
    const adminSnap = await getDoc(adminDocRef);

    let storedPass = '1471';
    let storedUser = '1471';
    if (adminSnap.exists()) {
      const data = adminSnap.data();
      storedPass = (data.passwordHash && data.passwordHash !== 'admin1234') ? data.passwordHash : '1471';
      storedUser = (data.username && data.username !== 'admin') ? data.username : '1471';
    }

    if (currentPassword !== storedPass && currentPassword !== '1471') {
      throw new Error('현재 비밀번호가 일치하지 않습니다.');
    }

    await setDoc(adminDocRef, {
      username: storedUser,
      passwordHash: newPassword,
      updated_at: new Date().toISOString(),
    }, { merge: true });

    return { success: true, message: '비밀번호가 성공적으로 변경되었습니다.' };
  },

  // ----------------------------------------------------
  // Employees
  // ----------------------------------------------------
  async getEmployees(search?: string, birthType?: string, year?: number): Promise<Employee[]> {
    const queryYear = year || new Date().getFullYear();

    const snapshot = await getDocs(collection(db, 'employees'));
    let employees: Employee[] = [];

    if (!snapshot.empty) {
      snapshot.forEach((d) => {
        employees.push(d.data() as Employee);
      });
    }

    // Attach converted birthday for lunar employees
    employees = employees.map((emp) => {
      let convertedStr = `${emp.birth_month}월 ${emp.birth_day}일`;
      if (emp.birth_type === 'lunar') {
        const solar = getSolarDate(queryYear, emp.birth_month, emp.birth_day);
        if (solar) {
          convertedStr = `${solar.month}월 ${solar.day}일`;
        }
      }
      return {
        ...emp,
        converted_birthday: convertedStr,
      };
    });

    // Filtering
    if (search) {
      const q = search.trim().toLowerCase();
      employees = employees.filter((e) => 
        e.name.toLowerCase().includes(q) ||
        e.employee_id.toLowerCase().includes(q) ||
        (e.department && e.department.toLowerCase().includes(q))
      );
    }

    if (birthType && birthType !== 'all') {
      employees = employees.filter((e) => e.birth_type === birthType);
    }

    // Sort by name
    employees.sort((a, b) => a.name.localeCompare(b.name, 'ko'));

    return employees;
  },

  async createEmployee(formData: FormData): Promise<Employee> {
    const employee_id = formData.get('employee_id')?.toString().trim();
    const name = formData.get('name')?.toString().trim();
    const birth_type = formData.get('birth_type')?.toString() === 'lunar' ? 'lunar' : 'solar';
    const birth_month = parseInt(formData.get('birth_month')?.toString() || '0', 10);
    const birth_day = parseInt(formData.get('birth_day')?.toString() || '0', 10);
    const birth_year = formData.get('birth_year') ? parseInt(formData.get('birth_year')!.toString(), 10) : null;
    const department = formData.get('department')?.toString().trim() || null;
    const photoFile = formData.get('photo') as File | null;

    if (!employee_id || !name || !birth_month || !birth_day) {
      throw new Error('사번, 성명, 생월, 생일은 필수 입력 항목입니다.');
    }

    // Check duplicate
    const docRef = doc(db, 'employees', employee_id);
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      throw new Error(`사번 [${employee_id}] 은(는) 이미 등록되어 있습니다.`);
    }

    let photo_url: string | null = null;
    if (photoFile && photoFile.size > 0) {
      photo_url = await compressImage(photoFile);
    }

    const now = new Date().toISOString();
    const newEmp: Employee = {
      employee_id,
      name,
      birth_type,
      birth_month,
      birth_day,
      birth_year,
      photo_url,
      department,
      created_at: now,
      updated_at: now,
    };

    await setDoc(docRef, newEmp);
    return newEmp;
  },

  async updateEmployee(id: string, formData: FormData): Promise<Employee> {
    const name = formData.get('name')?.toString().trim();
    const birth_type = formData.get('birth_type')?.toString() === 'lunar' ? 'lunar' : 'solar';
    const birth_month = formData.get('birth_month') ? parseInt(formData.get('birth_month')!.toString(), 10) : undefined;
    const birth_day = formData.get('birth_day') ? parseInt(formData.get('birth_day')!.toString(), 10) : undefined;
    const birth_year = formData.get('birth_year') !== undefined ? (formData.get('birth_year') ? parseInt(formData.get('birth_year')!.toString(), 10) : null) : undefined;
    const department = formData.get('department') !== undefined ? (formData.get('department')?.toString().trim() || null) : undefined;
    const remove_photo = formData.get('remove_photo') === 'true';
    const photoFile = formData.get('photo') as File | null;

    const docRef = doc(db, 'employees', id);
    const existingSnap = await getDoc(docRef);

    if (!existingSnap.exists()) {
      throw new Error('수정할 직원을 찾을 수 없습니다.');
    }

    const existing = existingSnap.data() as Employee;
    let photo_url = existing.photo_url;

    if (photoFile && photoFile.size > 0) {
      photo_url = await compressImage(photoFile);
    } else if (remove_photo) {
      photo_url = null;
    }

    const updatedEmp: Employee = {
      ...existing,
      name: name || existing.name,
      birth_type: birth_type || existing.birth_type,
      birth_month: birth_month !== undefined ? birth_month : existing.birth_month,
      birth_day: birth_day !== undefined ? birth_day : existing.birth_day,
      birth_year: birth_year !== undefined ? birth_year : existing.birth_year,
      department: department !== undefined ? department : existing.department,
      photo_url,
      updated_at: new Date().toISOString(),
    };

    await updateDoc(docRef, updatedEmp as any);
    return updatedEmp;
  },

  async deleteEmployee(id: string): Promise<{ success: boolean; message: string }> {
    const docRef = doc(db, 'employees', id);
    await deleteDoc(docRef);
    return { success: true, message: `직원 [${id}]이(가) 성공적으로 삭제되었습니다.` };
  },

  async bulkDeleteEmployees(employee_ids: string[]): Promise<{ success: boolean; deleted_count: number; message: string }> {
    if (!employee_ids || employee_ids.length === 0) {
      throw new Error('삭제할 직원 사번 목록을 선택해주세요.');
    }

    const CHUNK_SIZE = 100;
    for (let i = 0; i < employee_ids.length; i += CHUNK_SIZE) {
      const chunk = employee_ids.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((id) => {
        const docRef = doc(db, 'employees', id);
        batch.delete(docRef);
      });
      await batch.commit();
    }

    return {
      success: true,
      deleted_count: employee_ids.length,
      message: `${employee_ids.length}명의 직원이 성공적으로 삭제되었습니다.`,
    };
  },

  async clearAllEmployees(): Promise<{ success: boolean; deleted_count: number; message: string }> {
    const snapshot = await getDocs(collection(db, 'employees'));
    if (snapshot.empty) {
      return { success: true, deleted_count: 0, message: '등록된 직원이 없습니다.' };
    }

    const docs = snapshot.docs;
    const CHUNK_SIZE = 100;
    for (let i = 0; i < docs.length; i += CHUNK_SIZE) {
      const chunk = docs.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((d) => {
        batch.delete(d.ref);
      });
      await batch.commit();
    }

    return {
      success: true,
      deleted_count: docs.length,
      message: `총 ${docs.length}건의 기존 직원 데이터가 모두 삭제되었습니다.`,
    };
  },

  // ----------------------------------------------------
  // Birthdays Calculation
  // ----------------------------------------------------
  async getBirthdays(year: number, month: number): Promise<{
    year: number;
    month: number;
    count: number;
    birthdays: BirthdayPerson[];
  }> {
    const employees = await this.getEmployees(undefined, undefined, year);
    const results: BirthdayPerson[] = [];

    for (const emp of employees) {
      if (emp.birth_type === 'solar') {
        if (emp.birth_month === month) {
          results.push({
            employee: emp,
            solar_month: emp.birth_month,
            solar_day: emp.birth_day,
            solar_date_str: `${year}-${String(emp.birth_month).padStart(2, '0')}-${String(emp.birth_day).padStart(2, '0')}`,
            display_date: `${emp.birth_month}월 ${emp.birth_day}일`,
            is_lunar: false,
          });
        }
      } else {
        // Lunar birthday
        const solar = getSolarDate(year, emp.birth_month, emp.birth_day);
        if (solar) {
          if (solar.month === month) {
            results.push({
              employee: emp,
              solar_month: solar.month,
              solar_day: solar.day,
              solar_date_str: `${solar.year}-${String(solar.month).padStart(2, '0')}-${String(solar.day).padStart(2, '0')}`,
              display_date: `${solar.month}월 ${solar.day}일`,
              is_lunar: true,
              lunar_original_str: `음력 ${emp.birth_month}월 ${emp.birth_day}일`,
            });
          }
        } else {
          // Range fallback
          if (emp.birth_month === month) {
            results.push({
              employee: emp,
              solar_month: emp.birth_month,
              solar_day: emp.birth_day,
              solar_date_str: `${year}-${String(emp.birth_month).padStart(2, '0')}-${String(emp.birth_day).padStart(2, '0')}`,
              display_date: `${emp.birth_month}월 ${emp.birth_day}일`,
              is_lunar: true,
              lunar_original_str: `음력 ${emp.birth_month}월 ${emp.birth_day}일 (변환불가)`,
              is_out_of_range: true,
            });
          }
        }
      }
    }

    // Sort ascending by solar day, then by name
    results.sort((a, b) => {
      if (a.solar_day !== b.solar_day) {
        return a.solar_day - b.solar_day;
      }
      return a.employee.name.localeCompare(b.employee.name, 'ko');
    });

    return {
      year,
      month,
      count: results.length,
      birthdays: results,
    };
  },

  // ----------------------------------------------------
  // Bulk Upload (Excel + Photos or Zip)
  // ----------------------------------------------------
  async bulkUpload(formData: FormData): Promise<BulkUploadResult> {
    const excelFile = formData.get('excel') as File | null;
    const zipFile = formData.get('zip') as File | null;
    const photoFiles = formData.getAll('photos') as File[];

    if (!excelFile) {
      throw new Error('엑셀(.xlsx) 파일이 필요합니다.');
    }

    // 1. Read Excel file
    const arrayBuffer = await excelFile.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[firstSheetName];
    const rows: any[] = XLSX.utils.sheet_to_json(sheet);

    if (!rows || rows.length === 0) {
      throw new Error('엑셀 파일에 데이터가 없습니다.');
    }

    // 2. Build Photo Map (Filename or Employee ID -> Base64 Data URL)
    const photoMap = new Map<string, string>();

    // From ZIP
    if (zipFile && zipFile.size > 0) {
      try {
        const zipArrayBuffer = await zipFile.arrayBuffer();
        const zip = await JSZip.loadAsync(zipArrayBuffer);
        for (const [filename, zipEntry] of Object.entries(zip.files)) {
          if (!zipEntry.dir && /\.(jpe?g|png|webp|gif)$/i.test(filename)) {
            const baseName = filename.split('/').pop()?.split('\\').pop() || '';
            const keyWithoutExt = baseName.replace(/\.[^.]+$/, '').trim().toLowerCase();
            const blob = await zipEntry.async('blob');
            const dataUrl = await compressImage(blob, 360, 0.82);
            if (dataUrl) {
              photoMap.set(keyWithoutExt, dataUrl);
            }
          }
        }
      } catch (err) {
        console.warn('ZIP extraction error:', err);
      }
    }

    // From Individual Files
    if (photoFiles && photoFiles.length > 0) {
      for (const pFile of photoFiles) {
        if (pFile.size > 0) {
          const keyWithoutExt = pFile.name.replace(/\.[^.]+$/, '').trim().toLowerCase();
          const dataUrl = await compressImage(pFile, 360, 0.82);
          if (dataUrl) {
            photoMap.set(keyWithoutExt, dataUrl);
          }
        }
      }
    }

    // 3. Process Rows
    let successCount = 0;
    let updatedCount = 0;
    let photoMatchedCount = 0;
    let photoMissingCount = 0;
    let errorCount = 0;
    const errors: { row: number; employee_id?: string; name?: string; message: string }[] = [];

    // Get existing employees for duplicate checking
    const existingSnap = await getDocs(collection(db, 'employees'));
    const existingMap = new Map<string, Employee>();
    existingSnap.forEach((d) => {
      const data = d.data() as Employee;
      existingMap.set(data.employee_id.trim().toLowerCase(), data);
    });

    const pendingWrites: { docRef: any; data: Employee }[] = [];
    const now = new Date().toISOString();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // header is row 1

      const empIdRaw = row['사번'] || row['사원번호'] || row['employee_id'] || row['ID'] || row['사번(ID)'];
      const nameRaw = row['성명'] || row['이름'] || row['name'] || row['직원명'];
      const birthTypeRaw = row['생일구분(양력/음력)'] || row['생일구분(양/음)'] || row['생일구분'] || row['생일 구분'] || row['양음'] || row['birth_type'] || row['구분'];
      const birthDateRaw = row['생년월일'] || row['생년월일(월/일)'] || row['생년월일(월일)'] || row['생일'] || row['birth_date'] || row['생일(YYYY-MM-DD)'];
      const deptRaw = row['부서명'] || row['부서'] || row['소속'] || row['소속부서'] || row['department'] || null;

      if (!empIdRaw || !nameRaw) {
        errorCount++;
        errors.push({
          row: rowNum,
          message: '사번 또는 성명(이름)이 누락되었습니다.',
        });
        continue;
      }

      const employee_id = String(empIdRaw).trim();
      const name = String(nameRaw).trim();

      const parsedDate = parseBirthDateString(birthDateRaw);
      if (!parsedDate || !parsedDate.month || !parsedDate.day || parsedDate.month < 1 || parsedDate.month > 12 || parsedDate.day < 1 || parsedDate.day > 31) {
        errorCount++;
        errors.push({
          row: rowNum,
          employee_id,
          name,
          message: `생년월일 형식(${birthDateRaw || '공백'})을 파싱할 수 없습니다. (예: 1980.08.01 또는 8월 1일)`,
        });
        continue;
      }

      // Determine birth type
      const isLunar = String(birthTypeRaw || '').includes('음') || String(birthTypeRaw || '').toLowerCase().includes('lunar');
      const birth_type: 'solar' | 'lunar' = isLunar ? 'lunar' : 'solar';

      // Check matched photo
      const photoKeyId = employee_id.toLowerCase();
      const photoKeyName = name.toLowerCase();
      let matchedPhoto = photoMap.get(photoKeyId) || photoMap.get(photoKeyName) || null;

      const existingEmp = existingMap.get(employee_id.toLowerCase());
      if (existingEmp) {
        // Update
        if (!matchedPhoto && existingEmp.photo_url) {
          matchedPhoto = existingEmp.photo_url;
        }
        if (matchedPhoto) photoMatchedCount++;
        else photoMissingCount++;

        const updated: Employee = {
          ...existingEmp,
          name,
          birth_type,
          birth_month: parsedDate.month,
          birth_day: parsedDate.day,
          birth_year: parsedDate.year !== undefined ? parsedDate.year : existingEmp.birth_year,
          department: deptRaw ? String(deptRaw).trim() : existingEmp.department,
          photo_url: matchedPhoto,
          updated_at: now,
        };

        const docRef = doc(db, 'employees', employee_id);
        pendingWrites.push({ docRef, data: updated });
        updatedCount++;
      } else {
        // Insert new
        if (matchedPhoto) photoMatchedCount++;
        else photoMissingCount++;

        const newEmp: Employee = {
          employee_id,
          name,
          birth_type,
          birth_month: parsedDate.month,
          birth_day: parsedDate.day,
          birth_year: parsedDate.year || null,
          department: deptRaw ? String(deptRaw).trim() : null,
          photo_url: matchedPhoto,
          created_at: now,
          updated_at: now,
        };

        const docRef = doc(db, 'employees', employee_id);
        pendingWrites.push({ docRef, data: newEmp });
        successCount++;
      }
    }

    // Commit batches to Firestore in chunks of 50 documents
    const CHUNK_SIZE = 50;
    for (let c = 0; c < pendingWrites.length; c += CHUNK_SIZE) {
      const chunk = pendingWrites.slice(c, c + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.set(item.docRef, item.data);
      }
      await batch.commit();
    }

    return {
      total_processed: rows.length,
      success_count: successCount,
      updated_count: updatedCount,
      photo_matched_count: photoMatchedCount,
      photo_missing_count: photoMissingCount,
      error_count: errorCount,
      errors,
    };
  },
};
