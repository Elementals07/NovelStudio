export interface CoverPalette {
  id: string;
  name: string;
  accent: string;
  secondary: string;
  gradient: string;
  tint: string;
}

export const COVER_PALETTES: CoverPalette[] = [
  {
    id: 'indigo',
    name: 'Electric Violet',
    accent: '#7c3aed',
    secondary: '#ec4899',
    gradient: 'linear-gradient(135deg, #7c3aed 0%, #6366f1 55%, #ec4899 100%)',
    tint: 'rgba(124, 58, 237, 0.12)',
  },
  {
    id: 'terracotta',
    name: 'Coral Sunset',
    accent: '#ff5a5f',
    secondary: '#f59e0b',
    gradient: 'linear-gradient(135deg, #ff5a5f 0%, #f97316 55%, #fbbf24 100%)',
    tint: 'rgba(255, 90, 95, 0.12)',
  },
  {
    id: 'sage',
    name: 'Emerald Mint',
    accent: '#10b981',
    secondary: '#06b6d4',
    gradient: 'linear-gradient(135deg, #10b981 0%, #14b8a6 55%, #06b6d4 100%)',
    tint: 'rgba(16, 185, 129, 0.12)',
  },
  {
    id: 'gold',
    name: 'Solar Amber',
    accent: '#f59e0b',
    secondary: '#ff5a5f',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #fb923c 55%, #f43f5e 100%)',
    tint: 'rgba(245, 158, 11, 0.13)',
  },
  {
    id: 'plum',
    name: 'Orchid Bloom',
    accent: '#a855f7',
    secondary: '#38bdf8',
    gradient: 'linear-gradient(135deg, #9333ea 0%, #c084fc 55%, #38bdf8 100%)',
    tint: 'rgba(168, 85, 247, 0.12)',
  },
  {
    id: 'rose',
    name: 'Neon Berry',
    accent: '#ec4899',
    secondary: '#8b5cf6',
    gradient: 'linear-gradient(135deg, #ec4899 0%, #f43f5e 55%, #8b5cf6 100%)',
    tint: 'rgba(236, 72, 153, 0.12)',
  },
  {
    id: 'teal',
    name: 'Sky Lagoon',
    accent: '#0ea5e9',
    secondary: '#6366f1',
    gradient: 'linear-gradient(135deg, #0ea5e9 0%, #06b6d4 55%, #6366f1 100%)',
    tint: 'rgba(14, 165, 233, 0.12)',
  },
  {
    id: 'slate',
    name: 'Cosmic Indigo',
    accent: '#4f46e5',
    secondary: '#0ea5e9',
    gradient: 'linear-gradient(135deg, #312e81 0%, #4f46e5 55%, #0ea5e9 100%)',
    tint: 'rgba(79, 70, 229, 0.12)',
  },
];

export function getCoverPalette(id?: string, fallbackIndex = 0): CoverPalette {
  if (id) {
    const found = COVER_PALETTES.find((p) => p.id === id);
    if (found) return found;
  }
  return COVER_PALETTES[fallbackIndex % COVER_PALETTES.length];
}
