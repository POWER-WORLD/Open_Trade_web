import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';

import GraphifyModal from '../components/GraphifyModal';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../state/AuthContext';
import { getDeliveryOrders, getOperatorBookings, updateBookingStatus, updateDeliveryStatus } from '../services/api';
import { formatAddress, formatCurrency, formatDate } from '../utils/format';

export default function TaskDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user, token } = useAuth();
  const [task, setTask] = useState(location.state?.task || null);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [notes, setNotes] = useState('');

  const role = user?.role;
  const employeeId = user?.employee_id;
  const isDelivery = role === 'delivery_person';

  const status = isDelivery ? task?.delivery_status : task?.completion_status;

  const nextActionLabel = isDelivery
    ? status === 'pending'
      ? 'Mark Out for Delivery'
      : status === 'out_for_delivery'
      ? 'Mark Delivered'
      : null
    : status === 'pending'
    ? 'Mark In Progress'
    : status === 'in_progress'
    ? 'Mark Completed'
    : null;

  const detailsTitle = useMemo(() => {
    return isDelivery ? 'Order Details' : 'Booking Details';
  }, [isDelivery]);

  useEffect(() => {
    if (task || !employeeId || !role) return;

    const load = async () => {
      setLoading(true);
      try {
        const response = isDelivery
          ? await getDeliveryOrders(employeeId, 1, 50, token)
          : await getOperatorBookings(employeeId, 1, 50, token);
        const data = response?.data ?? response;
        const items = data?.items ?? [];
        const found = items.find((item) => (item.order_id || item.booking_id) === id);
        setTask(found || null);
      } catch (err) {
        setMessage(err.message || 'Unable to load task.');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [employeeId, id, role, task, token]);

  const handleConfirm = async () => {
    if (!task) return;
    const currentStatus = isDelivery ? task.delivery_status : task.completion_status;
    const nextStatus = isDelivery
      ? currentStatus === 'pending'
        ? 'out_for_delivery'
        : 'delivered'
      : currentStatus === 'pending'
      ? 'in_progress'
      : 'completed';

    try {
      if (isDelivery) {
        await updateDeliveryStatus(task.order_id, nextStatus, '123456', notes, token);
      } else {
        await updateBookingStatus(task.booking_id, nextStatus, '123456', notes, token);
      }
      setMessage('Status updated successfully.');
      setModalOpen(false);
    } catch (err) {
      setMessage(err.message || 'Update failed.');
      setModalOpen(false);
    }
  };

  if (loading) {
    return <div className="app-shell">Loading task...</div>;
  }

  if (!task) {
    return (
      <div className="app-shell">
        <div className="empty-state">Task not found.</div>
        <Link to="/dashboard" className="btn btn-outline">Back to dashboard</Link>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">OpenTrade Field Ops</p>
          <h1>{detailsTitle}</h1>
          <p className="subtitle">Reference ID: {task.order_id || task.booking_id}</p>
        </div>
        <div className="topbar__actions">
          <Link to="/dashboard" className="btn btn-ghost">Back</Link>
        </div>
      </header>

      {message ? <div className="alert alert-info">{message}</div> : null}

      <div className="detail-grid">
        <section className="detail-card">
          <h2>Customer</h2>
          <p>{task.customer_name || 'Customer'}</p>
          <p>{task.customer_phone || '-'}</p>
          <p>{task.customer_email || '-'}</p>
          <StatusBadge status={status} />
        </section>

        <section className="detail-card">
          <h2>{isDelivery ? 'Delivery' : 'Service'} Info</h2>
          {isDelivery ? (
            <>
              <p>Address: {formatAddress(task.address)}</p>
              <p>Items: {Array.isArray(task.items) ? task.items.length : 0}</p>
              <p>Total: {formatCurrency(task.total_amount)}</p>
            </>
          ) : (
            <>
              <p>Service ID: {task.service_id}</p>
              <p>Date: {formatDate(task.booking_date)}</p>
              <p>Slot: {task.time_slot}</p>
              <p>Total: {formatCurrency(task.price)}</p>
            </>
          )}
        </section>

        {task.notes ? (
          <section className="detail-card">
            <h2>Notes</h2>
            <p>{task.notes}</p>
          </section>
        ) : null}
      </div>

      {nextActionLabel ? (
        <div className="action-section" style={{ marginTop: '20px' }}>
          {(nextActionLabel === 'Mark Delivered' || nextActionLabel === 'Mark Completed') && (
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px' }}>Completion Notes (Optional)</label>
              <textarea
                className="form-control"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter any delivery or completion notes here..."
                rows="3"
                style={{ width: '100%', padding: '10px' }}
              />
            </div>
          )}
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            {nextActionLabel}
          </button>
        </div>
      ) : null}

      <GraphifyModal
        open={modalOpen}
        title="Confirm status update"
        body={`This action will update the task status to ${nextActionLabel}. Continue?`}
        onConfirm={handleConfirm}
        onCancel={() => setModalOpen(false)}
      />
    </div>
  );
}
