import express, { Express } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import KoreanLunarCalendar from 'korean-lunar-calendar';

import { readValue, writeValue } from './store.js';
import { uploadPhoto, deletePhoto } from './blob.js';

// Types
interface StoredEmployee {
  employee_id: string;
  name: string;
  birth_type: 'solar' | 'lunar';
  birth_month: number;
  birth_day: number;
  birth_year?: number | null;
  photo_url?: string | null;
  department?: string | null;
  created_at: string;
  updated_at: string;
}

interface AdminState {
  username: string;
  passwordHash: string; // Plain/simple hash for standalone HR app
  updated_at: string;
}

function defaultAdmin(): AdminState {
  return {
    username: 'admin',
    passwordHash: 'admin1234',
    updated_at: new Date().toISOString(),
  };
}

async function getAdminState(): Promise<AdminState> {
  return readValue<AdminState>('admin', defaultAdmin());
}

// Initial Seed Employees
const SEED_EMPLOYEES: StoredEmployee[] = [
  { employee_id: '1001', name: '김민수', birth_type: 'solar', birth_month: 8, birth_day: 12, birth_year: 1988, department: '인사기획팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1002', name: '이지은', birth_type: 'solar', birth_month: 8, birth_day: 28, birth_year: 1993, department: '서비스기획팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1003', name: '박서준', birth_type: 'lunar', birth_month: 7, birth_day: 15, birth_year: 1990, department: '플랫폼개발팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1004', name: '최유나', birth_type: 'solar', birth_month: 9, birth_day: 5, birth_year: 1995, department: '브랜드디자인팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1005', name: '정현우', birth_type: 'lunar', birth_month: 8, birth_day: 1, birth_year: 1986, department: '경영지원본부', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1006', name: '강다은', birth_type: 'solar', birth_month: 9, birth_day: 19, birth_year: 1997, department: '마케팅팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1007', name: '윤도현', birth_type: 'solar', birth_month: 10, birth_day: 1, birth_year: 1991, department: '인프라보안팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1008', name: '한소희', birth_type: 'solar', birth_month: 10, birth_day: 14, birth_year: 1994, department: 'CX운영팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1009', name: '오현덕', birth_type: 'solar', birth_month: 10, birth_day: 22, birth_year: 2000, department: '영업전략팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1010', name: '이근우', birth_type: 'lunar', birth_month: 9, birth_day: 15, birth_year: 2000, department: '재무회계팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1011', name: '송지호', birth_type: 'solar', birth_month: 10, birth_day: 30, birth_year: 1989, department: '빅데이터분석팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1012', name: '임채원', birth_type: 'solar', birth_month: 11, birth_day: 9, birth_year: 1996, department: '인사기획팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1013', name: '조승우', birth_type: 'lunar', birth_month: 10, birth_day: 2, birth_year: 1985, department: '글로벌사업부', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1014', name: '배수지', birth_type: 'solar', birth_month: 12, birth_day: 24, birth_year: 1994, department: '콘텐츠제작팀', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { employee_id: '1015', name: '신동엽', birth_type: 'solar', birth_month: 1, birth_day: 18, birth_year: 1982, department: '대외협력실', photo_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

async function loadEmployees(): Promise<StoredEmployee[]> {
  return readValue<StoredEmployee[]>('employees', SEED_EMPLOYEES);
}

async function saveEmployees(employees: StoredEmployee[]): Promise<void> {
  await writeValue('employees', employees);
}

function sanitizeFilename(input: string): string {
  return input.replace(/[^a-zA-Z0-9_-]/g, '_');
}

// Photos now go straight to memory, then up to Vercel Blob — never to local disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const ext = `.${file.originalname.split('.').pop()?.toLowerCase() || ''}`;
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('JPG 또는 PNG 형식의 이미지만 업로드 가능합니다. (최대 5MB)'));
    }
  },
});

// Memory storage for bulk upload files
const bulkUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB for combined bulk files
});

// Lunar conversion helper
function getSolarDate(year: number, lunarMonth: number, lunarDay: number) {
  try {
    const calendar = new KoreanLunarCalendar();
    const ok = calendar.setLunarDate(year, lunarMonth, lunarDay, false);
    if (!ok) return null;
    return calendar.getSolarCalendar();
  } catch {
    return null;
  }
}

