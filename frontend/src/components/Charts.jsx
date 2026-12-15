// Charts.jsx
// ----------
// Two charts made with the Recharts library:
//   1) Admissions per day (last 14 days)  -> bar chart
//   2) Patients by department             -> bar chart (horizontal)
// The numbers come from GET /api/patients/stats (see App.jsx).

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatShortDate } from "../utils.js";

export default function Charts({ stats }) {
  // Nothing loaded yet
  if (!stats) return null;

  // Add a short label ("10 Dec") to each day for the X axis
  const perDay = stats.per_day.map((d) => ({ ...d, label: formatShortDate(d.date) }));

  return (
    <div className="charts">
      <div className="chart-card">
        <h3>Admissions per day <small>(last {perDay.length} days)</small></h3>
        {/* ResponsiveContainer makes the chart fit the width of its box */}
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={perDay} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" fontSize={12} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} fontSize={12} />
            <Tooltip />
            <Bar dataKey="admissions" name="Admissions" fill="#0f766e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card">
        <h3>Patients by department</h3>
        <ResponsiveContainer width="100%" height={240}>
          {/* layout="vertical" = horizontal bars, so long department names fit */}
          <BarChart data={stats.by_department} layout="vertical" margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} fontSize={12} />
            <YAxis type="category" dataKey="department" width={120} fontSize={12} />
            <Tooltip />
            <Bar dataKey="patients" name="Patients" fill="#2563eb" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
