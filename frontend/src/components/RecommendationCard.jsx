import React from "react";

const MONTH_ABBR = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Score({ value }) {
  const color = value >= 75 ? "text-secondary" : value >= 50 ? "text-tertiary" : "text-error";
  return (
    <div className={`text-[24px] font-bold ${color}`}>
      {value}
      <span className="text-[12px] font-semibold text-on-surface-variant">%</span>
    </div>
  );
}

export default function RecommendationCard({ rec, isFavorite, onFavorite, onCompareToggle, comparing }) {
  return (
    <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6 flex flex-col gap-3 hover:shadow-premium transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-[20px] font-semibold text-on-surface">{rec.name}</h3>
          <p className="flex items-center gap-1 text-[14px] text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px]">location_on</span>
            {rec.country} · {rec.continent}
          </p>
        </div>
        <div className="text-right">
          <Score value={rec.suitability} />
          <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">Suitability</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[14px]">
        <div className="bg-surface-container rounded-lg px-3 py-2">
          <p className="text-on-surface-variant text-[12px] uppercase tracking-wide">Est. total</p>
          <p className={`font-bold ${rec.within_budget ? "text-secondary" : "text-error"}`}>
            Rs {rec.estimated_cost.toLocaleString()}
          </p>
        </div>
        <div className="bg-surface-container rounded-lg px-3 py-2">
          <p className="text-on-surface-variant text-[12px] uppercase tracking-wide">Per day</p>
          <p className="font-bold text-on-surface">Rs {rec.avg_cost_per_day.toLocaleString()}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        {rec.best_months.map((m) => (
          <span key={m} className="text-[11px] bg-primary/10 text-primary px-2 py-0.5 rounded-full">
            {MONTH_ABBR[m]}
          </span>
        ))}
      </div>

      <div className="flex flex-wrap gap-1">
        {rec.attractions.slice(0, 5).map((a) => (
          <span key={a} className="text-[11px] bg-secondary-container/30 text-on-secondary-container px-2 py-0.5 rounded-full capitalize">
            {a}
          </span>
        ))}
      </div>

      <p className="text-[14px] text-on-surface-variant leading-snug">{rec.reason}</p>

      <div className="flex gap-2 pt-1">
        <button
          onClick={() => onFavorite(rec)}
          className={`flex-1 text-[14px] font-medium py-2.5 rounded-lg border transition flex items-center justify-center gap-1 ${
            isFavorite
              ? "bg-primary/10 text-primary border-primary/30"
              : "bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:border-primary/40"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">{isFavorite ? "bookmark" : "bookmark_border"}</span>
          {isFavorite ? "Saved" : "Save"}
        </button>
        <button
          onClick={() => onCompareToggle(rec)}
          className={`flex-1 text-[14px] font-medium py-2.5 rounded-lg border transition flex items-center justify-center gap-1 ${
            comparing
              ? "bg-secondary-container/40 text-on-secondary-container border-secondary/30"
              : "bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:border-primary/40"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">{comparing ? "check" : "compare_arrows"}</span>
          {comparing ? "Comparing" : "Compare"}
        </button>
      </div>
    </div>
  );
}
