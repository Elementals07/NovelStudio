import type { Database } from 'sql.js';

interface SeedEntityType {
  id: string;
  name: string;
  slug: string;
  categoryGroup: string;
  sortOrder: number;
}

const DEFAULT_ENTITY_TYPES: SeedEntityType[] = [
  { id: 'sys-character', name: 'Character', slug: 'character', categoryGroup: 'Character', sortOrder: 1 },
  { id: 'sys-continent', name: 'Continent', slug: 'continent', categoryGroup: 'Geography', sortOrder: 10 },
  { id: 'sys-kingdom', name: 'Kingdom', slug: 'kingdom', categoryGroup: 'Geography', sortOrder: 11 },
  { id: 'sys-region', name: 'Region', slug: 'region', categoryGroup: 'Geography', sortOrder: 12 },
  { id: 'sys-city', name: 'City', slug: 'city', categoryGroup: 'Geography', sortOrder: 13 },
  { id: 'sys-location', name: 'Location', slug: 'location', categoryGroup: 'Geography', sortOrder: 14 },
  { id: 'sys-faction', name: 'Faction', slug: 'faction', categoryGroup: 'Society', sortOrder: 20 },
  { id: 'sys-organisation', name: 'Organisation', slug: 'organisation', categoryGroup: 'Society', sortOrder: 21 },
  { id: 'sys-noble-house', name: 'Noble House', slug: 'noble-house', categoryGroup: 'Society', sortOrder: 22 },
  { id: 'sys-species', name: 'Species', slug: 'species', categoryGroup: 'Bestiary', sortOrder: 30 },
  { id: 'sys-creature', name: 'Creature', slug: 'creature', categoryGroup: 'Bestiary', sortOrder: 31 },
  { id: 'sys-item', name: 'Item', slug: 'item', categoryGroup: 'Items & Lore', sortOrder: 40 },
  { id: 'sys-magic-system', name: 'Magic System', slug: 'magic-system', categoryGroup: 'Items & Lore', sortOrder: 41 },
  { id: 'sys-technology', name: 'Technology', slug: 'technology', categoryGroup: 'Items & Lore', sortOrder: 42 },
  { id: 'sys-religion', name: 'Religion', slug: 'religion', categoryGroup: 'Items & Lore', sortOrder: 43 },
  { id: 'sys-culture', name: 'Culture', slug: 'culture', categoryGroup: 'Items & Lore', sortOrder: 44 },
  { id: 'sys-historical-event', name: 'Historical Event', slug: 'historical-event', categoryGroup: 'Items & Lore', sortOrder: 45 },
];

interface SeedRelationshipType {
  id: string;
  name: string;
  forwardLabel: string;
  inverseLabel: string;
  isSymmetric: number;
  category: string;
}

const DEFAULT_RELATIONSHIP_TYPES: SeedRelationshipType[] = [
  { id: 'rt-parent', name: 'Parent / Child', forwardLabel: 'Parent of', inverseLabel: 'Child of', isSymmetric: 0, category: 'Family' },
  { id: 'rt-sibling', name: 'Sibling', forwardLabel: 'Sibling of', inverseLabel: 'Sibling of', isSymmetric: 1, category: 'Family' },
  { id: 'rt-spouse', name: 'Spouse', forwardLabel: 'Spouse of', inverseLabel: 'Spouse of', isSymmetric: 1, category: 'Family' },
  { id: 'rt-mentor', name: 'Mentor / Student', forwardLabel: 'Mentor of', inverseLabel: 'Student of', isSymmetric: 0, category: 'Social' },
  { id: 'rt-friend', name: 'Friend', forwardLabel: 'Friend of', inverseLabel: 'Friend of', isSymmetric: 1, category: 'Social' },
  { id: 'rt-rival', name: 'Rival', forwardLabel: 'Rival of', inverseLabel: 'Rival of', isSymmetric: 1, category: 'Social' },
  { id: 'rt-enemy', name: 'Enemy', forwardLabel: 'Enemy of', inverseLabel: 'Enemy of', isSymmetric: 1, category: 'Conflict' },
  { id: 'rt-leader', name: 'Leader / Led', forwardLabel: 'Leader of', inverseLabel: 'Led by', isSymmetric: 0, category: 'Political' },
  { id: 'rt-member', name: 'Member', forwardLabel: 'Member of', inverseLabel: 'Has member', isSymmetric: 0, category: 'Political' },
  { id: 'rt-allied', name: 'Allied', forwardLabel: 'Allied with', inverseLabel: 'Allied with', isSymmetric: 1, category: 'Political' },
  { id: 'rt-controls', name: 'Controls', forwardLabel: 'Controls', inverseLabel: 'Controlled by', isSymmetric: 0, category: 'Political' },
  { id: 'rt-located', name: 'Located In', forwardLabel: 'Located in', inverseLabel: 'Contains', isSymmetric: 0, category: 'Geography' },
];

interface SeedAttributeDef {
  id: string;
  entityTypeId: string;
  name: string;
  key: string;
  valueType: string;
  sortOrder: number;
}

