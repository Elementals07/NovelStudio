import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Database } from 'sql.js';
import {
  createAttributeDefinition,
  deleteAttributeDefinition,
  deleteEntity,
  getEntityAttributeValues,
  listAttributeDefinitions,
  setEntityAttributeValue,
  updateEntity,
} from '../../db/repositories/entityRepo';
import { listDocumentsMentioningEntity } from '../../db/repositories/documentRepo';
import { Badge, Button, Input } from '../../design-system/primitives';
import type { AttributeValueType, EntityRecord } from '../../models/entity';
import { playSave } from '../../utils/sound';

interface EntityDetailViewProps {
  db: Database;
  entity: EntityRecord;
  onBack: () => void;
  onChanged: () => void;
}

export function EntityDetailView({
  db,
  entity,
  onBack,
  onChanged,
}: EntityDetailViewProps) {
  const [name, setName] = useState(entity.name);
  const [aliasesText, setAliasesText] = useState(entity.aliases.join(', '));
  const [status, setStatus] = useState(entity.status);
  const [tagsText, setTagsText] = useState(entity.tags.join(', '));
  const [summary, setSummary] = useState(entity.summary);
  const [savedNote, setSavedNote] = useState('');

  const [attrDefs, setAttrDefs] = useState(() =>
    listAttributeDefinitions(db, entity.entityTypeId)
  );
  const [attrValues, setAttrValues] = useState<Record<string, string>>(() =>
    getEntityAttributeValues(db, entity.id)
  );

  // Add custom attribute state
  const [showAddAttr, setShowAddAttr] = useState(false);
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrType, setNewAttrType] = useState<AttributeValueType>('text');

  function handleSaveCore(e: React.FormEvent) {
    e.preventDefault();
    updateEntity(db, entity.id, {
      name,
      aliases: aliasesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      status,
      tags: tagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      summary,
    });
    setSavedNote('Saved.');
    playSave();
    onChanged();
    window.setTimeout(() => setSavedNote(''), 2000);
  }

  function handleAttrChange(attrId: string, val: string) {
    setAttrValues((prev) => ({ ...prev, [attrId]: val }));
    setEntityAttributeValue(db, entity.id, attrId, val);
  }

  function handleAddAttribute(e: React.FormEvent) {
    e.preventDefault();
    if (!newAttrName.trim()) return;
    createAttributeDefinition(db, {
      entityTypeId: entity.entityTypeId,
      name: newAttrName,
      valueType: newAttrType,
    });
    setAttrDefs(listAttributeDefinitions(db, entity.entityTypeId));
    setNewAttrName('');
    setShowAddAttr(false);
  }

  function handleRemoveAttribute(attrId: string) {
    deleteAttributeDefinition(db, attrId);
    setAttrDefs(listAttributeDefinitions(db, entity.entityTypeId));
  }

  function handleDeleteEntity() {
    deleteEntity(db, entity.id);
    onChanged();
    onBack();
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
        <div className="flex items-center gap-2.5">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft size={14} />
            World
          </Button>
          <span className="text-[var(--text-muted)]">/</span>
          <h2 className="font-editorial text-[24px] font-medium m-0">{entity.name}</h2>
          <Badge tone="accent">{entity.entityTypeName ?? 'Entity'}</Badge>
        </div>
        <Button variant="danger" size="sm" onClick={handleDeleteEntity}>
          <Trash2 size={13} />
          Delete
        </Button>
      </div>

      {/* Core Fields */}
      <form
        onSubmit={handleSaveCore}
        className="border border-[var(--border-default)] rounded-[6px] bg-[var(--bg-surface)] p-4 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            id="ent-name"
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            id="ent-status"
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            placeholder="Active, Destroyed, Mythical..."
          />
          <Input
            id="ent-aliases"
            label="Aliases (comma-separated)"
            value={aliasesText}
            onChange={(e) => setAliasesText(e.target.value)}
          />
          <Input
            id="ent-tags"
            label="Tags (comma-separated)"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="ent-summary"
            className="text-[12px] font-medium text-[var(--text-secondary)]"
          >
            Summary / Description
          </label>
          <textarea
            id="ent-summary"
            rows={4}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="p-2.5 rounded-[4px] bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px] focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          {savedNote && (
            <span className="text-[12px] text-[var(--status-success)]">{savedNote}</span>
          )}
          <Button type="submit" variant="primary" size="sm">
            Save Details
          </Button>
        </div>
      </form>

      {/* Typed Category Attributes */}
      <section className="border border-[var(--border-default)] rounded-[6px] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-2">
          <h3 className="text-[13px] font-semibold m-0">
            {entity.entityTypeName ?? 'Category'} Attributes
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAddAttr((v) => !v)}
          >
            <Plus size={13} />
            Add Attribute
          </Button>
        </div>

        {showAddAttr && (
          <form
            onSubmit={handleAddAttribute}
            className="flex flex-wrap items-end gap-2 p-2.5 rounded-[4px] bg-[var(--bg-subtle)] border border-[var(--border-default)]"
          >
            <div className="flex-1 min-w-[160px]">
              <Input
                id="new-attr-name"
                label="Attribute Name"
                value={newAttrName}
                onChange={(e) => setNewAttrName(e.target.value)}
                placeholder="e.g. Danger Level"
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                Type
              </label>
              <select
                value={newAttrType}
                onChange={(e) => setNewAttrType(e.target.value as AttributeValueType)}
                className="h-8 px-2 rounded-[4px] bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px]"
              >
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="boolean">Yes / No</option>
              </select>
            </div>
            <Button type="submit" variant="primary" size="sm">
              Add
            </Button>
          </form>
        )}

        {attrDefs.length === 0 ? (
          <p className="text-[12px] text-[var(--text-muted)] m-0">
            No attributes defined for this category yet. Click &ldquo;Add Attribute&rdquo;
            to customize its fields.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {attrDefs.map((def) => (
              <div key={def.id} className="flex items-end gap-1.5">
                <div className="flex-1">
                  {def.valueType === 'boolean' ? (
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                        {def.name}
                      </label>
                      <select
                        value={attrValues[def.id] ?? ''}
                        onChange={(e) => handleAttrChange(def.id, e.target.value)}
                        className="h-8 px-2.5 rounded-[4px] bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px]"
                      >
                        <option value="">—</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </div>
                  ) : (
                    <Input
                      id={`attr-${def.id}`}
                      label={def.name}
                      type={def.valueType === 'number' ? 'number' : 'text'}
                      value={attrValues[def.id] ?? ''}
                      onChange={(e) => handleAttrChange(def.id, e.target.value)}
                    />
                  )}
                </div>
                <button
                  type="button"
                  title="Remove attribute from category"
                  onClick={() => handleRemoveAttribute(def.id)}
                  className="h-8 px-1.5 text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Automatic Document Backlinks */}
      <section className="border border-[var(--border-default)] rounded-[6px] bg-[var(--bg-surface)] p-4 space-y-2">
        <h3 className="text-[14px] font-medium m-0">Document Backlinks</h3>
        {(() => {
          const backlinks = listDocumentsMentioningEntity(db, entity.id);
          if (backlinks.length === 0) {
            return (
              <p className="text-[12.5px] text-[var(--text-muted)] m-0">
                No documents mention @{entity.name} yet.
              </p>
            );
          }
          return (
            <div className="flex flex-wrap gap-1.5">
              {backlinks.map((doc) => (
                <Badge key={doc.id} tone="accent">
                  {doc.title}
                </Badge>
              ))}
            </div>
          );
        })()}
      </section>
    </div>
  );
}
