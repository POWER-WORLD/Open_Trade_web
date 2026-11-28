"use client";

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useRef, useState, Suspense } from 'react';

import { AccountPageShell } from '@/components/account/AccountPageShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { ResponseAlert } from '@/components/ui/ResponseAlert';
import { useAuthContext } from '@/contexts/AuthContext';
import { communicationService } from '@/services/communicationService';
import { AppIcon } from "@/components/ui/AppIcon";
import { Pagination } from "@/components/shared/Pagination";

type InquiryItem = {
  inquiry_id: string;
  buyer_id: string;
  seller_id: string;
  shop_id: string | null;
  target_type: string;
  target_id: string | null;
  subject: string;
  message_content: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  is_read_by_seller: boolean;
  is_read_by_buyer: boolean;
  replies: Array<{
    sender_id: string;
    sender_role: string;
    message_content: string;
    created_at: string;
  }>;
  created_at: string;
  updated_at: string;
};

const INQUIRY_TEMPLATES = [
  { label: '📦 Order Status', subject: 'Order status and delivery update inquiry', desc: 'I would like to inquire about the tracking and estimated delivery time for my recent order.' },
  { label: '🔄 Return / Refund', subject: 'Product return / replacement request', desc: 'I received my item and would like to request an exchange or return due to an issue.' },
  { label: '❓ Product Question', subject: 'Question regarding product specifications and warranty', desc: 'Could you please provide more technical details regarding the compatibility and warranty coverage of this product?' },
  { label: '🧾 Invoice / Billing', subject: 'Request for official tax invoice and receipt', desc: 'Please send over the updated tax invoice and payment breakdown for this order.' },
];

const LIFECYCLE_STEPS: Array<{ key: InquiryItem['status']; label: string }> = [
  { key: 'open', label: 'Ticket Opened' },
  { key: 'in_progress', label: 'Under Review' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'closed', label: 'Closed' },
];

function formatIdentity(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toUpperCase();
}

function toInquiry(raw: Record<string, unknown>): InquiryItem {
  return {
    inquiry_id: String(raw?.inquiry_id || ''),
    buyer_id: formatIdentity(raw?.buyer_id),
    seller_id: formatIdentity(raw?.seller_id),
    shop_id: raw?.shop_id ? String(raw.shop_id) : null,
    target_type: String(raw?.target_type || 'generic'),
    target_id: raw?.target_id ? String(raw.target_id) : null,
    subject: String(raw?.subject || ''),
    message_content: String(raw?.message_content || ''),
    status: ((raw?.status as InquiryItem['status']) || 'open') as InquiryItem['status'],
    priority: ((raw?.priority as InquiryItem['priority']) || 'medium') as InquiryItem['priority'],
    is_read_by_seller: Boolean(raw?.is_read_by_seller),
    is_read_by_buyer: Boolean(raw?.is_read_by_buyer),
    replies: Array.isArray(raw?.replies)
      ? raw.replies.map((reply: unknown) => {
          const nextReply = reply as Record<string, unknown>;

          return {
            sender_id: formatIdentity(nextReply?.sender_id),
            sender_role: String(nextReply?.sender_role || ''),
            message_content: String(nextReply?.message_content || ''),
            created_at: String(nextReply?.created_at || new Date().toISOString()),
          };
        })
      : [],
    created_at: String(raw?.created_at || new Date().toISOString()),
    updated_at: String(raw?.updated_at || new Date().toISOString()),
  };
}

interface InquiryListItemProps {
  inquiry: InquiryItem;
  isActive: boolean;
  isUnread: boolean;
  onSelect: (inquiryId: string) => void;
}

