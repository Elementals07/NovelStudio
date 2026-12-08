import { ArrowLeft, Check, Plus, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import type { Database } from 'sql.js';
import { deleteCharacter, updateCharacter } from '../../db/repositories/characterRepo';
import {
  createAttributeDefinition,
  deleteAttributeDefinition,
  getEntityAttributeValues,
  listAttributeDefinitions,
  setEntityAttributeValue,
} from '../../db/repositories/entityRepo';
import { Badge, Button, Input } from '../../design-system/primitives';
import type { CharacterProfile, CharacterRecord } from '../../models/character';
import type { AttributeValueType } from '../../models/entity';
import { playSave, playTap } from '../../utils/sound';
import { CharacterProgressionPanel } from './CharacterProgressionPanel';
import { CharacterRelationshipsPanel } from './CharacterRelationshipsPanel';

type CharacterTab =
  | 'identity'
  | 'personality'
  | 'story'
  | 'progression'
  | 'relationships'
  | 'notes';

interface CharacterDetailViewProps {
  db: Database;
  character: CharacterRecord;
  onBack: () => void;
  onChanged: () => void;
}

const TABS: Array<{ id: CharacterTab; label: string }> = [
  { id: 'identity', label: 'Identity' },
  { id: 'personality', label: 'Personality' },
  { id: 'story', label: 'Story' },
  { id: 'progression', label: 'Progression' },
  { id: 'relationships', label: 'Relationships' },
  { id: 'notes', label: 'Notes' },
];

const ROLE_SUGGESTIONS = [
  'Protagonist',
  'Deuteragonist',
  'Antagonist',
  'Mentor',
  'Ally',
  'Rival',
  'Supporting',
];

function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[13px] font-semibold text-[var(--text-secondary)]">
        {label}
      </label>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3.5 py-2.5 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14.5px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)] transition-all"
      />
    </div>
  );
}

