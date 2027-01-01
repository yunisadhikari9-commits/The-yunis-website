import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryItem } from '../types.ts';
import { EditorialImage } from '../components/EditorialImage.tsx';
import { formatEditorialDate } from '../lib/router.ts';

export function GalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('All');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/public/gallery')
      .then((res) => res.json().then((d) => ({ ok: res.ok, d })))
      .then(({ ok, d }) => {
        if (!active) return;
        if (!ok) throw new Error(d.error || 'Failed to load gallery.');
        setItems(d.items ?? []);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const s = new Set<string>(['All']);
    items.forEach((i) => s.add(i.category));
    return Array.from(s);
  }, [items]);

  const filtered = useMemo(() => {
    if (category === 'All') return items;
    return items.filter((i) => i.category === category);
  }, [items, category]);

  useEffect(() => {
    if (viewerIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewerIndex(null);
      if (e.key === 'ArrowRight') setViewerIndex((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      if (e.key === 'ArrowLeft')
        setViewerIndex((prev) => (prev === null ? null : (prev - 1 + filtered.length) % filtered.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerIndex, filtered.length]);

  const activeItem = viewerIndex !== null ? filtered[viewerIndex] : null;

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 lg:pt-20 animate-fade-in">
      <header className="pb-10 border-b border-[#DFDBD1] dark:border-[#2E2B26] max-w-3xl space-y-4">
        <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
          Photography &amp; Moments
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.14] text-[#1B1917] dark:text-[#F3F0EA]">
          Gallery
        </h1>
        <p className="text-base leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
          Quiet frames collected from study desks, light, architecture, and eastern Nepal mornings.
        </p>
      </header>

      {categories.length > 2 && (
        <div className="pt-8 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setViewerIndex(null);
              }}
              className={`px-3.5 py-2 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#1E3A5F] text-white dark:bg-[#7FA3C7] dark:text-[#11100E]'
                  : 'bg-[#EFECE4] text-[#1B1917] dark:bg-[#1A1916] dark:text-[#E8E4DC]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-10 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="aspect-[4/3] bg-[#EFECE4] dark:bg-[#1A1916]" />
          ))}
        </div>
      ) : error ? (
        <p className="py-16 text-sm text-red-700 dark:text-red-400">{error}</p>
      ) : filtered.length === 0 ? (
        <p className="py-20 text-center text-sm text-[#615D56] dark:text-[#A6A096]">
          No photographs uploaded yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 pt-10">
          {filtered.map((item, idx) => (
            <figure
              key={item.id}
              onClick={() => setViewerIndex(idx)}
              className="group cursor-pointer space-y-3"
            >
              <EditorialImage
                src={item.url}
                alt={item.title}
                aspectClass="aspect-[4/3]"
                fallbackLabel={item.title}
                className="group-hover:[&_img]:scale-[1.02]"
              />
              <figcaption className="flex items-baseline justify-between gap-4">
                <span className="font-serif text-lg text-[#1B1917] dark:text-[#F3F0EA] group-hover:text-[#1E3A5F] dark:group-hover:text-[#7FA3C7] transition-colors">
                  {item.title}
                </span>
                <span className="text-xs text-[#615D56] dark:text-[#A6A096] whitespace-nowrap shrink-0 tabular-nums">
                  {item.category}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {/* Full-Screen Lightbox Viewer */}
      {activeItem && viewerIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#0D0C0B]/95 text-[#F3F0EA] flex flex-col justify-between p-4 sm:p-8"
          onClick={() => setViewerIndex(null)}
        >
          <div className="flex items-center justify-between gap-4" onClick={(e) => e.stopPropagation()}>
            <p className="text-xs uppercase tracking-widest text-[#A6A096] tabular-nums">
              {viewerIndex + 1} / {filtered.length} · {activeItem.category}
              {activeItem.capturedDate && ` · ${formatEditorialDate(activeItem.capturedDate)}`}
            </p>
            <button
              type="button"
              onClick={() => setViewerIndex(null)}
              aria-label="Close full-screen viewer"
              className="p-2 hover:bg-white/10 rounded-sm"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center my-4 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {filtered.length > 1 && (
              <button
                type="button"
                onClick={() => setViewerIndex((viewerIndex - 1 + filtered.length) % filtered.length)}
                aria-label="Previous image"
                className="absolute left-0 sm:left-2 p-3 bg-black/40 hover:bg-black/70 rounded-sm z-10"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}
            <img
              src={activeItem.url}
              alt={activeItem.title}
              referrerPolicy="no-referrer"
              className="max-h-[72vh] max-w-full object-contain"
            />
            {filtered.length > 1 && (
              <button
                type="button"
                onClick={() => setViewerIndex((viewerIndex + 1) % filtered.length)}
                aria-label="Next image"
                className="absolute right-0 sm:right-2 p-3 bg-black/40 hover:bg-black/70 rounded-sm z-10"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          <div className="max-w-2xl mx-auto text-center space-y-1.5" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-serif text-xl sm:text-2xl">{activeItem.title}</h2>
            {activeItem.description && (
              <p className="text-sm text-[#C8C3B9] leading-relaxed">{activeItem.description}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
