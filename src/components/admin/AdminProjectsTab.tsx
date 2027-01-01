import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { ProjectItem } from '../../types.ts';

const EMPTY_PROJECT = {
  id: 0,
  title: '',
  summary: '',
  description: '',
  category: 'Academic',
  imageUrl: '',
  liveUrl: '',
  repoUrl: '',
  year: '2026',
  status: 'draft' as 'draft' | 'published' | 'archived',
  adminApproved: false,
  featured: false,
  sortOrder: 0,
};

export function AdminProjectsTab() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [editing, setEditing] = useState<typeof EMPTY_PROJECT | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    authFetch('/api/admin/projects')
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) throw new Error(d.error || 'Failed to load projects.');
        setProjects(d.projects ?? []);
      })
      .catch((err) => setError(err.message));
  };

  useEffect(load, []);

  const uploadImg = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('isGallery', 'false');
      fd.append('title', editing.title || 'Project Image');
      const res = await authFetch('/api/admin/upload', { method: 'POST', body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Upload failed.');
      setEditing({ ...editing, imageUrl: d.item.url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError('');
    try {
      const url = editing.id ? `/api/admin/projects/${editing.id}` : '/api/admin/projects';
      const method = editing.id ? 'PUT' : 'POST';
      const res = await authFetch(url, { method, body: JSON.stringify(editing) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Save failed.');
      setEditing(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/admin/projects/${id}`, { method: 'DELETE' });
    if (res.ok) load();
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="space-y-5 max-w-3xl">
        <div className="flex items-center justify-between border-b border-[#DFDBD1] dark:border-[#2E2B26] pb-3">
          <h2 className="font-serif text-2xl">{editing.id ? 'Edit Project' : 'New Project'}</h2>
          <button type="button" onClick={() => setEditing(null)} className="text-xs text-[#615D56] hover:underline">
            Cancel
          </button>
        </div>
        {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}

        <input
          required
          value={editing.title}
          onChange={(e) => setEditing({ ...editing, title: e.target.value })}
          placeholder="Project Title"
          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            value={editing.category}
            onChange={(e) => setEditing({ ...editing, category: e.target.value })}
            placeholder="Category"
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
          <input
            value={editing.year}
            onChange={(e) => setEditing({ ...editing, year: e.target.value })}
            placeholder="Year"
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
          <select
            value={editing.status}
            onChange={(e) => setEditing({ ...editing, status: e.target.value as 'draft' | 'published' | 'archived' })}
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={editing.imageUrl}
            onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
            placeholder="Project image URL"
            className="flex-1 px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
          <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#DFDBD1] dark:border-[#2E2B26] cursor-pointer rounded-sm whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={uploadImg} />
          </label>
        </div>

        <textarea
          rows={2}
          value={editing.summary}
          onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
          placeholder="Concise summary shown on cards..."
          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
        />
        <textarea
          rows={6}
          value={editing.description}
          onChange={(e) => setEditing({ ...editing, description: e.target.value })}
          placeholder="Full project description..."
          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            value={editing.liveUrl}
            onChange={(e) => setEditing({ ...editing, liveUrl: e.target.value })}
            placeholder="Live URL (https://... or /notes)"
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
          <input
            value={editing.repoUrl}
            onChange={(e) => setEditing({ ...editing, repoUrl: e.target.value })}
            placeholder="Repository / Reference URL"
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </div>

        <div className="flex flex-wrap gap-6 pt-1 text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={editing.adminApproved}
              onChange={(e) => setEditing({ ...editing, adminApproved: e.target.checked })}
              className="w-4 h-4 accent-[#1E3A5F]"
            />
            <span>Owner approved for public visibility</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={editing.featured}
              onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              className="w-4 h-4 accent-[#1E3A5F]"
            />
            <span>Feature on homepage</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Project'}
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[#DFDBD1] dark:border-[#2E2B26] pb-4">
        <h2 className="font-serif text-2xl">Projects ({projects.length})</h2>
        <button
          type="button"
          onClick={() => setEditing(EMPTY_PROJECT)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm"
        >
          <Plus className="w-3.5 h-3.5" /> Add Project
        </button>
      </div>
      {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}
      <div className="divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
        {projects.map((p) => (
          <div key={p.id} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-xs text-[#615D56] dark:text-[#A6A096] tabular-nums">
                {p.status} · {p.adminApproved ? 'Approved' : 'Hidden (unapproved)'} · {p.category} · {p.year}
              </p>
              <h3 className="font-serif text-xl truncate">{p.title}</h3>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing({ ...p })}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(p.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#DFDBD1] dark:border-[#2E2B26] text-red-700 dark:text-red-400 rounded-sm"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
