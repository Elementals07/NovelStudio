import { Download, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Database } from 'sql.js';
import {
  exportNovelBackup,
  exportWorkspaceBackup,
  triggerFileDownload,
} from '../../db/backup';
import { deleteNovel, updateNovel } from '../../db/repositories/novelRepo';
import { Button, Input } from '../../design-system/primitives';
import type { Novel, NovelStatus } from '../../models/novel';

const STATUS_OPTIONS: NovelStatus[] = [
  'Planning',
  'Drafting',
  'Revising',
  'On Hold',
  'Completed',
];

interface SettingsPageProps {
  db: Database;
  novel: Novel;
  onNovelUpdated: () => void;
  onNovelDeleted: () => void;
}

export function SettingsPage({
  db,
  novel,
  onNovelUpdated,
  onNovelDeleted,
}: SettingsPageProps) {
  const [title, setTitle] = useState(novel.title);
  const [genre, setGenre] = useState(novel.genre);
  const [status, setStatus] = useState<NovelStatus>(novel.status);
  const [language, setLanguage] = useState(novel.language);
  const [targetAudience, setTargetAudience] = useState(novel.targetAudience);
  const [tagsText, setTagsText] = useState(novel.tags.join(', '));
  const [synopsis, setSynopsis] = useState(novel.synopsis);
  const [savedMessage, setSavedMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    updateNovel(db, novel.id, {
      title,
      genre,
      status,
      language,
      targetAudience,
      tags,
      synopsis,
    });
    setSavedMessage('Saved.');
    onNovelUpdated();
    window.setTimeout(() => setSavedMessage(''), 2000);
  }

  function handleExportNovel() {
    const backup = exportNovelBackup(db, novel.id);
    const slug = novel.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    triggerFileDownload(
      `${slug || 'novel'}-backup.json`,
      JSON.stringify(backup, null, 2),
      'application/json'
    );
  }

  function handleExportWorkspace() {
    const backup = exportWorkspaceBackup(db);
    const dateStr = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      `novelstudio-workspace-${dateStr}.json`,
      JSON.stringify(backup, null, 2),
      'application/json'
    );
  }

  function handleExportSqlite() {
    const bytes = db.export();
    const dateStr = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      `novelstudio-${dateStr}.sqlite`,
      bytes,
      'application/x-sqlite3'
    );
  }

  function handleDelete() {
    if (confirmDelete !== novel.title) return;
    deleteNovel(db, novel.id);
    onNovelDeleted();
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <form
        onSubmit={handleSave}
        className="border border-[var(--border-default)] rounded-[6px] bg-[var(--bg-surface)] p-4 space-y-4"
      >
        <h2 className="text-[14px] font-semibold m-0 border-b border-[var(--border-default)] pb-2">
          Novel Metadata
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            id="settings-title"
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Input
            id="settings-genre"
            label="Genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
          />
          <div className="flex flex-col gap-1">
            <label
              htmlFor="settings-status"
              className="text-[12px] font-medium text-[var(--text-secondary)]"
            >
              Status
            </label>
            <select
              id="settings-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as NovelStatus)}
              className="h-8 px-2.5 rounded-[4px] bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px]"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <Input
            id="settings-language"
            label="Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          />
          <Input
            id="settings-audience"
            label="Target Audience"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
            placeholder="e.g. Young Adult, Adult"
          />
          <Input
            id="settings-tags"
            label="Tags (comma-separated)"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="e.g. cultivation, kingdom-building"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="settings-synopsis"
            className="text-[12px] font-medium text-[var(--text-secondary)]"
          >
            Synopsis
          </label>
          <textarea
            id="settings-synopsis"
            rows={4}
            value={synopsis}
            onChange={(e) => setSynopsis(e.target.value)}
            className="p-2.5 rounded-[4px] bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px] focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          {savedMessage && (
            <span className="text-[12px] text-[var(--status-success)]">
              {savedMessage}
            </span>
          )}
          <Button type="submit" variant="primary" size="sm">
            Save Changes
          </Button>
        </div>
      </form>

      {/* Export & Backup */}
      <section className="border border-[var(--border-default)] rounded-[6px] bg-[var(--bg-surface)] p-4 space-y-3">
        <h2 className="text-[14px] font-semibold m-0 border-b border-[var(--border-default)] pb-2">
          Data Export &amp; Backup
        </h2>
        <p className="text-[12px] text-[var(--text-secondary)] m-0">
          All data is stored locally in SQLite. Export portable JSON backups or the raw
          SQLite database file at any time.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportNovel}>
            <Download size={14} />
            Export This Novel (.json)
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportWorkspace}>
            <Download size={14} />
            Export Full Workspace (.json)
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportSqlite}>
            <Download size={14} />
            Download Raw SQLite (.sqlite)
          </Button>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="border border-[var(--border-default)] rounded-[6px] bg-[var(--bg-surface)] p-4 space-y-3">
        <h2 className="text-[14px] font-semibold text-[var(--status-danger)] m-0 border-b border-[var(--border-default)] pb-2">
          Danger Zone
        </h2>
        <p className="text-[12px] text-[var(--text-secondary)] m-0">
          Deleting this novel permanently removes all of its characters, worldbuilding
          entities, progression systems, relationships, arcs, and documents. Type{' '}
          <span className="font-mono font-semibold text-[var(--text-primary)]">
            {novel.title}
          </span>{' '}
          to confirm.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={confirmDelete}
            onChange={(e) => setConfirmDelete(e.target.value)}
            placeholder={novel.title}
            className="flex-1 h-8 px-2.5 rounded-[4px] bg-[var(--bg-canvas)] border border-[var(--border-default)] text-[13px]"
          />
          <Button
            variant="danger"
            size="sm"
            disabled={confirmDelete !== novel.title}
            onClick={handleDelete}
          >
            <Trash2 size={14} />
            Delete Novel
          </Button>
        </div>
      </section>
    </div>
  );
}
