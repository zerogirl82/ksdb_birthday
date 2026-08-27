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
      const fallbackImg = new Image();
      fallbackImg.onload = () => resolve(fallbackImg);
      fallbackImg.onerror = () => resolve(null);
      fallbackImg.src = src;
    };
    img.src = src;
  });
}

/**
 * Helper to draw a path with individual corner radii
 */
function drawCustomRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rTopLeft: number,
  rTopRight: number,
  rBottomRight: number,
  rBottomLeft: number
) {
  ctx.beginPath();
  ctx.moveTo(x + rTopLeft, y);
  ctx.lineTo(x + w - rTopRight, y);
  if (rTopRight > 0) ctx.arcTo(x + w, y, x + w, y + rTopRight, rTopRight);
  else ctx.lineTo(x + w, y);

  ctx.lineTo(x + w, y + h - rBottomRight);
  if (rBottomRight > 0) ctx.arcTo(x + w, y + h, x + w - rBottomRight, y + h, rBottomRight);
  else ctx.lineTo(x + w, y + h);

  ctx.lineTo(x + rBottomLeft, y + h);
  if (rBottomLeft > 0) ctx.arcTo(x, y + h, x, y + h - rBottomLeft, rBottomLeft);
  else ctx.lineTo(x, y + h);

  ctx.lineTo(x, y + rTopLeft);
  if (rTopLeft > 0) ctx.arcTo(x, y, x + rTopLeft, y, rTopLeft);
  else ctx.lineTo(x, y);

  ctx.closePath();
}

