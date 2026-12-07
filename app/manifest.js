export default function manifest() {
  return {
    name: 'BK Movie',
    short_name: 'BK Movie',
    description: 'Indian films and series dubbed in Hausa.',
    start_url: '/',
    display: 'standalone',
    background_color: '#121417',
    theme_color: '#F2620F',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
