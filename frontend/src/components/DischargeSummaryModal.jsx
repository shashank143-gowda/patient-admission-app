// DischargeSummaryModal.jsx
// -------------------------
// Pop-up for the AI discharge summary.
//   1) Staff can type extra notes (diagnosis, treatment...) - optional
//   2) "Generate" asks the backend, which asks Gemini to write the note
//   3) The note appears in a text box where it can be edited
//   4) Copy it, or Print it
// The note is not saved in the database.

import { useState } from "react";
import { getDischargeSummary } from "../api.js";
import { printDischargeSummary } from "../print.js";

export default function DischargeSummaryModal({ patient, onClose }) {
  const [notes, setNotes] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const data = await getDischargeSummary(patient.id, notes);
      setSummary(data.summary);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>AI Discharge Summary</h2>
        <p className="muted">
          {patient.name}, {patient.age} yrs, {patient.department} ({patient.doctor})
        </p>

        <div className="field">
          <label htmlFor="notes">Doctor's notes (optional)</label>
          <textarea
            id="notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Treated for chest pain, ECG normal, advised rest for 1 week"
          />
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {summary && (
          <div className="field">
            <label htmlFor="summary">Summary (you can edit it)</label>
            <textarea id="summary" rows={12} value={summary} onChange={(e) => setSummary(e.target.value)} />
            <small className="muted">Written by AI. Please check it before printing.</small>
          </div>
        )}

        <div className="modal-buttons">
          <button type="button" className="btn btn-light" onClick={onClose}>Close</button>
          {summary && (
            <>
              <button type="button" className="btn btn-light" onClick={copy}>{copied ? "Copied ✓" : "Copy"}</button>
              <button type="button" className="btn btn-light" onClick={() => printDischargeSummary(patient, summary)}>
                🖨️ Print
              </button>
            </>
          )}
          <button type="button" className="btn btn-primary" onClick={generate} disabled={loading}>
            {loading && <span className="spinner spinner-small spinner-white" />}
            {loading ? "Writing..." : summary ? "Write again" : "✨ Generate"}
          </button>
        </div>
      </div>
    </div>
  );
}
