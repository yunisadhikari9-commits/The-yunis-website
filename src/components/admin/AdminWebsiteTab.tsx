import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { SiteConfig } from '../../types.ts';

interface AdminWebsiteTabProps {
  onConfigSaved: (cfg: SiteConfig) => void;
}

export function AdminWebsiteTab({ onConfigSaved }: AdminWebsiteTabProps) {
  const [form, setForm] = useState<SiteConfig | null>(null);
  const [skillsText, setSkillsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    authFetch('/api/admin/site-config')
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) throw new Error(d.error || 'Could not load settings.');
        setForm(d.config);
        setSkillsText((d.config?.aboutSkills ?? []).join(', '));
      })
      .catch((err) => setError(err.message));
  }, []);

  const uploadAsset = async (
    e: ChangeEvent<HTMLInputElement>,
    field: 'profilePhotoUrl' | 'logoUrl' | 'faviconUrl' | 'seoOgImage',
  ) => {
    const file = e.target.files?.[0];
    if (!file || !form) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('isGallery', 'false');
      fd.append('title', field);
      const res = await authFetch('/api/admin/upload', { method: 'POST', body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Upload failed.');
      setForm({ ...form, [field]: d.item.url });
      setStatusMsg('Image uploaded. Click Save Changes to publish.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError('');
    setStatusMsg('');
    try {
      const payload = {
        ...form,
        aboutSkills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await authFetch('/api/admin/site-config', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to save changes.');
      setForm(d.config);
      onConfigSaved(d.config);
      setStatusMsg('Website settings saved and live.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return <p className="text-sm text-[#615D56] dark:text-[#A6A096]">Loading website settings...</p>;
  }

  return (
    <form onSubmit={handleSave} className="space-y-10 max-w-3xl">
      {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}
      {statusMsg && <p className="text-sm text-[#1E3A5F] dark:text-[#7FA3C7]">{statusMsg}</p>}

      {/* Brand & Hero */}
      <section className="space-y-5 pb-8 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
        <h2 className="font-serif text-2xl text-[#1B1917] dark:text-[#F3F0EA]">Brand &amp; Homepage</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-xs">
            <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Brand Name</span>
            <input
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            />
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Owner Name</span>
            <input
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            />
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Headline</span>
            <input
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            />
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Public Email</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            />
          </label>
        </div>

        <label className="block space-y-1.5 text-xs">
          <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Hero Title</span>
          <input
            value={form.heroTitle}
            onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Hero Subtitle</span>
          <textarea
            rows={3}
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </label>

        <div className="space-y-2">
          <span className="block text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
            Profile Photo
          </span>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              value={form.profilePhotoUrl}
              onChange={(e) => setForm({ ...form, profilePhotoUrl: e.target.value })}
              placeholder="/src/assets/..."
              className="flex-1 px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            />
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#DFDBD1] dark:border-[#2E2B26] cursor-pointer hover:bg-[#EFECE4] dark:hover:bg-[#22201C] rounded-sm whitespace-nowrap shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => uploadAsset(e, 'profilePhotoUrl')}
              />
            </label>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="space-y-5 pb-8 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
        <h2 className="font-serif text-2xl text-[#1B1917] dark:text-[#F3F0EA]">About Section</h2>
        <label className="block space-y-1.5 text-xs">
          <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Biography</span>
          <textarea
            rows={5}
            value={form.aboutIntro}
            onChange={(e) => setForm({ ...form, aboutIntro: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </label>
        <label className="block space-y-1.5 text-xs">
          <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
            Skills (comma-separated)
          </span>
          <input
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5 text-xs">
            <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Interests</span>
            <textarea
              rows={3}
              value={form.aboutInterests}
              onChange={(e) => setForm({ ...form, aboutInterests: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            />
          </label>
          <label className="block space-y-1.5 text-xs">
            <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Ambitions</span>
            <textarea
              rows={3}
              value={form.aboutAmbitions}
              onChange={(e) => setForm({ ...form, aboutAmbitions: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            />
          </label>
        </div>
      </section>

      {/* SEO, Typography & Maintenance */}
      <section className="space-y-5 pb-8 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
        <h2 className="font-serif text-2xl text-[#1B1917] dark:text-[#F3F0EA]">
          SEO, Appearance &amp; Settings
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="space-y-1.5 text-xs">
            <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Heading Font</span>
            <select
              value={form.fontHeading}
              onChange={(e) => setForm({ ...form, fontHeading: e.target.value })}
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            >
              <option value="Playfair Display">Playfair Display</option>
              <option value="Manrope">Manrope</option>
            </select>
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Body Font</span>
            <select
              value={form.fontBody}
              onChange={(e) => setForm({ ...form, fontBody: e.target.value })}
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            >
              <option value="DM Sans">DM Sans</option>
              <option value="Manrope">Manrope</option>
              <option value="Noto Sans Devanagari">Noto Sans Devanagari</option>
            </select>
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Default Theme</span>
            <select
              value={form.themeDefault}
              onChange={(e) => setForm({ ...form, themeDefault: e.target.value as 'light' | 'dark' })}
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
        </div>

        <label className="block space-y-1.5 text-xs">
          <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">SEO Title</span>
          <input
            value={form.seoTitle}
            onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">SEO Description</span>
          <textarea
            rows={2}
            value={form.seoDescription}
            onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
            Default Premium Notes Payment Instructions
          </span>
          <textarea
            rows={2}
            value={form.paymentInstructions}
            onChange={(e) => setForm({ ...form, paymentInstructions: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">Footer Text</span>
          <input
            value={form.footerText}
            onChange={(e) => setForm({ ...form, footerText: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
          />
        </label>

        <label className="flex items-center gap-3 text-sm pt-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.maintenanceMode}
            onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
            className="w-4 h-4 accent-[#1E3A5F]"
          />
          <span>Enable maintenance mode (hides public site temporarily)</span>
        </label>
      </section>

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm disabled:opacity-60"
      >
        {saving ? 'Saving...' : 'Save Website Settings'}
      </button>
    </form>
  );
}
