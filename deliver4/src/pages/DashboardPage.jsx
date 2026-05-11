import { useEffect, useMemo, useState } from 'react';

import GraphifyModal from '../components/GraphifyModal';
import TaskCard from '../components/TaskCard';
import { useAuth } from '../state/AuthContext';
import {
  getDeliveryOrders,
  getOperatorBookings,
  updateBookingStatus,
  updateDeliveryStatus,
  pingLocation
} from '../services/api';

const PAGE_SIZE = 10;

export default function DashboardPage() {
  const { user, token, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalState, setModalState] = useState({ open: false, task: null, status: '' });
  const [actionMessage, setActionMessage] = useState('');

  const role = user?.role;
  const employeeId = user?.employee_id;

  const title = useMemo(() => {
    return role === 'delivery_person' ? 'Delivery Dashboard' : 'Service Completion Dashboard';
  }, [role]);

  const loadTasks = async (page = 1) => {
    if (!role || !employeeId) return;
    setLoading(true);
    setError('');

    try {
      const response = role === 'delivery_person'
        ? await getDeliveryOrders(employeeId, page, PAGE_SIZE, token)
        : await getOperatorBookings(employeeId, page, PAGE_SIZE, token);

      const data = response?.data ?? response;
      setTasks(data?.items ?? []);
      setPagination(data?.pagination ?? { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Unable to load tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTasks(1);
  }, [role, employeeId]);

  useEffect(() => {
    if (!role || !employeeId || !token) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        pingLocation(pos.coords.latitude, pos.coords.longitude, token).catch(() => {});
      },
      (err) => console.warn('Location tracking error:', err),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [role, employeeId, token]);

  const handleAction = (task, currentStatus) => {
    setModalState({ open: true, task, status: currentStatus });
  };

  const confirmAction = async () => {
    if (!modalState.task) return;
    const task = modalState.task;
    const currentStatus = modalState.status;
    const isDelivery = role === 'delivery_person';

    const nextStatus = isDelivery
      ? currentStatus === 'pending'
        ? 'out_for_delivery'
        : 'delivered'
      : currentStatus === 'pending'
      ? 'in_progress'
      : 'completed';

    try {
      if (isDelivery) {
        await updateDeliveryStatus(task.order_id, nextStatus, '123456', '', token);
      } else {
        await updateBookingStatus(task.booking_id, nextStatus, '123456', '', token);
      }
      setActionMessage('Status updated successfully.');
      setModalState({ open: false, task: null, status: '' });
      await loadTasks(pagination.page || 1);
    } catch (err) {
      setActionMessage(err.message || 'Update failed.');
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">OpenTrade Field Ops</p>
          <h1>{title}</h1>
          <p className="subtitle">Welcome back, {user?.name || 'Operator'}.</p>
        </div>
        <div className="topbar__actions">
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Sign Out
          </button>
        </div>
      </header>

      {actionMessage ? <div className="alert alert-info">{actionMessage}</div> : null}
      {error ? <div className="alert alert-error">{error}</div> : null}

      {loading ? (
        <div className="loading">Loading assignments...</div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">No assignments yet.</div>
      ) : (
        <div className="task-grid">
          {tasks.map((task) => (
            <TaskCard key={task.order_id || task.booking_id} task={task} role={role} onAction={handleAction} />
          ))}
        </div>
      )}

      {pagination.totalPages > 1 ? (
        <div className="pagination">
          <button
            type="button"
            className="btn btn-outline"
            disabled={pagination.page <= 1}
            onClick={() => loadTasks(pagination.page - 1)}
          >
            Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn btn-outline"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => loadTasks(pagination.page + 1)}
          >
            Next
          </button>
        </div>
      ) : null}

      <GraphifyModal
        open={modalState.open}
        title="Confirm status update"
        body="This will update the assignment status and notify the buyer. Continue?"
        confirmLabel="Confirm"
        onConfirm={confirmAction}
        onCancel={() => setModalState({ open: false, task: null, status: '' })}
      />
    </div>
  );
}
