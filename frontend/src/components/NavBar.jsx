import React, { useEffect, useState } from "react";

// Shared top menu bar used on every page (Peacock Travel design).
// `active` is the current page id; `onNavigate` switches pages.
const LINKS = [
  { id: "plan", label: "Plan" },
  { id: "favorites", label: "Favorites" },
  { id: "history", label: "History" },
];

function getInitialTheme() {
  const saved = localStorage.getItem("theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function NavBar({ active, onNavigate, favCount = 0, notifications = [], onSearch }) {
  const [theme, setTheme] = useState(getInitialTheme);
  const [open, setOpen] = useState(null); // 'notif' | 'settings' | 'profile' | null
  const [query, setQuery] = useState("");

  const submitSearch = () => {
    const q = query.trim();
    if (q && onSearch) onSearch(q);
  };

  // Apply theme to <html> and persist.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggle = (which) => setOpen((cur) => (cur === which ? null : which));

  return (
    <header className="bg-surface/90 w-full top-0 sticky border-b border-outline-variant z-50 backdrop-blur">
      <nav className="flex justify-between items-center h-[72px] px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        {/* Brand & nav links */}
        <div className="flex items-center gap-8 lg:gap-12">
          <button onClick={() => onNavigate("plan")} className="flex items-center gap-2 group cursor-pointer">
            <span className="material-symbols-outlined text-primary text-[28px]">travel_explore</span>
            <span className="text-[20px] font-bold text-primary tracking-tight">Peacock Travel</span>
          </button>
          <div className="hidden md:flex items-center h-full">
            {LINKS.map((link) => {
              const isActive = active === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => onNavigate(link.id)}
                  className={`flex items-center h-[72px] px-4 text-[14px] font-medium tracking-wide transition-colors border-b-[3px] ${
                    isActive
                      ? "text-primary border-primary"
                      : "text-on-surface-variant border-transparent hover:text-primary"
                  }`}
                >
                  {link.label}
                  {link.id === "favorites" && favCount > 0 && (
                    <span className="ml-2 text-[11px] bg-secondary-container text-on-secondary-container px-1.5 py-0.5 rounded-full">
                      {favCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & actions */}
        <div className="flex items-center gap-2 md:gap-4">
          <div className="hidden lg:flex relative group">
            <button
              onClick={submitSearch}
              aria-label="Search"
              className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px] group-focus-within:text-primary transition-colors hover:text-primary"
            >
              search
            </button>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitSearch()}
              className="w-[260px] h-10 pl-10 pr-8 bg-surface-container border-none rounded-full text-[16px] text-on-surface placeholder:text-on-surface-variant/70 focus:ring-2 focus:ring-primary transition-all"
              placeholder="Search a city…"
              type="text"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label="Clear"
                className="material-symbols-outlined absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px] hover:text-primary"
              >
                close
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 border-r border-outline-variant/30 pr-2 md:pr-4 mr-1 md:mr-2 relative">
            {/* Notifications */}
            <button
              aria-label="Notifications"
              onClick={() => toggle("notif")}
              className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors relative ${
                open === "notif" ? "bg-surface-container text-primary" : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 bg-error text-on-error text-[10px] font-bold rounded-full border border-surface flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </button>

            {/* Notifications dropdown */}
            {open === "notif" && (
              <NotificationsPanel notifications={notifications} />
            )}
          </div>

          {/* Profile */}
          <div className="relative">
            <button
              aria-label="User menu"
              onClick={() => toggle("profile")}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <span className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center text-[14px] font-bold">EC</span>
              <span className="hidden md:block text-[14px] font-medium text-on-surface">Executive Concierge</span>
              <span className={`material-symbols-outlined hidden md:block text-on-surface-variant text-[20px] transition-transform ${open === "profile" ? "rotate-180" : ""}`}>
                arrow_drop_down
              </span>
            </button>
            {open === "profile" && (
              <ProfilePanel
                theme={theme}
                setTheme={setTheme}
                onNavigate={(p) => {
                  onNavigate(p);
                  setOpen(null);
                }}
                favCount={favCount}
              />
            )}
          </div>
        </div>
      </nav>

      {/* Click-away overlay closes any open dropdown */}
      {open && <div className="fixed inset-0 z-40" onClick={() => setOpen(null)} />}
    </header>
  );
}

function ProfilePanel({ theme, setTheme, onNavigate, favCount }) {
  const Item = ({ icon, label, onClick, badge }) => (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[14px] text-on-surface hover:bg-surface-container transition-colors"
    >
      <span className="material-symbols-outlined text-[20px] text-on-surface-variant">{icon}</span>
      <span className="flex-1 text-left">{label}</span>
      {badge != null && badge > 0 && (
        <span className="text-[11px] bg-secondary-container text-on-secondary-container px-1.5 py-0.5 rounded-full">{badge}</span>
      )}
    </button>
  );
  return (
    <div className="absolute right-0 top-12 w-72 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-premium z-50 overflow-hidden">
      <div className="flex items-center gap-3 p-4 bg-primary/5 border-b border-outline-variant">
        <span className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-[16px] font-bold">EC</span>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-on-surface">Executive Concierge</p>
          <span className="inline-flex items-center gap-1 mt-1 text-[11px] text-tertiary font-semibold">
            <span className="material-symbols-outlined text-[14px]">diamond</span> Diamond member
          </span>
        </div>
      </div>
      <div className="p-2">
        <Item icon="bookmark" label="My Favorites" badge={favCount} onClick={() => onNavigate("favorites")} />
        <Item icon="history" label="Travel History" onClick={() => onNavigate("history")} />
        <Item
          icon={theme === "dark" ? "light_mode" : "dark_mode"}
          label={theme === "dark" ? "Switch to Light" : "Switch to Dark"}
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        />
      </div>
    </div>
  );
}

function NotificationsPanel({ notifications }) {
  return (
    <div className="absolute right-0 top-12 w-80 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-premium z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant">
        <p className="text-[14px] font-semibold text-on-surface">Notifications</p>
        <span className="text-[11px] text-on-surface-variant">{notifications.length} new</span>
      </div>
      <div className="max-h-[360px] overflow-auto divide-y divide-outline-variant">
        {notifications.map((n, i) => (
          <div key={i} className="flex gap-3 px-4 py-3 hover:bg-surface-container transition-colors">
            <span className={`material-symbols-outlined text-[20px] shrink-0 ${n.tone || "text-primary"}`}>{n.icon}</span>
            <div className="min-w-0">
              <p className="text-[14px] font-medium text-on-surface leading-snug">{n.title}</p>
              {n.body && <p className="text-[13px] text-on-surface-variant leading-snug mt-0.5">{n.body}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
