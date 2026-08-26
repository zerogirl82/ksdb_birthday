import * as XLSX from 'xlsx';

/**
 * Downloads the employee bulk upload Excel template directly in the browser
 * without opening new blank tabs or relying on window.open.
 */
export function downloadEmployeeTemplate() {
  const wb = XLSX.utils.book_new();

  const sampleData = [
    {
      '사번': '1001',
      '성명': '홍길동',
      '부서명': '생산1팀',
      '생일구분(양력/음력)': '양력',
      '생년월일': '1990-05-15',
      '비고': '양력 생일자 예시',
    },
    {
      '사번': '1002',
      '성명': '김철수',
      '부서명': '품질관리팀',
      '생일구분(양력/음력)': '음력',
      '생년월일': '1988-08-20',
      '비고': '음력 생일자 예시 (매년 자동 양력 환산)',
    },
    {
      '사번': '1003',
      '성명': '이영희',
      '부서명': '영업관리팀',
      '생일구분(양력/음력)': '양력',
      '생년월일': '10월 05일',
      '비고': '출생연도 생략 시 월/일만 입력 가능',
    },
    {
      '사번': '1004',
      '성명': '박민수',
      '부서명': '경영지원팀',
      '생일구분(양력/음력)': '음력',
      '생년월일': '1995.12.01',
      '비고': '사진 등록 시 사번과 동일한 파일명(예: 1004.jpg)으로 압축',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);

  // Set column widths for clean readability
  ws['!cols'] = [
    { wch: 12 }, // 사번
    { wch: 14 }, // 성명
    { wch: 16 }, // 부서명
    { wch: 22 }, // 생일구분(양력/음력)
    { wch: 18 }, // 생년월일
    { wch: 38 }, // 비고
  ];

  XLSX.utils.book_append_sheet(wb, ws, '직원명단_업로드양식');

  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const filename = '직원_생일자_업로드_양식.xlsx';
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();

  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
  }, 1500);
}
