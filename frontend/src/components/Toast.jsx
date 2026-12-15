// Toast.jsx
// ---------
// A small pop-up message in the corner, e.g. "Patient added".
// type = "success" (green) or "error" (red).
// App.jsx hides it automatically after 3 seconds.

export default function Toast({ toast, onClose }) {
  if (!toast) return null; // nothing to show

  return (
    <div className={`toast toast-${toast.type}`} role="status">
      <span>{toast.type === "success" ? "✓" : "⚠"}</span>
      <span className="toast-text">{toast.message}</span>
      <button className="toast-close" onClick={onClose} aria-label="Close">×</button>
    </div>
  );
}
