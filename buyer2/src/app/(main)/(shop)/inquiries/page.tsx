"use client";

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { AccountPageShell } from '@/components/account/AccountPageShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { ResponseAlert } from '@/components/ui/ResponseAlert';
import { useAuthContext } from '@/contexts/AuthContext';
import { communicationService } from '@/services/communicationService';

type InquiryItem = {
  id: string;
  customerId: string;
  sellerId: string;
  shopId: string | null;
  targetType: string;
  targetId: string | null;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  isReadBySeller: boolean;
  isReadByCustomer: boolean;
  replies: Array<{
    senderId: string;
    senderRole: string;
    message: string;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
};

function normalizeIdentity(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toUpperCase();
}

function toInquiry(raw: Record<string, unknown>): InquiryItem {
  return {
    id: String(raw?.id || ''),
    customerId: normalizeIdentity(raw?.customerId),
    sellerId: normalizeIdentity(raw?.sellerId),
    shopId: raw?.shopId ? String(raw.shopId) : null,
    targetType: String(raw?.targetType || 'generic'),
    targetId: raw?.targetId ? String(raw.targetId) : null,
    subject: String(raw?.subject || ''),
    message: String(raw?.message || ''),
    status: ((raw?.status as InquiryItem['status']) || 'open') as InquiryItem['status'],
    priority: ((raw?.priority as InquiryItem['priority']) || 'medium') as InquiryItem['priority'],
    isReadBySeller: Boolean(raw?.isReadBySeller),
    isReadByCustomer: Boolean(raw?.isReadByCustomer),
    replies: Array.isArray(raw?.replies)
      ? raw.replies.map((reply: unknown) => {
          const nextReply = reply as Record<string, unknown>;

          return {
            senderId: normalizeIdentity(nextReply?.senderId),
            senderRole: String(nextReply?.senderRole || ''),
            message: String(nextReply?.message || ''),
            createdAt: String(nextReply?.createdAt || new Date().toISOString()),
          };
        })
      : [],
    createdAt: String(raw?.createdAt || new Date().toISOString()),
    updatedAt: String(raw?.updatedAt || new Date().toISOString()),
  };
}

export default function InquiriesPage() {
  const searchParams = useSearchParams();
  const params = searchParams ?? new URLSearchParams();
  const { actorIds, currentUser } = useAuthContext();

  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [activeId, setActiveId] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'in_progress' | 'resolved' | 'closed'>('all');
  const [search, setSearch] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [sellerId, setSellerId] = useState(String(params.get('sellerId') || '').trim());
  const [targetType, setTargetType] = useState(
    (params.get('targetType') as 'product' | 'service' | 'shop' | 'provider' | 'generic') || 'generic',
  );
  const [targetId, setTargetId] = useState(String(params.get('targetId') || '').trim());
  const [subject, setSubject] = useState(String(params.get('subject') || params.get('contextTitle') || '').trim());
  const [description, setDescription] = useState(
    String(params.get('message') || params.get('contextSubtitle') || '').trim(),
  );
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');

  const primaryActorId = actorIds[0] || '';

  const activeInquiry = useMemo(
    () => inquiries.find((inquiry) => inquiry.id === activeId) || null,
    [inquiries, activeId],
  );

  const loadInquiries = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await communicationService.getInquiries({
        scope: 'all',
        page: 1,
        limit: 100,
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: search || undefined,
      });

      const payload = response?.data;
      const rows = Array.isArray(payload?.items)
        ? payload.items.map((item: unknown) => toInquiry(item as Record<string, unknown>))
        : [];

      setInquiries(rows);

      if (rows.length > 0) {
        setActiveId((previous) => previous || rows[0].id);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load inquiries.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries]);

  useEffect(() => {
    if (!activeInquiry) {
      return;
    }

    void communicationService.markInquiryRead(activeInquiry.id);
  }, [activeInquiry]);

  const createInquiry = async () => {
    if (!primaryActorId) {
      return;
    }

    if (!sellerId.trim()) {
      setError('Seller ID is required to create an inquiry.');
      return;
    }

    if (!subject.trim() || !description.trim()) {
      setError('Subject and message are required.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      await communicationService.createInquiry({
        customerId: primaryActorId,
        sellerId: normalizeIdentity(sellerId),
        targetType,
        targetId: targetId || undefined,
        subject: subject.trim(),
        message: description.trim(),
        priority,
        customerProfile: {
          displayName: String(currentUser?.full_name || currentUser?.name || primaryActorId),
        },
      });

      setSuccess('Inquiry created successfully.');
      setSubject('');
      setDescription('');
      setTargetId('');
      await loadInquiries();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to create inquiry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const sendReply = async () => {
    if (!activeInquiry || !replyMessage.trim()) {
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      await communicationService.replyToInquiry(activeInquiry.id, {
        senderId: primaryActorId,
        message: replyMessage.trim(),
      });

      setReplyMessage('');
      setSuccess('Reply sent.');
      await loadInquiries();
      setActiveId(activeInquiry.id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to send reply.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateStatus = async (nextStatus: InquiryItem['status']) => {
    if (!activeInquiry) {
      return;
    }

    setError('');

    try {
      await communicationService.updateInquiryStatus(activeInquiry.id, {
        status: nextStatus,
      });

      setSuccess('Inquiry status updated.');
      await loadInquiries();
      setActiveId(activeInquiry.id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to update inquiry status.');
    }
  };

  const actorIsSeller = activeInquiry ? actorIds.includes(normalizeIdentity(activeInquiry.sellerId)) : false;

  return (
    <RequireAuth>
      <AccountPageShell
        title="Inquiries"
        subtitle="Track product, service, shop, and provider inquiries in a two-panel workflow with threaded replies and status control."
      >
        <ResponseAlert message={error} variant="error" />
        <ResponseAlert message={success} variant="success" />

        <div className="grid gap-4 lg:grid-cols-[360px,1fr]">
          <aside className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">Create Inquiry</h2>

            <div className="mt-3 space-y-2.5">
              <input
                value={sellerId}
                onChange={(event) => setSellerId(event.target.value)}
                placeholder="Seller or provider identity"
                disabled={isLoading || isSubmitting}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              />

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={targetType}
                  onChange={(event) =>
                    setTargetType(
                      event.target.value as 'product' | 'service' | 'shop' | 'provider' | 'generic',
                    )
                  }
                  disabled={isLoading || isSubmitting}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                >
                  <option value="generic">Generic</option>
                  <option value="product">Product</option>
                  <option value="service">Service</option>
                  <option value="shop">Shop</option>
                  <option value="provider">Provider</option>
                </select>
                <input
                  value={targetId}
                  onChange={(event) => setTargetId(event.target.value)}
                  placeholder="Target ID"
                  disabled={isLoading || isSubmitting}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                />
              </div>

              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Subject"
                maxLength={220}
                disabled={isLoading || isSubmitting}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              />

              <textarea
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe your inquiry"
                maxLength={4000}
                disabled={isLoading || isSubmitting}
                className="w-full resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              />

              <select
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as 'low' | 'medium' | 'high' | 'urgent')
                }
                disabled={isLoading || isSubmitting}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              >
                <option value="low">Low priority</option>
                <option value="medium">Medium priority</option>
                <option value="high">High priority</option>
                <option value="urgent">Urgent</option>
              </select>

              <button
                type="button"
                onClick={() => void createInquiry()}
                disabled={isLoading || isSubmitting}
                className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Submitting...' : 'Create inquiry'}
              </button>
            </div>

            <hr className="my-4 border-slate-200" />

            <div className="mb-3 flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as 'all' | 'open' | 'in_progress' | 'resolved' | 'closed',
                  )
                }
                disabled={isLoading}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              >
                <option value="all">All statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search"
                disabled={isLoading}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
              />
            </div>

            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="w-full rounded-xl border border-slate-200 p-2.5 bg-white animate-pulse space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="h-4 w-3/4 rounded bg-slate-200" />
                    </div>
                    <div className="h-3 w-1/2 rounded bg-slate-200" />
                    <div className="h-3 w-1/4 rounded bg-slate-200" />
                  </div>
                ))}
              </div>
            ) : inquiries.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-500">
                No inquiries yet.
              </p>
            ) : (
              <div className="max-h-[440px] space-y-2 overflow-y-auto">
                {inquiries.map((inquiry) => {
                  const active = inquiry.id === activeId;
                  const unread = actorIds.includes(inquiry.sellerId)
                    ? !inquiry.isReadBySeller
                    : !inquiry.isReadByCustomer;

                  return (
                    <button
                      key={inquiry.id}
                      type="button"
                      onClick={() => setActiveId(inquiry.id)}
                      className={`w-full rounded-xl border p-2.5 text-left ${
                        active ? 'border-primary bg-amber-50/40' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="line-clamp-1 text-sm font-semibold text-slate-900">{inquiry.subject}</p>
                        {unread ? (
                          <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-white">NEW</span>
                        ) : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">{inquiry.message}</p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {inquiry.status} • {inquiry.targetType}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            {activeInquiry ? (
              <>
                <header className="border-b border-slate-200 pb-3">
                  <h3 className="text-lg font-semibold text-slate-900">{activeInquiry.subject}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {activeInquiry.targetType}
                    {activeInquiry.targetId ? ` • ${activeInquiry.targetId}` : ''}
                    {' • '}Priority {activeInquiry.priority}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Created {new Date(activeInquiry.createdAt).toLocaleString()}
                  </p>
                </header>

                <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                  <p>{activeInquiry.message}</p>
                </div>

                <div className="mt-3 max-h-[320px] space-y-2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3">
                  {activeInquiry.replies.length === 0 ? (
                    <p className="text-sm text-slate-500">No replies yet.</p>
                  ) : (
                    activeInquiry.replies.map((reply, index) => {
                      const mine = normalizeIdentity(reply.senderId) === normalizeIdentity(primaryActorId);

                      return (
                        <article
                          key={`${reply.createdAt}-${index}`}
                          className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                            mine
                              ? 'ml-auto bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          <p>{reply.message}</p>
                          <p className={`mt-1 text-[11px] ${mine ? 'text-slate-300' : 'text-slate-500'}`}>
                            {reply.senderRole} • {new Date(reply.createdAt).toLocaleString()}
                          </p>
                        </article>
                      );
                    })
                  )}
                </div>

                {actorIsSeller ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {(['open', 'in_progress', 'resolved', 'closed'] as const).map((nextStatus) => (
                      <button
                        key={nextStatus}
                        type="button"
                        onClick={() => void updateStatus(nextStatus)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                          activeInquiry.status === nextStatus
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {nextStatus}
                      </button>
                    ))}
                  </div>
                ) : null}

                <div className="mt-4 flex gap-2">
                  <textarea
                    rows={3}
                    value={replyMessage}
                    onChange={(event) => setReplyMessage(event.target.value)}
                    placeholder="Write a reply"
                    className="min-h-[82px] flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => void sendReply()}
                    disabled={isSubmitting}
                    className="h-fit rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Reply
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
                Select an inquiry to view details.
              </div>
            )}
          </section>
        </div>
      </AccountPageShell>
    </RequireAuth>
  );
}
