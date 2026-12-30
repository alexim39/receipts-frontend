export interface CompressedImage {
  dataUrl: string;
  bytes: number;
  width: number;
  height: number;
}

const MAX_BYTES = 500 * 1024;
const MAX_DIM = 1200;

/**
 * Load the picked file as a data: URL (via FileReader) instead of a blob: URL.
 * data: images are allowed by every CSP variant (including older servers whose
 * img-src only permits 'self' data:), so compression works everywhere.
 */
function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('That image could not be read. Please try another photo.'));
    reader.readAsDataURL(file);
  });
}

async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = await readAsDataUrl(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That image could not be read. Please try another photo.'));
    img.src = url;
  });
}

function estimateBytes(dataUrl: string): number {
  const idx = dataUrl.indexOf(',');
  if (idx < 0) return dataUrl.length;
  return Math.floor(((dataUrl.length - idx - 1) * 3) / 4);
}

/**
 * Client-side compression: resize to max 1200px, iteratively lower quality and
 * then dimensions until the image is under 500KB. Designed for phone camera photos.
 */
export async function compressImageFile(file: File): Promise<CompressedImage> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please choose a JPEG, PNG or WebP image.');
  }
  const img = await loadImage(file);
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (!width || !height) throw new Error('That image could not be read. Please try another photo.');

  if (width > MAX_DIM || height > MAX_DIM) {
    const scale = Math.min(MAX_DIM / width, MAX_DIM / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process the image on this device.');

  let dataUrl = '';
  for (let round = 0; round < 5; round++) {
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let best = '';
    for (let q = 0.86; q >= 0.4; q -= 0.08) {
      let candidate = canvas.toDataURL('image/webp', q);
      if (!candidate.startsWith('data:image/webp')) {
        // Browser cannot encode WebP (old Safari) — fall back to JPEG/PNG.
        candidate = canvas.toDataURL('image/jpeg', q);
      }
      best = candidate;
      if (estimateBytes(candidate) <= MAX_BYTES) {
        return { dataUrl: candidate, bytes: estimateBytes(candidate), width, height };
      }
    }
    dataUrl = best;
    width = Math.max(64, Math.round(width * 0.75));
    height = Math.max(64, Math.round(height * 0.75));
  }

  if (dataUrl && estimateBytes(dataUrl) <= MAX_BYTES) {
    return { dataUrl, bytes: estimateBytes(dataUrl), width, height };
  }
  throw new Error('That image is too large. Please choose a smaller or clearer photo.');
}
