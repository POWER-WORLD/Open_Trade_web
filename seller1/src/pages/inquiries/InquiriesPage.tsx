import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, MessageCircleReply, RefreshCcw } from 'lucide-react';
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
  senderRole: string;
  message: string;
  createdAt: string;
}

interface Inquiry {
  id: string;
  subject: string;
  customerId: string;
  isReadBySeller: boolean;
  status: string;
  priority: string;
  updatedAt: string;
  createdAt: string;
  message: string;
  replies?: Reply[];
}

const InquiriesPage: React.FC = () => {
  const { token } = useAuth();

  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeInquiryId, setActiveInquiryId] = useState('');
  const [replyMessage, setReplyMessage] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const activeInquiry = useMemo(
    () => inquiries.find((inquiry) => inquiry.id === activeInquiryId) || null,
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

      setActiveInquiryId((previousId) => {
        const stillExists = nextInquiries.some((inquiry) => inquiry.id === previousId);
        return stillExists ? previousId : nextInquiries[0].id;
      });
    } catch (error) {
      toast.error(error.message || 'Failed to load inquiries');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, token]);

  useEffect(() => {
    loadInquiries();
  }, [loadInquiries]);

  useEffect(() => {
    if (!token || !activeInquiry || activeInquiry.isReadBySeller) {
      return;
    }

    markInquiryAsRead({ token, inquiryId: activeInquiry.id })
      .then(() => {
        setInquiries((previous) =>
          previous.map((inquiry) =>
            inquiry.id === activeInquiry.id
              ? { ...inquiry, isReadBySeller: true }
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
        inquiryId: activeInquiry.id,
        status: nextStatus
      });

      const updatedInquiry = response?.inquiry;
      if (!updatedInquiry) return;

      setInquiries((previous) =>
        previous.map((inquiry) => (inquiry.id === updatedInquiry.id ? updatedInquiry : inquiry))
      );
      toast.success('Inquiry status updated');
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
        inquiryId: activeInquiry.id,
        payload: { message }
      });

      const updatedInquiry = response?.inquiry;
      if (!updatedInquiry) {
        throw new Error('Invalid inquiry reply response');
      }

      setInquiries((previous) => {
        const withoutCurrent = previous.filter((inquiry) => inquiry.id !== updatedInquiry.id);
        return [updatedInquiry, ...withoutCurrent];
      });
      setActiveInquiryId(updatedInquiry.id);
      setReplyMessage('');
      toast.success('Reply sent successfully');
    } catch (error) {
      toast.error((error as Error).message || 'Failed to send reply');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <PageHeader
        title="Customer Inquiries"
        subtitle="Track and resolve buyer questions quickly."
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
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-blue-500 focus:outline-none"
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
              <RefreshCcw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>
        }
      />
      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm h-[calc(100vh-14.5rem)] overflow-hidden flex flex-col">

      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[320px_1fr]">
        <aside className="border-r border-gray-200 overflow-y-auto">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-500 gap-2">
              <Loader2 size={16} className="animate-spin" />
              Loading inquiries...
            </div>
          ) : inquiries.length === 0 ? (
            <div className="p-6 text-sm text-gray-500">No inquiries available for this filter.</div>
          ) : (
            inquiries.map((inquiry) => {
              const isActive = inquiry.id === activeInquiryId;

              return (
                <button
                  key={inquiry.id}
                  type="button"
                  onClick={() => setActiveInquiryId(inquiry.id)}
                  className={`w-full text-left p-4 border-b border-gray-100 transition ${
                    isActive ? 'bg-blue-50' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900 truncate">{inquiry.subject}</p>
                    {!inquiry.isReadBySeller && (
                      <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1 truncate">Customer: {inquiry.customerId}</p>
                  <div className="flex items-center justify-between mt-2 text-[11px]">
                    <span className="text-gray-500 capitalize">{inquiry.priority}</span>
                    <span className="text-gray-400">{formatDateTime(inquiry.updatedAt)}</span>
                  </div>
                </button>
              );
            })
          )}
        </aside>

        <section className="min-h-0 flex flex-col">
          {!activeInquiry ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-500 px-6 text-center">
              Select an inquiry from the left panel to view details and reply.
            </div>
          ) : (
            <>
              <header className="px-5 py-4 border-b border-gray-200">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">{activeInquiry.subject}</h2>
                    <p className="text-xs text-gray-500 mt-1">Customer ID: {activeInquiry.customerId}</p>
                  </div>

                  <select
                    value={activeInquiry.status}
                    onChange={(event) => handleStatusChange(event.target.value)}
                    disabled={isUpdatingStatus}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm capitalize bg-white"
                  >
                    {INQUIRY_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </header>

              <div className="flex-1 overflow-y-auto p-5 bg-gray-50 space-y-3">
                <div className="rounded-xl border border-gray-200 bg-white p-4">
                  <p className="text-[11px] uppercase tracking-wide text-gray-400">Initial inquiry</p>
                  <p className="text-sm text-gray-800 mt-2 whitespace-pre-wrap break-words">{activeInquiry.message}</p>
                  <p className="text-[11px] text-gray-400 mt-2">{formatDateTime(activeInquiry.createdAt)}</p>
                </div>

                {(activeInquiry.replies || []).map((reply, index) => {
                  const isSellerReply = reply.senderRole === 'seller';

                  return (
                    <div
                      key={`${reply.createdAt}-${index}`}
                      className={`rounded-xl border p-4 ${
                        isSellerReply
                          ? 'border-blue-100 bg-blue-50 ml-4'
                          : 'border-gray-200 bg-white mr-4'
                      }`}
                    >
                      <p className="text-[11px] uppercase tracking-wide text-gray-500">
                        {isSellerReply ? 'Seller reply' : 'Customer reply'}
                      </p>
                      <p className="text-sm text-gray-800 mt-2 whitespace-pre-wrap break-words">{reply.message}</p>
                      <p className="text-[11px] text-gray-400 mt-2">{formatDateTime(reply.createdAt)}</p>
                    </div>
                  );
                })}
              </div>

              <footer className="p-4 border-t border-gray-200 bg-white space-y-2">
                <textarea
                  value={replyMessage}
                  onChange={(event) => setReplyMessage(event.target.value)}
                  rows={3}
                  placeholder="Write your reply to the customer"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={handleReply}
                  disabled={isSubmittingReply || !replyMessage.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 text-white px-4 py-2 text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmittingReply ? <Loader2 size={16} className="animate-spin" /> : <MessageCircleReply size={16} />}
                  Send reply
                </button>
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

