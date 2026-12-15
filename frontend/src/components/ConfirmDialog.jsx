// ConfirmDialog.jsx
// -----------------
// A simple pop-up asking "Are you sure?" before deleting.

export default function ConfirmDialog({ message, onConfirm, onCancel }) {
  return (
    <div className="modal-backdrop">
      <div className="modal modal-small">
        <h2>Confirm Delete</h2>
        <p>{message}</p>
        <div className="modal-buttons">
          <button className="btn btn-light" onClick={onCancel}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm}>Yes, Delete</button>
        </div>
      </div>
    </div>
  );
}
