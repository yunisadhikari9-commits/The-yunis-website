import { useState, type FormEvent } from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import type { SiteConfig } from '../types.ts';
import { safeHref } from '../lib/router.ts';

interface ContactPageProps {
  config: SiteConfig | null;
}

export function ContactPage({ config }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSentMessage('');

    try {
      const res = await fetch('/api/public/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send message.');
      setSentMessage(data.message || 'Thank you — your message has been saved safely.');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 lg:pt-20 animate-fade-in">
      <header className="pb-12 border-b border-[#DFDBD1] dark:border-[#2E2B26] max-w-3xl space-y-4">
        <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
          Contact
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.14] text-[#1B1917] dark:text-[#F3F0EA]">
          Write a note.
        </h1>
        <p className="text-base leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
          Whether you have a question about BBS notes, want to collaborate, or simply wish to introduce yourself, feel free to send a message below.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 py-14">
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-2">
            <h2 className="font-sans text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
              Direct Email
            </h2>
            <a
              href={`mailto:${config?.email || 'yunisadhikari.tu@gmail.com'}`}
              className="font-serif text-xl sm:text-2xl text-[#1B1917] dark:text-[#F3F0EA] hover:text-[#1E3A5F] dark:hover:text-[#7FA3C7] transition-colors break-all"
            >
              {config?.email || 'yunisadhikari.tu@gmail.com'}
            </a>
          </div>

          <div className="space-y-2">
            <h2 className="font-sans text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
              Location
            </h2>
            <p className="text-base text-[#1B1917] dark:text-[#E8E4DC]">
              {config?.location || 'Damak, Jhapa, Nepal'}
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#DFDBD1] dark:border-[#2E2B26]">
            <h2 className="font-sans text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
              Social Links
            </h2>
            <div className="flex flex-col gap-3">
              {(config?.socialLinks ?? []).map((link, idx) => {
                const href = safeHref(link.url);
                if (!href) return null;
                const isMail = href.startsWith('mailto:');
                return (
                  <a
                    key={`${link.platform}-${idx}`}
                    href={href}
                    target={isMail ? undefined : '_blank'}
                    rel={isMail ? undefined : 'noopener noreferrer'}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B1917] dark:text-[#E8E4DC] hover:text-[#1E3A5F] dark:hover:text-[#7FA3C7] w-fit"
                  >
                    {link.label} {!isMail && <ArrowUpRight className="w-3.5 h-3.5" />}
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <p className="text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-4 border border-red-200 dark:border-red-900">
                {error}
              </p>
            )}
            {sentMessage && (
              <p className="text-sm text-[#1E3A5F] dark:text-[#C7DCF0] bg-[#E8EEF5] dark:bg-[#1E2A38] p-4 border border-[#C6D5E6] dark:border-[#2F4359] flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{sentMessage}</span>
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="contact-name" className="block text-xs font-medium uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
                  Full Name
                </label>
                <input
                  id="contact-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 text-sm bg-white dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="contact-email" className="block text-xs font-medium uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 text-sm bg-white dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="contact-subject" className="block text-xs font-medium uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
                Subject
              </label>
              <input
                id="contact-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="BBS Notes, collaboration, or inquiry"
                className="w-full px-4 py-3 text-sm bg-white dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="contact-message" className="block text-xs font-medium uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
                Message
              </label>
              <textarea
                id="contact-message"
                required
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-4 py-3 text-sm bg-white dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] dark:hover:bg-[#98B7D6] transition-colors rounded-sm disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
