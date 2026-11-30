// Pure-frontend image format conversion helpers.
// HEIC/HEIF files are decoded with heic2any (dynamically imported so it stays
// out of the main bundle and never runs during SSR); every other format is
// decoded with Image + Canvas and re-encoded.

export interface ConvertOptions {
  format: 'jpeg' | 'png';
  /** JPEG quality 0..1 (ignored for PNG output) */
  quality: number;
  /** When set and the source is wider, downscale proportionally to this width */
  maxWidth: number | null;
}

export interface ConvertResult {
  blob: Blob;
  width: number;
  height: number;
}

const HEIF_EXTENSIONS = ['.heic', '.heif'];
const HEIF_TYPES = [
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
];

export function isHeifFile(file: File): boolean {
  const name = file.name.toLowerCase();
  if (HEIF_EXTENSIONS.some((ext) => name.endsWith(ext))) return true;
  return HEIF_TYPES.includes(file.type.toLowerCase());
}

const CONVERTIBLE_EXTENSIONS = ['.heic', '.heif', '.png', '.webp', '.jpg', '.jpeg'];

/** Files the batch converter workspace accepts as input. */
export function isConvertibleFile(file: File): boolean {
  const name = file.name.toLowerCase();
  if (CONVERTIBLE_EXTENSIONS.some((ext) => name.endsWith(ext))) return true;
  return file.type.startsWith('image/');
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('圖片解碼失敗'));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('圖片編碼失敗'));
      },
      mime,
      quality
    );
  });
}

async function reencodeViaCanvas(
  source: Blob,
  options: ConvertOptions
): Promise<ConvertResult> {
  const img = await loadImageFromBlob(source);
  try {
    const scale =
      options.maxWidth && img.naturalWidth > options.maxWidth
        ? options.maxWidth / img.naturalWidth
        : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('無法建立畫布');
    if (options.format === 'jpeg') {
      // JPEG has no alpha channel; flatten transparency onto white
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);
    const mime = options.format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const blob = await canvasToBlob(
      canvas,
      mime,
      options.format === 'jpeg' ? options.quality : undefined
    );
    return { blob, width, height };
  } finally {
    URL.revokeObjectURL(img.src);
  }
}

export async function convertImageFile(
  file: File,
  options: ConvertOptions
): Promise<ConvertResult> {
  if (isHeifFile(file)) {
    const heic2any = (await import('heic2any')).default;
    const mime = options.format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const converted = await heic2any({
      blob: file,
      toType: mime,
      quality: options.format === 'jpeg' ? options.quality : undefined,
    });
    const blob = Array.isArray(converted) ? converted[0] : converted;
    if (!blob) throw new Error('HEIC 轉換失敗');
    if (options.maxWidth) {
      return reencodeViaCanvas(blob, options);
    }
    const img = await loadImageFromBlob(blob);
    const dims = { width: img.naturalWidth, height: img.naturalHeight };
    URL.revokeObjectURL(img.src);
    return { blob, ...dims };
  }
  return reencodeViaCanvas(file, options);
}
