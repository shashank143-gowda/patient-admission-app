// App.jsx
// -------
// The main screen. It keeps the "state" (data) of the app and passes it
// down to the smaller components in the components/ folder.

import { useEffect, useState } from "react";
import * as api from "./api.js";
import FilterBar from "./components/FilterBar.jsx";
import PatientList from "./components/PatientList.jsx";
import PatientForm from "./components/PatientForm.jsx";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
import Toast from "./components/Toast.jsx";
import Charts from "./components/Charts.jsx";
import BedAvailability from "./components/BedAvailability.jsx";
import DischargeSummaryModal from "./components/DischargeSummaryModal.jsx";

const EMPTY_FILTERS = { search: "", ward: "", department: "", doctor: "", status: "", sort: "newest" };

export default function App() {
  // ---------- State ----------
  const [options, setOptions] = useState(null); // dropdown lists from backend
  const [patients, setPatients] = useState([]);
  const [summary, setSummary] = useState({ total: 0, admitted: 0, discharged: 0 });
  const [beds, setBeds] = useState([]); // [{ ward, total, used, free }]
  const [stats, setStats] = useState(null); // numbers for the charts
  const [showCharts, setShowCharts] = useState(true);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [serverDown, setServerDown] = useState(false); // red banner if backend unreachable
  const [toast, setToast] = useState(null); // { type: "success" | "error", message }

  const [showForm, setShowForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null); // null = adding new
  const [patientToDelete, setPatientToDelete] = useState(null); // opens confirm box
  const [summaryPatient, setSummaryPatient] = useState(null); // opens AI discharge summary

  // True when the user has typed a search or picked any filter (sort doesn't count)
  const hasFilters = Boolean(filters.search || filters.ward || filters.department || filters.doctor || filters.status);

  // ---------- Load dropdown options once, when the page opens ----------
  useEffect(() => {
    api
      .getOptions()
      .then(setOptions)
      .catch(() => setServerDown(true));
  }, []);

  // ---------- Load patients every time a filter, the search or the sort changes ----------
  useEffect(() => {
    loadPatients();
  }, [filters]);

  async function loadPatients() {
    setLoading(true);
    try {
      // Load the list, the summary numbers, the beds and the chart data at the same time
      const [list, counts, bedList, chartData] = await Promise.all([
        api.getPatients(filters),
        api.getSummary(),
        api.getBeds(),
        api.getStats(),
      ]);
      setPatients(list);
      setSummary(counts);
      setBeds(bedList);
      setStats(chartData);
      setServerDown(false);
    } catch (err) {
      showToast("error", err.message);
    } finally {
      setLoading(false);
    }
  }

  // Show a toast message
  function showToast(type, message) {
    setToast({ type, message });
  }

  // Hide the toast 3 seconds after it appears.
  // (If a new toast appears first, the old timer is cancelled.)
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // ---------- Button handlers ----------
  function openAddForm() {
    setEditingPatient(null);
    setShowForm(true);
  }

  function openEditForm(patient) {
    setEditingPatient(patient);
    setShowForm(true);
  }

  // Called by PatientForm when the form is valid.
  // If the backend rejects it, the error goes back to the form.
  async function handleSave(formData) {
    if (editingPatient) {
      await api.updatePatient(editingPatient.id, formData);
      showToast("success", "Patient updated");
    } else {
      await api.addPatient(formData);
      showToast("success", "Patient added");
    }
    setShowForm(false);
    loadPatients();
  }

  async function handleDischarge(patient) {
    try {
      await api.dischargePatient(patient.id);
      showToast("success", `${patient.name} marked as discharged`);
      loadPatients();
    } catch (err) {
      showToast("error", err.message);
    }
  }

  async function handleConfirmDelete() {
    try {
      await api.deletePatient(patientToDelete.id);
      showToast("success", `${patientToDelete.name} deleted`);
      loadPatients();
    } catch (err) {
      showToast("error", err.message);
    }
    setPatientToDelete(null);
  }

  // ---------- What appears on screen ----------
  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <div className="brand">
            <div className="logo">✚</div>
            <div>
              <h1>CarePoint</h1>
              <p className="subtitle">Patient Admission Management</p>
            </div>
          </div>
          <button className="btn btn-primary" onClick={openAddForm} disabled={!options}>
            + Add Patient
          </button>
        </div>
      </header>

      <main className="container">
        {serverDown && (
          <div className="alert alert-error">Cannot reach the server. Is the backend running?</div>
        )}

        <SummaryCards summary={summary} />

        <h2 className="section-title">Bed availability</h2>
        <BedAvailability beds={beds} />

        <div className="section-title-row">
          <h2 className="section-title">Charts</h2>
          <button className="btn btn-small btn-light" onClick={() => setShowCharts(!showCharts)}>
            {showCharts ? "Hide" : "Show"}
          </button>
        </div>
        {showCharts && <Charts stats={stats} />}

        {options && (
          <FilterBar
            filters={filters}
            options={options}
            onChange={setFilters}
            onClear={() => setFilters(EMPTY_FILTERS)}
          />
        )}

        <PatientList
          patients={patients}
          loading={loading}
          hasFilters={hasFilters}
          onClearFilters={() => setFilters(EMPTY_FILTERS)}
          onEdit={openEditForm}
          onDelete={setPatientToDelete}
          onDischarge={handleDischarge}
          onSummary={setSummaryPatient}
        />
      </main>

      {showForm && (
        <PatientForm
          patient={editingPatient}
          options={options}
          beds={beds}
          onSave={handleSave}
          onCancel={() => setShowForm(false)}
        />
      )}

      {patientToDelete && (
        <ConfirmDialog
          message={`Are you sure you want to delete ${patientToDelete.name}? This cannot be undone.`}
          onConfirm={handleConfirmDelete}
          onCancel={() => setPatientToDelete(null)}
        />
      )}

      {summaryPatient && (
        <DischargeSummaryModal patient={summaryPatient} onClose={() => setSummaryPatient(null)} />
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
