import { AtSign, FileText, Folder, FolderPlus, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import {
  createDocument,
  createDocumentFolder,
  deleteDocument,
  deleteDocumentFolder,
  listDocumentFolders,
  listDocuments,
  updateDocument,
} from '../../db/repositories/documentRepo';
import { listEntities } from '../../db/repositories/entityRepo';
import { Badge, Button, EmptyState, Input } from '../../design-system/primitives';
import type { DocumentFolder, DocumentRecord } from '../../models/document';
import { playSave, playTap } from '../../utils/sound';

interface DocumentsPageProps {
  db: Database;
  novelId: string;
}

export function DocumentsPage({ db, novelId }: DocumentsPageProps) {
  const [revision, setRevision] = useState(0);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  // Create Folder
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [parentFolderId, setParentFolderId] = useState('');

  // Create Document
  const [showNewDoc, setShowNewDoc] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');

  // Active editor state
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [savedNote, setSavedNote] = useState('');
  const [showMentionPicker, setShowMentionPicker] = useState(false);

  const folders = useMemo(
    () => listDocumentFolders(db, novelId),
    [db, novelId, revision]
  );
  const documents = useMemo(
    () => listDocuments(db, novelId),
    [db, novelId, revision]
  );
  const entities = useMemo(() => listEntities(db, novelId), [db, novelId, revision]);

  const activeDoc: DocumentRecord | null = useMemo(() => {
    if (!selectedDocId) return null;
    return documents.find((d) => d.id === selectedDocId) ?? null;
  }, [documents, selectedDocId]);

  const visibleDocs = useMemo(() => {
    if (selectedFolderId === null) return documents;
    return documents.filter((d) => d.folderId === selectedFolderId);
  }, [documents, selectedFolderId]);

  function openDoc(doc: DocumentRecord) {
    playTap();
    setSelectedDocId(doc.id);
    setEditTitle(doc.title);
    setEditContent(doc.contentMarkdown);
    setSavedNote('');
  }

  function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!folderName.trim()) return;
    createDocumentFolder(db, {
      novelId,
      name: folderName,
      parentFolderId: parentFolderId || null,
    });
    playSave();
    setShowNewFolder(false);
    setFolderName('');
    setParentFolderId('');
    setRevision((r) => r + 1);
  }

  function handleCreateDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!newDocTitle.trim()) return;
    const created = createDocument(db, {
      novelId,
      title: newDocTitle,
      folderId: selectedFolderId,
    });
    playSave();
    setShowNewDoc(false);
    setNewDocTitle('');
    setRevision((r) => r + 1);
    openDoc(created);
  }

  function handleSaveDoc(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!activeDoc || !editTitle.trim()) return;
    updateDocument(db, activeDoc.id, {
      title: editTitle,
      contentMarkdown: editContent,
    });
    playSave();
    setSavedNote('Saved');
    setRevision((r) => r + 1);
    window.setTimeout(() => setSavedNote(''), 2000);
  }

  function insertMention(entityName: string) {
    setEditContent((prev) => {
      const sep = prev && !prev.endsWith(' ') && !prev.endsWith('\n') ? ' ' : '';
      return `${prev}${sep}@${entityName} `;
    });
    setShowMentionPicker(false);
  }

  const entityById = useMemo(() => {
    const map: Record<string, { name: string; typeName?: string }> = {};
    for (const e of entities) {
      map[e.id] = { name: e.name, typeName: e.entityTypeName };
    }
    return map;
  }, [entities]);

  function renderFolderTree(parentId: string | null, depth = 0): React.ReactNode {
    const children = folders.filter((f: DocumentFolder) => f.parentFolderId === parentId);
    return children.map((folder) => {
      const active = selectedFolderId === folder.id;
      return (
        <div key={folder.id}>
          <div
            style={{ paddingLeft: `${10 + depth * 14}px` }}
            onClick={() => {
              playTap();
              setSelectedFolderId(folder.id);
            }}
            className={`flex items-center justify-between gap-1 pr-2 py-1.5 rounded-[8px] text-[12.5px] cursor-pointer transition-colors ${
              active
                ? 'bg-[var(--accent-subtle)] text-[var(--text-primary)] font-medium'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Folder size={13} />
              <span className="truncate">{folder.name}</span>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                deleteDocumentFolder(db, folder.id);
                if (selectedFolderId === folder.id) setSelectedFolderId(null);
                setRevision((r) => r + 1);
              }}
              className="text-[var(--text-muted)] hover:text-[var(--status-danger)] p-0.5 cursor-pointer"
            >
              <Trash2 size={11} />
            </button>
          </div>
          {renderFolderTree(folder.id, depth + 1)}
        </div>
      );
    });
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[32px] font-semibold text-[var(--text-primary)] m-0 leading-tight">
            Documents & Writing Desk
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] m-0 mt-1">
            Distraction-free drafts & lore essays with @mention canonical links and automatic backlinks.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button size="sm" onClick={() => setShowNewFolder(true)}>
            <FolderPlus size={14} />
            New Folder
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShowNewDoc(true)}>
            <Plus size={14} />
            New Document
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start">
        {/* Left Tree: Folders + Documents */}
        <div
          style={{ boxShadow: 'var(--shadow-card)' }}
          className="border border-[var(--border-default)] rounded-[16px] bg-[var(--bg-surface)] p-3.5 space-y-3"
        >
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setSelectedFolderId(null)}
              className={`w-full text-left px-3 py-2 rounded-[10px] text-[14px] cursor-pointer transition-colors ${
                selectedFolderId === null
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              All Documents ({documents.length})
            </button>
            {renderFolderTree(null)}
          </div>

          <div className="border-t border-[var(--border-default)] pt-3 space-y-1">
            <div className="px-2.5 text-[12px] font-semibold text-[var(--text-muted)]">
              Files
            </div>
            {visibleDocs.length === 0 ? (
              <p className="px-2.5 text-[13px] text-[var(--text-muted)] m-0">
                No documents in this folder.
              </p>
            ) : (
              visibleDocs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => openDoc(doc)}
                  className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-[10px] text-[14px] cursor-pointer transition-colors ${
                    activeDoc?.id === doc.id
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <FileText size={14} className="shrink-0" />
                  <span className="truncate">{doc.title}</span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right Editor */}
        {!activeDoc ? (
          <EmptyState
            title={
              documents.length === 0
                ? 'No documents yet'
                : 'Select a document to write'
            }
            description="Write scenes, lore essays, or outlines in Markdown. Use @EntityName to link canonical records without duplicating bios."
            action={
              <Button variant="primary" onClick={() => setShowNewDoc(true)}>
                <Plus size={15} />
                Create Document
              </Button>
            }
          />
        ) : (
          <form
            onSubmit={handleSaveDoc}
            style={{ boxShadow: 'var(--shadow-card)' }}
            className="border border-[var(--border-default)] rounded-[18px] bg-[var(--bg-surface)] p-6 md:p-8 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-4">
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="font-editorial text-[26px] font-semibold bg-transparent border-none outline-none flex-1 min-w-[220px] text-[var(--text-primary)]"
              />
              <div className="flex items-center gap-2">
                {savedNote && (
                  <span className="px-3 py-1 rounded-full bg-[rgba(5,150,105,0.12)] text-[12.5px] font-semibold text-[var(--status-success)] animate-pop-in">
                    {savedNote}
                  </span>
                )}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setShowMentionPicker((v) => !v)}
                >
                  <AtSign size={13} />
                  Mention Entity
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    deleteDocument(db, activeDoc.id);
                    setSelectedDocId(null);
                    setRevision((r) => r + 1);
                  }}
                  className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                  title="Delete document"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {showMentionPicker && entities.length > 0 && (
              <div className="p-3 rounded-[10px] bg-[var(--bg-subtle)] border border-[var(--border-default)] space-y-2">
                <div className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                  Click an entity to insert an @mention link:
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {entities.map((ent) => (
                    <button
                      key={ent.id}
                      type="button"
                      onClick={() => insertMention(ent.name)}
                      className="px-2.5 py-0.5 rounded-full text-[11.5px] bg-[var(--bg-surface)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] cursor-pointer"
                    >
                      @{ent.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <textarea
              rows={18}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              placeholder="Write in Markdown... Use @EntityName to create automatic backlinks."
              className="w-full p-5 rounded-[14px] bg-[var(--bg-canvas)] border border-[var(--border-default)] text-[16px] leading-[1.75] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)] transition-all"
            />

            {activeDoc.linkedEntityIds.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-default)] space-y-1.5">
                <div className="text-[11.5px] font-medium text-[var(--text-secondary)]">
                  Canonical Entities Mentioned
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeDoc.linkedEntityIds.map((eid) => (
                    <Badge key={eid} tone="accent">
                      @{entityById[eid]?.name ?? eid}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </form>
        )}
      </div>

      {/* New Folder Modal */}
      {showNewFolder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleCreateFolder}
            className="w-full max-w-sm rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg space-y-3"
          >
            <h2 className="font-editorial text-[20px] font-medium m-0">New Folder</h2>
            <Input
              label="Folder Name *"
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              autoFocus
              required
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                Parent Folder
              </label>
              <select
                value={parentFolderId}
                onChange={(e) => setParentFolderId(e.target.value)}
                className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
              >
                <option value="">Root</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setShowNewFolder(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Create Folder
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* New Document Modal */}
      {showNewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleCreateDoc}
            className="w-full max-w-sm rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg space-y-3"
          >
            <h2 className="font-editorial text-[20px] font-medium m-0">
              New Document
            </h2>
            <Input
              label="Title *"
              value={newDocTitle}
              onChange={(e) => setNewDocTitle(e.target.value)}
              placeholder="e.g. Prologue Draft, Magic Theory"
              autoFocus
              required
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setShowNewDoc(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Create
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
