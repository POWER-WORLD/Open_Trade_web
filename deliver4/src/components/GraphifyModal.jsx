export default function GraphifyModal({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  loading = false,
}) {
  if (!open) return null;

  return (
    <div className="gf-modal" role="dialog" aria-modal="true">
      <div className="gf-modal__panel">
        <div className="gf-modal__header">
          <h3>{title}</h3>
          <button type="button" className="gf-icon-btn" onClick={onCancel} aria-label="Close">
            x
          </button>
        </div>
        <p className="gf-modal__body">{body}</p>
        <div className="gf-modal__actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </button>
          <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={loading}>
            {loading ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
