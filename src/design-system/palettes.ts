export interface CoverPalette {
  id: string;
  name: string;
  accent: string;
  tint: string;
}

export const COVER_PALETTES: CoverPalette[] = [
  { id: 'indigo', name: 'Midnight Indigo', accent: '#5b4fe9', tint: 'rgba(91, 79, 233, 0.08)' },
  { id: 'terracotta', name: 'Terracotta Clay', accent: '#d4653b', tint: 'rgba(212, 101, 59, 0.09)' },
  { id: 'sage', name: 'Sage Forest', accent: '#2f855a', tint: 'rgba(47, 133, 90, 0.08)' },
  { id: 'gold', name: 'Burnished Gold', accent: '#b7791f', tint: 'rgba(183, 121, 31, 0.09)' },
  { id: 'plum', name: 'Plum Velvet', accent: '#7b4397', tint: 'rgba(123, 67, 151, 0.08)' },
  { id: 'rose', name: 'Crimson Rose', accent: '#c5305c', tint: 'rgba(197, 48, 92, 0.08)' },
  { id: 'teal', name: 'Ocean Teal', accent: '#2c7a7b', tint: 'rgba(44, 122, 123, 0.08)' },
  { id: 'slate', name: 'Slate Ink', accent: '#4a5568', tint: 'rgba(74, 85, 104, 0.08)' },
];

export function getCoverPalette(id?: string, fallbackIndex = 0): CoverPalette {
  if (id) {
    const found = COVER_PALETTES.find((p) => p.id === id);
    if (found) return found;
  }
  return COVER_PALETTES[fallbackIndex % COVER_PALETTES.length];
}
