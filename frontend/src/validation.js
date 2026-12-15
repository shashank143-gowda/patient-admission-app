// validation.js
// -------------
// Frontend validation. These are the SAME rules as the backend
// (backend/app/schemas.py), so the user sees errors instantly,
// before the form is even sent.

// Today's date as "YYYY-MM-DD" in the user's own time zone
export function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// Letters and single spaces between words, e.g. "Ravi Kumar"
const NAME_PATTERN = /^[A-Za-z]+( [A-Za-z]+)*$/;

// Returns an object of errors, e.g. { name: "Name is required" }.
// An empty object {} means the form is valid.
export function validatePatient(form, options) {
  const errors = {};
  const name = form.name.trim();

  // Name
  if (name === "") errors.name = "Name is required";
  else if (!NAME_PATTERN.test(name)) errors.name = "Name must contain letters only";

  // Age
  if (form.age === "") errors.age = "Age is required";
  else if (!Number.isInteger(Number(form.age))) errors.age = "Age must be a whole number";
  else if (Number(form.age) < 0 || Number(form.age) > 120) errors.age = "Age must be between 0 and 120";

  // Dropdowns: required AND must be one of the options from the backend
  const dropdowns = [
    ["gender", "Gender", options.genders],
    ["ward", "Ward", options.wards],
    ["department", "Department", options.departments],
    ["doctor", "Doctor", options.doctors],
  ];
  dropdowns.forEach(([field, label, list]) => {
    if (!form[field]) errors[field] = `${label} is required`;
    else if (!list.includes(form[field])) errors[field] = `Please select a valid ${label.toLowerCase()}`;
  });

  // Admission date ("YYYY-MM-DD" strings can be compared directly)
  if (!form.admission_date) errors.admission_date = "Admission date is required";
  else if (form.admission_date > todayString()) errors.admission_date = "Admission date cannot be in the future";

  // Status (only shown when editing)
  if (form.status && !options.statuses.includes(form.status)) errors.status = "Please select a valid status";

  return errors;
}
