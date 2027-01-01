import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ChapterItem, NoteItem, SubjectItem } from '../types.ts';
import { safeHref } from '../lib/router.ts';

const YEARS = ['All Years', '1st Year', '2nd Year', '3rd Year', '4th Year'];

export function NotesPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [defaultInstructions, setDefaultInstructions] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedYear, setSelectedYear] = useState('All Years');
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | 'all'>('all');
  const [accessFilter, setAccessFilter] = useState<'all' | 'free' | 'premium'>('all');
  const [search, setSearch] = useState('');

  // Viewer modal state
  const [viewerNote, setViewerNote] = useState<NoteItem | null>(null);
  const [viewerLoading, setViewerLoading] = useState(false);
  const [viewerError, setViewerError] = useState('');
  const [zoom, setZoom] = useState(100);

  // Premium payment request modal state
  const [premiumTarget, setPremiumTarget] = useState<NoteItem | null>(null);
  const [payTab, setPayTab] = useState<'request' | 'check'>('request');
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqRef, setReqRef] = useState('');
  const [reqProofUrl, setReqProofUrl] = useState('');
  const [payStatusMsg, setPayStatusMsg] = useState('');
  const [payError, setPayError] = useState('');
  const [payBusy, setPayBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/public/notes')
      .then((res) => res.json().then((d) => ({ ok: res.ok, d })))
      .then(({ ok, d }) => {
        if (!active) return;
        if (!ok) throw new Error(d.error || 'Failed to load BBS notes.');
        setSubjects(d.subjects ?? []);
        setChapters(d.chapters ?? []);
        setNotes(d.notes ?? []);
        setDefaultInstructions(d.defaultPaymentInstructions ?? '');
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const chapterMap = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);

  const visibleSubjects = useMemo(() => {
    if (selectedYear === 'All Years') return subjects;
    return subjects.filter((s) => s.year === selectedYear);
  }, [subjects, selectedYear]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      const sub = subjectMap.get(n.subjectId);
      if (selectedYear !== 'All Years' && sub?.year !== selectedYear) return false;
      if (selectedSubjectId !== 'all' && n.subjectId !== selectedSubjectId) return false;
      if (accessFilter === 'free' && n.isPremium) return false;
      if (accessFilter === 'premium' && !n.isPremium) return false;
      if (q) {
        const chap = n.chapterId ? chapterMap.get(n.chapterId) : undefined;
        const hay = `${n.title} ${n.description} ${sub?.name ?? ''} ${sub?.code ?? ''} ${chap?.title ?? ''}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [notes, selectedYear, selectedSubjectId, accessFilter, search, subjectMap, chapterMap]);

  const openNote = async (note: NoteItem, accessToken?: string) => {
    if (note.isPremium && !accessToken) {
      setPremiumTarget(note);
      setPayTab('request');
      setPayStatusMsg('');
      setPayError('');
      return;
    }
    setViewerError('');
    setViewerLoading(true);
    setZoom(100);
    setViewerNote(note);
    try {
      const query = accessToken ? `?token=${encodeURIComponent(accessToken)}` : '';
      const res = await fetch(`/api/public/notes/${note.id}/access${query}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not open this note.');
      setViewerNote(d.note);
    } catch (err) {
      setViewerError(err instanceof Error ? err.message : 'Unable to open note.');
    } finally {
      setViewerLoading(false);
    }
  };

  const handleSubmitPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!premiumTarget) return;
    setPayBusy(true);
    setPayError('');
    setPayStatusMsg('');
    try {
      const res = await fetch('/api/public/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteId: premiumTarget.id,
          requesterName: reqName,
          requesterEmail: reqEmail,
          requesterPhone: reqPhone,
          transactionRef: reqRef,
          proofUrl: reqProofUrl,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not submit payment request.');
      setPayStatusMsg(
        'Request received. Save your email and transaction reference — once approved in the admin dashboard, switch to "Check Approval" to unlock this note.',
      );
      setReqName('');
      setReqPhone('');
      setReqProofUrl('');
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setPayBusy(false);
    }
  };

  const handleCheckApproval = async (e: FormEvent) => {
    e.preventDefault();
    if (!premiumTarget) return;
    setPayBusy(true);
    setPayError('');
    setPayStatusMsg('');
    try {
      const qs = new URLSearchParams({
        noteId: String(premiumTarget.id),
        email: reqEmail,
        ref: reqRef,
      });
      const res = await fetch(`/api/public/payments/check?${qs.toString()}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'No matching request found.');
      if (d.status === 'approved' && d.accessToken) {
        const target = premiumTarget;
        setPremiumTarget(null);
        await openNote(target, d.accessToken);
      } else if (d.status === 'rejected') {
        setPayError(d.adminNote || 'Your payment reference could not be verified. Please contact Yunis.');
      } else {
        setPayStatusMsg('Your payment request is currently pending verification. Please check back soon.');
      }
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Status check failed.');
    } finally {
      setPayBusy(false);
    }
  };

  const isPdf = (note: NoteItem) =>
    note.mimeType === 'application/pdf' ||
    note.contentType === 'pdf' ||
    (note.fileUrl ?? '').toLowerCase().endsWith('.pdf');

  const isImage = (note: NoteItem) =>
    (note.mimeType ?? '').startsWith('image/') || note.contentType === 'image';

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 lg:pt-20 animate-fade-in">
      <header className="pb-10 border-b border-[#DFDBD1] dark:border-[#2E2B26] max-w-3xl space-y-4">
        <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">
          Tribhuvan University · BBS Study Archive
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.14] text-[#1B1917] dark:text-[#F3F0EA]">
          BBS Notes
        </h1>
        <p className="text-base leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
          Subject-wise and chapter-wise study summaries, formula sheets, PDFs, and visual notes arranged cleanly for mobile reading.
        </p>
      </header>

      {/* Search & Filter Toolbar */}
      <div className="py-8 border-b border-[#DFDBD1] dark:border-[#2E2B26] space-y-5">
        <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#615D56] dark:text-[#A6A096] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, chapter, or keyword..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] text-[#1B1917] dark:text-[#F3F0EA] rounded-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'free', 'premium'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setAccessFilter(tier)}
                className={`px-3 py-2 text-xs font-medium rounded-sm capitalize transition-colors whitespace-nowrap shrink-0 ${
                  accessFilter === tier
                    ? 'bg-[#1E3A5F] text-white dark:bg-[#7FA3C7] dark:text-[#11100E]'
                    : 'bg-[#EFECE4] text-[#1B1917] dark:bg-[#1A1916] dark:text-[#E8E4DC]'
                }`}
              >
                {tier === 'all' ? 'All Notes' : tier}
              </button>
            ))}
          </div>
        </div>

        {/* Year Filter */}
        <div className="flex flex-wrap gap-2">
          {YEARS.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => {
                setSelectedYear(yr);
                setSelectedSubjectId('all');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap shrink-0 ${
                selectedYear === yr
                  ? 'border-[#1B1917] dark:border-[#F3F0EA] text-[#1B1917] dark:text-[#F3F0EA] bg-white dark:bg-[#1E1C19]'
                  : 'border-[#DFDBD1] dark:border-[#2E2B26] text-[#615D56] dark:text-[#A6A096] hover:text-[#1B1917] dark:hover:text-[#F3F0EA]'
              }`}
            >
              {yr}
            </button>
          ))}
        </div>

        {/* Subject Pills */}
        {visibleSubjects.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedSubjectId('all')}
              className={`pb-0.5 border-b transition-colors ${
                selectedSubjectId === 'all'
                  ? 'border-[#1E3A5F] dark:border-[#7FA3C7] text-[#1B1917] dark:text-[#F3F0EA] font-medium'
                  : 'border-transparent text-[#615D56] dark:text-[#A6A096] hover:text-[#1B1917] dark:hover:text-[#F3F0EA]'
              }`}
            >
              All Subjects
            </button>
            {visibleSubjects.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubjectId(sub.id)}
                className={`pb-0.5 border-b transition-colors ${
                  selectedSubjectId === sub.id
                    ? 'border-[#1E3A5F] dark:border-[#7FA3C7] text-[#1B1917] dark:text-[#F3F0EA] font-medium'
                    : 'border-transparent text-[#615D56] dark:text-[#A6A096] hover:text-[#1B1917] dark:hover:text-[#F3F0EA]'
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Notes List */}
      {loading ? (
        <div className="py-12 space-y-6 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-[#EFECE4] dark:bg-[#1A1916]" />
          ))}
        </div>
      ) : error ? (
        <p className="py-16 text-sm text-red-700 dark:text-red-400">{error}</p>
      ) : filteredNotes.length === 0 ? (
        <div className="py-20 text-center space-y-2">
          <p className="font-serif text-2xl text-[#1B1917] dark:text-[#F3F0EA]">No matching study notes</p>
          <p className="text-sm text-[#615D56] dark:text-[#A6A096]">
            Try clearing your search or selecting a different BBS year or subject.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
          {filteredNotes.map((note) => {
            const sub = subjectMap.get(note.subjectId);
            const chap = note.chapterId ? chapterMap.get(note.chapterId) : undefined;
            return (
              <article
                key={note.id}
                className="py-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#615D56] dark:text-[#A6A096] tabular-nums">
                    <span>{sub?.year || 'BBS'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{sub?.name || 'Subject'}</span>
                    {chap && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Ch. {chap.chapterNumber}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="uppercase">{note.contentType}</span>
                    {note.isPremium ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#1E3A5F] dark:text-[#7FA3C7] font-medium">
                          Premium (NPR {note.priceNpr})
                        </span>
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Free</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-serif text-2xl font-medium text-[#1B1917] dark:text-[#F3F0EA]">
                    {note.title}
                  </h2>
                  {note.description && (
                    <p className="text-sm leading-relaxed text-[#4C4842] dark:text-[#C8C3B9]">
                      {note.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => openNote(note)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                      note.isPremium
                        ? 'border border-[#1E3A5F] text-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white dark:border-[#7FA3C7] dark:text-[#7FA3C7] dark:hover:bg-[#7FA3C7] dark:hover:text-[#11100E]'
                        : 'bg-[#1E3A5F] text-white hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] dark:hover:bg-[#98B7D6]'
                    }`}
                  >
                    {note.isPremium ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Unlock / Request</span>
                      </>
                    ) : (
                      <>
                        <FileText className="w-3.5 h-3.5" />
                        <span>Read Note</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Mobile-Friendly PDF / Image / Text Note Viewer with Zoom */}
      {viewerNote && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex flex-col"
          onClick={() => setViewerNote(null)}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#F8F6F1] dark:bg-[#1A1916] border-b border-[#DFDBD1] dark:border-[#2E2B26]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0 flex-1">
              <h2 className="font-serif text-lg sm:text-xl font-medium text-[#1B1917] dark:text-[#F3F0EA] truncate">
                {viewerNote.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(70, z - 15))}
                aria-label="Zoom out"
                className="p-2 border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm text-[#1B1917] dark:text-[#F3F0EA]"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-medium tabular-nums w-12 text-center text-[#1B1917] dark:text-[#F3F0EA]">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(200, z + 15))}
                aria-label="Zoom in"
                className="p-2 border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm text-[#1B1917] dark:text-[#F3F0EA]"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              {viewerNote.fileUrl && safeHref(viewerNote.fileUrl) && (
                <a
                  href={safeHref(viewerNote.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1E3A5F] text-white dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm whitespace-nowrap shrink-0"
                >
                  {isPdf(viewerNote) ? <Download className="w-3.5 h-3.5" /> : <ExternalLink className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">Open File</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setViewerNote(null)}
                aria-label="Close viewer"
                className="p-2 text-[#1B1917] dark:text-[#F3F0EA] hover:bg-[#EFECE4] dark:hover:bg-[#24221E] rounded-sm"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center bg-[#EFECE4] dark:bg-[#11100E]"
            onClick={(e) => e.stopPropagation()}
          >
            {viewerLoading ? (
              <p className="py-20 text-sm text-[#615D56] dark:text-[#A6A096]">Loading study note...</p>
            ) : viewerError ? (
              <p className="py-20 text-sm text-red-700 dark:text-red-400">{viewerError}</p>
            ) : viewerNote.fileUrl && isPdf(viewerNote) ? (
              <div
                className="w-full bg-white dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] min-h-[75vh] transition-transform origin-top"
                style={{ maxWidth: `${Math.round(900 * (zoom / 100))}px` }}
              >
                <iframe
                  src={safeHref(viewerNote.fileUrl)}
                  title={viewerNote.title}
                  className="w-full h-[80vh]"
                />
              </div>
            ) : viewerNote.fileUrl && isImage(viewerNote) ? (
              <div className="overflow-auto flex justify-center">
                <img
                  src={safeHref(viewerNote.fileUrl)}
                  alt={viewerNote.title}
                  referrerPolicy="no-referrer"
                  style={{ width: `${zoom}%`, maxWidth: 'none' }}
                  className="h-auto object-contain bg-white border border-[#DFDBD1]"
                />
              </div>
            ) : (
              <article
                className="w-full max-w-3xl bg-[#F8F6F1] dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] p-6 sm:p-10 h-fit lang-ne"
                style={{ fontSize: `${zoom}%` }}
              >
                {viewerNote.description && (
                  <p className="text-sm italic text-[#615D56] dark:text-[#A6A096] pb-5 mb-6 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
                    {viewerNote.description}
                  </p>
                )}
                <div className="whitespace-pre-wrap leading-[1.85] text-[#1B1917] dark:text-[#E8E4DC]">
                  {viewerNote.bodyText || 'No text content attached to this note yet.'}
                </div>
                {viewerNote.fileUrl && safeHref(viewerNote.fileUrl) && (
                  <div className="mt-8 pt-6 border-t border-[#DFDBD1] dark:border-[#2E2B26]">
                    <a
                      href={safeHref(viewerNote.fileUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-medium text-[#1E3A5F] dark:text-[#7FA3C7] hover:underline"
                    >
                      Open External Attachment <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </article>
            )}
          </div>
        </div>
      )}

      {/* Premium Note Access / Payment Approval Modal */}
      {premiumTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setPremiumTarget(null)}
        >
          <div
            className="w-full max-w-lg bg-[#F8F6F1] dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] p-6 sm:p-8 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DFDBD1] dark:border-[#2E2B26]">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#1E3A5F] dark:text-[#7FA3C7] tabular-nums">
                  Premium Note · NPR {premiumTarget.priceNpr}
                </p>
                <h2 className="font-serif text-2xl font-medium text-[#1B1917] dark:text-[#F3F0EA] mt-1">
                  {premiumTarget.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPremiumTarget(null)}
                aria-label="Close modal"
                className="p-1.5 text-[#1B1917] dark:text-[#F3F0EA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setPayTab('request');
                  setPayError('');
                  setPayStatusMsg('');
                }}
                className={`px-3.5 py-2 text-xs font-medium rounded-sm ${
                  payTab === 'request'
                    ? 'bg-[#1E3A5F] text-white dark:bg-[#7FA3C7] dark:text-[#11100E]'
                    : 'bg-[#EFECE4] text-[#1B1917] dark:bg-[#24221E] dark:text-[#E8E4DC]'
                }`}
              >
                Submit Payment Ref
              </button>
              <button
                type="button"
                onClick={() => {
                  setPayTab('check');
                  setPayError('');
                  setPayStatusMsg('');
                }}
                className={`px-3.5 py-2 text-xs font-medium rounded-sm ${
                  payTab === 'check'
                    ? 'bg-[#1E3A5F] text-white dark:bg-[#7FA3C7] dark:text-[#11100E]'
                    : 'bg-[#EFECE4] text-[#1B1917] dark:bg-[#24221E] dark:text-[#E8E4DC]'
                }`}
              >
                Check Approval
              </button>
            </div>

            {payTab === 'request' && (
              <p className="text-xs leading-relaxed text-[#4C4842] dark:text-[#C8C3B9] bg-[#EFECE4] dark:bg-[#22201C] p-4">
                {premiumTarget.paymentInstructions || defaultInstructions}
              </p>
            )}

            {payError && (
              <p className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-3 border border-red-200 dark:border-red-900">
                {payError}
              </p>
            )}
            {payStatusMsg && (
              <p className="text-xs text-[#1E3A5F] dark:text-[#C7DCF0] bg-[#E8EEF5] dark:bg-[#1E2A38] p-3 border border-[#C6D5E6] dark:border-[#2F4359] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{payStatusMsg}</span>
              </p>
            )}

            {payTab === 'request' ? (
              <form onSubmit={handleSubmitPayment} className="space-y-4">
                <input
                  required
                  value={reqName}
                  onChange={(e) => setReqName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                />
                <input
                  required
                  type="email"
                  value={reqEmail}
                  onChange={(e) => setReqEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={reqPhone}
                    onChange={(e) => setReqPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                  />
                  <input
                    required
                    value={reqRef}
                    onChange={(e) => setReqRef(e.target.value)}
                    placeholder="eSewa / Khalti Ref ID"
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                  />
                </div>
                <input
                  type="url"
                  value={reqProofUrl}
                  onChange={(e) => setReqProofUrl(e.target.value)}
                  placeholder="Screenshot link (optional)"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                />
                <button
                  type="submit"
                  disabled={payBusy}
                  className="w-full py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm disabled:opacity-60"
                >
                  {payBusy ? 'Submitting...' : 'Submit for Approval'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCheckApproval} className="space-y-4">
                <input
                  required
                  type="email"
                  value={reqEmail}
                  onChange={(e) => setReqEmail(e.target.value)}
                  placeholder="Email used during request"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                />
                <input
                  required
                  value={reqRef}
                  onChange={(e) => setReqRef(e.target.value)}
                  placeholder="Transaction Reference ID"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#11100E] border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                />
                <button
                  type="submit"
                  disabled={payBusy}
                  className="w-full py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162B47] dark:bg-[#7FA3C7] dark:text-[#11100E] rounded-sm disabled:opacity-60"
                >
                  {payBusy ? 'Checking...' : 'Verify & Open Note'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
