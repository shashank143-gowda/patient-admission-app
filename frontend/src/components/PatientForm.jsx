// PatientForm.jsx
// ---------------
// Pop-up form used for BOTH adding and editing a patient.
//   - patient = null      -> "Add Patient" (empty form)
//   - patient = {...}     -> "Edit Patient" (form filled with that patient)

import { useState } from "react";
import { validatePatient, todayString } from "../validation.js";
import { parseVoice } from "../api.js";

const EMPTY_FORM = {
  name: "",
  age: "",
  gender: "",
  ward: "",
  department: "",
  doctor: "",
  admission_date: todayString(),
  status: "Admitted",
};

// Languages the microphone can listen in. Gemini understands all of them
// (and a mix of them) and always fills the form in English.
const VOICE_LANGUAGES = [
  { code: "en-IN", label: "English" },
  { code: "hi-IN", label: "हिंदी (Hindi)" },
  { code: "kn-IN", label: "ಕನ್ನಡ (Kannada)" },
];

// beds = [{ ward, total, used, free }] from GET /api/beds, used to show "(full)" wards
export default function PatientForm({ patient, options, beds = [], onSave, onCancel }) {
  const isEditing = patient !== null;

  // Start with the patient's data when editing, or an empty form when adding
  const [form, setForm] = useState(isEditing ? { ...patient } : EMPTY_FORM);
  const [errors, setErrors] = useState({}); // e.g. { name: "Name is required" }
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState(""); // "", "listening", "thinking"
  const [voiceLang, setVoiceLang] = useState("en-IN");

  // A ward is "full" for this form if it has no free bed,
  // unless this patient is already admitted in that ward (they keep their bed).
  function isWardFull(ward) {
    const info = beds.find((b) => b.ward === ward);
    if (!info || info.free > 0) return false;
    const alreadyThere = isEditing && patient.ward === ward && patient.status === "Admitted";
    return !alreadyThere;
  }

  // Voice entry: listen -> speech to text (browser) -> Gemini (backend) -> fill form
  function startVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setServerError("Voice entry works in Google Chrome or Microsoft Edge");
      return;
    }
    const recognizer = new SpeechRecognition();
    recognizer.lang = voiceLang; // e.g. "hi-IN" = Hindi (India)

    recognizer.onresult = async (event) => {
      const text = event.results[0][0].transcript; // what the user said
      setVoiceStatus("thinking");
      try {
        const data = await parseVoice(text, voiceLang);
        // Copy only the fields Gemini found; keep the rest as they are
        const filled = { ...form };
        Object.entries(data).forEach(([key, value]) => {
          if (value !== "" && value !== null) filled[key] = String(value);
        });
        setForm(filled);
        setErrors({});
        setServerError("");
      } catch (err) {
        setServerError(err.message);
      } finally {
        setVoiceStatus("");
      }
    };
    recognizer.onerror = () => {
      setVoiceStatus("");
      setServerError("Could not hear you. Please allow the microphone and try again.");
    };
    recognizer.onend = () => setVoiceStatus((s) => (s === "listening" ? "" : s));

    setServerError("");
    setVoiceStatus("listening");
    recognizer.start();
  }

  // Update one field when the user types/selects
  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: "" }); // clear that field's error
  }

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page

    // 1) Frontend validation
    const foundErrors = validatePatient(form, options);
    // Bed check: block a full ward before even calling the backend
    // (the backend checks again, in case someone else took the last bed)
    if (form.status === "Admitted" && form.ward && isWardFull(form.ward)) {
      foundErrors.ward = `${form.ward} is full. Please choose another ward.`;
    }
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) return;

    // 2) Send to backend (which validates again)
    setSaving(true);
    setServerError("");
    try {
      await onSave({ ...form, name: form.name.trim(), age: Number(form.age) });
    } catch (err) {
      // Show the backend's error messages under the matching fields
      setErrors(err.fieldErrors || {});
      setServerError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Small helper to draw a dropdown with its label and error.
  // getNote(item) can add text after an option, e.g. "ICU (full)".
  function renderSelect(name, label, list, getNote = () => "") {
    return (
      <div className="field">
        <label htmlFor={name}>{label} *</label>
        <select id={name} name={name} value={form[name]} onChange={handleChange}>
          <option value="">-- Select {label} --</option>
          {list.map((item) => (
            <option key={item} value={item}>{item}{getNote(item)}</option>
          ))}
        </select>
        {errors[name] && <span className="field-error">{errors[name]}</span>}
      </div>
    );
  }

  // Text after each ward in the dropdown: "(3 beds free)" or "(full)"
  function wardNote(ward) {
    const info = beds.find((b) => b.ward === ward);
    if (!info) return "";
    return isWardFull(ward) ? " (full)" : ` (${info.free} beds free)`;
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>{isEditing ? "Edit Patient" : "Add Patient"}</h2>

        {/* Voice entry button: only when adding a new patient */}
        {!isEditing && (
          <div className="voice-box">
            <div className="voice-row">
              <select value={voiceLang} onChange={(e) => setVoiceLang(e.target.value)} disabled={voiceStatus !== ""}>
                {VOICE_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
              <button type="button" className="btn btn-light" onClick={startVoice} disabled={voiceStatus !== ""}>
                {voiceStatus === "listening" ? "🎙️ Listening..." : voiceStatus === "thinking" ? "⏳ Filling form..." : "🎤 Fill by voice"}
              </button>
            </div>
            <small>
              e.g. "Ravi Kumar, 45, male, ICU, cardiology, Dr. Anil Kumar" or in Hindi / Kannada / mixed:
              "Ravi Kumar, pachas saal, purush, ICU, dil ka doctor Anil Kumar". The form is filled in English.
              Check it, then click Add Patient.
            </small>
          </div>
        )}

        {serverError && <div className="alert alert-error">{serverError}</div>}

        {/* noValidate: we use our own validation messages instead of the browser's */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="name">Name *</label>
              <input id="name" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Ravi Kumar" />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="field">
              <label htmlFor="age">Age *</label>
              <input id="age" name="age" type="number" min="0" max="120" value={form.age} onChange={handleChange} />
              {errors.age && <span className="field-error">{errors.age}</span>}
            </div>

            {renderSelect("gender", "Gender", options.genders)}
            {renderSelect("ward", "Ward", options.wards, wardNote)}
            {renderSelect("department", "Department", options.departments)}
            {renderSelect("doctor", "Doctor", options.doctors)}

            <div className="field">
              <label htmlFor="admission_date">Admission Date *</label>
              <input
                id="admission_date"
                name="admission_date"
                type="date"
                max={todayString()}
                value={form.admission_date}
                onChange={handleChange}
              />
              {errors.admission_date && <span className="field-error">{errors.admission_date}</span>}
            </div>

            {/* Status can only be changed while editing */}
            {isEditing && renderSelect("status", "Status", options.statuses)}
          </div>

          <div className="modal-buttons">
            <button type="button" className="btn btn-light" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving && <span className="spinner spinner-small spinner-white" />}
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Add Patient"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
