import { ArrowRight } from 'lucide-react';
import type { SiteConfig } from '../types.ts';
import { EditorialImage } from '../components/EditorialImage.tsx';

interface AboutPageProps {
  config: SiteConfig | null;
  navigate: (path: string) => void;
}

export function AboutPage({ config, navigate }: AboutPageProps) {
  const introParagraphs = (config?.aboutIntro || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 lg:pt-20 animate-fade-in">
      {/* Header */}
      <header className="pb-12 border-b border-[#DFDBD1] dark:border-[#2E2B26] max-w-3xl space-y-4">
        <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
          About Me
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.14] text-[#1B1917] dark:text-[#F3F0EA]">
          {config?.ownerName || 'Yunis Adhikari'}
        </h1>
        <p className="text-base sm:text-lg text-[#615D56] dark:text-[#A6A096]">
          {config?.headline || 'Student | Entrepreneur | Aspiring Professional'} · {config?.location || 'Damak, Jhapa, Nepal'}
        </p>
      </header>

      {/* Biography & Portrait */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 py-14 border-b border-[#DFDBD1] dark:border-[#2E2B26] items-start">
        <div className="lg:col-span-4">
          <EditorialImage
            src={config?.profilePhotoUrl}
            alt={`Portrait of ${config?.ownerName || 'Yunis Adhikari'}`}
            aspectClass="aspect-[3/4]"
            fallbackLabel="Yunis Adhikari"
          />
          <p className="mt-3 text-xs italic text-[#615D56] dark:text-[#A6A096]">
            Damak, Jhapa, Nepal
          </p>
        </div>
        <div className="lg:col-span-8 space-y-6 max-w-2xl">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
            Introduction
          </h2>
          <div className="space-y-5 text-base leading-[1.8] text-[#35322D] dark:text-[#D5D0C6]">
            {introParagraphs.length > 0 ? (
              introParagraphs.map((para, i) => <p key={i}>{para}</p>)
            ) : (
              <p>
                I am a Bachelor of Business Studies student based in Damak, Jhapa, Nepal, focused on accounting discipline, finance, entrepreneurship, and writing clearly.
              </p>
            )}
          </div>
          <div className="pt-4">
            <a
              href="/journey"
              onClick={(e) => {
                e.preventDefault();
                navigate('/journey');
              }}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#1E3A5F] dark:text-[#7FA3C7] hover:underline"
            >
              Read my full timeline <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Education */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 py-14 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
        <div className="lg:col-span-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
            Education
          </h2>
        </div>
        <div className="lg:col-span-8 divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
          {(config?.aboutEducation ?? []).map((edu, idx) => (
            <div key={idx} className="py-6 first:pt-0 last:pb-0 space-y-1.5">
              <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096] tabular-nums">
                {edu.period}
              </p>
              <h3 className="font-serif text-xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
                {edu.degree}
              </h3>
              <p className="text-sm font-medium text-[#4C4842] dark:text-[#C8C3B9]">{edu.institution}</p>
              {edu.notes && (
                <p className="text-sm leading-relaxed text-[#615D56] dark:text-[#A6A096] pt-1 max-w-2xl">
                  {edu.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Experience & Practice */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 py-14 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
        <div className="lg:col-span-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
            Accounting &amp; Experience
          </h2>
        </div>
        <div className="lg:col-span-8 divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
          {(config?.aboutExperience ?? []).map((exp, idx) => (
            <div key={idx} className="py-6 first:pt-0 last:pb-0 space-y-1.5">
              <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096] tabular-nums">
                {exp.period}
              </p>
              <h3 className="font-serif text-xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
                {exp.role}
              </h3>
              <p className="text-sm font-medium text-[#4C4842] dark:text-[#C8C3B9]">{exp.organization}</p>
              <p className="text-sm leading-relaxed text-[#615D56] dark:text-[#A6A096] pt-1 max-w-2xl">
                {exp.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Skills */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 py-14 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
        <div className="lg:col-span-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
            Skills &amp; Focus
          </h2>
        </div>
        <div className="lg:col-span-8">
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            {(config?.aboutSkills ?? []).map((skill, idx) => (
              <li
                key={idx}
                className="text-sm sm:text-base text-[#1B1917] dark:text-[#E8E4DC] pb-3 border-b border-[#DFDBD1]/70 dark:border-[#2E2B26]/80"
              >
                {skill}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Interests & Ambitions */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-12 py-14">
        <div className="space-y-3">
          <h2 className="font-serif text-2xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
            Personal Interests
          </h2>
          <p className="text-sm sm:text-base leading-[1.8] text-[#4C4842] dark:text-[#C8C3B9]">
            {config?.aboutInterests}
          </p>
        </div>
        <div className="space-y-3">
          <h2 className="font-serif text-2xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
            Ambitions
          </h2>
          <p className="text-sm sm:text-base leading-[1.8] text-[#4C4842] dark:text-[#C8C3B9]">
            {config?.aboutAmbitions}
          </p>
        </div>
      </section>
    </div>
  );
}
