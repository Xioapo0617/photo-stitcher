import { SocialTemplateId } from '@/types/collage';

export interface SocialTemplateMeta {
  id: SocialTemplateId;
  name: string;
  en: string;
}

export const SOCIAL_TEMPLATES: SocialTemplateMeta[] = [
  { id: 'photo-dump', name: '拍立得微傾', en: 'Photo Dump' },
  { id: 'magazine', name: '極簡雜誌', en: 'Magazine' },
  { id: 'film-roll', name: '復古底片', en: 'Film Roll' },
  { id: 'recap-grid', name: '月曆回顧', en: 'Recap Grid' },
];

export const DEFAULT_SOCIAL_TITLE = '2026 PHOTO DUMP';
export const DEFAULT_SOCIAL_DATE = '2026 · NOV';