/**
 * High-Resolution Native Canvas PDF Generator for Birthday Cards
 * Standard A4 at 300 DPI: 2480 x 3508 px
 * Exactly matches the web screen: 2-column grid, 3-column card (Photo | Name & Dept | Blue Date Box)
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

  const isOdd = birthdays.length > 0 && birthdays.length % 2 !== 0;
  // If count is odd, include the celebration card to keep symmetry
  const totalItems = birthdays.length + (isOdd ? 1 : 0);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const PAGE_WIDTH = 2480;
  const PAGE_HEIGHT = 3508;

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_WIDTH;
  canvas.height = PAGE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize canvas context');

  // 1. White A4 Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);

  // 2. Margins & Outer Dimensions (Matching Web Layout)
  const margin = 120;
  const contentWidth = PAGE_WIDTH - margin * 2;

  // Header Area (Exact match to web screen header)
  ctx.textAlign = 'center';
  
  // Header Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 88px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText(`${month}월 생일자`, PAGE_WIDTH / 2, 220);

  // Header Subtitle
  ctx.fillStyle = '#64748b';
  ctx.font = '500 36px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText(
    `${year}년도 ${month}월 생일을 맞이한 임직원을 진심으로 축하합니다`,
    PAGE_WIDTH / 2,
    285
  );

  // Header Right Metadata
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 30px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText(`기준: ${year}년 ${month}월`, PAGE_WIDTH - margin, 320);

  // Header Divider Line (Solid dark bar)
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(margin, 340);
  ctx.lineTo(PAGE_WIDTH - margin, 340);
  ctx.stroke();

  // 3. 2-Column Grid Layout (Identical to Web Screen)
  const cols = 2;
  const totalRows = Math.max(1, Math.ceil(totalItems / cols));
  
  const startY = 380;
  const bottomMargin = 100;
  const availableGridHeight = PAGE_HEIGHT - bottomMargin - startY;

  const colGap = 44;
  // Dynamic rowGap and cardHeight to fill available height on 1 single A4 page
  const rowGap = totalRows >= 6 ? 26 : (totalRows >= 5 ? 32 : 44);
  const cardWidth = (contentWidth - colGap) / cols;
  const cardHeight = Math.min(500, (availableGridHeight - (totalRows - 1) * rowGap) / totalRows);

  const cardRadius = 24;

  for (let i = 0; i < totalItems; i++) {
    // Vertical order (Column-Major): Left column top-to-bottom first, then Right column
    const col = Math.floor(i / totalRows);
    const row = i % totalRows;

    const cardX = margin + col * (cardWidth + colGap);
    const cardY = startY + row * (cardHeight + rowGap);

    const isCelebrationCard = i >= birthdays.length;

    if (!isCelebrationCard) {
      const b = birthdays[i];
      const emp = b.employee;
      const img = photoMap.get(emp.employee_id);

      // 1) Card Outer Background
      ctx.fillStyle = '#ffffff';
      drawCustomRoundedRectPath(ctx, cardX, cardY, cardWidth, cardHeight, cardRadius, cardRadius, cardRadius, cardRadius);
      ctx.fill();

      // Card Column Widths (matching web flex ratio)
      const photoColW = Math.round(cardWidth * 0.28);
      const dateColW = Math.round(cardWidth * 0.28);
      const midColW = cardWidth - photoColW - dateColW;

      const photoX = cardX;
      const photoY = cardY;
      const photoW = photoColW;
      const photoH = cardHeight;

      const midX = photoX + photoW;
      const dateX = midX + midColW;

      // 2) Left Column: Portrait Photo (Flush to left, top, bottom with rounded left corners)
      ctx.save();
      drawCustomRoundedRectPath(ctx, photoX, photoY, photoW, photoH, cardRadius, 0, 0, cardRadius);
      ctx.clip();

      if (img) {
        try {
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

      // Divider Line between Photo and Middle column
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(photoX + photoW, cardY);
      ctx.lineTo(photoX + photoW, cardY + cardHeight);
      ctx.stroke();

      // 3) Middle Column: Name & Department (White background)
      const nameFontSize = totalRows >= 6 ? 54 : (totalRows >= 5 ? 58 : 64);
      const deptFontSize = totalRows >= 6 ? 38 : (totalRows >= 5 ? 42 : 46);

      ctx.textAlign = 'left';

      const textPaddingLeft = 36;
      const midTextX = midX + textPaddingLeft;

      if (emp.department) {
        const nameY = cardY + cardHeight * 0.42;
        const deptY = cardY + cardHeight * 0.70;

        // Name
        ctx.fillStyle = '#0f172a';
        ctx.font = `bold ${nameFontSize}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
        ctx.fillText(emp.name, midTextX, nameY);

        // Department (Clear, visible and nicely sized)
        ctx.fillStyle = '#475569';
        ctx.font = `500 ${deptFontSize}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
        ctx.fillText(emp.department, midTextX, deptY);
      } else {
        // Only Name vertically centered
        const nameY = cardY + cardHeight * 0.58;
        ctx.fillStyle = '#0f172a';
        ctx.font = `bold ${nameFontSize}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
        ctx.fillText(emp.name, midTextX, nameY);
      }

      // Divider Line between Middle and Date column
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(dateX, cardY);
      ctx.lineTo(dateX, cardY + cardHeight);
      ctx.stroke();

      // 4) Right Column: Birthday Date (Light blue background, rounded right corners)
      ctx.save();
      drawCustomRoundedRectPath(ctx, dateX, cardY, dateColW, cardHeight, 0, cardRadius, cardRadius, 0);
      ctx.clip();
      ctx.fillStyle = '#eff6ff'; // Light Blue bg
      ctx.fillRect(dateX, cardY, dateColW, cardHeight);
      ctx.restore();

      // Centered Blue Date Text (Same bold font size as name)
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1d4ed8'; // Blue-700
      ctx.font = `bold ${nameFontSize}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
      ctx.fillText(b.display_date, dateX + dateColW / 2, cardY + cardHeight * 0.58);

      // 5) Card Outer Border
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.5;
      drawCustomRoundedRectPath(ctx, cardX, cardY, cardWidth, cardHeight, cardRadius, cardRadius, cardRadius, cardRadius);
      ctx.stroke();

    } else {
      // Odd-Number Celebration Card (Exact match to web celebration card)
      ctx.fillStyle = '#fffbeb'; // Amber-50
      drawCustomRoundedRectPath(ctx, cardX, cardY, cardWidth, cardHeight, cardRadius, cardRadius, cardRadius, cardRadius);
      ctx.fill();
      ctx.strokeStyle = '#fcd34d'; // Amber-300
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.textAlign = 'center';
      const centerX = cardX + cardWidth / 2;

      // Proportional font sizing matching standard cards
      const titleSize = Math.max(44, Math.round(cardHeight * 0.13));
      const subSize = Math.max(32, Math.round(cardHeight * 0.088));
      const orgSize = Math.max(32, Math.round(cardHeight * 0.088));

      // 1. 🎂 Happy Birthday!
      ctx.fillStyle = '#78350f';
      ctx.font = `bold ${titleSize}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
      ctx.fillText('🎂 Happy Birthday!', centerX, cardY + cardHeight * 0.26);

      // 2. Greeting Message line 1 & 2 (Evenly spaced in the middle)
      ctx.fillStyle = '#92400e';
      ctx.font = `600 ${subSize}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
      ctx.fillText('소중하고 행복한 한 달 되시기를', centerX, cardY + cardHeight * 0.49);
      ctx.fillText('임직원 모두의 마음을 담아 기원합니다.', centerX, cardY + cardHeight * 0.64);

      // 3. Org name (Anchored near bottom)
      ctx.fillStyle = '#b45309';
      ctx.font = `bold ${orgSize}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
      ctx.fillText('🎉 횡성양조장 임직원 🎉', centerX, cardY + cardHeight * 0.85);
    }
  }

  // Convert Canvas to Single A4 PDF (No bottom footer)
  const pageImgData = canvas.toDataURL('image/jpeg', 0.95);
  pdf.addImage(pageImgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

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
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  const cx = x + w / 2;
  const cy = y + h / 2 - 20;
  const r = Math.min(w, h) * 0.26;

  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.2, r * 0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.9, r * 0.7, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 28px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  ctx.fillText(name, cx, y + h - 35);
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

