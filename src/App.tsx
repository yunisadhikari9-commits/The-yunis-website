import { useEffect, useState } from 'react';
import type { PublicSitePayload, SiteConfig } from './types.ts';
import { usePathname } from './lib/router.ts';
import { useTheme } from './lib/theme.ts';
import { Layout } from './components/Layout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { JourneyPage } from './pages/JourneyPage.tsx';
import { ProjectsPage } from './pages/ProjectsPage.tsx';
import { NotesPage } from './pages/NotesPage.tsx';
import { BlogsPage } from './pages/BlogsPage.tsx';
import { GalleryPage } from './pages/GalleryPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';

const EMPTY_SITE: PublicSitePayload = {
  config: null,
  featuredProjects: [],
  latestBlogs: [],
  galleryPreview: [],
  subjectsCount: 0,
  testimonials: [],
};

export default function App() {
  const { pathname, navigate } = usePathname();
  const [siteData, setSiteData] = useState<PublicSitePayload>(EMPTY_SITE);
  const [loaded, setLoaded] = useState(false);
  const { theme, toggleTheme } = useTheme('light');

  const fetchSite = () => {
    fetch('/api/public/site')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.config) {
          setSiteData(data);
        }
      })
      .catch(() => {
        // graceful fallback renders core copy
      })
      .finally(() => setLoaded(true));
  };

  useEffect(() => {
    fetchSite();
  }, []);

  // Update document SEO title & record lightweight page view
  useEffect(() => {
    const brand = siteData.config?.brandName || 'The Yunis';
    let title = siteData.config?.seoTitle || `${brand} — Yunis Adhikari`;
    if (pathname === '/about') title = `About Me — ${brand}`;
    else if (pathname === '/journey') title = `My Journey — ${brand}`;
    else if (pathname === '/projects') title = `Projects — ${brand}`;
    else if (pathname === '/notes') title = `BBS Notes — ${brand}`;
    else if (pathname.startsWith('/blogs')) title = `Blogs — ${brand}`;
    else if (pathname === '/gallery') title = `Gallery — ${brand}`;
    else if (pathname === '/contact') title = `Contact — ${brand}`;
    else if (pathname === '/admin') title = `Admin — ${brand}`;
    document.title = title;

    if (!pathname.startsWith('/admin')) {
      fetch('/api/public/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: pathname }),
      }).catch(() => {});
    }
  }, [pathname, siteData.config]);

  const handleConfigSaved = (cfg: SiteConfig) => {
    setSiteData((prev) => ({ ...prev, config: cfg }));
    fetchSite();
  };

  // Private admin dashboard renders standalone without public navigation
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <AdminPage navigate={navigate} onConfigSaved={handleConfigSaved} />;
  }

  // Maintenance mode gate for public visitors
  if (loaded && siteData.config?.maintenanceMode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F6F1] dark:bg-[#11100E] px-6 text-center">
        <div className="max-w-md space-y-4">
          <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
            {siteData.config.brandName}
          </p>
          <h1 className="font-serif text-3xl text-[#1B1917] dark:text-[#F3F0EA]">
            Briefly undergoing updates.
          </h1>
          <p className="text-sm text-[#615D56] dark:text-[#A6A096]">
            Please check back shortly.
          </p>
        </div>
      </div>
    );
  }

  const blogSlugMatch = pathname.match(/^\/blogs\/([^/]+)$/);

  let pageContent;
  if (pathname === '/' || pathname === '/home') {
    pageContent = <HomePage data={siteData} navigate={navigate} />;
  } else if (pathname === '/about') {
    pageContent = <AboutPage config={siteData.config} navigate={navigate} />;
  } else if (pathname === '/journey') {
    pageContent = <JourneyPage config={siteData.config} navigate={navigate} />;
  } else if (pathname === '/projects') {
    pageContent = <ProjectsPage navigate={navigate} />;
  } else if (pathname === '/notes') {
    pageContent = <NotesPage />;
  } else if (pathname === '/blogs') {
    pageContent = <BlogsPage navigate={navigate} />;
  } else if (blogSlugMatch) {
    pageContent = <BlogsPage slug={decodeURIComponent(blogSlugMatch[1])} navigate={navigate} />;
  } else if (pathname === '/gallery') {
    pageContent = <GalleryPage />;
  } else if (pathname === '/contact') {
    pageContent = <ContactPage config={siteData.config} />;
  } else {
    pageContent = <NotFoundPage navigate={navigate} />;
  }

  return (
    <Layout
      config={siteData.config}
      pathname={pathname}
      navigate={navigate}
      theme={theme}
      toggleTheme={toggleTheme}
    >
      {pageContent}
    </Layout>
  );
}
