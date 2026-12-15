// api.js
// ------
// Every call to the backend lives in this one file.
// The backend address comes from the VITE_API_URL variable in .env

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// Small helper used by all the functions below.
// It sends the request and, if the backend returns an error,
// throws an Error that carries the backend's clear message.
async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.detail || "Something went wrong");
    error.fieldErrors = data.errors || {}; // e.g. { name: "Name is required" }
    throw error;
  }
  return data;
}

// Dropdown lists (genders, wards, departments, doctors, statuses)
export function getOptions() {
  return request("/api/options");
}

// filters = { search, ward, department, doctor, status, sort }
// Empty values are skipped, so the URL stays clean.
export function getPatients(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.append(key, value);
  });
  return request(`/api/patients?${params.toString()}`);
}

// Counts for the summary cards: { total, admitted, discharged }
export function getSummary() {
  return request("/api/patients/summary");
}

export function addPatient(patient) {
  return request("/api/patients", { method: "POST", body: JSON.stringify(patient) });
}

export function updatePatient(id, patient) {
  return request(`/api/patients/${id}`, { method: "PUT", body: JSON.stringify(patient) });
}

export function dischargePatient(id) {
  return request(`/api/patients/${id}/discharge`, { method: "PATCH" });
}

export function deletePatient(id) {
  return request(`/api/patients/${id}`, { method: "DELETE" });
}


// Voice entry: send the spoken text, get back the patient fields as JSON
export function parseVoice(text) {
  return request("/api/voice/parse", { method: "POST", body: JSON.stringify({ text }) });
}