/** Builds the Express app with every API route. Shared by local dev (server.ts) and the Vercel function (api/index.ts). */
export function createApp(): Express {
  const app = express();

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // ----------------------------------------------------
  // Auth Routes
  // ----------------------------------------------------
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      const admin = await getAdminState();

      if (username === admin.username && password === admin.passwordHash) {
        res.json({
          success: true,
          user: { username: admin.username },
          token: `session_${Date.now()}`,
        });
      } else {
        res.status(401).json({
          success: false,
          message: '아이디 또는 비밀번호가 일치하지 않습니다.',
        });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || '로그인 처리 중 오류가 발생했습니다.' });
    }
  });

  app.get('/api/auth/me', async (_req, res) => {
    try {
      const admin = await getAdminState();
      res.json({ authenticated: true, user: { username: admin.username } });
    } catch (err: any) {
      res.status(500).json({ error: err.message || '조회 중 오류가 발생했습니다.' });
    }
  });

  app.post('/api/auth/change-password', async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const admin = await getAdminState();

      if (currentPassword !== admin.passwordHash) {
        return res.status(400).json({ success: false, message: '현재 비밀번호가 일치하지 않습니다.' });
      }
      if (!newPassword || newPassword.length < 4) {
        return res.status(400).json({ success: false, message: '새 비밀번호는 최소 4자 이상이어야 합니다.' });
      }

      admin.passwordHash = newPassword;
      admin.updated_at = new Date().toISOString();
      await writeValue('admin', admin);

      res.json({ success: true, message: '비밀번호가 성공적으로 변경되었습니다.' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || '비밀번호 변경 중 오류가 발생했습니다.' });
    }
  });

  // ----------------------------------------------------
  // Employees API
  // ----------------------------------------------------
  app.get('/api/employees', async (req, res) => {
    try {
      const employees = await loadEmployees();
      const search = ((req.query.search as string) || '').trim().toLowerCase();
      const birthType = req.query.birth_type as string;
      const year = parseInt(req.query.year as string, 10) || new Date().getFullYear();

      let filtered = employees;
      if (search) {
        filtered = filtered.filter(
          (e) =>
            e.employee_id.toLowerCase().includes(search) ||
            e.name.toLowerCase().includes(search) ||
            (e.department && e.department.toLowerCase().includes(search))
        );
      }
      if (birthType === 'solar' || birthType === 'lunar') {
        filtered = filtered.filter((e) => e.birth_type === birthType);
      }

      const enriched = filtered.map((emp) => {
        let convertedBirthday = `${emp.birth_month}월 ${emp.birth_day}일`;
        if (emp.birth_type === 'lunar') {
          const solar = getSolarDate(year, emp.birth_month, emp.birth_day);
          if (solar) {
            convertedBirthday = `${solar.month}월 ${solar.day}일`;
          }
        }
        return { ...emp, converted_birthday: convertedBirthday };
      });

      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ error: err.message || '직원 목록을 불러오지 못했습니다.' });
    }
  });

  // Bulk delete employees
  app.post('/api/employees/bulk-delete', async (req, res) => {
    try {
      const { employee_ids } = req.body;
      if (!Array.isArray(employee_ids) || employee_ids.length === 0) {
        return res.status(400).json({ error: '삭제할 직원 사번 목록을 선택해주세요.' });
      }

      const employees = await loadEmployees();
      const idsSet = new Set(employee_ids.map((id: string) => String(id).trim().toLowerCase()));

      for (const emp of employees) {
        if (idsSet.has(emp.employee_id.toLowerCase())) {
          await deletePhoto(emp.photo_url);
        }
      }

      const remaining = employees.filter((e) => !idsSet.has(e.employee_id.toLowerCase()));
      const deletedCount = employees.length - remaining.length;
      await saveEmployees(remaining);

      res.json({
        success: true,
        message: `${deletedCount}명의 직원이 성공적으로 삭제되었습니다.`,
        deleted_count: deletedCount,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || '일괄 삭제 중 오류가 발생했습니다.' });
    }
  });

  app.get('/api/employees/:id', async (req, res) => {
    try {
      const employees = await loadEmployees();
      const emp = employees.find((e) => e.employee_id === req.params.id);
      if (!emp) {
        return res.status(404).json({ error: '직원을 찾을 수 없습니다.' });
      }
      res.json(emp);
    } catch (err: any) {
      res.status(500).json({ error: err.message || '조회 중 오류가 발생했습니다.' });
    }
  });

  // Create single employee
  app.post('/api/employees', upload.single('photo'), async (req, res) => {
    try {
      const { employee_id, name, birth_type, birth_month, birth_day, birth_year, department } = req.body;

      if (!employee_id || !name || !birth_type || !birth_month || !birth_day) {
        return res.status(400).json({ error: '사번, 성명, 생일 구분, 생월, 생일은 필수 입력 항목입니다.' });
      }

      const employees = await loadEmployees();
      if (employees.some((e) => e.employee_id.toLowerCase() === employee_id.trim().toLowerCase())) {
        return res.status(400).json({ error: `사번 [${employee_id}] 은(는) 이미 등록되어 있습니다.` });
      }

      let photoUrl: string | null = null;
      if (req.file) {
        const ext = `.${req.file.originalname.split('.').pop()?.toLowerCase() || 'jpg'}`;
        photoUrl = await uploadPhoto(`${sanitizeFilename(employee_id)}${ext}`, req.file.buffer, req.file.mimetype);
      }

      const now = new Date().toISOString();
      const newEmp: StoredEmployee = {
        employee_id: employee_id.trim(),
        name: name.trim(),
        birth_type: birth_type === 'lunar' ? 'lunar' : 'solar',
        birth_month: parseInt(birth_month, 10),
        birth_day: parseInt(birth_day, 10),
        birth_year: birth_year ? parseInt(birth_year, 10) : null,
        photo_url: photoUrl,
        department: department ? department.trim() : null,
        created_at: now,
        updated_at: now,
      };

      employees.push(newEmp);
      await saveEmployees(employees);

      res.status(201).json(newEmp);
    } catch (err: any) {
      res.status(500).json({ error: err.message || '직원 등록 중 오류가 발생했습니다.' });
    }
  });

  // Update employee
  app.put('/api/employees/:id', upload.single('photo'), async (req, res) => {
    try {
      const id = req.params.id;
      const { name, birth_type, birth_month, birth_day, birth_year, department, remove_photo } = req.body;
      const employees = await loadEmployees();
      const index = employees.findIndex((e) => e.employee_id === id);

      if (index === -1) {
        return res.status(404).json({ error: '수정할 직원을 찾을 수 없습니다.' });
      }

      const existing = employees[index];
      let photoUrl = existing.photo_url;

      if (req.file) {
        await deletePhoto(existing.photo_url);
        const ext = `.${req.file.originalname.split('.').pop()?.toLowerCase() || 'jpg'}`;
        photoUrl = await uploadPhoto(`${sanitizeFilename(id)}_${Date.now()}${ext}`, req.file.buffer, req.file.mimetype);
      } else if (remove_photo === 'true' || remove_photo === true) {
        await deletePhoto(existing.photo_url);
        photoUrl = null;
      }

      const updatedEmp: StoredEmployee = {
        ...existing,
        name: name ? name.trim() : existing.name,
        birth_type: birth_type ? (birth_type === 'lunar' ? 'lunar' : 'solar') : existing.birth_type,
        birth_month: birth_month ? parseInt(birth_month, 10) : existing.birth_month,
        birth_day: birth_day ? parseInt(birth_day, 10) : existing.birth_day,
        birth_year: birth_year !== undefined ? (birth_year ? parseInt(birth_year, 10) : null) : existing.birth_year,
        department: department !== undefined ? (department ? department.trim() : null) : existing.department,
        photo_url: photoUrl,
        updated_at: new Date().toISOString(),
      };

      employees[index] = updatedEmp;
      await saveEmployees(employees);

      res.json(updatedEmp);
    } catch (err: any) {
      res.status(500).json({ error: err.message || '직원 정보 수정 중 오류가 발생했습니다.' });
    }
  });

  // Delete employee
  app.delete('/api/employees/:id', async (req, res) => {
    try {
      const id = req.params.id;
      const employees = await loadEmployees();
      const emp = employees.find((e) => e.employee_id === id);

      if (!emp) {
        return res.status(404).json({ error: '삭제할 직원을 찾을 수 없습니다.' });
      }

      await deletePhoto(emp.photo_url);

      const filtered = employees.filter((e) => e.employee_id !== id);
      await saveEmployees(filtered);

      res.json({ success: true, message: `직원 [${emp.name}(${id})]이(가) 삭제되었습니다.` });
    } catch (err: any) {
      res.status(500).json({ error: err.message || '삭제 중 오류가 발생했습니다.' });
    }
  });

  // ----------------------------------------------------
  // Birthday Calculation API
  // ----------------------------------------------------
  app.get('/api/birthdays', async (req, res) => {
    try {
      const year = parseInt(req.query.year as string, 10) || new Date().getFullYear();
      const month = parseInt(req.query.month as string, 10) || new Date().getMonth() + 1;

      const employees = await loadEmployees();
      const results: any[] = [];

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
          } else if (emp.birth_month === month) {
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

      results.sort((a, b) => {
        if (a.solar_day !== b.solar_day) return a.solar_day - b.solar_day;
        return a.employee.name.localeCompare(b.employee.name, 'ko');
      });

      res.json({ year, month, count: results.length, birthdays: results });
    } catch (err: any) {
      res.status(500).json({ error: err.message || '생일자 목록을 계산하지 못했습니다.' });
    }
  });

  // ----------------------------------------------------
  // Excel Template Download
  // ----------------------------------------------------
  app.get('/api/employees/template/download', (_req, res) => {
    const wb = XLSX.utils.book_new();
    const sampleData = [
      { 사번: '1111', 이름: '오현덕', '생일구분(양/음)': '양', 생년월일: '2000-10-01', 부서: '영업전략팀' },
      { 사번: '1112', 이름: '이근우', '생일구분(양/음)': '음', 생년월일: '2000-09-15', 부서: '재무회계팀' },
      { 사번: '1113', 이름: '김서연', '생일구분(양/음)': '양', 생년월일: '1995-10-15', 부서: '인사기획팀' },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    ws['!cols'] = [{ wch: 12 }, { wch: 14 }, { wch: 18 }, { wch: 16 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, ws, '직원명단_샘플');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="employee_birthday_template.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  });

  // ----------------------------------------------------
  // Bulk Upload (Excel + Photos or Zip)
  // ----------------------------------------------------
  app.post(
    '/api/employees/bulk-upload',
    bulkUpload.fields([
      { name: 'excel', maxCount: 1 },
      { name: 'zip', maxCount: 1 },
      { name: 'photos', maxCount: 200 },
    ]),
    async (req, res) => {
      try {
        const mode = (req.body.mode as string) || 'update'; // 'new' | 'update'
        const files = req.files as { [fieldname: string]: Express.Multer.File[] };

        if (!files || !files.excel || files.excel.length === 0) {
          return res.status(400).json({ error: '엑셀(.xlsx) 파일이 필요합니다.' });
        }

        const excelBuffer = files.excel[0].buffer;
        const workbook = XLSX.read(excelBuffer, { type: 'buffer' });
        const firstSheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheetName];
        const rows: any[] = XLSX.utils.sheet_to_json(sheet);

        if (!rows || rows.length === 0) {
          return res.status(400).json({ error: '엑셀 파일에 데이터가 없습니다.' });
        }

        // Map uploaded photos by employee_id without extension
        const photoMap = new Map<string, { buffer: Buffer; ext: string }>();

        if (files.photos && files.photos.length > 0) {
          for (const pFile of files.photos) {
            const ext = `.${pFile.originalname.split('.').pop()?.toLowerCase() || ''}`;
            const idWithoutExt = pFile.originalname.slice(0, -(ext.length)).trim();
            photoMap.set(idWithoutExt.toLowerCase(), { buffer: pFile.buffer, ext });
          }
        }

        if (files.zip && files.zip.length > 0) {
          const zipBuffer = files.zip[0].buffer;
          const zip = await JSZip.loadAsync(zipBuffer);
          for (const [filename, fileObj] of Object.entries(zip.files)) {
            if (fileObj.dir) continue;
            const ext = `.${filename.split('.').pop()?.toLowerCase() || ''}`;
            if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
              const baseName = filename.slice(0, -(ext.length)).trim();
              const buf = await fileObj.async('nodebuffer');
              photoMap.set(baseName.toLowerCase(), { buffer: buf, ext });
            }
          }
        }

        const currentEmployees = await loadEmployees();
        const empMap = new Map<string, StoredEmployee>();
        currentEmployees.forEach((e) => empMap.set(e.employee_id.toLowerCase(), e));

        let successCount = 0;
        let updatedCount = 0;
        let photoMatchedCount = 0;
        let photoMissingCount = 0;
        let errorCount = 0;
        const errors: { row: number; employee_id?: string; name?: string; message: string }[] = [];

        const now = new Date().toISOString();

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          const rowNum = i + 2;

          const empIdRaw = row['사번'] || row['사원번호'] || row['employee_id'] || row['ID'] || row['사번(ID)'];
          const nameRaw = row['성명'] || row['이름'] || row['name'] || row['직원명'];
          const birthTypeRaw = row['생일구분(양력/음력)'] || row['생일구분(양/음)'] || row['생일구분'] || row['생일 구분'] || row['양음'] || row['birth_type'] || row['구분'];
          const birthDateRaw = row['생년월일'] || row['생년월일(월/일)'] || row['생년월일(월일)'] || row['생일'] || row['birth_date'] || row['생일(YYYY-MM-DD)'];
          const deptRaw = row['부서명'] || row['부서'] || row['소속'] || row['소속부서'] || row['department'] || null;

          if (!empIdRaw || !nameRaw) {
            errorCount++;
            errors.push({ row: rowNum, message: '사번 또는 이름이 누락되었습니다.' });
            continue;
          }

          const employee_id = String(empIdRaw).trim();
          const name = String(nameRaw).trim();
          const empKey = employee_id.toLowerCase();

          let birth_type: 'solar' | 'lunar' = 'solar';
          if (birthTypeRaw) {
            const btStr = String(birthTypeRaw).trim().toLowerCase();
            if (btStr.includes('음') || btStr === 'lunar' || btStr === 'l') {
              birth_type = 'lunar';
            }
          }

          let birth_month = 1;
          let birth_day = 1;
          let birth_year: number | null = null;

          if (birthDateRaw) {
            if (typeof birthDateRaw === 'number') {
              const parsedDate = new Date(Math.round((birthDateRaw - 25569) * 86400 * 1000));
              if (!isNaN(parsedDate.getTime())) {
                birth_year = parsedDate.getFullYear();
                birth_month = parsedDate.getMonth() + 1;
                birth_day = parsedDate.getDate();
              }
            } else {
              const str = String(birthDateRaw).trim();
              const match = str.match(/(\d{4})?[.\-/년\s]*(\d{1,2})[.\-/월\s]+(\d{1,2})/);
              if (match) {
                if (match[1]) birth_year = parseInt(match[1], 10);
                birth_month = parseInt(match[2], 10);
                birth_day = parseInt(match[3], 10);
              }
            }
          }

          if (isNaN(birth_month) || birth_month < 1 || birth_month > 12 || isNaN(birth_day) || birth_day < 1 || birth_day > 31) {
            errorCount++;
            errors.push({
              row: rowNum,
              employee_id,
              name,
              message: `생년월일 형식(${birthDateRaw})이 올바르지 않습니다. (예: 2000-10-01 또는 10-01)`,
            });
            continue;
          }

          const existing = empMap.get(empKey);
          if (existing && mode === 'new') {
            errorCount++;
            errors.push({
              row: rowNum,
              employee_id,
              name,
              message: `사번 [${employee_id}]이(가) 이미 존재합니다. (기존 데이터 갱신 모드를 선택하세요)`,
            });
            continue;
          }

          let photoUrl = existing ? existing.photo_url : null;
          const matchedPhoto = photoMap.get(empKey);

          if (matchedPhoto) {
            if (existing?.photo_url) {
              await deletePhoto(existing.photo_url);
            }
            photoUrl = await uploadPhoto(`${sanitizeFilename(employee_id)}${matchedPhoto.ext}`, matchedPhoto.buffer);
            photoMatchedCount++;
          } else {
            photoMissingCount++;
          }

          const employeeRecord: StoredEmployee = {
            employee_id,
            name,
            birth_type,
            birth_month,
            birth_day,
            birth_year,
            photo_url: photoUrl,
            department: deptRaw ? String(deptRaw).trim() : existing ? existing.department : null,
            created_at: existing ? existing.created_at : now,
            updated_at: now,
          };

          empMap.set(empKey, employeeRecord);

          if (existing) {
            updatedCount++;
          } else {
            successCount++;
          }
        }

        const finalEmployees = Array.from(empMap.values());
        await saveEmployees(finalEmployees);

        res.json({
          total_processed: rows.length,
          success_count: successCount,
          updated_count: updatedCount,
          photo_matched_count: photoMatchedCount,
          photo_missing_count: photoMissingCount,
          error_count: errorCount,
          errors,
        });
      } catch (err: any) {
        console.error('Bulk upload error:', err);
        res.status(500).json({ error: err.message || '일괄 업로드 처리 중 오류가 발생했습니다.' });
      }
    }
  );

  return app;
}
