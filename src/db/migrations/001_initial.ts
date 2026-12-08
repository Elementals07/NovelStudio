export const MIGRATION_001_ID = '001_initial';

export const MIGRATION_001_SQL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  id TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS novels (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  synopsis TEXT NOT NULL DEFAULT '',
  genre TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Planning',
  language TEXT NOT NULL DEFAULT 'English',
  target_audience TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  custom_metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS entity_types (
  id TEXT PRIMARY KEY,
  novel_id TEXT REFERENCES novels(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  category_group TEXT NOT NULL DEFAULT 'World',
  is_system INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS attribute_definitions (
  id TEXT PRIMARY KEY,
  entity_type_id TEXT NOT NULL REFERENCES entity_types(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  key TEXT NOT NULL,
  value_type TEXT NOT NULL DEFAULT 'text',
  options_json TEXT NOT NULL DEFAULT '[]',
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE(entity_type_id, key)
);

CREATE TABLE IF NOT EXISTS entities (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  entity_type_id TEXT NOT NULL REFERENCES entity_types(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  aliases_json TEXT NOT NULL DEFAULT '[]',
  summary TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active',
  tags_json TEXT NOT NULL DEFAULT '[]',
  image_data TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_entities_novel_type ON entities(novel_id, entity_type_id);

CREATE TABLE IF NOT EXISTS entity_attribute_values (
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  attribute_id TEXT NOT NULL REFERENCES attribute_definitions(id) ON DELETE CASCADE,
  value_text TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (entity_id, attribute_id)
);

CREATE TABLE IF NOT EXISTS character_profiles (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id) ON DELETE CASCADE,
  gender TEXT NOT NULL DEFAULT '',
  age TEXT NOT NULL DEFAULT '',
  species TEXT NOT NULL DEFAULT '',
  appearance TEXT NOT NULL DEFAULT '',
  background TEXT NOT NULL DEFAULT '',
  biography TEXT NOT NULL DEFAULT '',
  personality_traits TEXT NOT NULL DEFAULT '',
  behavior TEXT NOT NULL DEFAULT '',
  strengths TEXT NOT NULL DEFAULT '',
  weaknesses TEXT NOT NULL DEFAULT '',
  motivations TEXT NOT NULL DEFAULT '',
  fears TEXT NOT NULL DEFAULT '',
  beliefs TEXT NOT NULL DEFAULT '',
  personal_goals TEXT NOT NULL DEFAULT '',
  story_role TEXT NOT NULL DEFAULT '',
  affiliation TEXT NOT NULL DEFAULT '',
  first_appearance TEXT NOT NULL DEFAULT '',
  character_arc TEXT NOT NULL DEFAULT '',
  secrets TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS progression_systems (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  uses_levels INTEGER NOT NULL DEFAULT 0,
  uses_sub_stages INTEGER NOT NULL DEFAULT 1,
  sub_stages_json TEXT NOT NULL DEFAULT '["Early","Mid","Late","Peak"]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS progression_ranks (
  id TEXT PRIMARY KEY,
  system_id TEXT NOT NULL REFERENCES progression_systems(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL,
  rank_number INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  requirements TEXT NOT NULL DEFAULT '',
  breakthrough_conditions TEXT NOT NULL DEFAULT '',
  benefits TEXT NOT NULL DEFAULT '',
  limitations TEXT NOT NULL DEFAULT '',
  unlockable_abilities_json TEXT NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_progression_ranks_order ON progression_ranks(system_id, sort_order, rank_number);

CREATE TABLE IF NOT EXISTS character_progression_tracks (
  id TEXT PRIMARY KEY,
  character_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  system_id TEXT NOT NULL REFERENCES progression_systems(id) ON DELETE CASCADE,
  current_rank_id TEXT REFERENCES progression_ranks(id) ON DELETE SET NULL,
  current_sub_stage TEXT NOT NULL DEFAULT '',
  current_level INTEGER,
  notes TEXT NOT NULL DEFAULT '',
  UNIQUE(character_id, system_id)
);

CREATE TABLE IF NOT EXISTS progression_events (
  id TEXT PRIMARY KEY,
  track_id TEXT NOT NULL REFERENCES character_progression_tracks(id) ON DELETE CASCADE,
  previous_rank_id TEXT REFERENCES progression_ranks(id) ON DELETE SET NULL,
  new_rank_id TEXT REFERENCES progression_ranks(id) ON DELETE SET NULL,
  previous_level INTEGER,
  new_level INTEGER,
  event_date_or_arc TEXT NOT NULL DEFAULT '',
  is_failed_attempt INTEGER NOT NULL DEFAULT 0,
  requirements_fulfilled TEXT NOT NULL DEFAULT '',
  abilities_unlocked TEXT NOT NULL DEFAULT '',
  attribute_changes TEXT NOT NULL DEFAULT '',
  equipment_changes TEXT NOT NULL DEFAULT '',
  costs_consequences TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS relationship_types (
  id TEXT PRIMARY KEY,
  novel_id TEXT REFERENCES novels(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  forward_label TEXT NOT NULL,
  inverse_label TEXT NOT NULL,
  is_symmetric INTEGER NOT NULL DEFAULT 0,
  category TEXT NOT NULL DEFAULT 'General'
);

CREATE TABLE IF NOT EXISTS relationships (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  source_entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  target_entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  relationship_type_id TEXT NOT NULL REFERENCES relationship_types(id) ON DELETE RESTRICT,
  description TEXT NOT NULL DEFAULT '',
  start_event TEXT NOT NULL DEFAULT '',
  end_event TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active',
  strength INTEGER DEFAULT 3,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  CHECK (source_entity_id != target_entity_id),
  UNIQUE(source_entity_id, target_entity_id, relationship_type_id)
);

CREATE TABLE IF NOT EXISTS story_arcs (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  parent_arc_id TEXT REFERENCES story_arcs(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  central_conflict TEXT NOT NULL DEFAULT '',
  main_objective TEXT NOT NULL DEFAULT '',
  beginning_conditions TEXT NOT NULL DEFAULT '',
  expected_outcome TEXT NOT NULL DEFAULT '',
  consequences TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Planned',
  estimated_chapter_range TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS arc_entities (
  arc_id TEXT NOT NULL REFERENCES story_arcs(id) ON DELETE CASCADE,
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  role_note TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (arc_id, entity_id)
);

CREATE TABLE IF NOT EXISTS timeline_events (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  date_label TEXT NOT NULL DEFAULT '',
  is_approximate INTEGER NOT NULL DEFAULT 0,
  duration TEXT NOT NULL DEFAULT '',
  location_entity_id TEXT REFERENCES entities(id) ON DELETE SET NULL,
  arc_id TEXT REFERENCES story_arcs(id) ON DELETE SET NULL,
  consequences TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS timeline_event_entities (
  event_id TEXT NOT NULL REFERENCES timeline_events(id) ON DELETE CASCADE,
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, entity_id)
);

CREATE TABLE IF NOT EXISTS foreshadowing_entries (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  initial_clue TEXT NOT NULL DEFAULT '',
  setup_location TEXT NOT NULL DEFAULT '',
  setup_event_id TEXT REFERENCES timeline_events(id) ON DELETE SET NULL,
  expected_payoff TEXT NOT NULL DEFAULT '',
  payoff_event_id TEXT REFERENCES timeline_events(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'Planned',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS foreshadowing_links (
  foreshadowing_id TEXT NOT NULL REFERENCES foreshadowing_entries(id) ON DELETE CASCADE,
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  PRIMARY KEY (foreshadowing_id, entity_id)
);

CREATE TABLE IF NOT EXISTS terms (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  term TEXT NOT NULL,
  definition TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'General',
  aliases_json TEXT NOT NULL DEFAULT '[]',
  first_appearance TEXT NOT NULL DEFAULT '',
  sort_order INTEGER,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS document_folders (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  parent_folder_id TEXT REFERENCES document_folders(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  folder_id TEXT REFERENCES document_folders(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  content_markdown TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS document_entity_links (
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  PRIMARY KEY (document_id, entity_id)
);

CREATE TABLE IF NOT EXISTS novel_shared_entities (
  novel_id TEXT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
  entity_id TEXT NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  shared_at TEXT NOT NULL,
  PRIMARY KEY (novel_id, entity_id)
);
`;
