import React, { useState } from "react";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DEFAULTS = {
  budget: 200000,
  trip_type: "couple",
  travelers: 2,
  days: 7,
  month: 6,
  category: "beach",
  region: "anywhere",
  interests: [],
  top_n: 6,
};

const REGION_LABELS = {
  anywhere: "Anywhere in the world",
  pakistan: "Pakistan (Local areas)",
};

export default function TravelForm({ options, onSubmit, loading }) {
  const [form, setForm] = useState(DEFAULTS);

  const set = (key) => (e) => {
    const v = e.target.type === "number" ? Number(e.target.value) : e.target.value;
    setForm((f) => ({ ...f, [key]: v }));
  };

  const toggleInterest = (interest) => {
    setForm((f) => ({
      ...f,
      interests: f.interests.includes(interest)
        ? f.interests.filter((i) => i !== interest)
        : [...f.interests, interest],
    }));
  };

  const submit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  const label = "block text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant mb-2 px-1";
  const input =
    "w-full rounded-lg bg-surface-container border-none px-3 py-3 text-[16px] text-on-surface focus:ring-2 focus:ring-primary outline-none";

  return (
    <form onSubmit={submit} className="bg-surface-container-lowest rounded-xl border border-outline-variant p-8 space-y-6 premium-shadow">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">tune</span>
        <h2 className="text-[24px] font-semibold text-primary">Design Your Journey</h2>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={label}>Budget (total Rs)</label>
          <input type="number" min="100" value={form.budget} onChange={set("budget")} className={input} />
        </div>
        <div>
          <label className={label}>Travelers</label>
          <input type="number" min="1" max="20" value={form.travelers} onChange={set("travelers")} className={input} />
        </div>
        <div>
          <label className={label}>Days</label>
          <input type="number" min="1" max="60" value={form.days} onChange={set("days")} className={input} />
        </div>
        <div>
          <label className={label}>Travel Month</label>
          <select value={form.month} onChange={set("month")} className={input}>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Trip Type</label>
          <select value={form.trip_type} onChange={set("trip_type")} className={`${input} capitalize`}>
            {(options?.trip_types || []).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Travel Category</label>
          <select value={form.category} onChange={set("category")} className={`${input} capitalize`}>
            {(options?.categories || []).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className={label}>Local Area</label>
        <select value={form.region} onChange={set("region")} className={input}>
          {(options?.regions || ["anywhere", "pakistan"]).map((r) => (
            <option key={r} value={r}>{REGION_LABELS[r] || r}</option>
          ))}
        </select>
      </div>

      <div>
        <label className={label}>Tailored Experiences</label>
        <div className="flex flex-wrap gap-2">
          {(options?.interests || []).map((i) => {
            const active = form.interests.includes(i);
            return (
              <button
                type="button"
                key={i}
                onClick={() => toggleInterest(i)}
                className={`px-3 py-1.5 rounded-full text-[14px] font-medium border transition capitalize ${
                  active
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-secondary-container/20 text-on-secondary-container border-transparent hover:border-primary/40"
                }`}
              >
                {i}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-primary hover:opacity-90 disabled:opacity-60 text-on-primary text-[20px] font-semibold py-3.5 rounded-lg transition-opacity"
      >
        {loading ? "Finding destinations…" : "Get Recommendations"}
      </button>
    </form>
  );
}
