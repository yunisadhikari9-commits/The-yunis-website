import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { BlogItem } from '../../types.ts';
import { formatEditorialDate } from '../../lib/router.ts';

const EMPTY_FORM = {
  id: 0,
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverImage: '',
  category: 'Reflections',
  tagsText: '',
  readTimeMinutes: 4,
  language: 'en' as 'en' | 'ne' | 'mixed',
  status: 'draft' as 'draft' | 'published',
};

export function AdminBlogsTab() {
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [editing, setEditing] = useState<typeof EMPTY_FORM | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    authFetch('/api/admin/blogs')
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) throw new Error(d.error || 'Failed to load blogs.');
        setBlogs(d.blogs ?? []);
      })
      .catch((err) => setError(err.message));
  };

  useEffect(load, []);

  const uploadCover = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('isGallery', 'false');
      fd.append('title', editing.title || 'Blog Cover');
      const res = await authFetch('/api/admin/upload', { method: 'POST', body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Upload failed.');
      setEditing({ ...editing, coverImage: d.item.url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        title: editing.title,
        slug: editing.slug || undefined,
        excerpt: editing.excerpt,
        content: editing.content,
        coverImage: editing.coverImage,
        category: editing.category,
        tags: editing.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        readTimeMinutes: editing.readTimeMinutes,
        language: editing.language,
        status: editing.status,
      };
      const url = editing.id ? `/api/admin/blogs/${editing.id}` : '/api/admin/blogs';
      const method = editing.id ? 'PUT' : 'POST';
      const res = await authFetch(url, { method, body: JSON.stringify(payload) });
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
    const res = await authFetch(`/api/admin/blogs/${id}`, { method: 'DELETE' });
    if (res.ok) load();
  };

  if (editing) {
    return (
      <form onSubmit={handleSubmit} className="space-y-5 max-w-3xl">
        <div className="flex items-center justify-between border-b border-[#DFDBD1] dark:border-[#2E2B26] pb-3">
          <h2 className="font-serif text-2xl">{editing.id ? 'Edit Article' : 'New Article'}</h2>
          <button type="button" onClick={() => setEditing(null)} className="text-xs text-[#615D56] hover:underline">
            Cancel
          </button>
        </div>
        {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}

        <input
          required
          value={editing.title}
          onChange={(e) => setEditing({ ...editing, title: e.target.value })}
          placeholder="Article Title"
          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            value={editing.category}
            onChange={(e) => setEditing({ ...editing, category: e.target.value })}
            placeholder="Category"
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
          <select
            value={editing.language}
            onChange={(e) => setEditing({ ...editing, language: e.target.value as 'en' | 'ne' | 'mixed' })}
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          >
            <option value="en">English</option>
            <option value="ne">Nepali</option>
            <option value="mixed">Mixed (EN + NE)</option>
          </select>
          <select
            value={editing.status}
            onChange={(e) => setEditing({ ...editing, status: e.target.value as 'draft' | 'published' })}
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={editing.coverImage}
            onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })}
            placeholder="Cover image URL (or upload)"
            className="flex-1 px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
          <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#DFDBD1] dark:border-[#2E2B26] cursor-pointer rounded-sm whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Uploading...' : 'Upload Cover'}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={uploadCover} />
          </label>
        </div>

        <textarea
          rows={2}
          value={editing.excerpt}
          onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
          placeholder="Short excerpt for article cards and SEO..."
          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
        />
        <textarea
          required
          rows={12}
          value={editing.content}
          onChange={(e) => setEditing({ ...editing, content: e.target.value })}
          placeholder="Write your article here (use ## for section headings and > for quotes)..."
          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm lang-ne"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            value={editing.tagsText}
            onChange={(e) => setEditing({ ...editing, tagsText: e.target.value })}
            placeholder="Tags (comma-separated)"
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
          <input
            type="number"
            min={1}
            max={60}
            value={editing.readTimeMinutes}
            onChange={(e) => setEditing({ ...editing, readTimeMinutes: Number(e.target.value) || 4 })}
            placeholder="Read time (minutes)"
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Article'}
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[#DFDBD1] dark:border-[#2E2B26] pb-4">
        <h2 className="font-serif text-2xl">Blog Posts ({blogs.length})</h2>
        <button
          type="button"
          onClick={() => setEditing(EMPTY_FORM)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm"
        >
          <Plus className="w-3.5 h-3.5" /> New Post
        </button>
      </div>
      {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}

      <div className="divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
        {blogs.map((b) => (
          <div key={b.id} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-xs text-[#615D56] dark:text-[#A6A096] tabular-nums">
                {b.status === 'published' ? 'Published' : 'Draft'} · {b.category}
                {b.publishedAt ? ` · ${formatEditorialDate(b.publishedAt)}` : ''}
              </p>
              <h3 className="font-serif text-xl truncate">{b.title}</h3>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setEditing({
                    id: b.id,
                    title: b.title,
                    slug: b.slug,
                    excerpt: b.excerpt,
                    content: b.content || '',
                    coverImage: b.coverImage,
                    category: b.category,
                    tagsText: (b.tags ?? []).join(', '),
                    readTimeMinutes: b.readTimeMinutes,
                    language: b.language,
                    status: b.status || 'draft',
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(b.id)}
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
