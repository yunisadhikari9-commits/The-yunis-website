import { useEffect, useState } from 'react';
import { authFetch } from '../../lib/firebase.ts';
import type { MessageItem } from '../../types.ts';
import { formatEditorialDate } from '../../lib/router.ts';

interface OverviewStats {
  blogsTotal: number;
  blogsPublished: number;
  projectsTotal: number;
  projectsApproved: number;
  galleryTotal: number;
  notesTotal: number;
  subjectsTotal: number;
  newMessages: number;
  pendingPayments: number;
  pageViews: number;
}

interface AdminUserRow {
  id: number;
  email: string;
  displayName: string;
  isOwner: boolean;
  isSuspended: boolean;
  createdAt: string;
}

export function AdminOverviewTab({ onJump }: { onJump: (tab: string) => void }) {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [recentMessages, setRecentMessages] = useState<MessageItem[]>([]);
  const [accounts, setAccounts] = useState<AdminUserRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      authFetch('/api/admin/overview').then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
      authFetch('/api/admin/users').then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
    ])
      .then(([ov, usr]) => {
        if (!ov.ok) throw new Error(ov.d.error || 'Failed to load overview.');
        setStats(ov.d.stats);
        setRecentMessages(ov.d.recentMessages ?? []);
        if (usr.ok) setAccounts(usr.d.users ?? []);
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return <p className="text-sm text-red-700 dark:text-red-400">{error}</p>;
  }
  if (!stats) {
    return <p className="text-sm text-[#615D56] dark:text-[#A6A096]">Loading dashboard overview...</p>;
  }

  const metrics = [
    { label: 'Blog Posts', value: stats.blogsTotal, sub: `${stats.blogsPublished} published`, tab: 'blogs' },
    { label: 'Projects', value: stats.projectsTotal, sub: `${stats.projectsApproved} approved`, tab: 'projects' },
    { label: 'BBS Notes', value: stats.notesTotal, sub: `${stats.subjectsTotal} subjects`, tab: 'notes' },
    { label: 'Gallery Images', value: stats.galleryTotal, sub: 'Public frames', tab: 'gallery' },
    { label: 'New Messages', value: stats.newMessages, sub: 'Unread inquiries', tab: 'messages' },
    { label: 'Pending Payments', value: stats.pendingPayments, sub: 'Note approvals', tab: 'notes' },
  ];

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((m) => (
          <button
            key={m.label}
            type="button"
            onClick={() => onJump(m.tab)}
            className="text-left p-5 bg-white dark:bg-[#1A1916] border border-[#DFDBD1] dark:border-[#2E2B26] hover:border-[#1E3A5F] dark:hover:border-[#7FA3C7] transition-colors space-y-1.5"
          >
            <p className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096]">{m.label}</p>
            <p className="font-serif text-3xl text-[#1B1917] dark:text-[#F3F0EA] tabular-nums">{m.value}</p>
            <p className="text-xs text-[#615D56] dark:text-[#A6A096]">{m.sub}</p>
          </button>
        ))}
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#DFDBD1] dark:border-[#2E2B26] pb-3">
          <h2 className="font-serif text-xl text-[#1B1917] dark:text-[#F3F0EA]">Recent Messages</h2>
          <button
            type="button"
            onClick={() => onJump('messages')}
            className="text-xs font-medium text-[#1E3A5F] dark:text-[#7FA3C7] hover:underline"
          >
            Manage all
          </button>
        </div>
        {recentMessages.length === 0 ? (
          <p className="text-sm text-[#615D56] dark:text-[#A6A096] py-4">No contact messages yet.</p>
        ) : (
          <div className="divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
            {recentMessages.map((msg) => (
              <div key={msg.id} className="py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-medium text-[#1B1917] dark:text-[#F3F0EA] truncate">
                    {msg.name} {msg.status === 'new' && <span className="text-[#1E3A5F] dark:text-[#7FA3C7]">· New</span>}
                  </p>
                  <p className="text-xs text-[#615D56] dark:text-[#A6A096] truncate">
                    {msg.subject || msg.message}
                  </p>
                </div>
                <span className="text-xs text-[#615D56] dark:text-[#A6A096] whitespace-nowrap shrink-0 tabular-nums">
                  {formatEditorialDate(msg.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="border-b border-[#DFDBD1] dark:border-[#2E2B26] pb-3">
          <h2 className="font-serif text-xl text-[#1B1917] dark:text-[#F3F0EA]">Registered Accounts</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="text-xs uppercase tracking-widest text-[#615D56] dark:text-[#A6A096] border-b border-[#DFDBD1] dark:border-[#2E2B26]">
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
              {accounts.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4">{u.email}</td>
                  <td className="py-3 pr-4">{u.isOwner ? 'Verified Owner' : 'Visitor'}</td>
                  <td className="py-3 pr-4">{u.isSuspended ? 'Suspended' : 'Active'}</td>
                  <td className="py-3 tabular-nums text-xs text-[#615D56] dark:text-[#A6A096]">
                    {formatEditorialDate(u.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
