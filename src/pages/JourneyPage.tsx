import { ArrowRight } from 'lucide-react';
import type { SiteConfig } from '../types.ts';

interface JourneyPageProps {
  config: SiteConfig | null;
  navigate: (path: string) => void;
}

export function JourneyPage({ config, navigate }: JourneyPageProps) {
  const milestones = config?.journeyMilestones ?? [];

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-12 lg:pt-20 animate-fade-in">
      <header className="pb-12 border-b border-[#DFDBD1] dark:border-[#2E2B26] max-w-3xl space-y-4">
        <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
          My Journey
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.14] text-[#1B1917] dark:text-[#F3F0EA]">
          Steps taken, lessons kept.
        </h1>
        <p className="text-base leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
          An honest record of my academic path, personal development, and the small initiatives that shaped how I approach business, study, and writing.
        </p>
      </header>

      <section className="divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
        {milestones.map((item, idx) => (
          <article
            key={`${item.title}-${idx}`}
            className="py-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
          >
            <div className="md:col-span-3 space-y-1 tabular-nums">
              <p className="font-serif text-2xl text-[#1E3A5F] dark:text-[#7FA3C7]">
                {String(idx + 1).padStart(2, '0')}.
              </p>
              <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
                {item.year} · {item.category}
              </p>
            </div>
            <div className="md:col-span-9 space-y-3 max-w-2xl">
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
                {item.title}
              </h2>
              <p className="text-base leading-[1.8] text-[#4C4842] dark:text-[#C8C3B9]">
                {item.description}
              </p>
            </div>
          </article>
        ))}
      </section>

      <section className="mt-12 pt-10 border-t border-[#DFDBD1] dark:border-[#2E2B26] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-[#615D56] dark:text-[#A6A096]">
          Always learning. Reach out if you would like to connect, collaborate, or discuss BBS studies.
        </p>
        <a
          href="/contact"
          onClick={(e) => {
            e.preventDefault();
            navigate('/contact');
          }}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#1E3A5F] dark:text-[#7FA3C7] hover:underline whitespace-nowrap shrink-0"
        >
          Get in touch <ArrowRight className="w-4 h-4" />
        </a>
      </section>
    </div>
  );
}
