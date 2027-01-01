import { useEffect, useState } from 'react';
import { Archive, Check, Trash2 } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import type { MessageItem } from '../../types.ts';
import { formatEditorialDate } from '../../lib/router.ts';

export function AdminMessagesTab() {
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [error, setError] = useState('');

  const load = () => {
    authFetch('/api/admin/messages')
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) throw new Error(d.error || 'Failed to load messages.');
        setMessages(d.messages ?? []);
      })
      .catch((err) => setError(err.message));
  };

  useEffect(load, []);

  const updateStatus = async (id: number, status: 'new' | 'read' | 'archived') => {
    await authFetch(`/api/admin/messages/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const remove = async (id: number) => {
    await authFetch(`/api/admin/messages/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-2xl border-b border-[#DFDBD1] dark:border-[#2E2B26] pb-4">
        Contact Messages ({messages.length})
      </h2>
      {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}
      {messages.length === 0 ? (
        <p className="text-sm text-[#615D56] dark:text-[#A6A096] py-8">No messages received yet.</p>
      ) : (
        <div className="divide-y divide-[#DFDBD1] dark:divide-[#2E2B26]">
          {messages.map((m) => (
            <article key={m.id} className="py-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-medium text-base">
                    {m.name} · <span className="text-[#615D56] dark:text-[#A6A096] text-sm">{m.email}</span>
                  </h3>
                  <p className="text-xs text-[#615D56] dark:text-[#A6A096] tabular-nums">
                    Status: {m.status} · {formatEditorialDate(m.createdAt)}
                    {m.subject ? ` · Subject: ${m.subject}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {m.status === 'new' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(m.id, 'read')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                    >
                      <Check className="w-3.5 h-3.5" /> Read
                    </button>
                  )}
                  {m.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(m.id, 'archived')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#DFDBD1] dark:border-[#2E2B26] rounded-sm"
                    >
                      <Archive className="w-3.5 h-3.5" /> Archive
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(m.id)}
                    className="p-1.5 text-red-700 dark:text-red-400"
                    aria-label="Delete message"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-[#35322D] dark:text-[#D5D0C6]">
                {m.message}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
