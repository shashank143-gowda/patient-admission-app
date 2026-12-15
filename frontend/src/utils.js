// utils.js
// --------
// Small helpers used by more than one file.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Turns "2026-12-10" into "10 Dec 2026"
export function formatDate(dateString) {
  if (!dateString) return "-";
  const [year, month, day] = dateString.split("-");
  return `${day} ${MONTHS[Number(month) - 1]} ${year}`;
}

// Turns "2026-12-10" into "10 Dec" (short, for chart labels)
export function formatShortDate(dateString) {
  const [, month, day] = dateString.split("-");
  return `${day} ${MONTHS[Number(month) - 1]}`;
}
