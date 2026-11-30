export type TabMode = 'vertical' | 'horizontal' | 'grid' | 'social' | 'poster' | 'free';

/** Home screen mode: collage editor intake vs. HEIF batch converter intake */
export type HomeMode = 'collage' | 'convert';

export type MainRenderMode = 'vertical' | 'horizontal' | 'grid' | 'social' | 'free';

export type SocialTemplateId = 'photo-dump' | 'magazine' | 'film-roll' | 'recap-grid';

export type SocialRatio = '9:16' | '4:5';

export interface SocialSettings {
  templateId: SocialTemplateId;
  ratio: SocialRatio;
  title: string;
  dateText: string;
  /** 0 = default order & preset angles; any other value seeds the shuffle (angles, tape colors, photo order) */
  shuffleSeed: number;
}

export type AspectRatio = 'auto' | '4:5' | '3:4' | '9:16' | '1:1';

export type FitMode = 'cover' | 'contain';

export type ExportFormat = 'jpeg' | 'png';

export type RotationDeg = 0 | 90 | 180 | 270;

export interface PhotoItem {
  id: string;
  file: File;
  url: string;
  img: HTMLImageElement;
  width: number;
  height: number;
  rotation: RotationDeg;
  flipH: boolean;
}

export interface VerticalSettings {
  cropTopPct: number; // 0 ~ 30
  cropBottomPct: number; // 0 ~ 30
  gap: number; // 0 ~ 40
  gapColor: string;
  previewMode: 'fit' | 'detail';
  previewZoomPct: number; // 25 ~ 100
}

export interface HorizontalSettings {
  gap: number; // 0 ~ 40
  gapColor: string;
}

export type BackgroundId =
  | 'white'
  | 'black'
  | 'morandi'
  | 'paper'
  | 'grad-peach'
  | 'grad-mint'
  | 'grad-lavender'
  | 'grad-ocean'
  | 'grad-sand'
  | 'grad-rose';

export interface BackgroundPreset {
  id: BackgroundId;
  label: string;
  type: 'solid' | 'paper' | 'gradient';
  colors: string[];
  angle?: number; // degrees for gradient
  previewCss: string;
}

export interface PosterSettings {
  aspectRatio: AspectRatio;
  fitMode: FitMode;
  showSafeArea: boolean;
  outerPadding: number; // 0 ~ 80
  innerGap: number; // 0 ~ 40
  borderRadius: number; // 0 ~ 48
  backgroundId: BackgroundId;
  customBgColor?: string;
}

export interface CellTransform {
  scale: number; // 1 ~ 3
  offsetX: number; // normalized -1 ~ 1 relative to extra overflow or px ratio
  offsetY: number;
}

export interface GridCell {
  /** Normalized 0..1 coordinates within the grid inner area */
  x: number;
  y: number;
  w: number;
  h: number;
  photoOffset: number; // index within the canvas group's photo slice
}

export interface GridLayout {
  id: string;
  name: string;
  photoCount: number; // total photos this layout expects (or min/exact)
  /** Number of output canvases. Usually 1; 2 for 4-photo split modes */
  splitCount: number;
  /** Cells per output canvas. Each canvas receives photos sliced by groupSize */
  cellsPerCanvas: GridCell[];
  /** Optional thumbnail preview description: [cols, rows] or custom SVG rects */
  previewRects: Array<{ x: number; y: number; w: number; h: number }[]>;
}

export interface FreeLayer {
  photoId: string;
  /** Center X normalized 0..1 relative to canvas width */
  x: number;
  /** Center Y normalized 0..1 relative to canvas height */
  y: number;
  /** Base width normalized 0..1 relative to canvas width (at scale 1) */
  baseWidthRatio: number;
  scale: number; // 0.2 ~ 3.5
  rotation: number; // degrees -180 ~ 180
  zIndex: number;
}
