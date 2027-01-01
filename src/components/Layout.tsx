import { useState, type ReactNode } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import type { SiteConfig } from '../types.ts';
import type { ThemeMode } from '../lib/theme.ts';
import { safeHref } from '../lib/router.ts';

interface LayoutProps {
  config: SiteConfig | null;
  pathname: string;
  navigate: (path: string) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  children: ReactNode;
}

const DEFAULT_HEADER_LINKS = [
  { label: 'About', path: '/about' },
  { label: 'Projects', path: '/projects' },
  { label: 'Notes', path: '/notes' },
  { label: 'Blogs', path: '/blogs' },
  { label: 'Gallery', path: '/gallery' },
];

const FOOTER_NAV = [
  { label: 'Home', path: '/' },
  { label: 'About Me', path: '/about' },
  { label: 'My Journey', path: '/journey' },
  { label: 'Projects', path: '/projects' },
  { label: 'BBS Notes', path: '/notes' },
  { label: 'Blogs', path: '/blogs' },
  { label: 'Gallery', path: '/gallery' },
  { label: 'Contact', path: '/contact' },
];

export function Layout({
  config,
  pathname,
  navigate,
  theme,
  toggleTheme,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const brandName = config?.brandName || 'The Yunis';
  const configuredNav = (config?.navItems ?? []).filter((item) => item.visible).slice(0, 5);
  const headerLinks = configuredNav.length > 0 ? configuredNav : DEFAULT_HEADER_LINKS;

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/' || pathname === '/home';
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#1B1917] dark:bg-[#11100E] dark:text-[#F3F0EA] transition-colors duration-200">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-16 bg-[#F8F6F1]/95 dark:bg-[#11100E]/95 backdrop-blur-sm border-b border-[#DFDBD1] dark:border-[#2E2B26]">
        <div className="max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/');
            }}
            className="font-serif text-xl font-semibold tracking-tight text-[#1B1917] dark:text-[#F3F0EA] whitespace-nowrap shrink-0"
          >
            {brandName}
          </a>

          {/* Zone 2: 5 concise single-line links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#615D56] dark:text-[#A6A096]"
          >
            {headerLinks.map((link) => (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(link.path);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#1B1917] dark:hover:text-[#F3F0EA] py-1 border-b ${
                  isActive(link.path)
                    ? 'text-[#1B1917] dark:text-[#F3F0EA] border-[#1E3A5F] dark:border-[#7FA3C7]'
                    : 'border-transparent'
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action (+ mobile menu trigger on small screens) */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/contact');
              }}
              className="hidden md:inline-flex items-center px-4 py-2 text-xs font-medium tracking-wide text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] dark:hover:bg-[#98B7D6] transition-colors whitespace-nowrap shrink-0 rounded-sm"
            >
              Contact
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#1B1917] dark:text-[#F3F0EA]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-30 md:hidden bg-[#F8F6F1] dark:bg-[#11100E] pt-20 px-6 pb-8 flex flex-col justify-between overflow-y-auto animate-fade-in">
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
            {FOOTER_NAV.map((link) => (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(link.path);
                }}
                className={`py-4 font-serif text-2xl transition-colors ${
                  isActive(link.path)
                    ? 'text-[#1E3A5F] dark:text-[#7FA3C7]'
                    : 'text-[#1B1917] dark:text-[#F3F0EA]'
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="pt-8 border-t border-[#DFDBD1] dark:border-[#2E2B26] flex items-center justify-between">
            <span className="text-xs text-[#615D56] dark:text-[#A6A096]">
              {config?.location || 'Damak, Jhapa, Nepal'}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium border border-[#DFDBD1] dark:border-[#2E2B26] text-[#1B1917] dark:text-[#F3F0EA] rounded-sm"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Editorial Footer */}
      <footer className="mt-24 border-t border-[#DFDBD1] dark:border-[#2E2B26] bg-[#EFECE4]/50 dark:bg-[#161512]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
            <div className="md:col-span-5 space-y-3">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/');
                }}
                className="font-serif text-2xl font-semibold text-[#1B1917] dark:text-[#F3F0EA]"
              >
                {brandName}
              </a>
              <p className="text-sm text-[#615D56] dark:text-[#A6A096] max-w-sm leading-relaxed">
                {config?.headline || 'Student | Entrepreneur | Aspiring Professional'}
              </p>
              <p className="text-xs text-[#615D56] dark:text-[#A6A096]">
                {config?.location || 'Damak, Jhapa, Nepal'}
              </p>
            </div>

            <div className="md:col-span-4">
              <h3 className="font-sans text-xs font-medium tracking-widest uppercase text-[#615D56] dark:text-[#A6A096] mb-4">
                Pages
              </h3>
              <div className="grid grid-cols-2 gap-y-2.5 gap-x-6 text-sm">
                {FOOTER_NAV.map((item) => (
                  <a
                    key={item.path}
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav(item.path);
                    }}
                    className="text-[#1B1917] dark:text-[#E8E4DC] hover:text-[#1E3A5F] dark:hover:text-[#7FA3C7] transition-colors w-fit"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            </div>

            <div className="md:col-span-3">
              <h3 className="font-sans text-xs font-medium tracking-widest uppercase text-[#615D56] dark:text-[#A6A096] mb-4">
                Connect
              </h3>
              <div className="flex flex-col gap-2.5 text-sm">
                {(config?.socialLinks ?? []).map((link, idx) => {
                  const url = safeHref(link.url);
                  if (!url) return null;
                  const isMail = url.startsWith('mailto:');
                  return (
                    <a
                      key={`${link.platform}-${idx}`}
                      href={url}
                      target={isMail ? undefined : '_blank'}
                      rel={isMail ? undefined : 'noopener noreferrer'}
                      className="text-[#1B1917] dark:text-[#E8E4DC] hover:text-[#1E3A5F] dark:hover:text-[#7FA3C7] transition-colors w-fit"
                    >
                      {link.label}
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#615D56] dark:text-[#A6A096]">
            <p>
              © {new Date().getFullYear()} {config?.footerText || 'Yunis Adhikari · Damak, Jhapa, Nepal.'}
            </p>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#DFDBD1] dark:border-[#2E2B26] text-[#1B1917] dark:text-[#F3F0EA] hover:bg-[#EFECE4] dark:hover:bg-[#22201C] transition-colors rounded-sm whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Switch to light' : 'Switch to dark'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
