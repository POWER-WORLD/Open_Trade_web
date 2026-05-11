import { Link } from 'react-router-dom';

import StatusBadge from './StatusBadge';
import { formatCurrency, formatDate, formatAddress } from '../utils/format';

export default function TaskCard({ task, role, onAction }) {
  const isDelivery = role === 'delivery_person';
  const status = isDelivery ? task.delivery_status : task.completion_status;
  const primaryId = isDelivery ? task.order_id : task.booking_id;
  const itemsCount = Array.isArray(task.items)
    ? task.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
    : 0;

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

  return (
    <article className="task-card">
      <div className="task-card__header">
        <div>
          <p className="task-card__eyebrow">{isDelivery ? 'Order' : 'Booking'}</p>
          <h3>{primaryId}</h3>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="task-card__meta">
        <p>
          <strong>{task.customer_name || 'Customer'}</strong>
          <span>{task.customer_phone || ''}</span>
        </p>
        <p>{task.customer_email || ''}</p>
      </div>

      <div className="task-card__details">
        {isDelivery ? (
          <>
            <p>Items: {itemsCount} total</p>
            <p>Address: {formatAddress(task.address)}</p>
          </>
        ) : (
          <>
            <p>Service: {task.service_id}</p>
            <p>{formatDate(task.booking_date)} · {task.time_slot}</p>
          </>
        )}
      </div>

      <div className="task-card__footer">
        <div className="task-card__amount">
          {isDelivery ? formatCurrency(task.total_amount) : formatCurrency(task.price)}
        </div>
        <div className="task-card__actions">
          <Link className="btn btn-outline" to={`/task/${primaryId}`} state={{ task }}>
            View
          </Link>
          {nextActionLabel ? (
            <button type="button" className="btn btn-primary" onClick={() => onAction(task, status)}>
              {nextActionLabel}
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
