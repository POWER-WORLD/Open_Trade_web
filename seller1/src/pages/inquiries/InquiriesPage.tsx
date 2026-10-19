import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  HelpCircle,
  Loader2,
  MessageCircleReply,
  MessageSquare,
  MessagesSquare,
  RefreshCcw,
  Zap
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/common/PageHeader';
import {
  getInquiries,
  markInquiryAsRead,
  replyToInquiry,
  updateInquiryStatus
} from '@/services/communicationService';

const INQUIRY_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'];

const SELLER_INQUIRY_PRESETS = [
  'Thank you for reaching out. We are looking into this right away.',
  'Your request has been processed and an update has been issued.',
  'We have dispatched the replacement item to your address.',
  'This inquiry has been marked as resolved. Feel free to message if you need anything else.',
];

const formatDateTime = (value: string | number | Date) => {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString([], {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
};

interface Reply {
  message_sender_id: string;
  sender_role: string;
  message_content: string;
  message_created_at: string;
}

interface Inquiry {
  inquiry_id: string;
  subject: string;
  buyer_id: string;
  seller_id: string;
  shop_id?: string;
  is_read_by_seller: boolean;
  status: string;
  priority: string;
  target_type?: string;
  target_id?: string;
  updated_at: string;
  created_at: string;
  message_content: string;
  replies?: Reply[];
}

const InquiriesPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = useAuth();

  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeInquiryId, setActiveInquiryId] = useState('');
  const [replyMessage, setReplyMessage] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const activeInquiry = useMemo(
    () => inquiries.find((inquiry) => inquiry.inquiry_id === activeInquiryId) || null,
    [inquiries, activeInquiryId]
  );

  const loadInquiries = useCallback(async () => {
    if (!token) return;

    setIsLoading(true);
    try {
      const response = await getInquiries({
        token,
        searchParams: {
          scope: 'seller',
          page: 1,
          limit: 50,
          ...(statusFilter === 'all' ? {} : { status: statusFilter })
        }
      });

      const nextInquiries = Array.isArray(response?.inquiries) ? response.inquiries : [];
      setInquiries(nextInquiries);

      if (nextInquiries.length === 0) {
        setActiveInquiryId('');
        return;
      }

      const searchParams = new URLSearchParams(location.search);
      const targetId = String(searchParams.get('inquiry_id') || searchParams.get('id') || '').trim();
      if (targetId && nextInquiries.some((inq: Inquiry) => inq.inquiry_id === targetId)) {
        setActiveInquiryId(targetId);
      } else {
        setActiveInquiryId((previousId) => {
          const stillExists = nextInquiries.some((inquiry: Inquiry) => inquiry.inquiry_id === previousId);
          return stillExists ? previousId : nextInquiries[0].inquiry_id;
        });
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to load inquiries');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, token, location.search]);

  useEffect(() => {
    loadInquiries();
  }, [loadInquiries]);

  useEffect(() => {
    if (!token || !activeInquiry || activeInquiry.is_read_by_seller) {
      return;
    }

    markInquiryAsRead({ token, inquiry_id: activeInquiry.inquiry_id })
      .then(() => {
        setInquiries((previous) =>
          previous.map((inquiry) =>
            inquiry.inquiry_id === activeInquiry.inquiry_id
              ? { ...inquiry, is_read_by_seller: true }
              : inquiry
          )
        );
      })
      .catch(() => {
        // intentionally silent
      });
  }, [activeInquiry, token]);

  const handleStatusChange = async (nextStatus: string) => {
    if (!token || !activeInquiry || !nextStatus || activeInquiry.status === nextStatus) {
      return;
    }

    setIsUpdatingStatus(true);
    try {
      const response = await updateInquiryStatus({
        token,
        inquiry_id: activeInquiry.inquiry_id,
        status: nextStatus
      });

      const updatedInquiry = response?.inquiry;
      if (!updatedInquiry) return;

      setInquiries((previous) =>
        previous.map((inquiry) => (inquiry.inquiry_id === updatedInquiry.inquiry_id ? updatedInquiry : inquiry))
      );
      toast.success(`Inquiry status set to ${nextStatus.replace('_', ' ')}`);
    } catch (error) {
      toast.error((error as Error).message || 'Failed to update inquiry status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleReply = async () => {
    if (!token || !activeInquiry) return;

    const message = replyMessage.trim();
    if (!message) return;

    setIsSubmittingReply(true);
    try {
      const response = await replyToInquiry({
        token,
        inquiry_id: activeInquiry.inquiry_id,
        payload: { message_content: message }
      });

      const updatedInquiry = response?.inquiry;
      if (!updatedInquiry) {
        throw new Error('Invalid inquiry reply response');
      }

      setInquiries((previous) => {
        const withoutCurrent = previous.filter((inquiry) => inquiry.inquiry_id !== updatedInquiry.inquiry_id);
        return [updatedInquiry, ...withoutCurrent];
      });
      setActiveInquiryId(updatedInquiry.inquiry_id);
      setReplyMessage('');
      toast.success('Reply sent successfully');
    } catch (error) {
      toast.error((error as Error).message || 'Failed to send reply');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleChatLiveWithCustomer = () => {
    if (!activeInquiry) return;
    navigate(
      `/seller/messages?receiver_id=${activeInquiry.buyer_id}&inquiry_id=${activeInquiry.inquiry_id}&subject=${encodeURIComponent(activeInquiry.subject)}`
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'in_progress':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'closed':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 pb-8">
      <PageHeader
        title="Customer Inquiries & Tickets"
        subtitle="Manage, resolve, and escalate customer support questions and product inquiries."
        variant="gradient"
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: 'Inquiries' }
        ]}
        actions={
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All statuses</option>
              {INQUIRY_STATUS_OPTIONS.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption.replace('_', ' ')}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={loadInquiries}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition"
              title="Refresh"
            >
              <RefreshCcw size={15} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>
        }
      />

      {/* Tri-Pillar Communication Switcher */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
        <Link
          to="/seller/messages"
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
        >
          <MessageSquare size={14} className="text-blue-600" />
          <span>Live Messages</span>
        </Link>

        <Link
          to="/seller/notifications"
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
        >
          <Bell size={14} className="text-amber-500" />
          <span>Notifications</span>
        </Link>

        <Link
          to="/seller/inquiries"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition"
        >
          <HelpCircle size={14} />
          <span>Customer Inquiries</span>
        </Link>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm h-[calc(100vh-16rem)] min-h-[34rem] overflow-hidden flex flex-col">
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[340px_1fr]">
          <aside className="border-r border-slate-100 overflow-y-auto bg-slate-50/50 p-2 space-y-1.5">
            {isLoading ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500 gap-2">
                <Loader2 size={16} className="animate-spin text-blue-600" />
                Loading inquiries...
              </div>
            ) : inquiries.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                <HelpCircle size={28} className="mx-auto text-slate-300 mb-2" />
                <p className="font-semibold">No inquiries found</p>
                <p className="text-slate-400 mt-1">There are no inquiries matching this filter.</p>
              </div>
            ) : (
              inquiries.map((inquiry) => {
                const isActive = inquiry.inquiry_id === activeInquiryId;

                return (
                  <button
                    key={inquiry.inquiry_id}
                    type="button"
                    onClick={() => setActiveInquiryId(inquiry.inquiry_id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition ${
                      isActive
                        ? 'border-blue-300 bg-blue-50/70 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 truncate">{inquiry.subject}</p>
                      {!inquiry.is_read_by_seller && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600 ring-2 ring-blue-100" />
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500 mt-1 truncate">Customer: {inquiry.buyer_id}</p>

                    <div className="flex items-center justify-between mt-2 text-[10px]">
                      <span className={`px-2 py-0.5 rounded-md font-bold uppercase ${getStatusColor(inquiry.status)}`}>
                        {inquiry.status.replace('_', ' ')}
                      </span>
                      <span className="text-slate-400">{formatDateTime(inquiry.updated_at || inquiry.created_at)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          <section className="min-h-0 flex flex-col bg-white">
            {!activeInquiry ? (
              <div className="h-full flex flex-col items-center justify-center text-sm text-slate-500 px-6 text-center">
                <HelpCircle size={36} className="text-slate-200 mb-2" />
                <p className="font-semibold text-slate-700">Select an inquiry to review</p>
                <p className="text-xs text-slate-400 mt-1">Choose a ticket from the left panel to read and reply.</p>
              </div>
            ) : (
              <>
                <header className="px-5 py-3.5 border-b border-slate-100 bg-white">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${getStatusColor(activeInquiry.status)}`}>
                          {activeInquiry.status.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase">
                          Priority: {activeInquiry.priority}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Ticket #{activeInquiry.inquiry_id.slice(-8)}
                        </span>
                      </div>
                      <h2 className="text-base font-bold text-slate-900 mt-1 leading-snug">{activeInquiry.subject}</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Customer: <span className="font-medium text-slate-700">{activeInquiry.buyer_id}</span>
                        {activeInquiry.target_type && activeInquiry.target_type !== 'generic' && (
                          <span> • Target: {activeInquiry.target_type} {activeInquiry.target_id ? `(${activeInquiry.target_id})` : ''}</span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleChatLiveWithCustomer}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-3.5 py-1.5 text-xs font-bold shadow-xs hover:bg-blue-700 transition"
                      >
                        <MessagesSquare size={13} />
                        <span>Chat Live</span>
                      </button>

                      {/* Status Dropdown */}
                      <select
                        value={activeInquiry.status}
                        onChange={(event) => handleStatusChange(event.target.value)}
                        disabled={isUpdatingStatus}
                        className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold capitalize bg-white text-slate-800 outline-none shadow-xs"
                      >
                        {INQUIRY_STATUS_OPTIONS.map((statusOption) => (
                          <option key={statusOption} value={statusOption}>
                            {statusOption.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </header>

                <div className="flex-1 overflow-y-auto p-5 bg-slate-50/50 space-y-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Initial Customer Question</p>
                    <p className="text-xs sm:text-sm text-slate-800 mt-1.5 whitespace-pre-wrap leading-relaxed">{activeInquiry.message_content}</p>
                    <p className="text-[11px] text-slate-400 mt-2">{formatDateTime(activeInquiry.created_at)}</p>
                  </div>

                  {(activeInquiry.replies || []).map((reply, index) => {
                    const isSellerReply = reply.sender_role === 'seller';

                    return (
                      <div
                        key={`${reply.message_created_at}-${index}`}
                        className={`rounded-2xl border p-4 shadow-xs ${
                          isSellerReply
                            ? 'border-blue-200 bg-blue-50/70 ml-6'
                            : 'border-slate-200 bg-white mr-6'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className={`text-[10px] uppercase font-bold ${isSellerReply ? 'text-blue-700' : 'text-slate-600'}`}>
                            {isSellerReply ? 'Your Response (Seller)' : 'Customer Reply'}
                          </span>
                          <span className="text-[10px] text-slate-400">{formatDateTime(reply.message_created_at)}</span>
                        </div>
                        <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">{reply.message_content}</p>
                      </div>
                    );
                  })}
                </div>

                <footer className="p-4 border-t border-slate-100 bg-white space-y-2.5">
                  {/* Smart Response Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 mr-1">
                      <Zap size={12} className="text-amber-500" />
                      Presets:
                    </span>
                    {SELLER_INQUIRY_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setReplyMessage((prev) => (prev.trim() ? `${prev}\n${preset}` : preset))}
                        className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-end gap-2">
                    <textarea
                      value={replyMessage}
                      onChange={(event) => setReplyMessage(event.target.value)}
                      rows={2}
                      placeholder="Write your reply to this inquiry..."
                      className="flex-1 rounded-2xl border border-slate-300 px-3.5 py-2 text-xs resize-none outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleReply}
                      disabled={isSubmittingReply || !replyMessage.trim()}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-blue-600 text-white px-4 text-xs font-bold shadow-xs hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSubmittingReply ? <Loader2 size={14} className="animate-spin" /> : <MessageCircleReply size={14} />}
                      Reply
                    </button>
                  </div>
                </footer>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default InquiriesPage;
