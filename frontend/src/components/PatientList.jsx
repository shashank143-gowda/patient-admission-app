// PatientList.jsx
// ---------------
// Shows the patients in TWO layouts:
//   - a table  (desktop / tablet)
//   - cards    (mobile)
// Both are always rendered; index.css hides one of them based on screen width.

// Turns "2026-12-10" into "10 Dec 2026"
function formatDate(dateString) {
  const [year, month, day] = dateString.split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${day} ${months[Number(month) - 1]} ${year}`;
}

// Coloured label: green for Admitted, grey for Discharged
function StatusBadge({ status }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
}

// The Edit / Discharge / Delete buttons (used in both table and cards)
function ActionButtons({ patient, onEdit, onDelete, onDischarge }) {
  return (
    <div className="actions">
      <button className="btn btn-small" onClick={() => onEdit(patient)}>Edit</button>
      {patient.status === "Admitted" && (
        <button className="btn btn-small btn-success" onClick={() => onDischarge(patient)}>
          Discharge
        </button>
      )}
      <button className="btn btn-small btn-danger" onClick={() => onDelete(patient)}>Delete</button>
    </div>
  );
}

export default function PatientList({ patients, loading, hasFilters, onClearFilters, onEdit, onDelete, onDischarge }) {
  // First load: show a spinner
  if (loading && patients.length === 0) {
    return (
      <div className="empty">
        <div className="spinner" />
        <p>Loading patients...</p>
      </div>
    );
  }

  // Friendly empty state (two different messages)
  if (patients.length === 0) {
    return (
      <div className="empty">
        <div className="empty-icon">{hasFilters ? "🔍" : "🛏️"}</div>
        <h3>{hasFilters ? "No patients match your filters" : "No patients admitted yet"}</h3>
        <p>{hasFilters ? "Try a different name or clear the filters." : "Click “+ Add Patient” to admit the first patient."}</p>
        {hasFilters && (
          <button className="btn btn-light" onClick={onClearFilters}>Clear filters</button>
        )}
      </div>
    );
  }

  return (
    <>
      <p className="count">
        Showing {patients.length} patient(s)
        {loading && <span className="spinner spinner-small" />}
      </p>

      {/* ---------- Table: desktop / tablet ---------- */}
      <div className="table-wrapper">
        <table className="patient-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Age</th>
              <th>Gender</th>
              <th>Ward</th>
              <th>Department</th>
              <th>Doctor</th>
              <th>Admitted On</th>
              <th>Status</th>
              <th>Discharged On</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.age}</td>
                <td>{p.gender}</td>
                <td>{p.ward}</td>
                <td>{p.department}</td>
                <td>{p.doctor}</td>
                <td>{formatDate(p.admission_date)}</td>
                <td><StatusBadge status={p.status} /></td>
                <td>{p.discharge_date ? formatDate(p.discharge_date) : "-"}</td>
                <td>
                  <ActionButtons patient={p} onEdit={onEdit} onDelete={onDelete} onDischarge={onDischarge} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ---------- Cards: mobile ---------- */}
      <div className="patient-cards">
        {patients.map((p) => (
          <div className="card" key={p.id}>
            <div className="card-top">
              <h3>{p.name}</h3>
              <StatusBadge status={p.status} />
            </div>
            <p>{p.age} yrs, {p.gender}</p>
            <p><strong>Ward:</strong> {p.ward}</p>
            <p><strong>Department:</strong> {p.department}</p>
            <p><strong>Doctor:</strong> {p.doctor}</p>
            <p><strong>Admitted on:</strong> {formatDate(p.admission_date)}</p>
            {p.discharge_date && <p><strong>Discharged on:</strong> {formatDate(p.discharge_date)}</p>}
            <ActionButtons patient={p} onEdit={onEdit} onDelete={onDelete} onDischarge={onDischarge} />
          </div>
        ))}
      </div>
    </>
  );
}
