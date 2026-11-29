import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '小蔡の拼貼空間',
    short_name: '小蔡の拼貼空間',
    description: '純前端手機圖片拼貼、長截圖拼接、宮格拆分、海報邊框與自由拼貼工具。',
    start_url: '/',
    display: 'standalone',
    background_color: '#FFF7ED',
    theme_color: '#F43F5E',
    icons: [
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  };
}
