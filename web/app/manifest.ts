import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TheLifeLibrary — Hrishikesh Bharti',
    short_name: 'LifeLibrary',
    description:
      'Personal Knowledge Hub & Engineering Portfolio — Projects, DSA Vault, Study Hub, Bookshelf, Habits & Daily Journal.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#0c1016',
    theme_color: '#0c1016',
    categories: ['productivity', 'education', 'developer'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Habits & 1-Tap Check-In',
        short_name: 'Habits',
        description: 'Log today’s habits and protect active streaks',
        url: '/habits',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Daily Journal',
        short_name: 'Journal',
        description: 'Capture today’s engineering & personal reflections',
        url: '/journal',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Study Hub',
        short_name: 'Study',
        description: 'Revise spaced-repetition flashcards & interview Q&As',
        url: '/study',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Weekly Review',
        short_name: 'Review',
        description: 'Inspect weekly reading time, habit goals, and Vault notes',
        url: '/review',
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  };
}
