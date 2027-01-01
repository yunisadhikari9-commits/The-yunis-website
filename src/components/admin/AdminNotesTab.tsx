import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, Plus, Trash2, Upload, X } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { ChapterItem, NoteItem, PaymentItem, SubjectItem } from '../../types.ts';

export function AdminNotesTab() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [section, setSection] = useState<'notes' | 'subjects' | 'payments'>('notes');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  // Quick add subject
  const [subYear, setSubYear] = useState('1st Year');
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');

  // Quick add chapter
  const [chSubId, setChSubId] = useState('');
  const [chNum, setChNum] = useState('1');
  const [chTitle, setChTitle] = useState('');

  // Add note form
  const [noteForm, setNoteForm] = useState({
    subjectId: '',
    chapterId: '',
    title: '',
    description: '',
    contentType: 'pdf' as 'pdf' | 'image' | 'link' | 'text',
    bodyText: '',
    mediaId: null as number | null,
    externalUrl: '',
    isPremium: false,
    priceNpr: 0,
    paymentInstructions: '',
    status: 'published' as 'draft' | 'published',
  });
  const [uploading, setUploading] = useState(false);

  const load = () => {
    authFetch('/api/admin/notes-workspace')
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) throw new Error(d.error || 'Failed to load notes workspace.');
        setSubjects(d.subjects ?? []);
        setChapters(d.chapters ?? []);
        setNotes(d.notes ?? []);
        setPayments(d.payments ?? []);
        if ((d.subjects ?? []).length > 0 && !noteForm.subjectId) {
          setNoteForm((prev) => ({ ...prev, subjectId: String(d.subjects[0].id) }));
          setChSubId(String(d.subjects[0].id));
        }
      })
      .catch((err) => setError(err.message));
  };

  useEffect(load, []);

  const uploadNoteFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('isGallery', 'false');
      fd.append('title', noteForm.title || file.name);
      const res = await authFetch('/api/admin/upload', { method: 'POST', body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Upload failed.');
      setNoteForm((prev) => ({
        ...prev,
        mediaId: d.item.id,
        contentType: file.type === 'application/pdf' ? 'pdf' : 'image',
      }));
      setMsg(`Attached: ${d.item.originalName}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addSubject = async (e: FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/subjects', {
      method: 'POST',
      body: JSON.stringify({ year: subYear, name: subName, code: subCode }),
    });
    if (res.ok) {
      setSubName('');
      setSubCode('');
      setMsg('Subject added.');
      load();
    }
  };

  const addChapter = async (e: FormEvent) => {
    e.preventDefault();
    if (!chSubId) return;
    const res = await authFetch('/api/admin/chapters', {
      method: 'POST',
      body: JSON.stringify({
        subjectId: Number(chSubId),
        chapterNumber: Number(chNum) || 1,
        title: chTitle,
      }),
    });
    if (res.ok) {
      setChTitle('');
      setMsg('Chapter added.');
      load();
    }
  };

  const addNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteForm.subjectId) {
      setError('Please select a subject first.');
      return;
    }
    const res = await authFetch('/api/admin/notes', {
      method: 'POST',
      body: JSON.stringify({
        ...noteForm,
        subjectId: Number(noteForm.subjectId),
        chapterId: noteForm.chapterId ? Number(noteForm.chapterId) : null,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || 'Could not save note.');
      return;
    }
    setNoteForm((prev) => ({
      ...prev,
      title: '',
      description: '',
      bodyText: '',
      mediaId: null,
      externalUrl: '',
      isPremium: false,
      priceNpr: 0,
    }));
    setMsg('Study note published.');
    load();
  };

  const updatePayment = async (id: number, status: 'approved' | 'rejected') => {
    const res = await authFetch(`/api/admin/payments/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setMsg(`Payment marked ${status}.`);
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-[#DFDBD1] dark:border-[#2E2B26] pb-4">
        {(['notes', 'subjects', 'payments'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setSection(tab)}
            className={`px-4 py-2 text-xs font-medium rounded-sm capitalize ${
              section === tab
                ? 'bg-[#1E3A5F] text-white dark:bg-[#7FA3C7] dark:text-[#11100E]'
                : 'bg-[#EFECE4] text-[#1B1917] dark:bg-[#1A1916] dark:text-[#E8E4DC]'
            }`}
          >
            {tab === 'payments'
              ? `Payment Approvals (${payments.filter((p) => p.status === 'pending').length})`
              : tab === 'subjects'
                ? 'Subjects & Chapters'
                : `Notes (${notes.length})`}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}
      {msg && <p className="text-sm text-[#1E3A5F] dark:text-[#7FA3C7]">{msg}</p>}

      {section === 'notes' && (
        <div className="space-y-10">
          <form onSubmit={addNote} className="space-y-4 max-w-3xl pb-8 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
            <h2 className="font-serif text-2xl">Upload / Create BBS Note</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                required
                value={noteForm.subjectId}
                onChange={(e) => setNoteForm({ ...noteForm, subjectId: e.target.value, chapterId: '' })}
                className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
              >
                <option value="">Select Subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.year} — {s.name}
                  </option>
                ))}
              </select>
              <select
                value={noteForm.chapterId}
                onChange={(e) => setNoteForm({ ...noteForm, chapterId: e.target.value })}
                className="px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
              >
                <option value="">Optional Chapter</option>
                {chapters
                  .filter((c) => String(c.subjectId) === noteForm.subjectId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      Ch. {c.chapterNumber}: {c.title}
                    </option>
                  ))}
              </select>
            </div>
            <input
              required
              value={noteForm.title}
              onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
              placeholder="Note Title"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            />
            <textarea
              rows={2}
              value={noteForm.description}
              onChange={(e) => setNoteForm({ ...noteForm, description: e.target.value })}
              placeholder="Short description..."
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium border border-[#DFDBD1] dark:border-[#2E2B26] cursor-pointer rounded-sm">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload PDF / Image from Mobile'}</span>
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={uploadNoteFile}
                />
              </label>
              <input
                value={noteForm.externalUrl}
                onChange={(e) => setNoteForm({ ...noteForm, externalUrl: e.target.value })}
                placeholder="Or external PDF URL (optional)"
                className="flex-1 px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
              />
            </div>
            <textarea
              rows={5}
              value={noteForm.bodyText}
              onChange={(e) => setNoteForm({ ...noteForm, bodyText: e.target.value })}
              placeholder="Optional readable study summary text (EN / Nepali supported)..."
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm lang-ne"
            />
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={noteForm.isPremium}
                  onChange={(e) => setNoteForm({ ...noteForm, isPremium: e.target.checked })}
                  className="w-4 h-4 accent-[#1E3A5F]"
                />
                <span>Premium Note (requires admin approval)</span>
              </label>
              {noteForm.isPremium && (
                <input
                  type="number"
                  min={0}
                  value={noteForm.priceNpr}
                  onChange={(e) => setNoteForm({ ...noteForm, priceNpr: Number(e.target.value) || 0 })}
                  placeholder="Price (NPR)"
                  className="w-32 px-3 py-1.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                />
              )}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm"
            >
              <Plus className="w-4 h-4" /> Save Note
            </button>
          </form>

          <div className="divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
            {notes.map((n) => (
              <div key={n.id} className="py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-[#615D56] dark:text-[#A6A096] tabular-nums">
                    {n.contentType.toUpperCase()} · {n.isPremium ? `Premium (NPR ${n.priceNpr})` : 'Free'} · {n.downloadCount} views
                  </p>
                  <p className="font-serif text-lg truncate">{n.title}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await authFetch(`/api/admin/notes/${n.id}`, { method: 'DELETE' });
                    load();
                  }}
                  className="p-2 text-red-700 dark:text-red-400"
                  aria-label="Delete note"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'subjects' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <form onSubmit={addSubject} className="space-y-4">
            <h3 className="font-serif text-xl">Add BBS Subject</h3>
            <select
              value={subYear}
              onChange={(e) => setSubYear(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            >
              <option>1st Year</option>
              <option>2nd Year</option>
              <option>3rd Year</option>
              <option>4th Year</option>
            </select>
            <input
              required
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="Subject Name"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            />
            <input
              value={subCode}
              onChange={(e) => setSubCode(e.target.value)}
              placeholder="Code (e.g. MGT 211)"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            />
            <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm">
              Add Subject
            </button>
          </form>

          <form onSubmit={addChapter} className="space-y-4">
            <h3 className="font-serif text-xl">Add Chapter</h3>
            <select
              value={chSubId}
              onChange={(e) => setChSubId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.year} — {s.name}
                </option>
              ))}
            </select>
            <div className="flex gap-3">
              <input
                type="number"
                min={1}
                value={chNum}
                onChange={(e) => setChNum(e.target.value)}
                className="w-24 px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                placeholder="No."
              />
              <input
                required
                value={chTitle}
                onChange={(e) => setChTitle(e.target.value)}
                placeholder="Chapter Title"
                className="flex-1 px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
              />
            </div>
            <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm">
              Add Chapter
            </button>
          </form>
        </div>
      )}

      {section === 'payments' && (
        <div className="space-y-4">
          {payments.length === 0 ? (
            <p className="text-sm text-[#615D56] dark:text-[#A6A096] py-8">No payment requests submitted yet.</p>
          ) : (
            <div className="divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
              {payments.map((p) => (
                <div key={p.id} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-sm">
                    <p className="font-medium">
                      {p.requesterName} · <span className="text-[#615D56] dark:text-[#A6A096]">{p.requesterEmail}</span>
                    </p>
                    <p className="text-xs text-[#615D56] dark:text-[#A6A096] tabular-nums">
                      Ref: {p.transactionRef} · NPR {p.amountNpr} · Status: {p.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {p.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => updatePayment(p.id, 'approved')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                    {p.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => updatePayment(p.id, 'rejected')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#DFDBD1] dark:border-[#2E2B26] text-red-700 dark:text-red-400 rounded-sm"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
