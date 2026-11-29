import { BackgroundId, BackgroundPreset } from '@/types/collage';

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'white',
    label: '純白',
    type: 'solid',
    colors: ['#FFFFFF'],
    previewCss: '#FFFFFF',
  },
  {
    id: 'black',
    label: '純黑',
    type: 'solid',
    colors: ['#111111'],
    previewCss: '#111111',
  },
  {
    id: 'morandi',
    label: '莫蘭迪灰',
    type: 'solid',
    colors: ['#C5C6C0'],
    previewCss: '#C5C6C0',
  },
  {
    id: 'paper',
    label: '米白紙質',
    type: 'paper',
    colors: ['#F6F2E9'],
    previewCss: 'radial-gradient(circle at 30% 30%, #FAF7F0, #EFE8DA)',
  },
  {
    id: 'grad-peach',
    label: '日落蜜桃',
    type: 'gradient',
    colors: ['#FFDFD3', '#FEC8D8', '#D291BC'],
    angle: 135,
    previewCss: 'linear-gradient(135deg, #FFDFD3 0%, #FEC8D8 50%, #D291BC 100%)',
  },
  {
    id: 'grad-mint',
    label: '薄荷微風',
    type: 'gradient',
    colors: ['#E0F7FA', '#B2EBF2', '#C8E6C9'],
    angle: 135,
    previewCss: 'linear-gradient(135deg, #E0F7FA 0%, #B2EBF2 50%, #C8E6C9 100%)',
  },
  {
    id: 'grad-lavender',
    label: '薰衣草霧',
    type: 'gradient',
    colors: ['#EDE7F6', '#D1C4E9', '#B3E5FC'],
    angle: 145,
    previewCss: 'linear-gradient(145deg, #EDE7F6 0%, #D1C4E9 55%, #B3E5FC 100%)',
  },
  {
    id: 'grad-ocean',
    label: '晴空海洋',
    type: 'gradient',
    colors: ['#E3F2FD', '#90CAF9', '#64B5F6'],
    angle: 160,
    previewCss: 'linear-gradient(160deg, #E3F2FD 0%, #90CAF9 55%, #64B5F6 100%)',
  },
  {
    id: 'grad-sand',
    label: '暖沙暮色',
    type: 'gradient',
    colors: ['#FFF8E7', '#F3D5B5', '#D4A373'],
    angle: 135,
    previewCss: 'linear-gradient(135deg, #FFF8E7 0%, #F3D5B5 55%, #D4A373 100%)',
  },
  {
    id: 'grad-rose',
    label: '玫瑰石英',
    type: 'gradient',
    colors: ['#FCE4EC', '#F8BBD0', '#E1BEE7'],
    angle: 135,
    previewCss: 'linear-gradient(135deg, #FCE4EC 0%, #F8BBD0 55%, #E1BEE7 100%)',
  },
];

export function getBackgroundPreset(id: BackgroundId): BackgroundPreset {
  return BACKGROUND_PRESETS.find((b) => b.id === id) ?? BACKGROUND_PRESETS[0];
}

let cachedPaperPatternCanvas: HTMLCanvasElement | null = null;

function getPaperNoiseCanvas(): HTMLCanvasElement {
  if (cachedPaperPatternCanvas) return cachedPaperPatternCanvas;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F6F2E9';
    ctx.fillRect(0, 0, c.width, c.height);
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    const data = imgData.data;
    // Deterministic pseudo-random subtle paper grain
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < data.length; i += 4) {
      const delta = (rand() - 0.5) * 14;
      data[i] = Math.min(255, Math.max(0, data[i] + delta));
      data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + delta));
      data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + delta * 0.9));
    }
    ctx.putImageData(imgData, 0, 0);
  }
  cachedPaperPatternCanvas = c;
  return c;
}

export function paintCanvasBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  backgroundId: BackgroundId,
  overrideSolidColor?: string
): void {
  if (overrideSolidColor) {
    ctx.fillStyle = overrideSolidColor;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  const preset = getBackgroundPreset(backgroundId);
  if (preset.type === 'solid') {
    ctx.fillStyle = preset.colors[0];
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (preset.type === 'paper') {
    const patternCanvas = getPaperNoiseCanvas();
    const pattern = ctx.createPattern(patternCanvas, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = preset.colors[0];
      ctx.fillRect(0, 0, width, height);
    }
    return;
  }

  // Gradient
  const angleRad = ((preset.angle ?? 135) - 90) * (Math.PI / 180);
  const cx = width / 2;
  const cy = height / 2;
  const len = Math.sqrt(width * width + height * height) / 2;
  const dx = Math.cos(angleRad) * len;
  const dy = Math.sin(angleRad) * len;
  const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  const stops = preset.colors;
  stops.forEach((color, idx) => {
    grad.addColorStop(idx / Math.max(1, stops.length - 1), color);
  });
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}
