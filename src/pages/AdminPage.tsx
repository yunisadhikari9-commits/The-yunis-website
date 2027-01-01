import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowLeft, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import type { SiteConfig } from '../types.ts';
import { AdminOverviewTab } from '../components/admin/AdminOverviewTab.tsx';
import { AdminWebsiteTab } from '../components/admin/AdminWebsiteTab.tsx';
import { AdminBlogsTab } from '../components/admin/AdminBlogsTab.tsx';
import { AdminProjectsTab } from '../components/admin/AdminProjectsTab.tsx';
import { AdminNotesTab } from '../components/admin/AdminNotesTab.tsx';
import { AdminGalleryTab } from '../components/admin/AdminGalleryTab.tsx';
import { AdminMessagesTab } from '../components/admin/AdminMessagesTab.tsx';

interface AdminPageProps {
  navigate: (path: string) => void;
  onConfigSaved: (cfg: SiteConfig) => void;
}

interface VerifiedAccount {
  id: number;
  email: string;
  displayName: string;
  photoUrl: string;
  isOwner: boolean;
  isSuspended: boolean;
}

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'website', label: 'Website & SEO' },
  { id: 'blogs', label: 'Blogs' },
  { id: 'projects', label: 'Projects' },
  { id: 'notes', label: 'BBS Notes' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'messages', label: 'Messages' },
];

export function AdminPage({ navigate, onConfigSaved }: AdminPageProps) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<VerifiedAccount | null>(null);
  const [checking, setChecking] = useState(true);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  const verifyWithServer = async (user: User | null) => {
    setAuthError('');
    if (!user) {
      setAccount(null);
      setChecking(false);
      return;
    }
    setChecking(true);
    try {
      const res = await authFetch('/api/auth/me');
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Verification failed.');
      setAccount(d.user);
    } catch (err) {
      setAccount(null);
      setAuthError(err instanceof Error ? err.message : 'Unable to verify account.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      void verifyWithServer(user);
    });
    return () => unsub();
  }, []);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in was canceled.');
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setAccount(null);
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F6F1] dark:bg-[#11100E] px-6">
        <p className="text-sm text-[#615D56] dark:text-[#A6A096]">Verifying credentials...</p>
      </div>
    );
  }

  // Signed-out login screen
  if (!firebaseUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F6F1] dark:bg-[#11100E] px-5">
        <div className="w-full max-w-md bg-white dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
              Private Administration
            </p>
            <h1 className="font-serif text-3xl text-[#1B1917] dark:text-[#F3F0EA]">The Yunis Studio</h1>
            <p className="text-sm leading-relaxed text-[#615D56] dark:text-[#A6A096]">
              Sign in with the verified owner Google account to manage articles, projects, BBS notes, gallery photos, and website settings.
            </p>
          </div>
          {authError && (
            <p className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-3 border border-red-200 dark:border-red-900">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={handleSignIn}
            className="w-full py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] transition-colors rounded-sm"
          >
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-[#615D56] dark:text-[#A6A096] hover:text-[#1B1917] dark:hover:text-[#F3F0EA]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to public site
          </button>
        </div>
      </div>
    );
  }

  // Signed-in but NOT authorized owner (database check enforced)
  if (!account || account.isOwner !== true || account.isSuspended === true) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F6F1] dark:bg-[#11100E] px-5">
        <div className="w-full max-w-md bg-white dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] p-8 sm:p-10 space-y-5">
          <div className="flex items-center gap-2.5 text-red-700 dark:text-red-400">
            <ShieldAlert className="w-5 h-5" />
            <h1 className="font-serif text-2xl">Access Denied</h1>
          </div>
          <p className="text-sm leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
            The account <span className="font-medium">{firebaseUser.email}</span> is not authorized to access this private administration panel.
          </p>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleSignOut}
              className="flex-1 py-2.5 text-xs font-medium border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 py-2.5 text-xs font-medium text-white bg-[#1E3A5F] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm"
            >
              Go Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Verified Owner Admin Dashboard
  return (
    <div className="min-h-screen bg-[#F8F6F1] dark:bg-[#11100E] text-[#1B1917] dark:text-[#F3F0EA]">
      <header className="sticky top-0 z-30 h-16 bg-white dark:bg-[#161512] border-b border-[#DFDBD1] dark:border-[#2E2B26] px-5 sm:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <ShieldCheck className="w-4 h-4 text-[#1E3A5F] dark:text-[#7FA3C7] shrink-0" />
          <span className="font-serif text-lg font-medium truncate">The Yunis Admin</span>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs font-medium text-[#615D56] dark:text-[#A6A096] hover:text-[#1B1917] dark:hover:text-[#F3F0EA] whitespace-nowrap"
          >
            View Site
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-8">
        <nav
          aria-label="Admin sections"
          className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#DFDBD1] dark:border-[#2E2B26]"
        >
          {ADMIN_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-xs font-medium rounded-sm whitespace-nowrap shrink-0 transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#1E3A5F] text-white dark:bg-[#7FA3C7] dark:text-[#11100E]'
                  : 'text-[#615D56] dark:text-[#A6A096] hover:bg-[#EFECE4] dark:hover:bg-[#1A1916]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <main className="pb-16">
          {activeTab === 'overview' && <AdminOverviewTab onJump={setActiveTab} />}
          {activeTab === 'website' && <AdminWebsiteTab onConfigSaved={onConfigSaved} />}
          {activeTab === 'blogs' && <AdminBlogsTab />}
          {activeTab === 'projects' && <AdminProjectsTab />}
          {activeTab === 'notes' && <AdminNotesTab />}
          {activeTab === 'gallery' && <AdminGalleryTab />}
          {activeTab === 'messages' && <AdminMessagesTab />}
        </main>
      </div>
    </div>
  );
}
