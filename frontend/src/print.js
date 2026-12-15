// print.js
// --------
// Printing: we open a small new window, write a simple page into it,
// and call the browser's print dialog (the user can also "Save as PDF").
//   - printAdmissionSlip(patient)       -> admission slip for one patient
//   - printDischargeSummary(patient, t) -> the AI discharge summary

import { formatDate } from "./utils.js";

// Escape < > & " so a patient's data can never break the HTML
function safe(value) {
  return String(value ?? "-").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

// Styles for the printed page (kept simple: black and white friendly)
const PRINT_CSS = `
  body { font-family: Arial, sans-serif; color: #111; margin: 30px; }
  .head { display: flex; justify-content: space-between; align-items: center;
          border-bottom: 3px solid #0f766e; padding-bottom: 10px; }
  .head h1 { margin: 0; color: #0f766e; }
  .head p { margin: 2px 0; color: #555; }
  h2 { margin: 22px 0 10px; }
  table { width: 100%; border-collapse: collapse; }
  td { border: 1px solid #ccc; padding: 8px 10px; }
  td:first-child { width: 35%; font-weight: bold; background: #f3f4f6; }
  pre { white-space: pre-wrap; font-family: inherit; font-size: 15px; line-height: 1.5; }
  .sign { margin-top: 60px; display: flex; justify-content: space-between; }
  .sign div { border-top: 1px solid #111; width: 200px; text-align: center; padding-top: 4px; }
  .foot { margin-top: 30px; font-size: 12px; color: #666; }
`;

// Open the window, write the page and print it
function openPrintWindow(title, bodyHtml) {
  const win = window.open("", "_blank", "width=800,height=900");
  if (!win) {
    alert("Please allow pop-ups for this site to print.");
    return;
  }
  win.document.write(`<!DOCTYPE html><html><head><title>${safe(title)}</title>
    <style>${PRINT_CSS}</style></head><body>${bodyHtml}</body></html>`);
  win.document.close();
  win.focus();
  win.print();
}

// Hospital header shared by both printouts
function header(subtitle) {
  return `<div class="head">
      <div><h1>✚ CarePoint Hospital</h1><p>${safe(subtitle)}</p></div>
      <div><p>Printed on: ${safe(formatDate(new Date().toISOString().slice(0, 10)))}</p></div>
    </div>`;
}

export function printAdmissionSlip(p) {
  const rows = [
    ["Patient ID", `#${p.id}`],
    ["Name", p.name],
    ["Age / Gender", `${p.age} yrs / ${p.gender}`],
    ["Ward", p.ward],
    ["Department", p.department],
    ["Doctor", p.doctor],
    ["Admission Date", formatDate(p.admission_date)],
    ["Status", p.status],
    ["Discharge Date", p.discharge_date ? formatDate(p.discharge_date) : "-"],
  ];
  const table = rows.map(([label, value]) => `<tr><td>${safe(label)}</td><td>${safe(value)}</td></tr>`).join("");

  openPrintWindow(
    `Admission Slip - ${p.name}`,
    `${header("Patient Admission Slip")}
     <h2>Admission Slip</h2>
     <table>${table}</table>
     <div class="sign"><div>Patient / Guardian</div><div>Admitting Staff</div></div>
     <p class="foot">Please keep this slip with you during your stay.</p>`
  );
}

export function printDischargeSummary(p, summaryText) {
  openPrintWindow(
    `Discharge Summary - ${p.name}`,
    `${header("Discharge Summary")}
     <h2>${safe(p.name)} (#${p.id})</h2>
     <pre>${safe(summaryText)}</pre>
     <div class="sign"><div>${safe(p.doctor)}</div><div>Date</div></div>
     <p class="foot">Draft written with AI help. Checked and signed by the doctor above.</p>`
  );
}
