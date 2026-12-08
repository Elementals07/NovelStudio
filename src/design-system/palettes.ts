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
    name: 'Royal Indigo',
    accent: '#5b4fe9',
    secondary: '#3730a3',
    gradient: 'linear-gradient(140deg, #3730a3 0%, #5b4fe9 100%)',
    tint: 'rgba(91, 79, 233, 0.11)',
  },
  {
    id: 'terracotta',
    name: 'Warm Terracotta',
    accent: '#e85d4a',
    secondary: '#b93827',
    gradient: 'linear-gradient(140deg, #b93827 0%, #e85d4a 100%)',
    tint: 'rgba(232, 93, 74, 0.11)',
  },
  {
    id: 'sage',
    name: 'Emerald Grove',
    accent: '#0d9488',
    secondary: '#065f46',
    gradient: 'linear-gradient(140deg, #065f46 0%, #0d9488 100%)',
    tint: 'rgba(13, 148, 136, 0.11)',
  },
  {
    id: 'gold',
    name: 'Burnished Amber',
    accent: '#d97706',
    secondary: '#92400e',
    gradient: 'linear-gradient(140deg, #92400e 0%, #d97706 100%)',
    tint: 'rgba(217, 119, 6, 0.12)',
  },
  {
    id: 'plum',
    name: 'Mystic Plum',
    accent: '#7c3aed',
    secondary: '#4c1d95',
    gradient: 'linear-gradient(140deg, #4c1d95 0%, #7c3aed 100%)',
    tint: 'rgba(124, 58, 237, 0.11)',
  },
  {
    id: 'rose',
    name: 'Crimson Berry',
    accent: '#d9468f',
    secondary: '#831843',
    gradient: 'linear-gradient(140deg, #831843 0%, #d9468f 100%)',
    tint: 'rgba(217, 70, 143, 0.11)',
  },
  {
    id: 'teal',
    name: 'Cerulean Tide',
    accent: '#0284c7',
    secondary: '#075985',
    gradient: 'linear-gradient(140deg, #075985 0%, #0284c7 100%)',
    tint: 'rgba(2, 132, 199, 0.11)',
  },
  {
    id: 'slate',
    name: 'Obsidian Ink',
    accent: '#475569',
    secondary: '#1e293b',
    gradient: 'linear-gradient(140deg, #1e293b 0%, #475569 100%)',
    tint: 'rgba(71, 85, 105, 0.12)',
  },
];

export function getCoverPalette(id?: string, fallbackIndex = 0): CoverPalette {
  if (id) {
    const found = COVER_PALETTES.find((p) => p.id === id);
    if (found) return found;
  }
  return COVER_PALETTES[fallbackIndex % COVER_PALETTES.length];
}

const FALLBACK_COVERS = [
  '/assets/covers/epic-fantasy.svg',
  '/assets/covers/dark-fantasy.svg',
  '/assets/covers/high-fantasy.svg',
  '/assets/covers/scifi.svg',
  '/assets/covers/adventure.svg',
];

export function getFallbackCoverUrl(genre?: string, fallbackIndex = 0): string {
  const g = (genre ?? '').toLowerCase();
  if (g.includes('dark') || g.includes('grim') || g.includes('horror') || g.includes('gothic')) {
    return '/assets/covers/dark-fantasy.svg';
  }
  if (g.includes('sci') || g.includes('cyber') || g.includes('space') || g.includes('neon')) {
    return '/assets/covers/scifi.svg';
  }
  if (g.includes('high') || g.includes('forest') || g.includes('fae') || g.includes('nature')) {
    return '/assets/covers/high-fantasy.svg';
  }
  if (g.includes('adventure') || g.includes('pirate') || g.includes('sea') || g.includes('voyage')) {
    return '/assets/covers/adventure.svg';
  }
  if (g.includes('epic') || g.includes('fantasy') || g.includes('progression')) {
    return '/assets/covers/epic-fantasy.svg';
  }
  return FALLBACK_COVERS[fallbackIndex % FALLBACK_COVERS.length];
}
