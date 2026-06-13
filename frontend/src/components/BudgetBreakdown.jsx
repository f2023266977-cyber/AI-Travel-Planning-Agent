import React from "react";

export default function BudgetBreakdown({ data }) {
  if (!data) return null;
  const rows = [
    ["Accommodation", data.split.accommodation, "bg-primary"],
    ["Food", data.split.food, "bg-secondary"],
    ["Activities", data.split.activities, "bg-tertiary"],
    ["Transport", data.split.transport, "bg-primary-fixed-dim"],
  ];
  const total = rows.reduce((s, [, v]) => s + v, 0);

  return (
    <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-8 premium-shadow">
      <h3 className="text-[20px] font-semibold text-primary mb-1">Estimated Investment · {data.destination}</h3>
      <p className="text-[14px] text-on-surface-variant mb-6">
        {data.days} days · {data.travelers} traveler(s) · per-day split
      </p>

      <div className="flex h-3 rounded-full overflow-hidden mb-6">
        {rows.map(([name, v, color]) => (
          <div key={name} className={color} style={{ width: `${(v / total) * 100}%` }} title={name} />
        ))}
      </div>

      <ul className="space-y-3 text-[14px]">
        {rows.map(([name, v, color]) => (
          <li key={name} className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-on-surface-variant">
              <span className={`w-3 h-3 rounded-full ${color}`} />
              {name}
            </span>
            <span className="font-bold text-on-surface">Rs {v.toLocaleString()}/day</span>
          </li>
        ))}
      </ul>

      <div className="border-t border-outline-variant mt-6 pt-4 text-[14px] space-y-2">
        <div className="flex justify-between">
          <span className="text-on-surface-variant">Total estimate</span>
          <span className="font-bold text-on-surface">Rs {data.total_estimate.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-on-surface-variant">Your budget</span>
          <span className="font-bold text-on-surface">Rs {data.your_budget.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-on-surface-variant">Remaining</span>
          <span className={`font-bold ${data.remaining >= 0 ? "text-secondary" : "text-error"}`}>
            Rs {data.remaining.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}
