// SummaryCards.jsx
// ----------------
// Three boxes at the top: Total, Admitted and Discharged patients.
// The numbers come from GET /api/patients/summary.

export default function SummaryCards({ summary }) {
  const cards = [
    { label: "Total Patients", value: summary.total, className: "summary-total" },
    { label: "Admitted", value: summary.admitted, className: "summary-admitted" },
    { label: "Discharged", value: summary.discharged, className: "summary-discharged" },
  ];

  return (
    <div className="summary">
      {cards.map((card) => (
        <div key={card.label} className={`summary-card ${card.className}`}>
          <span className="summary-value">{card.value}</span>
          <span className="summary-label">{card.label}</span>
        </div>
      ))}
    </div>
  );
}