const DEFAULT_ATTRIBUTE_DEFS: SeedAttributeDef[] = [
  // Kingdom / City / Location
  { id: 'attr-kingdom-pop', entityTypeId: 'sys-kingdom', name: 'Population', key: 'population', valueType: 'text', sortOrder: 1 },
  { id: 'attr-kingdom-gov', entityTypeId: 'sys-kingdom', name: 'Government', key: 'government', valueType: 'text', sortOrder: 2 },
  { id: 'attr-kingdom-ruler', entityTypeId: 'sys-kingdom', name: 'Ruler', key: 'ruler', valueType: 'text', sortOrder: 3 },
  { id: 'attr-kingdom-climate', entityTypeId: 'sys-kingdom', name: 'Climate', key: 'climate', valueType: 'text', sortOrder: 4 },
  { id: 'attr-kingdom-resources', entityTypeId: 'sys-kingdom', name: 'Resources', key: 'resources', valueType: 'text', sortOrder: 5 },

  { id: 'attr-city-pop', entityTypeId: 'sys-city', name: 'Population', key: 'population', valueType: 'text', sortOrder: 1 },
  { id: 'attr-city-ruler', entityTypeId: 'sys-city', name: 'Ruler', key: 'ruler', valueType: 'text', sortOrder: 2 },
  { id: 'attr-city-climate', entityTypeId: 'sys-city', name: 'Climate', key: 'climate', valueType: 'text', sortOrder: 3 },
  { id: 'attr-city-resources', entityTypeId: 'sys-city', name: 'Resources', key: 'resources', valueType: 'text', sortOrder: 4 },

  { id: 'attr-loc-type', entityTypeId: 'sys-location', name: 'Location Type', key: 'location_type', valueType: 'text', sortOrder: 1 },
  { id: 'attr-loc-climate', entityTypeId: 'sys-location', name: 'Climate', key: 'climate', valueType: 'text', sortOrder: 2 },
  { id: 'attr-loc-control', entityTypeId: 'sys-location', name: 'Political Control', key: 'political_control', valueType: 'text', sortOrder: 3 },

  // Faction
  { id: 'attr-fac-type', entityTypeId: 'sys-faction', name: 'Faction Type', key: 'faction_type', valueType: 'text', sortOrder: 1 },
  { id: 'attr-fac-leader', entityTypeId: 'sys-faction', name: 'Leader', key: 'leader', valueType: 'text', sortOrder: 2 },
  { id: 'attr-fac-territory', entityTypeId: 'sys-faction', name: 'Territory', key: 'territory', valueType: 'text', sortOrder: 3 },
  { id: 'attr-fac-ideology', entityTypeId: 'sys-faction', name: 'Ideology', key: 'ideology', valueType: 'text', sortOrder: 4 },

  // Creature
  { id: 'attr-cre-rank', entityTypeId: 'sys-creature', name: 'Threat Rank', key: 'threat_rank', valueType: 'text', sortOrder: 1 },
  { id: 'attr-cre-habitat', entityTypeId: 'sys-creature', name: 'Habitat', key: 'habitat', valueType: 'text', sortOrder: 2 },
  { id: 'attr-cre-abilities', entityTypeId: 'sys-creature', name: 'Abilities', key: 'abilities', valueType: 'text', sortOrder: 3 },
  { id: 'attr-cre-weaknesses', entityTypeId: 'sys-creature', name: 'Weaknesses', key: 'weaknesses', valueType: 'text', sortOrder: 4 },

  // Item
  { id: 'attr-item-grade', entityTypeId: 'sys-item', name: 'Grade / Rarity', key: 'grade', valueType: 'text', sortOrder: 1 },
  { id: 'attr-item-origin', entityTypeId: 'sys-item', name: 'Origin', key: 'origin', valueType: 'text', sortOrder: 2 },
  { id: 'attr-item-effects', entityTypeId: 'sys-item', name: 'Effects / Properties', key: 'effects', valueType: 'text', sortOrder: 3 },
];

export function seedDefaults(db: Database): void {
  const entityStmt = db.prepare(
    `INSERT OR IGNORE INTO entity_types (id, novel_id, name, slug, category_group, is_system, sort_order)
     VALUES (?, NULL, ?, ?, ?, 1, ?)`
  );
  for (const et of DEFAULT_ENTITY_TYPES) {
    entityStmt.run([et.id, et.name, et.slug, et.categoryGroup, et.sortOrder]);
  }
  entityStmt.free();

  const relStmt = db.prepare(
    `INSERT OR IGNORE INTO relationship_types (id, novel_id, name, forward_label, inverse_label, is_symmetric, category)
     VALUES (?, NULL, ?, ?, ?, ?, ?)`
  );
  for (const rt of DEFAULT_RELATIONSHIP_TYPES) {
    relStmt.run([rt.id, rt.name, rt.forwardLabel, rt.inverseLabel, rt.isSymmetric, rt.category]);
  }
  relStmt.free();

  const attrStmt = db.prepare(
    `INSERT OR IGNORE INTO attribute_definitions (id, entity_type_id, name, key, value_type, options_json, sort_order)
     VALUES (?, ?, ?, ?, ?, '[]', ?)`
  );
  for (const ad of DEFAULT_ATTRIBUTE_DEFS) {
    attrStmt.run([ad.id, ad.entityTypeId, ad.name, ad.key, ad.valueType, ad.sortOrder]);
  }
  attrStmt.free();
}
