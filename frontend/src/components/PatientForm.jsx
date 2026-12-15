// PatientForm.jsx
// ---------------
// Pop-up form used for BOTH adding and editing a patient.
//   - patient = null      -> "Add Patient" (empty form)
//   - patient = {...}     -> "Edit Patient" (form filled with that patient)

import { useState } from "react";
import { validatePatient, todayString } from "../validation.js";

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

export default function PatientForm({ patient, options, onSave, onCancel }) {
  const isEditing = patient !== null;

  // Start with the patient's data when editing, or an empty form when adding
  const [form, setForm] = useState(isEditing ? { ...patient } : EMPTY_FORM);
  const [errors, setErrors] = useState({}); // e.g. { name: "Name is required" }
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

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

  // Small helper to draw a dropdown with its label and error
  function renderSelect(name, label, list) {
    return (
      <div className="field">
        <label htmlFor={name}>{label} *</label>
        <select id={name} name={name} value={form[name]} onChange={handleChange}>
          <option value="">-- Select {label} --</option>
          {list.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        {errors[name] && <span className="field-error">{errors[name]}</span>}
      </div>
    );
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>{isEditing ? "Edit Patient" : "Add Patient"}</h2>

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
            {renderSelect("ward", "Ward", options.wards)}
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
