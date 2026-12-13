'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import BaseModal from '@/components/common/BaseModal';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import {
  NormalizedWorkforceMember,
  WorkforceRole,
  createDeliveryAssignment,
  createServiceAssignment,
  fetchWorkforceMembers,
} from '@/services/workforceService';
import { orderService } from '@/services/orderService';
import { bookingService } from '@/services/bookingService';
import { formatCurrency } from '@/utils/formatters';
import { WORKFORCE_ROLE_CONFIG } from '@/components/workforce/workforceConfig';

interface WorkforceAssignModalProps {
  role: WorkforceRole;
  isOpen: boolean;
  onClose: () => void;
  token: string;
  defaultReferenceId?: string;
  defaultWorkerId?: string;
  onSuccess: () => void;
}

/**
 * Shared role-parameterized assignment modal for dispatching verified Delivery Agents
 * to product orders and verified Service Executors to service bookings.
 */
export const WorkforceAssignModal: React.FC<WorkforceAssignModalProps> = ({
  role,
  isOpen,
  onClose,
  token,
  defaultReferenceId = '',
  defaultWorkerId = '',
  onSuccess,
}) => {
  const cfg = WORKFORCE_ROLE_CONFIG[role];
  const isDelivery = role === 'delivery-agent';
  const formId = `workforce-assign-form-${role}`;

  const [workers, setWorkers] = useState<NormalizedWorkforceMember[]>([]);
  const [targets, setTargets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [referenceId, setReferenceId] = useState(defaultReferenceId);
  const [workerId, setWorkerId] = useState(defaultWorkerId);
  const [priority, setPriority] = useState('standard');
  const [zone, setZone] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !token) return;
    setReferenceId(defaultReferenceId);
    if (defaultWorkerId) {
      setWorkerId(defaultWorkerId);
    }
    setErrorMsg(null);
    let active = true;

    const loadOptions = async () => {
      setLoading(true);
      try {
        const [membersRes, targetsRes] = await Promise.all([
          fetchWorkforceMembers(role, { token, limit: 100, status: 'active', skipCache: true }),
          defaultReferenceId
            ? Promise.resolve(null)
            : isDelivery
              ? orderService.getOrders({ token, limit: 50 })
              : bookingService.getBookings({ token, limit: 50 }),
        ]);

        if (!active) return;

        // Only allow verified active workers for assignment
        const activeWorkers = membersRes.members.filter(
          (m) => m.status === 'active'
        );
        setWorkers(activeWorkers);

        if (activeWorkers.length > 0 && !defaultWorkerId) {
          setWorkerId((prev) =>
            activeWorkers.some((w) => w.workerId === prev)
              ? prev
              : activeWorkers[0].workerId
          );
        }

        if (targetsRes) {
          const rawTargets = isDelivery
            ? targetsRes?.data?.orders || targetsRes?.orders || []
            : targetsRes?.data?.bookings || targetsRes?.bookings || [];
          setTargets(Array.isArray(rawTargets) ? rawTargets : []);
        }
      } catch (err: unknown) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to load assignment options');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadOptions();
    return () => {
      active = false;
    };
  }, [isOpen, token, role, isDelivery, defaultReferenceId, defaultWorkerId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referenceId.trim() || !workerId.trim()) {
      setErrorMsg(`Please select both ${isDelivery ? 'an order' : 'a service booking'} and an active ${cfg.singularTitle.toLowerCase()}.`);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (isDelivery) {
        await createDeliveryAssignment(
          {
            order_id: referenceId.trim(),
            deliver_agent_id: workerId.trim(),
            priority,
            ...(zone.trim() ? { delivery_zone: zone.trim() } : {}),
            ...(notes.trim() ? { workload_notes: notes.trim() } : {}),
          },
          token
        );
      } else {
        await createServiceAssignment(
          {
            booking_id: referenceId.trim(),
            executor_id: workerId.trim(),
            priority,
            ...(notes.trim() ? { service_notes: notes.trim() } : {}),
          },
          token
        );
      }

      toast.success(`${cfg.singularTitle} assigned successfully`);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : `Failed to assign ${cfg.singularTitle.toLowerCase()}`;
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={() => !submitting && onClose()}
      closeDisabled={submitting}
      title={`Assign ${cfg.singularTitle}`}
      description={
        isDelivery
          ? 'Dispatch a verified delivery agent to fulfill a shop order'
          : 'Allocate a verified technician to execute a customer service booking'
      }
      icon={cfg.icon}
      iconColorClass={cfg.theme.iconBox}
      maxWidthClass="max-w-lg"
      actions={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting} className="rounded-xl">
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={submitting || loading || workers.length === 0}
            className="rounded-xl bg-slate-900 text-white hover:bg-slate-800"
          >
            {submitting ? 'Assigning...' : 'Confirm Assignment'}
          </Button>
        </>
      }
    >
      {loading ? (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      ) : (
        <form id={formId} onSubmit={handleSubmit} className="space-y-4 text-xs">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor={`${formId}-target`} className="mb-1 block font-semibold text-foreground">
              {isDelivery ? 'Order *' : 'Service Booking *'}
            </label>
            {defaultReferenceId ? (
              <input
                id={`${formId}-target`}
                type="text"
                readOnly
                value={referenceId}
                className="w-full rounded-xl border border-input bg-muted px-3 py-2 font-mono text-foreground"
              />
            ) : (
              <select
                id={`${formId}-target`}
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                required
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-foreground"
              >
                <option value="">
                  {isDelivery ? 'Select a shop order...' : 'Select a booking...'}
                </option>
                {targets.map((target) => {
                  if (isDelivery) {
                    const id = String(target.order_id || '');
                    const num = target.order_number || id.slice(0, 8);
                    const buyer = target.buyer_full_name || target.buyer_name || 'Buyer';
                    const amount = formatCurrency(
                      Number(target.order_total_amount ?? target.total_amount ?? 0),
                      target.order_currency || 'INR'
                    );
                    const method = String(target.order_payment_method || target.payment_method || 'cod').toUpperCase();
                    return (
                      <option key={id} value={id}>
                        {num} • {buyer} • {amount} ({method})
                      </option>
                    );
                  }
                  const id = String(target.booking_id || '');
                  const title = target.service_name || 'Service Booking';
                  const buyer = target.buyer_full_name || target.buyer_name || 'Client';
                  const slot = target.time_slot || '';
                  return (
                    <option key={id} value={id}>
                      {id.slice(0, 8)} • {title} • {buyer} {slot ? `(${slot})` : ''}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          <div>
            <label htmlFor={`${formId}-worker`} className="mb-1 block font-semibold text-foreground">
              {cfg.singularTitle} *
            </label>
            <select
              id={`${formId}-worker`}
              value={workerId}
              onChange={(e) => setWorkerId(e.target.value)}
              required
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-foreground"
            >
              <option value="">Select an active {cfg.singularTitle.toLowerCase()}...</option>
              {workers.map((worker) => (
                <option key={worker.workerId} value={worker.workerId}>
                  {worker.fullName} ({worker.workerId}) —{' '}
                  {isDelivery
                    ? `${worker.vehicleType || 'Standard'} • ${worker.online ? 'Online' : 'Standby'}`
                    : `${worker.categories.slice(0, 2).join(', ') || 'General'} • ${worker.online ? 'Available' : 'Standby'}`}
                </option>
              ))}
            </select>
            {workers.length === 0 && (
              <p className="mt-1 text-[11px] text-amber-700">
                No active {cfg.pluralTitle.toLowerCase()} found for this shop. Approve an applicant first.
              </p>
            )}
          </div>

          <div className={isDelivery ? 'grid grid-cols-2 gap-3' : 'grid grid-cols-1'}>
            <div>
              <label htmlFor={`${formId}-priority`} className="mb-1 block font-semibold text-foreground">
                Priority
              </label>
              <select
                id={`${formId}-priority`}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-foreground"
              >
                <option value="standard">Standard</option>
                <option value="express">Express</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            {isDelivery && (
              <div>
                <label htmlFor={`${formId}-zone`} className="mb-1 block font-semibold text-foreground">
                  Delivery Zone
                </label>
                <input
                  id={`${formId}-zone`}
                  type="text"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  placeholder="e.g. Central Zone"
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-foreground"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor={`${formId}-notes`} className="mb-1 block font-semibold text-foreground">
              {isDelivery ? 'Dispatch Notes' : 'Execution Instructions'}
            </label>
            <textarea
              id={`${formId}-notes`}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isDelivery
                  ? 'Pickup instructions, fragile handling, or buyer gate code...'
                  : 'Tools required, site access notes, or customer instructions...'
              }
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-foreground"
            />
          </div>
        </form>
      )}
    </BaseModal>
  );
};

// ─── Role-Bound Convenience Exports (Used by OrdersPage, BookingsPage, etc.) ───

interface AssignDeliveryAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  defaultOrderId?: string;
  onSuccess: () => void;
}

export const AssignDeliveryAgentModal: React.FC<AssignDeliveryAgentModalProps> = ({
  defaultOrderId = '',
  ...rest
}) => (
  <WorkforceAssignModal
    role="delivery-agent"
    defaultReferenceId={defaultOrderId}
    {...rest}
  />
);

interface AssignServiceExecutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  defaultBookingId?: string;
  onSuccess: () => void;
}

export const AssignServiceExecutorModal: React.FC<AssignServiceExecutorModalProps> = ({
  defaultBookingId = '',
  ...rest
}) => (
  <WorkforceAssignModal
    role="service-executor"
    defaultReferenceId={defaultBookingId}
    {...rest}
  />
);
