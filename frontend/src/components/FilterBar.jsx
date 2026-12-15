// FilterBar.jsx
// -------------
// Search box + dropdown filters (Ward, Department, Doctor, Status)
// + a "Sort by" dropdown + a "Clear filters" button.
// It does not fetch anything itself: it just tells App.jsx
// the new filters through onChange, and App reloads the list.

export default function FilterBar({ filters, options, onChange, onClear }) {
  // One function for every input: uses the input's "name" to know which filter changed
  function handleChange(event) {
    onChange({ ...filters, [event.target.name]: event.target.value });
  }

  return (
    <div className="filters">
      <input
        type="text"
        name="search"
        placeholder="🔍  Search by names..."
        value={filters.search}
        onChange={handleChange}
      />

      <select name="ward" value={filters.ward} onChange={handleChange}>
        <option value="">All Wards</option>
        {options.wards.map((w) => (
          <option key={w} value={w}>{w}</option>
        ))}
      </select>

      <select name="department" value={filters.department} onChange={handleChange}>
        <option value="">All Departments</option>
        {options.departments.map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </select>

      <select name="doctor" value={filters.doctor} onChange={handleChange}>
        <option value="">All Doctors</option>
        {options.doctors.map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </select>

      <select name="status" value={filters.status} onChange={handleChange}>
        <option value="">All Statuses</option>
        {options.statuses.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      {/* sort_options is an object like { name_asc: "Name (A-Z)", ... } */}
      <select name="sort" value={filters.sort} onChange={handleChange}>
        {Object.entries(options.sort_options).map(([key, label]) => (
          <option key={key} value={key}>Sort: {label}</option>
        ))}
      </select>

      <button className="btn btn-light" onClick={onClear}>Clear filters</button>
    </div>
  );
}