const InquiryListItem = React.memo(function InquiryListItem({
  inquiry,
  isActive,
  isUnread,
  onSelect,
}: InquiryListItemProps) {
  const handleClick = useCallback(() => {
    onSelect(inquiry.inquiry_id);
  }, [inquiry.inquiry_id, onSelect]);

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`w-full rounded-2xl border p-3 text-left transition ${
        isActive
          ? 'border-primary bg-amber-50/50 shadow-xs'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="line-clamp-1 text-xs font-bold text-slate-900">{inquiry.subject}</p>
        {isUnread ? (
          <span className="shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-extrabold text-white">
            NEW
          </span>
        ) : null}
      </div>
      <p className="mt-1 line-clamp-1 text-[11px] text-slate-600">{inquiry.message_content}</p>
      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
        <span
          className={`rounded-md px-1.5 py-0.5 font-bold uppercase ${
            inquiry.status === 'resolved'
              ? 'bg-emerald-100 text-emerald-800'
              : inquiry.status === 'in_progress'
              ? 'bg-amber-100 text-amber-800'
              : inquiry.status === 'closed'
              ? 'bg-slate-100 text-slate-700'
              : 'bg-amber-100 text-amber-800 border border-amber-200'
          }`}
        >
          {inquiry.status.replace('_', ' ')}
        </span>
        <span>{inquiry.replies.length} replies</span>
      </div>
    </button>
  );
});

function InquiriesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useMemo(() => searchParams ?? new URLSearchParams(), [searchParams]);
  const { actorIds, currentUser } = useAuthContext();

  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [active_inquiry_id, set_active_inquiry_id] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'in_progress' | 'resolved' | 'closed'>('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  const target_inquiry_id = useMemo(
    () => String(params.get('inquiry_id') || '').trim(),
    [params],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const [seller_id, set_seller_id] = useState(String(params.get('seller_id') || '').trim());
  const [target_type, set_target_type] = useState(
    (params.get('target_type') as 'product' | 'service' | 'shop' | 'provider' | 'generic') || 'generic',
  );
  const [target_id, set_target_id] = useState(String(params.get('target_id') || '').trim());
  const [subject, setSubject] = useState(String(params.get('subject') || '').trim());
  const [message_content, set_message_content] = useState(
    String(params.get('message_content') || '').trim(),
  );
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [inquiryPage, setInquiryPage] = useState(1);

  const primaryActorId = actorIds[0] || '';
  const totalInquiryPages = Math.max(1, Math.ceil(inquiries.length / 20));
  const safeInquiryPage = Math.min(inquiryPage, totalInquiryPages);

  const activeInquiry = useMemo(
    () => inquiries.find((inquiry) => inquiry.inquiry_id === active_inquiry_id) || null,
    [inquiries, active_inquiry_id],
  );

  // Network Request Cancellation & Clean Unmount Abort
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let isMounted = true;
    setIsLoading(true);
    setError('');

    async function fetchInquiries() {
      try {
        const response = await communicationService.getInquiries(
          {
            scope: 'all',
            page: 1,
            limit: 100,
            status: statusFilter === 'all' ? undefined : statusFilter,
            search: debouncedSearch || undefined,
          },
          { signal: controller.signal },
        );

        if (!controller.signal.aborted && isMounted) {
          const payload = response?.data;
          const rows = Array.isArray(payload?.items)
            ? payload.items.map((item: unknown) => toInquiry(item as Record<string, unknown>))
            : [];

          setInquiries(rows);

          if (rows.length > 0) {
            if (target_inquiry_id && rows.some((r: InquiryItem) => r.inquiry_id === target_inquiry_id)) {
              set_active_inquiry_id(target_inquiry_id);
            } else {
              set_active_inquiry_id((previous) => previous || rows[0].inquiry_id);
            }
          }
        }
      } catch (requestError: unknown) {
        if (!controller.signal.aborted && isMounted) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load inquiries.');
        }
      } finally {
        if (!controller.signal.aborted && isMounted) {
          setIsLoading(false);
        }
      }
    }

    void fetchInquiries();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [statusFilter, debouncedSearch, target_inquiry_id, refreshTrigger]);

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!activeInquiry) {
      return;
    }

    void communicationService.markInquiryRead(activeInquiry.inquiry_id);
  }, [activeInquiry]);

  const createInquiry = useCallback(async () => {
    if (!primaryActorId) {
      return;
    }

    if (!seller_id.trim()) {
      setError('Seller ID is required to create an inquiry.');
      return;
    }

    if (!subject.trim() || !message_content.trim()) {
      setError('Subject and message are required.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      await communicationService.createInquiry({
        buyer_id: primaryActorId,
        seller_id: formatIdentity(seller_id),
        target_type,
        target_id: target_id || undefined,
        subject: subject.trim(),
        message_content: message_content.trim(),
        priority,
        buyer_profile: {
          display_name: String(currentUser?.full_name || currentUser?.name || primaryActorId),
        },
      });

      setSuccess('Inquiry ticket created successfully.');
      setSubject('');
      set_message_content('');
      set_target_id('');
      triggerRefresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to create inquiry.');
    } finally {
      setIsSubmitting(false);
    }
  }, [currentUser, message_content, primaryActorId, priority, seller_id, subject, target_id, target_type, triggerRefresh]);

  const sendReply = useCallback(async () => {
    if (!activeInquiry || !replyMessage.trim()) {
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      await communicationService.replyToInquiry(activeInquiry.inquiry_id, {
        sender_id: primaryActorId,
        message_content: replyMessage.trim(),
      });

      setReplyMessage('');
      setSuccess('Reply sent successfully.');
      triggerRefresh();
      set_active_inquiry_id(activeInquiry.inquiry_id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to send reply.');
    } finally {
      setIsSubmitting(false);
    }
  }, [activeInquiry, primaryActorId, replyMessage, triggerRefresh]);

  const updateStatus = useCallback(async (nextStatus: InquiryItem['status']) => {
    if (!activeInquiry) {
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      await communicationService.updateInquiryStatus(activeInquiry.inquiry_id, {
        status: nextStatus,
      });

      setSuccess(`Inquiry status updated to ${nextStatus}.`);
      triggerRefresh();
      set_active_inquiry_id(activeInquiry.inquiry_id);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to update status.');
    } finally {
      setIsSubmitting(false);
    }
  }, [activeInquiry, triggerRefresh]);

  const handleChatLiveWithSeller = () => {
    if (!activeInquiry) return;
    const queryParams = new URLSearchParams({
      direct_receiver_id: activeInquiry.seller_id,
      entity_type: 'inquiry',
      inquiry_id: activeInquiry.inquiry_id,
      title: activeInquiry.subject,
      subtitle: `Ticket #${activeInquiry.inquiry_id.slice(-6)} • ${activeInquiry.status.toUpperCase()}`,
    });
    router.push(`/messages?${queryParams.toString()}`);
  };

  const actorIsSeller = activeInquiry
    ? actorIds.some((actorId) => formatIdentity(actorId) === activeInquiry.seller_id)
    : false;

  const getStatusStepIndex = (status: InquiryItem['status']) => {
    switch (status) {
      case 'open':
        return 0;
      case 'in_progress':
        return 1;
      case 'resolved':
        return 2;
      case 'closed':
        return 3;
      default:
        return 0;
    }
  };

  return (
    <RequireAuth>
      <AccountPageShell
        title="Customer Inquiries & Support"
        subtitle="Manage product, order, service, and seller questions with structured ticket tracking and live chat escalation."
      >
        <ResponseAlert message={error} variant="error" />
        <ResponseAlert message={success} variant="success" />

        {/* Smart Communication Tri-Pillar Switcher */}
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
          <Link
            href="/messages"
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            <AppIcon name="comments" className="text-blue-600 text-sm" />
            <span>Live Chat</span>
          </Link>

          <Link
            href="/notifications"
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            <AppIcon name="bell" className="text-amber-500 text-sm" />
            <span>Notifications</span>
          </Link>

          <Link
            href="/inquiries"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs transition"
          >
            <AppIcon name="circle-question" className="text-sm" />
            <span>Customer Queries</span>
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-[380px,1fr]">
          <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Create New Query</h2>
            <p className="text-xs text-slate-500 mb-3">Submit a structured support inquiry to any seller.</p>

            {/* Inquiry Starter Templates */}
            <div className="mb-3 space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-400">Quick Topic Templates:</span>
              <div className="flex flex-wrap gap-1">
                {INQUIRY_TEMPLATES.map((tmpl) => (
                  <button
                    key={tmpl.label}
                    type="button"
                    onClick={() => {
                      setSubject(tmpl.subject);
                      set_message_content(tmpl.desc);
                    }}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-primary/40 hover:bg-amber-50 hover:text-primary transition"
                  >
                    {tmpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <input
                value={seller_id}
                onChange={(event) => set_seller_id(event.target.value)}
                placeholder="Seller or shop ID (e.g. SELLER-123)"
                disabled={isLoading || isSubmitting}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400"
              />

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={target_type}
                  onChange={(event) =>
                    set_target_type(
                      event.target.value as 'product' | 'service' | 'shop' | 'provider' | 'generic',
                    )
                  }
                  disabled={isLoading || isSubmitting}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="generic">General Query</option>
                  <option value="product">Product Inquiry</option>
                  <option value="service">Service Inquiry</option>
                  <option value="shop">Shop Inquiry</option>
                </select>
                <input
                  value={target_id}
                  onChange={(event) => set_target_id(event.target.value)}
                  placeholder="Target Item ID"
                  disabled={isLoading || isSubmitting}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400"
                />
              </div>

              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Subject of your query"
                maxLength={220}
                disabled={isLoading || isSubmitting}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400"
              />

              <textarea
                rows={3}
                value={message_content}
                onChange={(event) => set_message_content(event.target.value)}
                placeholder="Provide detailed description of your question or issue..."
                maxLength={4000}
                disabled={isLoading || isSubmitting}
                className="w-full resize-none rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400"
              />

              <div className="flex items-center gap-2">
                <select
                  value={priority}
                  onChange={(event) =>
                    setPriority(event.target.value as 'low' | 'medium' | 'high' | 'urgent')
                  }
                  disabled={isLoading || isSubmitting}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="low">Priority: Low</option>
                  <option value="medium">Priority: Medium</option>
                  <option value="high">Priority: High</option>
                  <option value="urgent">Priority: Urgent</option>
                </select>

                <button
                  type="button"
                  onClick={() => void createInquiry()}
                  disabled={isLoading || isSubmitting}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-60 hover:bg-slate-800 transition"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Ticket'}
                </button>
              </div>
            </div>

            <hr className="my-4 border-slate-100" />

            <div className="mb-3 flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(
                    event.target.value as 'all' | 'open' | 'in_progress' | 'resolved' | 'closed',
                  );
                  setInquiryPage(1);
                }}
                disabled={isLoading}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-primary"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>

              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setInquiryPage(1);
                }}
                placeholder="Filter queries..."
                disabled={isLoading}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-primary"
              />
            </div>

            {isLoading ? (
              <div className="h-48 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
            ) : inquiries.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                No inquiries found matching this filter.
              </p>
            ) : (
              <>
                <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
                  {inquiries
                    .slice((safeInquiryPage - 1) * 20, safeInquiryPage * 20)
                    .map((inquiry) => {
                      const active = inquiry.inquiry_id === active_inquiry_id;
                      const unread = actorIds.includes(inquiry.seller_id)
                        ? !inquiry.is_read_by_seller
                        : !inquiry.is_read_by_buyer;

                      return (
                        <InquiryListItem
                          key={inquiry.inquiry_id}
                          inquiry={inquiry}
                          isActive={active}
                          isUnread={unread}
                          onSelect={set_active_inquiry_id}
                        />
                      );
                    })}
                </div>
                <Pagination
                  currentPage={safeInquiryPage}
                  totalPages={totalInquiryPages}
                  onPageChange={setInquiryPage}
                  className="mt-3"
                />
              </>
            )}
          </aside>

          {/* Active Inquiry Details Pane */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            {activeInquiry ? (
              <>
                <header className="border-b border-slate-200 pb-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                            activeInquiry.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : activeInquiry.status === 'in_progress'
                              ? 'bg-amber-100 text-amber-800'
                              : activeInquiry.status === 'closed'
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {activeInquiry.status.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] font-medium uppercase text-slate-400">
                          Priority: {activeInquiry.priority}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Ticket #{activeInquiry.inquiry_id.slice(-8)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base sm:text-lg font-bold text-slate-900 leading-snug">
                        {activeInquiry.subject}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Target: {activeInquiry.target_type} {activeInquiry.target_id ? `(${activeInquiry.target_id})` : ''} • Seller: {activeInquiry.seller_id}
                      </p>
                    </div>

                    {/* Quick Smart Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleChatLiveWithSeller}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 shadow-xs hover:brightness-105 active:scale-98 transition"
                      >
                        <AppIcon name="comments" className="text-xs" />
                        <span>Chat Live with Seller</span>
                      </button>

                      {activeInquiry.status !== 'resolved' && activeInquiry.status !== 'closed' ? (
                        <button
                          type="button"
                          onClick={() => void updateStatus('resolved')}
                          disabled={isSubmitting}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
                        >
                          <AppIcon name="check" className="text-xs" />
                          <span>Mark Resolved</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* Lifecycle Milestone Progress Bar */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="grid grid-cols-4 gap-2 text-center">
                      {LIFECYCLE_STEPS.map((step, idx) => {
                        const currentIdx = getStatusStepIndex(activeInquiry.status);
                        const isDone = idx <= currentIdx;
                        const isCurrent = idx === currentIdx;

                        return (
                          <div key={step.key} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full transition-all ${
                                isDone
                                  ? isCurrent
                                    ? 'bg-primary'
                                    : 'bg-emerald-500'
                                  : 'bg-slate-200'
                              }`}
                            />
                            <p
                              className={`text-[10px] font-semibold uppercase ${
                                isCurrent
                                  ? 'text-primary font-bold'
                                  : isDone
                                  ? 'text-slate-800'
                                  : 'text-slate-400'
                              }`}
                            >
                              {step.label}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </header>

                <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs sm:text-sm text-slate-800 leading-relaxed">
                  <p className="font-semibold text-[11px] text-slate-400 uppercase tracking-wider mb-1">
                    Initial Inquiry:
                  </p>
                  <p>{activeInquiry.message_content}</p>
                </div>

                {/* Replies Thread */}
                <div className="mt-4 max-h-[300px] space-y-2.5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
                  {activeInquiry.replies.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">
                      No replies on this ticket yet. The seller will be notified.
                    </div>
                  ) : (
                    activeInquiry.replies.map((reply, index) => {
                      const mine = formatIdentity(reply.sender_id) === formatIdentity(primaryActorId);

                      return (
                        <article
                          key={`${reply.created_at}-${index}`}
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs shadow-xs ${
                            mine
                              ? 'ml-auto rounded-br-md bg-slate-900 text-white'
                              : 'rounded-bl-md bg-amber-50/80 border border-amber-200 text-slate-900'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-bold capitalize opacity-80 text-[10px]">
                              {reply.sender_role === 'seller' ? 'Seller Support' : 'Customer'}
                            </span>
                            <span className="text-[10px] opacity-60">
                              {new Date(reply.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed">{reply.message_content}</p>
                        </article>
                      );
                    })
                  )}
                </div>

                {actorIsSeller ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">Update Status:</span>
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
                    rows={2}
                    value={replyMessage}
                    onChange={(event) => setReplyMessage(event.target.value)}
                    placeholder="Write a follow-up reply..."
                    className="min-h-[50px] flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => void sendReply()}
                    disabled={isSubmitting || !replyMessage.trim()}
                    className="h-fit rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-60 hover:bg-primary/90 transition shadow-xs"
                  >
                    Reply
                  </button>
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center">
                <AppIcon name="clipboard-question" className="text-3xl text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-slate-700">Select an inquiry to view details</p>
                <p className="text-xs text-slate-500 mt-1">Choose a ticket from the left list or create a new query.</p>
              </div>
            )}
          </section>
        </div>
      </AccountPageShell>
    </RequireAuth>
  );
}

export default function InquiriesPage() {
  return (
    <Suspense
      fallback={
        <AccountPageShell
          title="Customer Inquiries & Support"
          subtitle="Manage direct queries, product tickets, and communication with verified sellers."
        >
          <div className="h-80 sm:h-96 w-full rounded-2xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
        </AccountPageShell>
      }
    >
      <InquiriesPageContent />
    </Suspense>
  );
}

