// exportCsv.js
// ------------
// "Export" button: downloads the patients shown on screen as a .csv file.
// A CSV file opens directly in Microsoft Excel and Google Sheets.
// Everything happens in the browser, the backend is not needed.

const COLUMNS = [
  // [column title in the file, field name in the patient object]
  ["ID", "id"],
  ["Name", "name"],
  ["Age", "age"],
  ["Gender", "gender"],
  ["Ward", "ward"],
  ["Department", "department"],
  ["Doctor", "doctor"],
  ["Admission Date", "admission_date"],
  ["Status", "status"],
  ["Discharge Date", "discharge_date"],
];

// Put quotes around a value so commas inside it don't break the columns.
// A quote inside the value is written twice ("") - that's the CSV rule.
function csvCell(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function downloadPatientsCsv(patients) {
  const header = COLUMNS.map(([title]) => csvCell(title)).join(",");
  const rows = patients.map((p) => COLUMNS.map(([, field]) => csvCell(p[field])).join(","));
  const csv = [header, ...rows].join("\r\n");

  // "﻿" at the start tells Excel the file is UTF-8 (so names show correctly)
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });

  // Make a hidden link to the file and click it to start the download
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `patients-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}
