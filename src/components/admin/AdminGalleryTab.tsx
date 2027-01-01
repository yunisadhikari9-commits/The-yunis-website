import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { GalleryItem } from '../../types.ts';

export function AdminGalleryTab() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Everyday');
  const [capturedDate, setCapturedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    authFetch('/api/admin/media')
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) throw new Error(d.error || 'Failed to load gallery.');
        setItems((d.items ?? []).filter((m: GalleryItem) => m.isGallery));
      })
      .catch((err) => setError(err.message));
  };

  useEffect(load, []);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please pick a photo from your device.');
      return;
    }
    setUploading(true);
    setError('');
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      fd.append('isGallery', 'true');
      fd.append('title', title || 'Untitled Frame');
      fd.append('description', description);
      fd.append('category', category);
      fd.append('capturedDate', capturedDate);
      const res = await authFetch('/api/admin/upload', { method: 'POST', body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Upload failed.');
      setTitle('');
      setDescription('');
      setSelectedFile(null);
      setMsg('Photo uploaded to gallery.');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    await authFetch(`/api/admin/media/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-10">
      <form onSubmit={handleUpload} className="space-y-4 max-w-2xl pb-8 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
        <h2 className="font-serif text-2xl">Upload Photo from Android / Desktop</h2>
        {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}
        {msg && <p className="text-sm text-[#1E3A5F] dark:text-[#7FA3C7]">{msg}</p>}

        <label className="flex flex-col items-center justify-center gap-2 p-6 border border-dashed border-[#C7C1B5] dark:border-[#3D3932] cursor-pointer hover:bg-[#EFECE4]/50 dark:hover:bg-[#1E1C19] rounded-sm text-sm">
          <Upload className="w-5 h-5 text-[#615D56] dark:text-[#A6A096]" />
          <span>{selectedFile ? selectedFile.name : 'Tap to select or capture photo (JPG, PNG, WebP)'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e: ChangeEvent<HTMLInputElement>) => setSelectedFile(e.target.files?.[0] ?? null)}
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Photo Title"
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="date"
            value={capturedDate}
            onChange={(e) => setCapturedDate(e.target.value)}
            className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short caption / description"
            className="sm:col-span-2 px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </div>
        <button
          type="submit"
          disabled={uploading}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm disabled:opacity-60"
        >
          {uploading ? 'Uploading...' : 'Upload to Gallery'}
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => (
          <div key={item.id} className="space-y-2 border border-[#DFDBD1] dark:border-[#2E2B26] p-3 bg-white dark:bg-[#1A1916]">
            <img
              src={item.url}
              alt={item.title}
              referrerPolicy="no-referrer"
              className="w-full aspect-[4/3] object-cover"
            />
            <div className="flex items-start justify-between gap-2 pt-1">
              <div className="min-w-0">
                <p className="font-serif text-base truncate">{item.title}</p>
                <p className="text-xs text-[#615D56] dark:text-[#A6A096]">{item.category}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(item.id)}
                className="p-1.5 text-red-700 dark:text-red-400"
                aria-label="Delete photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
