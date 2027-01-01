import { ArrowRight, ArrowUpRight, BookOpen } from 'lucide-react';
import type { PublicSitePayload } from '../types.ts';
import { EditorialImage } from '../components/EditorialImage.tsx';
import { formatEditorialDate, safeHref } from '../lib/router.ts';

interface HomePageProps {
  data: PublicSitePayload;
  navigate: (path: string) => void;
}

export function HomePage({ data, navigate }: HomePageProps) {
  const { config, featuredProjects, latestBlogs, galleryPreview, subjectsCount, testimonials } = data;

  return (
    <div className="animate-fade-in">
      {/* Editorial Split Hero */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-10">
            <div className="space-y-6">
              <p className="text-xs font-medium tracking-widest uppercase text-[#615D56] dark:text-[#A6A096]">
                {config?.ownerName || 'Yunis Adhikari'}
                <span className="mx-2" aria-hidden="true">·</span>
                {config?.location || 'Damak, Jhapa, Nepal'}
              </p>

              <h1 className="font-serif text-[clamp(2.2rem,4.4vw,3.6rem)] font-medium leading-[1.12] tracking-[-0.015em] text-[#1B1917] dark:text-[#F3F0EA]">
                {config?.heroTitle || 'Studying business, practicing discipline, and building ideas with patience.'}
              </h1>

              <p className="text-base sm:text-[1.06rem] leading-[1.72] text-[#4C4842] dark:text-[#C8C3B9] max-w-xl">
                {config?.heroSubtitle ||
                  'I am Yunis Adhikari — a BBS student from Damak, Jhapa, Nepal. This quiet corner of the web brings together my academic study notes, written reflections on finance and entrepreneurship, selected projects, and everyday photographs.'}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="/notes"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/notes');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] dark:hover:bg-[#98B7D6] transition-colors rounded-sm whitespace-nowrap shrink-0"
                >
                  <span>{config?.heroCtaText || 'Explore BBS Notes'}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="/about"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/about');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#1B1917] dark:text-[#F3F0EA] border border-[#DFDBD1] dark:border-[#2E2B26] hover:bg-[#EFECE4] dark:hover:bg-[#1A1916] transition-colors rounded-sm whitespace-nowrap shrink-0"
                >
                  About Me
                </a>
              </div>
            </div>

            {/* Quiet Social Links & Identity Row */}
            <div className="pt-8 border-t border-[#DFDBD1] dark:border-[#2E2B26] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-[#615D56] dark:text-[#A6A096]">
                {config?.headline || 'Student | Entrepreneur | Aspiring Professional'}
              </p>
              <div className="flex flex-wrap items-center gap-5 text-xs font-medium tracking-wide uppercase">
                {(config?.socialLinks ?? []).slice(0, 4).map((link, i) => {
                  const href = safeHref(link.url);
                  if (!href) return null;
                  const isMail = href.startsWith('mailto:');
                  return (
                    <a
                      key={`${link.platform}-${i}`}
                      href={href}
                      target={isMail ? undefined : '_blank'}
                      rel={isMail ? undefined : 'noopener noreferrer'}
                      className="text-[#1B1917] dark:text-[#E8E4DC] hover:text-[#1E3A5F] dark:hover:text-[#7FA3C7] transition-colors whitespace-nowrap"
                    >
                      {link.label}
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex">
            <EditorialImage
              src={config?.profilePhotoUrl}
              alt={`Portrait of ${config?.ownerName || 'Yunis Adhikari'}`}
              aspectClass="aspect-[3/4] lg:aspect-auto w-full lg:min-h-[480px]"
              eager
              fallbackLabel="Yunis Adhikari"
              className="w-full"
            />
          </div>
        </div>
      </section>

      {/* Quiet Editorial Index Strip */}
      <section className="border-y border-[#DFDBD1] dark:border-[#2E2B26] bg-[#EFECE4]/45 dark:bg-[#161512]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
          <button
            type="button"
            onClick={() => navigate('/journey')}
            className="text-left group space-y-1"
          >
            <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">01 · Path</p>
            <p className="font-serif text-lg text-[#1B1917] dark:text-[#F3F0EA] group-hover:text-[#1E3A5F] dark:group-hover:text-[#7FA3C7] transition-colors">
              My Journey
            </p>
          </button>
          <button
            type="button"
            onClick={() => navigate('/notes')}
            className="text-left group space-y-1"
          >
            <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
              02 · Study Archive
            </p>
            <p className="font-serif text-lg text-[#1B1917] dark:text-[#F3F0EA] group-hover:text-[#1E3A5F] dark:group-hover:text-[#7FA3C7] transition-colors tabular-nums">
              {subjectsCount} BBS Subjects
            </p>
          </button>
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="text-left group space-y-1"
          >
            <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
              03 · Work
            </p>
            <p className="font-serif text-lg text-[#1B1917] dark:text-[#F3F0EA] group-hover:text-[#1E3A5F] dark:group-hover:text-[#7FA3C7] transition-colors tabular-nums">
              {featuredProjects.length} Approved Projects
            </p>
          </button>
          <button
            type="button"
            onClick={() => navigate('/gallery')}
            className="text-left group space-y-1"
          >
            <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
              04 · Visuals
            </p>
            <p className="font-serif text-lg text-[#1B1917] dark:text-[#F3F0EA] group-hover:text-[#1E3A5F] dark:group-hover:text-[#7FA3C7] transition-colors">
              Photo Gallery
            </p>
          </button>
        </div>
      </section>

      {/* Featured Approved Projects */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-20 lg:pt-24">
        <div className="flex items-end justify-between gap-4 pb-8 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
          <div className="space-y-1.5">
            <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
              Selected Work
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
              Approved Projects
            </h2>
          </div>
          <a
            href="/projects"
            onClick={(e) => {
              e.preventDefault();
              navigate('/projects');
            }}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#1E3A5F] dark:text-[#7FA3C7] hover:underline whitespace-nowrap shrink-0"
          >
            View all <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>

        {featuredProjects.length === 0 ? (
          <p className="py-12 text-sm text-[#615D56] dark:text-[#A6A096]">
            Approved projects will appear here once published from the private dashboard.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-10">
            {featuredProjects.slice(0, 2).map((project) => (
              <article
                key={project.id}
                onClick={() => navigate('/projects')}
                className="group cursor-pointer space-y-4"
              >
                <EditorialImage
                  src={project.imageUrl}
                  alt={project.title}
                  aspectClass="aspect-[4/3]"
                  fallbackLabel={project.title}
                  className="group-hover:[&_img]:scale-[1.02]"
                />
                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-2 text-xs text-[#615D56] dark:text-[#A6A096] tabular-nums">
                    <span>{project.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{project.year}</span>
                  </div>
                  <h3 className="font-serif text-2xl font-medium text-[#1B1917] dark:text-[#F3F0EA] group-hover:text-[#1E3A5F] dark:group-hover:text-[#7FA3C7] transition-colors">
                    {project.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
                    {project.summary}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Latest Published Articles */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-20 lg:pt-24">
        <div className="flex items-end justify-between gap-4 pb-8 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
          <div className="space-y-1.5">
            <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
              Journal &amp; Essays
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
              Recent Writing
            </h2>
          </div>
          <a
            href="/blogs"
            onClick={(e) => {
              e.preventDefault();
              navigate('/blogs');
            }}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#1E3A5F] dark:text-[#7FA3C7] hover:underline whitespace-nowrap shrink-0"
          >
            All articles <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>

        <div className="divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
          {latestBlogs.length === 0 ? (
            <p className="py-12 text-sm text-[#615D56] dark:text-[#A6A096]">
              New essays are currently being drafted.
            </p>
          ) : (
            latestBlogs.map((blog) => (
              <article
                key={blog.id}
                onClick={() => navigate(`/blogs/${blog.slug}`)}
                className="group cursor-pointer py-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
              >
                <div className="md:col-span-3 text-xs text-[#615D56] dark:text-[#A6A096] space-y-1 pt-1 tabular-nums">
                  <p>{blog.publishedAt ? formatEditorialDate(blog.publishedAt) : 'Draft'}</p>
                  <p>
                    {blog.category}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {blog.readTimeMinutes} min read
                  </p>
                </div>
                <div className="md:col-span-6 space-y-2">
                  <h3 className="font-serif text-2xl font-medium text-[#1B1917] dark:text-[#F3F0EA] group-hover:text-[#1E3A5F] dark:group-hover:text-[#7FA3C7] transition-colors">
                    {blog.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
                    {blog.excerpt}
                  </p>
                </div>
                <div className="md:col-span-3">
                  <EditorialImage
                    src={blog.coverImage}
                    alt={blog.title}
                    aspectClass="aspect-[16/10]"
                    fallbackLabel={blog.category}
                    className="group-hover:[&_img]:scale-[1.02]"
                  />
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* BBS Notes Editorial Callout */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-20 lg:pt-24">
        <div className="bg-[#EFECE4] dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096] flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Dedicated Study Resource</span>
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
              Organized BBS notes built for calm revision on any screen.
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4C4842] dark:text-[#C8C3B9] max-w-2xl">
              Browse subject-wise and chapter-wise study summaries, formula sheets, and uploaded PDFs — designed specifically to be readable on Android phones during exam preparation.
            </p>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <a
              href="/notes"
              onClick={(e) => {
                e.preventDefault();
                navigate('/notes');
              }}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] dark:hover:bg-[#98B7D6] transition-colors rounded-sm whitespace-nowrap shrink-0"
            >
              <span>Open BBS Notes</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Gallery Preview */}
      {galleryPreview.length > 0 && (
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-20 lg:pt-24">
          <div className="flex items-end justify-between gap-4 pb-8 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
            <div className="space-y-1.5">
              <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
                Frames
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
                From the Gallery
              </h2>
            </div>
            <a
              href="/gallery"
              onClick={(e) => {
                e.preventDefault();
                navigate('/gallery');
              }}
              className="inline-flex items-center gap-1 text-sm font-medium text-[#1E3A5F] dark:text-[#7FA3C7] hover:underline whitespace-nowrap shrink-0"
            >
              Explore gallery <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 pt-10">
            {galleryPreview.map((item) => (
              <figure
                key={item.id}
                onClick={() => navigate('/gallery')}
                className="group cursor-pointer space-y-2.5"
              >
                <EditorialImage
                  src={item.url}
                  alt={item.title}
                  aspectClass="aspect-[4/3]"
                  className="group-hover:[&_img]:scale-[1.03]"
                />
                <figcaption className="text-xs text-[#615D56] dark:text-[#A6A096]">
                  <span className="block font-medium text-[#1B1917] dark:text-[#E8E4DC] truncate">
                    {item.title}
                  </span>
                  <span>{item.category}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Published Testimonials (only rendered if real entries exist in DB) */}
      {testimonials.length > 0 && (
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-20 lg:pt-24">
          <div className="pb-8 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
            <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
              Notes from Readers
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-10">
            {testimonials.map((t) => (
              <blockquote key={t.id} className="space-y-4">
                <p className="font-serif text-xl italic leading-relaxed text-[#1B1917] dark:text-[#F3F0EA]">
                  “{t.quote}”
                </p>
                <footer className="text-xs text-[#615D56] dark:text-[#A6A096]">
                  {t.authorName}
                  {t.authorRole && <span> · {t.authorRole}</span>}
                  {t.organization && <span>, {t.organization}</span>}
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
