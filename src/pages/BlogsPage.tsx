import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import type { BlogItem } from '../types.ts';
import { EditorialImage } from '../components/EditorialImage.tsx';
import { MarkdownBody } from '../components/MarkdownBody.tsx';
import { formatEditorialDate } from '../lib/router.ts';

interface BlogsPageProps {
  slug?: string;
  navigate: (path: string) => void;
}

export function BlogsPage({ slug, navigate }: BlogsPageProps) {
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [activeBlog, setActiveBlog] = useState<BlogItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');

    if (slug) {
      fetch(`/api/public/blogs/${encodeURIComponent(slug)}`)
        .then((res) => res.json().then((d) => ({ ok: res.ok, d })))
        .then(({ ok, d }) => {
          if (!alive) return;
          if (!ok) throw new Error(d.error || 'Article not found.');
          setActiveBlog(d.blog);
        })
        .catch((err) => alive && setError(err.message))
        .finally(() => alive && setLoading(false));
    } else {
      setActiveBlog(null);
      fetch('/api/public/blogs')
        .then((res) => res.json().then((d) => ({ ok: res.ok, d })))
        .then(({ ok, d }) => {
          if (!alive) return;
          if (!ok) throw new Error(d.error || 'Failed to load articles.');
          setBlogs(d.blogs ?? []);
        })
        .catch((err) => alive && setError(err.message))
        .finally(() => alive && setLoading(false));
    }

    return () => {
      alive = false;
    };
  }, [slug]);

  const categories = useMemo(() => {
    const s = new Set<string>(['All']);
    blogs.forEach((b) => s.add(b.category));
    return Array.from(s);
  }, [blogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return blogs.filter((b) => {
      if (category !== 'All' && b.category !== category) return false;
      if (q) {
        const hay = `${b.title} ${b.excerpt} ${b.category} ${(b.tags ?? []).join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [blogs, category, search]);

  // Article Reader View
  if (slug) {
    if (loading) {
      return (
        <div className="max-w-3xl mx-auto px-5 sm:px-8 py-20 space-y-6 animate-pulse">
          <div className="h-4 w-24 bg-[#EFECE4] dark:bg-[#1A1916]" />
          <div className="h-12 w-full bg-[#EFECE4] dark:bg-[#1A1916]" />
          <div className="aspect-[16/9] bg-[#EFECE4] dark:bg-[#1A1916]" />
        </div>
      );
    }

    if (error || !activeBlog) {
      return (
        <div className="max-w-3xl mx-auto px-5 sm:px-8 py-24 space-y-4">
          <p className="font-serif text-3xl text-[#1B1917] dark:text-[#F3F0EA]">Article not found</p>
          <button
            type="button"
            onClick={() => navigate('/blogs')}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#1E3A5F] dark:text-[#7FA3C7] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to all articles
          </button>
        </div>
      );
    }

    return (
      <article className="max-w-3xl mx-auto px-5 sm:px-8 pt-12 lg:pt-20 animate-fade-in">
        <button
          type="button"
          onClick={() => navigate('/blogs')}
          className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-[#615D56] dark:text-[#A6A096] hover:text-[#1B1917] dark:hover:text-[#F3F0EA] mb-10"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> All Articles
        </button>

        <header className="space-y-5 pb-10 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
          <p className="text-xs text-[#615D56] dark:text-[#A6A096] tabular-nums">
            {activeBlog.category}
            <span className="mx-2" aria-hidden="true">·</span>
            {formatEditorialDate(activeBlog.publishedAt)}
            <span className="mx-2" aria-hidden="true">·</span>
            {activeBlog.readTimeMinutes} min read
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium leading-[1.16] text-[#1B1917] dark:text-[#F3F0EA]">
            {activeBlog.title}
          </h1>
          {activeBlog.excerpt && (
            <p className="text-lg leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
              {activeBlog.excerpt}
            </p>
          )}
        </header>

        {activeBlog.coverImage && (
          <div className="my-10">
            <EditorialImage
              src={activeBlog.coverImage}
              alt={activeBlog.title}
              aspectClass="aspect-[16/10]"
              eager
            />
          </div>
        )}

        <div className={`pt-4 ${activeBlog.language === 'ne' ? 'lang-ne' : ''}`}>
          <MarkdownBody content={activeBlog.content || ''} dropCap={activeBlog.language !== 'ne'} />
        </div>

        {(activeBlog.tags ?? []).length > 0 && (
          <footer className="mt-14 pt-8 border-t border-[#DFDBD1] dark:border-[#2E2B26] flex flex-wrap items-center gap-3 text-xs text-[#615D56] dark:text-[#A6A096]">
            <span>Topics:</span>
            {activeBlog.tags.map((tag, i) => (
              <span key={tag}>
                {tag}
                {i < activeBlog.tags.length - 1 ? ' ·' : ''}
              </span>
            ))}
          </footer>
        )}
      </article>
    );
  }

  // Blog List View
  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 lg:pt-20 animate-fade-in">
      <header className="pb-10 border-b border-[#DFDBD1] dark:border-[#2E2B26] max-w-3xl space-y-4">
        <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
          Essays &amp; Reflections
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.14] text-[#1B1917] dark:text-[#F3F0EA]">
          Blogs
        </h1>
        <p className="text-base leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
          Quiet essays on accounting, entrepreneurship, student discipline, and growing up in eastern Nepal.
        </p>
      </header>

      <div className="py-8 border-b border-[#DFDBD1] dark:border-[#2E2B26] flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#615D56] dark:text-[#A6A096] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search essays..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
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
      </div>

      {loading ? (
        <div className="py-12 space-y-8 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 bg-[#EFECE4] dark:bg-[#1A1916]" />
          ))}
        </div>
      ) : error ? (
        <p className="py-16 text-sm text-red-700 dark:text-red-400">{error}</p>
      ) : filtered.length === 0 ? (
        <p className="py-20 text-center text-sm text-[#615D56] dark:text-[#A6A096]">
          No published articles match your filter.
        </p>
      ) : (
        <div className="divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
          {filtered.map((blog) => (
            <article
              key={blog.id}
              onClick={() => navigate(`/blogs/${blog.slug}`)}
              className="group cursor-pointer py-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-start"
            >
              <div className="md:col-span-4">
                <EditorialImage
                  src={blog.coverImage}
                  alt={blog.title}
                  aspectClass="aspect-[4/3]"
                  fallbackLabel={blog.category}
                  className="group-hover:[&_img]:scale-[1.02]"
                />
              </div>
              <div className="md:col-span-8 space-y-3">
                <p className="text-xs text-[#615D56] dark:text-[#A6A096] tabular-nums">
                  {blog.category}
                  <span className="mx-2" aria-hidden="true">·</span>
                  {formatEditorialDate(blog.publishedAt)}
                  <span className="mx-2" aria-hidden="true">·</span>
                  {blog.readTimeMinutes} min read
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1B1917] dark:text-[#F3F0EA] group-hover:text-[#1E3A5F] dark:group-hover:text-[#7FA3C7] transition-colors">
                  {blog.title}
                </h2>
                <p className="text-sm sm:text-base leading-relaxed text-[#4C4842] dark:text-[#C8C3B9] max-w-2xl">
                  {blog.excerpt}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
