import QRCode from 'qrcode';
import type { Pet } from '../types';

const WIDTH = 1240;
const HEIGHT = 1754;
const MARGIN = 150;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (!current || ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) return lines;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function drawInfoBlock(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  y: number,
  maxWidth: number,
  maxLines: number,
): number {
  ctx.textAlign = 'left';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillStyle = '#6b7280';
  ctx.fillText(label, MARGIN, y);

  let cursor = y + 52;
  ctx.font = '44px Arial, sans-serif';
  ctx.fillStyle = '#111827';
  const lines = wrapText(ctx, value, maxWidth, maxLines);
  for (const line of lines) {
    ctx.fillText(line, MARGIN, cursor);
    cursor += 58;
  }
  return cursor;
}

export async function generatePetFlyer(pet: Pet): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textBaseline = 'top';

  const lost = pet.report_type !== 'found';
  ctx.fillStyle = lost ? '#dc2626' : '#ea580c';
  ctx.font = 'bold 104px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(lost ? 'ПРОПАЛ ПИТОМЕЦ!' : 'НАЙДЕН ПИТОМЕЦ!', MARGIN, 110);

  const photoX = MARGIN;
  const photoY = 290;
  const photoW = WIDTH - MARGIN * 2;
  const photoH = 540;
  const img = pet.photo_url ? await loadImage(pet.photo_url) : null;
  if (img) {
    const scale = Math.max(photoW / img.width, photoH / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(photoX, photoY, photoW, photoH);
    ctx.clip();
    ctx.drawImage(img, photoX + (photoW - w) / 2, photoY + (photoH - h) / 2, w, h);
    ctx.restore();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 3;
    ctx.strokeRect(photoX, photoY, photoW, photoH);
  } else {
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 12]);
    ctx.strokeRect(photoX, photoY, photoW, photoH);
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d1d5db';
    ctx.font = '160px serif';
    ctx.fillText('🐾', photoX + photoW / 2, photoY + photoH / 2 - 130);
    ctx.font = 'bold 36px Arial, sans-serif';
    ctx.fillText('Фото недоступно', photoX + photoW / 2, photoY + photoH / 2 + 70);
    ctx.textAlign = 'left';
  }

  const infoWidth = 600;
  const speciesValue = `${pet.species}${pet.breed ? ` / ${pet.breed}` : ''}`;
  let cursorY = drawInfoBlock(ctx, 'Вид / порода:', speciesValue, 910, infoWidth, 2);
  cursorY = drawInfoBlock(
    ctx,
    'Район / адрес:',
    pet.street || 'не указан',
    cursorY + 18,
    infoWidth,
    2,
  );
  if (pet.comment && pet.comment.trim()) {
    cursorY = drawInfoBlock(ctx, 'Особые приметы:', pet.comment.trim(), cursorY + 18, infoWidth, 3);
  }

  const contact = pet.contact_phone || pet.contact_email || 'не указан';
  const contactY = Math.max(HEIGHT - 400, cursorY + 30);
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillStyle = '#6b7280';
  ctx.fillText('Связь:', MARGIN, contactY);
  ctx.font = 'bold 72px Arial, sans-serif';
  ctx.fillStyle = lost ? '#dc2626' : '#ea580c';
  const contactLines = wrapText(ctx, contact, WIDTH - MARGIN * 2 - 340 - 40, 2);
  let contactCursor = contactY + 50;
  for (const line of contactLines) {
    ctx.fillText(line, MARGIN, contactCursor);
    contactCursor += 90;
  }

  const qrSize = 300;
  const qrX = WIDTH - MARGIN - qrSize;
  const qrY = HEIGHT - 420;
  try {
    const qrData = await QRCode.toDataURL(`${window.location.origin}/pets/${pet.id}`, { width: 600, margin: 1 });
    const qrImg = await loadImage(qrData);
    if (qrImg) {
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 3;
      ctx.strokeRect(qrX, qrY, qrSize, qrSize);
    }
  } catch {
    /* QR недоступен — листовка всё равно скачивается */
  }
  ctx.textAlign = 'center';
  ctx.font = '28px Arial, sans-serif';
  ctx.fillStyle = '#374151';
  const captionLines = wrapText(
    ctx,
    'Отсканируйте, чтобы открыть карту и оставить метку',
    qrSize + 80,
    3,
  );
  let captionY = qrY + qrSize + 18;
  for (const line of captionLines) {
    ctx.fillText(line, qrX + qrSize / 2, captionY);
    captionY += 38;
  }
  ctx.textAlign = 'left';

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `flyer-pet-${pet.id}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
