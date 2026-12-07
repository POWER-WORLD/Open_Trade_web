import React, { useEffect, useState } from 'react';
import { Truck, Wrench, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import BaseModal from '@/components/common/BaseModal';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import {
  createDeliveryAssignment,
  createServiceAssignment,
  DeliveryAgent,
  fetchDeliveryAgents,
  fetchServiceExecutors,
  ServiceExecutor,
} from '@/services/workforceService';
import { orderService } from '@/services/orderService';
import { bookingService } from '@/services/bookingService';
import { formatCurrency } from '@/utils/formatters';

interface AssignDeliveryAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  defaultOrderId?: string;
  onSuccess: () => void;
}

export const AssignDeliveryAgentModal: React.FC<AssignDeliveryAgentModalProps> = ({
  isOpen,
  onClose,
  token,
  defaultOrderId = '',
  onSuccess,
}) => {
  const [agents, setAgents] = useState<DeliveryAgent[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [orderId, setOrderId] = useState(defaultOrderId);
  const [deliverAgentId, setDeliverAgentId] = useState('');
  const [priority, setPriority] = useState('standard');
  const [deliveryZone, setDeliveryZone] = useState('');
  const [workloadNotes, setWorkloadNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !token) return;
    setOrderId(defaultOrderId);
    setErrorMsg(null);
    let active = true;
    const loadOptions = async () => {
      setLoading(true);
      try {
        const [agentsRes, ordersRes] = await Promise.all([
          fetchDeliveryAgents({ token, limit: 100 }),
          defaultOrderId ? Promise.resolve(null) : orderService.getOrders({ token, limit: 50 }),
        ]);
        if (!active) return;
        const agentList = (agentsRes?.data?.agents || []) as DeliveryAgent[];
        setAgents(agentList);
        if (agentList.length > 0 && !deliverAgentId) {
          setDeliverAgentId(agentList[0].deliver_agent_id);
        }
        if (ordersRes) {
          const rawOrders = ordersRes?.data?.orders || ordersRes?.orders || [];
          setOrders(Array.isArray(rawOrders) ? rawOrders : []);
        }
      } catch (err: any) {
        if (active) setErrorMsg(err?.message || 'Failed to load fleet options');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadOptions();
    return () => {
      active = false;
    };
  }, [isOpen, token, defaultOrderId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim() || !deliverAgentId.trim()) {
      setErrorMsg('Please select both an order and a delivery agent.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await createDeliveryAssignment(
        {
          order_id: orderId.trim(),
          deliver_agent_id: deliverAgentId.trim(),
          priority,
          ...(deliveryZone.trim() ? { delivery_zone: deliveryZone.trim() } : {}),
          ...(workloadNotes.trim() ? { workload_notes: workloadNotes.trim() } : {}),
        },
        token
      );
      toast.success('Delivery agent assigned successfully');
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err?.message || 'Failed to assign delivery agent';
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
      title="Assign Delivery Agent"
      description="Dispatch an active delivery partner to fulfill a shop order"
      icon={Truck}
      iconColorClass="bg-blue-50 text-blue-600"
      maxWidthClass="max-w-lg"
      actions={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting} className="rounded-xl">
            Cancel
          </Button>
          <Button type="submit" form="assign-delivery-agent-form" disabled={submitting || loading} className="rounded-xl">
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
        <form id="assign-delivery-agent-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
          {errorMsg && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-rose-700 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor="assign-order-id" className="block font-semibold text-foreground mb-1">
              Order *
            </label>
            {defaultOrderId ? (
              <input
                id="assign-order-id"
                type="text"
                readOnly
                value={orderId}
                className="w-full px-3 py-2 border border-input rounded-xl bg-muted font-mono text-foreground"
              />
            ) : (
              <select
                id="assign-order-id"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                required
                className="w-full px-3 py-2 border border-input rounded-xl bg-background text-foreground"
              >
                <option value="">Select a shop order...</option>
                {orders.map((order) => {
                  const id = String(order.order_id || '');
                  const num = order.order_number || id.slice(0, 8);
                  const buyer = order.buyer_full_name || order.buyer_name || 'Buyer';
                  const amount = formatCurrency(Number(order.order_total_amount ?? order.total_amount ?? 0), order.order_currency || 'INR');
                  const method = String(order.order_payment_method || order.payment_method || 'cod').toUpperCase();
                  return (
                    <option key={id} value={id}>
                      {num} • {buyer} • {amount} ({method})
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          <div>
            <label htmlFor="assign-deliver-agent-id" className="block font-semibold text-foreground mb-1">
              Delivery Agent *
            </label>
            <select
              id="assign-deliver-agent-id"
              value={deliverAgentId}
              onChange={(e) => setDeliverAgentId(e.target.value)}
              required
              className="w-full px-3 py-2 border border-input rounded-xl bg-background text-foreground"
            >
              <option value="">Select a delivery agent...</option>
              {agents.map((agent) => (
                <option key={agent.deliver_agent_id} value={agent.deliver_agent_id}>
                  {agent.deliver_agent_full_name} ({agent.deliver_agent_id}) — {agent.deliver_agent_vehicle_type || 'Standard'} • {agent.deliver_agent_status}
                </option>
              ))}
            </select>
            {agents.length === 0 && (
              <p className="mt-1 text-[11px] text-amber-700">
                No active delivery agents found for this shop. Approve an applicant first.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="assign-delivery-priority" className="block font-semibold text-foreground mb-1">
                Priority
              </label>
              <select
                id="assign-delivery-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 border border-input rounded-xl bg-background text-foreground"
              >
                <option value="standard">Standard</option>
                <option value="express">Express</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label htmlFor="assign-delivery-zone" className="block font-semibold text-foreground mb-1">
                Delivery Zone
              </label>
              <input
                id="assign-delivery-zone"
                type="text"
                value={deliveryZone}
                onChange={(e) => setDeliveryZone(e.target.value)}
                placeholder="e.g. Central Zone"
                className="w-full px-3 py-2 border border-input rounded-xl bg-background text-foreground"
              />
            </div>
          </div>

          <div>
            <label htmlFor="assign-delivery-notes" className="block font-semibold text-foreground mb-1">
              Dispatch Notes
            </label>
            <textarea
              id="assign-delivery-notes"
              rows={2}
              value={workloadNotes}
              onChange={(e) => setWorkloadNotes(e.target.value)}
              placeholder="Pickup instructions, fragile package handling, or customer gate code..."
              className="w-full px-3 py-2 border border-input rounded-xl bg-background text-foreground"
            />
          </div>
        </form>
      )}
    </BaseModal>
  );
};

interface AssignServiceExecutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  defaultBookingId?: string;
  onSuccess: () => void;
}

export const AssignServiceExecutorModal: React.FC<AssignServiceExecutorModalProps> = ({
  isOpen,
  onClose,
  token,
  defaultBookingId = '',
  onSuccess,
}) => {
  const [executors, setExecutors] = useState<ServiceExecutor[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingId, setBookingId] = useState(defaultBookingId);
  const [executorId, setExecutorId] = useState('');
  const [priority, setPriority] = useState('standard');
  const [serviceNotes, setServiceNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !token) return;
    setBookingId(defaultBookingId);
    setErrorMsg(null);
    let active = true;
    const loadOptions = async () => {
      setLoading(true);
      try {
        const [executorsRes, bookingsRes] = await Promise.all([
          fetchServiceExecutors({ token, limit: 100 }),
          defaultBookingId ? Promise.resolve(null) : bookingService.getBookings({ token, limit: 50 }),
        ]);
        if (!active) return;
        const execList = (executorsRes?.data?.executors || []) as ServiceExecutor[];
        setExecutors(execList);
        if (execList.length > 0 && !executorId) {
          setExecutorId(execList[0].provider_id);
        }
        if (bookingsRes) {
          const rawBookings = bookingsRes?.data?.bookings || bookingsRes?.bookings || [];
          setBookings(Array.isArray(rawBookings) ? rawBookings : []);
        }
      } catch (err: any) {
        if (active) setErrorMsg(err?.message || 'Failed to load service workforce options');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadOptions();
    return () => {
      active = false;
    };
  }, [isOpen, token, defaultBookingId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingId.trim() || !executorId.trim()) {
      setErrorMsg('Please select both a booking and a service executor.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await createServiceAssignment(
        {
          booking_id: bookingId.trim(),
          executor_id: executorId.trim(),
          priority,
          ...(serviceNotes.trim() ? { service_notes: serviceNotes.trim() } : {}),
        },
        token
      );
      toast.success('Service executor assigned successfully');
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err?.message || 'Failed to assign service executor';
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
      title="Assign Service Executor"
      description="Allocate a verified technician to execute a customer service booking"
      icon={Wrench}
      iconColorClass="bg-teal-50 text-teal-600"
      maxWidthClass="max-w-lg"
      actions={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting} className="rounded-xl">
            Cancel
          </Button>
          <Button type="submit" form="assign-service-executor-form" disabled={submitting || loading} className="rounded-xl">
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
        <form id="assign-service-executor-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
          {errorMsg && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-rose-700 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor="assign-booking-id" className="block font-semibold text-foreground mb-1">
              Service Booking *
            </label>
            {defaultBookingId ? (
              <input
                id="assign-booking-id"
                type="text"
                readOnly
                value={bookingId}
                className="w-full px-3 py-2 border border-input rounded-xl bg-muted font-mono text-foreground"
              />
            ) : (
              <select
                id="assign-booking-id"
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
                required
                className="w-full px-3 py-2 border border-input rounded-xl bg-background text-foreground"
              >
                <option value="">Select a booking...</option>
                {bookings.map((booking) => {
                  const id = String(booking.booking_id || '');
                  const title = booking.service_name || 'Service Booking';
                  const buyer = booking.buyer_full_name || booking.buyer_name || 'Client';
                  const slot = booking.time_slot || '';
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
            <label htmlFor="assign-executor-id" className="block font-semibold text-foreground mb-1">
              Service Executor *
            </label>
            <select
              id="assign-executor-id"
              value={executorId}
              onChange={(e) => setExecutorId(e.target.value)}
              required
              className="w-full px-3 py-2 border border-input rounded-xl bg-background text-foreground"
            >
              <option value="">Select a service executor...</option>
              {executors.map((executor) => (
                <option key={executor.provider_id} value={executor.provider_id}>
                  {executor.provider_name} ({executor.provider_id}) — {executor.provider_status}
                </option>
              ))}
            </select>
            {executors.length === 0 && (
              <p className="mt-1 text-[11px] text-amber-700">
                No active service executors found for this shop. Approve an applicant first.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="assign-service-priority" className="block font-semibold text-foreground mb-1">
              Priority
            </label>
            <select
              id="assign-service-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3 py-2 border border-input rounded-xl bg-background text-foreground"
            >
              <option value="standard">Standard</option>
              <option value="express">Express</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div>
            <label htmlFor="assign-service-notes" className="block font-semibold text-foreground mb-1">
              Execution Instructions
            </label>
            <textarea
              id="assign-service-notes"
              rows={2}
              value={serviceNotes}
              onChange={(e) => setServiceNotes(e.target.value)}
              placeholder="Tools required, site access notes, or customer instructions..."
              className="w-full px-3 py-2 border border-input rounded-xl bg-background text-foreground"
            />
          </div>
        </form>
      )}
    </BaseModal>
  );
};

