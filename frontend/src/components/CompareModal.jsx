import React from "react";

const MONTH_ABBR = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ROWS = [
  ["Country", (d) => d.country],
  ["Continent", (d) => d.continent],
  ["Suitability", (d) => `${d.suitability}%`],
  ["Est. total cost", (d) => `Rs ${d.estimated_cost.toLocaleString()}`],
  ["Cost / day", (d) => `Rs ${d.avg_cost_per_day.toLocaleString()}`],
  ["Recommended days", (d) => d.recommended_days],
  ["Best months", (d) => d.best_months.map((m) => MONTH_ABBR[m]).join(", ")],
  ["Popularity", (d) => `${d.popularity}/100`],
  ["Safety", (d) => `${d.safety}/100`],
  ["Within budget", (d) => (d.within_budget ? "Yes" : "No")],
];

export default function CompareModal({ items, onClose }) {
  if (!items.length) return null;
  return (
    <div className="fixed inset-0 bg-on-surface/50 flex items-center justify-center p-4 z-50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-surface-container-lowest rounded-xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-outline-variant sticky top-0 bg-surface-container-lowest">
          <h3 className="text-[24px] font-semibold text-primary">Compare Destinations ({items.length})</h3>
          <button onClick={onClose} className="text-on-surface-variant hover:text-on-surface">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="p-6 overflow-x-auto">
          <table className="w-full text-[14px] border-collapse">
            <thead>
              <tr>
                <th className="text-left py-2 pr-4"></th>
                {items.map((d) => (
                  <th key={d.id} className="text-left py-2 px-3 text-[16px] font-bold text-on-surface">{d.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([label, fn]) => (
                <tr key={label} className="border-t border-outline-variant">
                  <td className="py-2.5 pr-4 text-on-surface-variant font-medium whitespace-nowrap uppercase text-[12px] tracking-wide">{label}</td>
                  {items.map((d) => (
                    <td key={d.id} className="py-2.5 px-3 text-on-surface">{fn(d)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
