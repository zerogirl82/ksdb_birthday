import jsPDF from 'jspdf';
import { BirthdayPerson } from '../types';

/**
 * Preload an image safely. If it fails or has CORS issues, returns null.
 */
function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      // Try without CORS attribute if crossOrigin failed
      const fallbackImg = new Image();
      fallbackImg.onload = () => resolve(fallbackImg);
      fallbackImg.onerror = () => resolve(null);
      fallbackImg.src = src;
    };
    img.src = src;
  });
}

/**
 * Draw rounded rectangle helper for canvas
 */
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * High-Resolution Native Canvas PDF Generator for Birthday Cards
 * Standard A4 at 300 DPI: 2480 x 3508 px
 */
export async function generateBirthdayPdfBlob(
  year: number,
  month: number,
  birthdays: BirthdayPerson[]
): Promise<{ blob: Blob; url: string }> {
  // Preload all employee photos in parallel
  const photoMap = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    birthdays.map(async (b) => {
      if (b.employee.photo_url) {
        const img = await loadImage(b.employee.photo_url);
        photoMap.set(b.employee.employee_id, img);
      }
    })
  );

  const CARDS_PER_PAGE = 6; // 2 cols x 3 rows
  const isOdd = birthdays.length % 2 !== 0;
  
  // Prepare items list including celebration card if odd
  const totalItems = birthdays.length + (isOdd ? 1 : 0);
  const totalPages = Math.max(1, Math.ceil(totalItems / CARDS_PER_PAGE));

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const PAGE_WIDTH = 2480;
  const PAGE_HEIGHT = 3508;

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    if (pageIdx > 0) {
      pdf.addPage();
    }

    const canvas = document.createElement('canvas');
    canvas.width = PAGE_WIDTH;
    canvas.height = PAGE_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize canvas context');

    // 1. Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);

    // 2. Document Outer Frame
    const margin = 120;
    const contentWidth = PAGE_WIDTH - margin * 2;

    // Header Area
    ctx.textAlign = 'center';
    
    // Header Title
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 96px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText(`${month}월 생일자`, PAGE_WIDTH / 2, 280);

    // Header Subtitle
    ctx.fillStyle = '#64748b';
    ctx.font = '500 38px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText(
      `${year}년도 ${month}월 생일을 맞이한 임직원을 진심으로 축하합니다`,
      PAGE_WIDTH / 2,
      350
    );

    // Header Divider Line
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(margin, 400);
    ctx.lineTo(PAGE_WIDTH - margin, 400);
    ctx.stroke();

    // Right header badge
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 30px monospace';
    ctx.fillText(`기준: ${year}년 ${month}월 | Page ${pageIdx + 1} of ${totalPages}`, PAGE_WIDTH - margin, 385);

    // 3. Render Cards (2 columns x 3 rows)
    const startIdx = pageIdx * CARDS_PER_PAGE;
    const pageItemsCount = Math.min(CARDS_PER_PAGE, totalItems - startIdx);

    const cols = 2;
    const rows = 3;
    const colGap = 60;
    const rowGap = 50;
    const startY = 460;
    const cardWidth = (contentWidth - colGap) / cols;
    const cardHeight = 840;

    for (let i = 0; i < pageItemsCount; i++) {
      const itemIdx = startIdx + i;
      const col = i % cols;
      const row = Math.floor(i / cols);

      const cardX = margin + col * (cardWidth + colGap);
      const cardY = startY + row * (cardHeight + rowGap);

      if (itemIdx < birthdays.length) {
        // Render Employee Birthday Card
        const b = birthdays[itemIdx];
        const emp = b.employee;
        const img = photoMap.get(emp.employee_id);

        // Card Container Background & Border
        ctx.fillStyle = '#ffffff';
        drawRoundedRect(ctx, cardX, cardY, cardWidth, cardHeight, 28);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Left Photo Container (Width ~380px, Height ~520px)
        const photoX = cardX + 40;
        const photoY = cardY + 50;
        const photoW = 380;
        const photoH = 500;

        ctx.save();
        drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 20);
        ctx.clip();

        if (img) {
          try {
            // Draw image with cover aspect ratio
            const imgAspect = img.width / img.height;
            const targetAspect = photoW / photoH;
            let drawW = photoW;
            let drawH = photoH;
            let sx = 0;
            let sy = 0;
            let sw = img.width;
            let sh = img.height;

            if (imgAspect > targetAspect) {
              sw = img.height * targetAspect;
              sx = (img.width - sw) / 2;
            } else {
              sh = img.width / targetAspect;
              sy = (img.height - sh) / 2;
            }
            ctx.drawImage(img, sx, sy, sw, sh, photoX, photoY, photoW, photoH);
          } catch {
            drawFallbackPhoto(ctx, photoX, photoY, photoW, photoH, emp.name);
          }
        } else {
          drawFallbackPhoto(ctx, photoX, photoY, photoW, photoH, emp.name);
        }
        ctx.restore();

        // Photo border
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 20);
        ctx.stroke();

        // Right Content Info
        const infoX = photoX + photoW + 45;
        let textY = cardY + 120;

        // Name & ID
        ctx.textAlign = 'left';
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 64px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
        ctx.fillText(emp.name, infoX, textY);

        // Employee ID Tag
        const nameWidth = ctx.measureText(emp.name).width;
        ctx.fillStyle = '#f1f5f9';
        const badgeX = infoX + nameWidth + 24;
        const badgeY = textY - 48;
        const idText = `사번: ${emp.employee_id}`;
        ctx.font = 'bold 30px monospace';
        const badgeW = ctx.measureText(idText).width + 30;
        drawRoundedRect(ctx, badgeX, badgeY, badgeW, 46, 12);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.fillText(idText, badgeX + 15, textY - 14);

        // Department
        textY += 75;
        if (emp.department) {
          ctx.fillStyle = '#64748b';
          ctx.font = '500 36px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
          ctx.fillText(`소속 : ${emp.department}`, infoX, textY);
          textY += 65;
        } else {
          textY += 20;
        }

        // Info Divider
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(infoX, textY - 15);
        ctx.lineTo(cardX + cardWidth - 40, textY - 15);
        ctx.stroke();

        textY += 50;

        // Birthday Tag Box
        const bdayBoxX = infoX;
        const bdayBoxY = textY - 30;
        const bdayBoxW = cardX + cardWidth - infoX - 40;
        const bdayBoxH = b.is_lunar ? 220 : 170;

        ctx.fillStyle = b.is_lunar ? '#fefce8' : '#eff6ff';
        drawRoundedRect(ctx, bdayBoxX, bdayBoxY, bdayBoxW, bdayBoxH, 18);
        ctx.fill();
        ctx.strokeStyle = b.is_lunar ? '#fef08a' : '#bfdbfe';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Solar Birthday
        ctx.fillStyle = b.is_lunar ? '#854d0e' : '#1e40af';
        ctx.font = 'bold 44px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
        ctx.fillText(`🎂 양력 생일: ${b.display_date}`, bdayBoxX + 25, bdayBoxY + 65);

        // Lunar notice or Type Badge
        if (b.is_lunar) {
          ctx.fillStyle = '#a16207';
          ctx.font = '600 34px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
          ctx.fillText(`(음력 원래 생일: ${b.lunar_original_str})`, bdayBoxX + 25, bdayBoxY + 125);
          ctx.font = '400 28px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
          ctx.fillStyle = '#713f12';
          ctx.fillText(`* ${year}년 음력 환산 적용`, bdayBoxX + 25, bdayBoxY + 175);
        } else {
          ctx.fillStyle = '#3b82f6';
          ctx.font = '500 32px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
          ctx.fillText(`(양력 등록자)`, bdayBoxX + 25, bdayBoxY + 125);
        }

        // Card Index watermark
        ctx.textAlign = 'right';
        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 36px monospace';
        ctx.fillText(`#${String(itemIdx + 1).padStart(2, '0')}`, cardX + cardWidth - 30, cardY + cardHeight - 30);

      } else {
        // Render Odd-Number Celebration Card
        ctx.fillStyle = '#fafaf9';
        drawRoundedRect(ctx, cardX, cardY, cardWidth, cardHeight, 28);
        ctx.fill();
        ctx.strokeStyle = '#fcd34d';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.textAlign = 'center';
        const centerX = cardX + cardWidth / 2;

        // Cake Icon / Graphic
        ctx.font = '90px sans-serif';
        ctx.fillText('🎂', centerX, cardY + 220);

        ctx.fillStyle = '#92400e';
        ctx.font = 'bold 56px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
        ctx.fillText('Happy Birthday!', centerX, cardY + 340);

        ctx.fillStyle = '#b45309';
        ctx.font = '600 38px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
        ctx.fillText(`${month}월 생일을 진심으로 축하합니다`, centerX, cardY + 420);

        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(centerX - 180, cardY + 480);
        ctx.lineTo(centerX + 180, cardY + 480);
        ctx.stroke();

        ctx.fillStyle = '#78716c';
        ctx.font = '400 32px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
        ctx.fillText('소중하고 행복한 한 달 되시기를', centerX, cardY + 560);
        ctx.fillText('임직원 모두의 마음을 담아 기원합니다.', centerX, cardY + 620);

        ctx.fillStyle = '#d97706';
        ctx.font = 'bold 34px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
        ctx.fillText('🎉 횡성양조장 임직원 🎉', centerX, cardY + 720);
      }
    }

    // 4. Footer
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(margin, PAGE_HEIGHT - 160);
    ctx.lineTo(PAGE_WIDTH - margin, PAGE_HEIGHT - 160);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 28px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.fillText('사내 직원 생일자 관리 리포트', margin, PAGE_HEIGHT - 110);

    ctx.textAlign = 'right';
    const now = new Date();
    const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    ctx.fillText(`출력일시: ${dateStr}`, PAGE_WIDTH - margin, PAGE_HEIGHT - 110);

    // Convert Canvas to Image and add to PDF
    const pageImgData = canvas.toDataURL('image/jpeg', 0.95);
    pdf.addImage(pageImgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  }

  const blob = pdf.output('blob');
  const url = URL.createObjectURL(blob);
  return { blob, url };
}

/**
 * Draw Fallback Avatar when photo is missing or CORS blocked
 */
function drawFallbackPhoto(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  name: string
) {
  // Background gradient
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Avatar Circle
  const cx = x + w / 2;
  const cy = y + h / 2 - 30;
  const r = 90;

  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Head and body silhouette
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy - 15, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy + 85, 65, Math.PI, Math.PI * 2);
  ctx.fill();

  // Name initial or label
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 36px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText(name, cx, y + h - 60);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 24px monospace';
  ctx.fillText('(사진 미등록)', cx, y + h - 25);
}

/**
 * Trigger robust download or open in new tab
 */
export function downloadPdfBlob(blob: Blob, filename: string) {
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
  }, 2000);
}
