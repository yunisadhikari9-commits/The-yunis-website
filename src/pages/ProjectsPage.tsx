import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import type { ProjectItem } from '../types.ts';
import { EditorialImage } from '../components/EditorialImage.tsx';
import { MarkdownBody } from '../components/MarkdownBody.tsx';
import { safeHref } from '../lib/router.ts';

interface ProjectsPageProps {
  navigate: (path: string) => void;
}

export function ProjectsPage({ navigate }: ProjectsPageProps) {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('All');
  const [selected, setSelected] = useState<ProjectItem | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/public/projects')
      .then((res) => res.json().then((d) => ({ ok: res.ok, d })))
      .then(({ ok, d }) => {
        if (!active) return;
        if (!ok) throw new Error(d.error || 'Failed to load projects.');
        setProjects(d.projects ?? []);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    projects.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [projects]);

  const filtered = useMemo(() => {
    if (category === 'All') return projects;
    return projects.filter((p) => p.category === category);
  }, [projects, category]);

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 lg:pt-20 animate-fade-in">
      <header className="pb-10 border-b border-[#DFDBD1] dark:border-[#2E2B26] max-w-3xl space-y-4">
        <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
          Selected Work
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.14] text-[#1B1917] dark:text-[#F3F0EA]">
          Projects
        </h1>
        <p className="text-base leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
          Only completed and owner-approved work is published here. Unfinished experiments stay private until ready.
        </p>
      </header>

      {categories.length > 2 && (
        <div className="pt-8 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#1E3A5F] text-white dark:bg-[#7FA3C7] dark:text-[#11100E]'
                  : 'bg-[#EFECE4] text-[#1B1917] hover:bg-[#E4E0D5] dark:bg-[#1A1916] dark:text-[#E8E4DC] dark:hover:bg-[#24221E]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-10">
          {[1, 2].map((i) => (
            <div key={i} className="space-y-4 animate-pulse">
              <div className="aspect-[4/3] bg-[#EFECE4] dark:bg-[#1A1916]" />
              <div className="h-5 w-1/3 bg-[#EFECE4] dark:bg-[#1A1916]" />
              <div className="h-8 w-2/3 bg-[#EFECE4] dark:bg-[#1A1916]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="py-16 text-sm text-red-700 dark:text-red-400">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center space-y-2">
          <p className="font-serif text-2xl text-[#1B1917] dark:text-[#F3F0EA]">No published projects yet</p>
          <p className="text-sm text-[#615D56] dark:text-[#A6A096]">
            Check back soon as approved projects are added from the admin dashboard.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 pt-10">
          {filtered.map((project) => (
            <article
              key={project.id}
              onClick={() => setSelected(project)}
              className="group cursor-pointer space-y-4 pb-8 border-b border-[#DFDBD1] dark:border-[#2E2B26]"
            >
              <EditorialImage
                src={project.imageUrl}
                alt={project.title}
                aspectClass="aspect-[4/3]"
                fallbackLabel={project.title}
                className="group-hover:[&_img]:scale-[1.02]"
              />
              <div className="space-y-2">
                <p className="text-xs text-[#615D56] dark:text-[#A6A096] tabular-nums">
                  {project.category} · {project.year}
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1B1917] dark:text-[#F3F0EA] group-hover:text-[#1E3A5F] dark:group-hover:text-[#7FA3C7] transition-colors">
                  {project.title}
                </h2>
                <p className="text-sm sm:text-base leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
                  {project.summary}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Project Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-3xl bg-[#F8F6F1] dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#F8F6F1] dark:bg-[#1A1916] border-b border-[#DFDBD1] dark:border-[#2E2B26]">
              <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096] tabular-nums">
                {selected.category} · {selected.year}
              </p>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close project details"
                className="p-2 text-[#1B1917] dark:text-[#F3F0EA] hover:bg-[#EFECE4] dark:hover:bg-[#24221E] rounded-sm"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-6">
              {selected.imageUrl && (
                <EditorialImage src={selected.imageUrl} alt={selected.title} aspectClass="aspect-[16/10]" />
              )}
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
                {selected.title}
              </h2>
              <MarkdownBody content={selected.description || selected.summary} />

              {(selected.liveUrl || selected.repoUrl) && (
                <div className="pt-6 border-t border-[#DFDBD1] dark:border-[#2E2B26] flex flex-wrap gap-4">
                  {selected.liveUrl && (() => {
                    const href = safeHref(selected.liveUrl);
                    if (!href) return null;
                    const internal = href.startsWith('/');
                    return (
                      <a
                        href={href}
                        target={internal ? undefined : '_blank'}
                        rel={internal ? undefined : 'noopener noreferrer'}
                        onClick={
                          internal
                            ? (e) => {
                                e.preventDefault();
                                setSelected(null);
                                navigate(href);
                              }
                            : undefined
                        }
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm"
                      >
                        Open Project <ArrowUpRight className="w-4 h-4" />
                      </a>
                    );
                  })()}
                  {selected.repoUrl && (() => {
                    const href = safeHref(selected.repoUrl);
                    if (!href) return null;
                    return (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium border border-[#DFDBD1] dark:border-[#2E2B26] text-[#1B1917] dark:text-[#F3F0EA] hover:bg-[#EFECE4] dark:hover:bg-[#24221E] rounded-sm"
                      >
                        Source / Details <ArrowUpRight className="w-4 h-4" />
                      </a>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