export function CharacterDetailView({
  db,
  character,
  onBack,
  onChanged,
}: CharacterDetailViewProps) {
  const [activeTab, setActiveTab] = useState<CharacterTab>('identity');

  // Core entity fields
  const [name, setName] = useState(character.name);
  const [aliasesText, setAliasesText] = useState(character.aliases.join(', '));
  const [status, setStatus] = useState(character.status);
  const [tagsText, setTagsText] = useState(character.tags.join(', '));
  const [summary, setSummary] = useState(character.summary);
  const [imageData, setImageData] = useState<string | null>(character.imageData);

  // Profile fields
  const [profile, setProfile] = useState<CharacterProfile>(character.profile);
  const [savedNote, setSavedNote] = useState('');

  // Custom attributes for sys-character
  const [attrDefs, setAttrDefs] = useState(() =>
    listAttributeDefinitions(db, character.entityTypeId)
  );
  const [attrValues, setAttrValues] = useState<Record<string, string>>(() =>
    getEntityAttributeValues(db, character.id)
  );
  const [showAddAttr, setShowAddAttr] = useState(false);
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrType, setNewAttrType] = useState<AttributeValueType>('text');

  function patchProfile<K extends keyof CharacterProfile>(
    key: K,
    value: CharacterProfile[K]
  ) {
    setProfile((prev) => ({ ...prev, [key]: value }));
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageData(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSave(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!name.trim()) return;
    updateCharacter(db, character.id, {
      name: name.trim(),
      aliases: aliasesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      status: status.trim() || 'Active',
      tags: tagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      summary,
      imageData,
      profile,
    });
    playSave();
    setSavedNote('Saved');
    onChanged();
    window.setTimeout(() => setSavedNote(''), 2000);
  }

  function handleDelete() {
    deleteCharacter(db, character.id);
    onChanged();
    onBack();
  }

  function handleAttrChange(attrId: string, val: string) {
    setAttrValues((prev) => ({ ...prev, [attrId]: val }));
    setEntityAttributeValue(db, character.id, attrId, val);
  }

  function handleAddAttribute(e: React.FormEvent) {
    e.preventDefault();
    if (!newAttrName.trim()) return;
    createAttributeDefinition(db, {
      entityTypeId: character.entityTypeId,
      name: newAttrName,
      valueType: newAttrType,
    });
    setAttrDefs(listAttributeDefinitions(db, character.entityTypeId));
    setNewAttrName('');
    setShowAddAttr(false);
  }

  function handleRemoveAttribute(attrId: string) {
    deleteAttributeDefinition(db, attrId);
    setAttrDefs(listAttributeDefinitions(db, character.entityTypeId));
  }

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-up">
      {/* Dossier Header Card */}
      <div
        style={{ boxShadow: 'var(--shadow-card)' }}
        className="rounded-[20px] border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden"
      >
        <div className="h-2 w-full bg-[var(--mod-characters)]" />
        <div className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft size={15} />
              Characters
            </Button>

            <div className="w-14 h-14 rounded-[16px] overflow-hidden border border-[rgba(232,93,74,0.25)] bg-[rgba(232,93,74,0.11)] flex items-center justify-center shrink-0">
              {imageData ? (
                <img
                  src={imageData}
                  alt={name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-editorial text-[22px] font-semibold text-[var(--mod-characters)]">
                  {initials || '?'}
                </span>
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-editorial text-[28px] font-semibold m-0 truncate leading-tight">
                  {name || 'Unnamed Character'}
                </h2>
                {profile.storyRole && <Badge tone="coral">{profile.storyRole}</Badge>}
                <Badge tone={status.toLowerCase() === 'active' ? 'mint' : 'neutral'}>
                  {status || 'Active'}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13.5px] text-[var(--text-secondary)]">
                {aliasesText.trim() && (
                  <span className="italic text-[var(--text-muted)]">
                    Aliases: {aliasesText}
                  </span>
                )}
                {(profile.affiliation || profile.species) && (
                  <span>
                    {[profile.species, profile.affiliation].filter(Boolean).join(' · ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {savedNote && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[rgba(5,150,105,0.12)] text-[var(--status-success)] text-[13px] font-semibold animate-pop-in">
                <Check size={13} strokeWidth={2.5} />
                {savedNote}
              </span>
            )}
            <Button variant="primary" size="sm" onClick={() => handleSave()}>
              Save Changes
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete}>
              <Trash2 size={14} />
              Delete
            </Button>
          </div>
        </div>
      </div>

      {/* Progressive Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-default)] pb-3.5">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playTap();
                setActiveTab(tab.id);
              }}
              className={`h-9 px-4 rounded-full text-[13.5px] font-semibold transition-all duration-150 cursor-pointer border active:scale-[0.97] ${
                active
                  ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-2xs'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-default)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <form key={activeTab} onSubmit={handleSave} className="space-y-5 animate-fade-up">
        {activeTab === 'identity' && (
          <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-default)]">
              <div>
                <h3 className="font-editorial text-[18px] font-medium m-0">
                  Identity & Appearance
                </h3>
                <p className="text-[12px] text-[var(--text-muted)] m-0 mt-0.5">
                  All fields besides Name are optional — leave blanks until you discover them.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors">
                <Upload size={13} />
                {imageData ? 'Change Portrait' : 'Upload Portrait'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <Input
                label="Canonical Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                label="Aliases (comma-separated)"
                value={aliasesText}
                onChange={(e) => setAliasesText(e.target.value)}
                placeholder="Titles, nicknames, secret names"
              />
              <Input
                label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                placeholder="Active, Deceased, Missing, Retired"
              />
              <Input
                label="Tags (comma-separated)"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="royal-court, mage, pov"
              />
              <Input
                label="Gender / Pronouns"
                value={profile.gender}
                onChange={(e) => patchProfile('gender', e.target.value)}
                placeholder="Optional"
              />
              <Input
                label="Age"
                value={profile.age}
                onChange={(e) => patchProfile('age', e.target.value)}
                placeholder="e.g. 24, Unknown, Ageless"
              />
              <Input
                label="Species / Lineage"
                value={profile.species}
                onChange={(e) => patchProfile('species', e.target.value)}
                placeholder="e.g. Human, Fae, Automaton"
              />
            </div>

            <TextAreaField
              label="Short Summary"
              value={summary}
              onChange={setSummary}
              rows={2}
              placeholder="One- or two-sentence dossier overview shown on cards and search results..."
            />

            <TextAreaField
              label="Appearance"
              value={profile.appearance}
              onChange={(v) => patchProfile('appearance', v)}
              rows={3}
              placeholder="Physical traits, attire, scars, bearing..."
            />

            <TextAreaField
              label="Background"
              value={profile.background}
              onChange={(v) => patchProfile('background', v)}
              rows={3}
              placeholder="Upbringing, origins, formative events..."
            />

            <TextAreaField
              label="Biography"
              value={profile.biography}
              onChange={(v) => patchProfile('biography', v)}
              rows={5}
              placeholder="Canonical life history..."
            />
          </div>
        )}

        {activeTab === 'personality' && (
          <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-5 space-y-4">
            <div>
              <h3 className="font-editorial text-[18px] font-medium m-0">
                Personality & Inner Life
              </h3>
              <p className="text-[12px] text-[var(--text-muted)] m-0 mt-0.5">
                Fill in what shapes their choices and voice.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <TextAreaField
                label="Personality Traits"
                value={profile.personalityTraits}
                onChange={(v) => patchProfile('personalityTraits', v)}
                placeholder="Stoic, observant, wry..."
              />
              <TextAreaField
                label="Behavior & Mannerisms"
                value={profile.behavior}
                onChange={(v) => patchProfile('behavior', v)}
                placeholder="Habits, speech cadence, tells..."
              />
              <TextAreaField
                label="Strengths"
                value={profile.strengths}
                onChange={(v) => patchProfile('strengths', v)}
                placeholder="Skills, virtues, advantages..."
              />
              <TextAreaField
                label="Weaknesses & Flaws"
                value={profile.weaknesses}
                onChange={(v) => patchProfile('weaknesses', v)}
                placeholder="Blind spots, vulnerabilities..."
              />
              <TextAreaField
                label="Motivations"
                value={profile.motivations}
                onChange={(v) => patchProfile('motivations', v)}
                placeholder="What drives them forward..."
              />
              <TextAreaField
                label="Fears"
                value={profile.fears}
                onChange={(v) => patchProfile('fears', v)}
                placeholder="What they avoid or dread..."
              />
              <TextAreaField
                label="Beliefs & Worldview"
                value={profile.beliefs}
                onChange={(v) => patchProfile('beliefs', v)}
                placeholder="Core philosophy, oaths, faith..."
              />
              <TextAreaField
                label="Personal Goals"
                value={profile.personalGoals}
                onChange={(v) => patchProfile('personalGoals', v)}
                placeholder="Short- and long-term aims..."
              />
            </div>
          </div>
        )}

        {activeTab === 'story' && (
          <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-5 space-y-4">
            <div>
              <h3 className="font-editorial text-[18px] font-medium m-0">
                Narrative Role & Arc
              </h3>
              <p className="text-[12px] text-[var(--text-muted)] m-0 mt-0.5">
                Define how this character fits into your story structure.
              </p>
            </div>

            <div className="space-y-1.5">
              <Input
                label="Story Role"
                value={profile.storyRole}
                onChange={(e) => patchProfile('storyRole', e.target.value)}
                placeholder="e.g. Protagonist, Antagonist, Mentor"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {ROLE_SUGGESTIONS.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => patchProfile('storyRole', role)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] border transition-colors cursor-pointer ${
                      profile.storyRole === role
                        ? 'bg-[var(--accent-subtle)] text-[var(--text-primary)] border-[var(--accent-primary)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-default)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <Input
                label="Affiliation / Faction"
                value={profile.affiliation}
                onChange={(e) => patchProfile('affiliation', e.target.value)}
                placeholder="Order, house, guild, nation..."
              />
              <Input
                label="First Appearance"
                value={profile.firstAppearance}
                onChange={(e) => patchProfile('firstAppearance', e.target.value)}
                placeholder="Arc, scene, or incident reference"
              />
            </div>

            <TextAreaField
              label="Character Arc"
              value={profile.characterArc}
              onChange={(v) => patchProfile('characterArc', v)}
              rows={5}
              placeholder="How they change—or resist change—across the story..."
            />
          </div>
        )}

        {activeTab === 'progression' && (
          <CharacterProgressionPanel
            db={db}
            novelId={character.novelId}
            characterId={character.id}
          />
        )}

        {activeTab === 'relationships' && (
          <CharacterRelationshipsPanel
            db={db}
            novelId={character.novelId}
            entityId={character.id}
          />
        )}

        {activeTab === 'notes' && (
          <div className="space-y-4">
            <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-5 space-y-3">
              <h3 className="font-editorial text-[18px] font-medium m-0">
                Secrets & Author Notes
              </h3>
              <TextAreaField
                label="Secrets / Hidden Truths"
                value={profile.secrets}
                onChange={(v) => patchProfile('secrets', v)}
                rows={4}
                placeholder="Plot twists, hidden motives, or truths unknown to other characters..."
              />
            </div>

            <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-[18px] font-medium m-0">
                  Custom Character Attributes
                </h3>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setShowAddAttr((v) => !v)}
                >
                  <Plus size={13} />
                  Add Attribute
                </Button>
              </div>

              {showAddAttr && (
                <div className="flex flex-wrap items-end gap-2 p-3 rounded-[10px] bg-[var(--bg-subtle)] border border-[var(--border-default)]">
                  <div className="flex-1 min-w-[160px]">
                    <Input
                      label="Attribute Name"
                      value={newAttrName}
                      onChange={(e) => setNewAttrName(e.target.value)}
                      placeholder="e.g. Voice Claim, Affinity"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                      Type
                    </label>
                    <select
                      value={newAttrType}
                      onChange={(e) => setNewAttrType(e.target.value as AttributeValueType)}
                      className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px] text-[var(--text-primary)]"
                    >
                      <option value="text">Text</option>
                      <option value="number">Number</option>
                      <option value="boolean">Yes / No</option>
                    </select>
                  </div>
                  <Button type="button" variant="primary" size="sm" onClick={handleAddAttribute}>
                    Add
                  </Button>
                </div>
              )}

              {attrDefs.length === 0 ? (
                <p className="text-[12.5px] text-[var(--text-muted)] m-0">
                  No custom character attributes defined yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {attrDefs.map((def) => (
                    <div key={def.id} className="flex items-end gap-2">
                      <div className="flex-1">
                        <Input
                          label={def.name}
                          value={attrValues[def.id] ?? ''}
                          onChange={(e) => handleAttrChange(def.id, e.target.value)}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttribute(def.id)}
                        className="h-9 w-9 inline-flex items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                        title="Remove attribute"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
