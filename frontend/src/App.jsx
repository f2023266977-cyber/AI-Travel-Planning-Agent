import React, { useEffect, useMemo, useState } from "react";
import {
  getOptions,
  recommend,
  getFavorites,
  addFavorite,
  removeFavorite,
  getHistory,
  clearHistory,
} from "./api";
import NavBar from "./components/NavBar";
import Footer from "./components/Footer";
import TravelForm from "./components/TravelForm";
import RecommendationCard from "./components/RecommendationCard";
import BudgetBreakdown from "./components/BudgetBreakdown";
import CompareModal from "./components/CompareModal";

const MONTHS = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const EmptyState = ({ icon, children }) => (
  <div className="bg-surface-container-lowest rounded-xl border border-dashed border-outline-variant p-16 text-center text-on-surface-variant">
    <span className="material-symbols-outlined text-[48px] text-outline mb-2 block">{icon}</span>
    {children}
  </div>
);

export default function App() {
  const [options, setOptions] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [favorites, setFavorites] = useState([]);
  const [history, setHistory] = useState([]);
  const [compare, setCompare] = useState([]);
  const [showCompare, setShowCompare] = useState(false);
  const [page, setPage] = useState("plan");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    getOptions().then(setOptions).catch(() => setError("Cannot reach backend / ML service."));
    refreshFavorites();
    refreshHistory();
  }, []);

  const refreshFavorites = () => getFavorites().then(setFavorites).catch(() => {});
  const refreshHistory = () => getHistory().then(setHistory).catch(() => {});

  const handleSubmit = async (form) => {
    setLoading(true);
    setError(null);
    setSearchTerm("");
    try {
      const data = await recommend(form);
      setResult(data);
      setCompare([]);
      refreshHistory();
    } catch (e) {
      setError(e.response?.data?.detail || e.message || "Request failed");
    } finally {
      setLoading(false);
    }
  };

  // Search a specific city from the nav bar; shows that city's recommendation.
  const handleSearch = async (query) => {
    setPage("plan");
    setLoading(true);
    setError(null);
    try {
      const data = await recommend({
        budget: 200000,
        trip_type: "couple",
        travelers: 2,
        days: 7,
        month: 6,
        category: "city",
        interests: [],
        region: "anywhere",
        search: query,
        top_n: 6,
      });
      setResult(data);
      setCompare([]);
      setSearchTerm(query);
    } catch (e) {
      setError(e.response?.data?.detail || e.message || "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setSearchTerm("");
    setResult(null);
  };

  const isFav = (id) => favorites.some((f) => f.destinationId === id);

  const toggleFavorite = async (rec) => {
    if (isFav(rec.id)) await removeFavorite(rec.id);
    else await addFavorite(rec);
    refreshFavorites();
  };

  const toggleCompare = (rec) => {
    setCompare((c) =>
      c.find((x) => x.id === rec.id) ? c.filter((x) => x.id !== rec.id) : [...c, rec].slice(0, 4)
    );
  };

  const onClearHistory = async () => {
    await clearHistory();
    refreshHistory();
  };

  // Notifications derived from the latest recommendations + saved favorites.
  const notifications = useMemo(() => {
    const list = [];
    const recs = result?.recommendations || [];
    if (recs.length) {
      const top = recs[0];
      list.push({
        icon: "recommend",
        tone: "text-secondary",
        title: `Top match: ${top.name}, ${top.country}`,
        body: `${top.suitability}% suitability · Rs ${top.estimated_cost.toLocaleString()} for your trip`,
      });

      const inBudget = recs.filter((r) => r.within_budget);
      if (inBudget.length) {
        list.push({
          icon: "savings",
          tone: "text-primary",
          title: `${inBudget.length} of ${recs.length} picks fit your budget`,
          body: inBudget.slice(0, 3).map((r) => r.name).join(", "),
        });
      } else {
        list.push({
          icon: "account_balance_wallet",
          tone: "text-error",
          title: "All picks are over budget",
          body: `Cheapest is ${recs.reduce((a, b) => (b.estimated_cost < a.estimated_cost ? b : a)).name}. Try raising budget or fewer days.`,
        });
      }

      const cheapest = recs.reduce((a, b) => (b.avg_cost_per_day < a.avg_cost_per_day ? b : a));
      list.push({
        icon: "local_offer",
        tone: "text-tertiary",
        title: `Best value: ${cheapest.name}`,
        body: `Just Rs ${cheapest.avg_cost_per_day.toLocaleString()} per day.`,
      });
    }

    if (favorites.length) {
      list.push({
        icon: "favorite",
        tone: "text-error",
        title: `${favorites.length} saved favorite${favorites.length > 1 ? "s" : ""}`,
        body: favorites.slice(0, 3).map((f) => f.name).join(", "),
      });
    }

    if (!list.length) {
      list.push({
        icon: "travel_explore",
        tone: "text-primary",
        title: "Plan a trip to get tips",
        body: "Fill in your preferences and tap Get Recommendations.",
      });
    }
    return list;
  }, [result, favorites]);

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      {/* Shared menu bar — identical on every page */}
      <NavBar
        active={page}
        onNavigate={setPage}
        favCount={favorites.length}
        notifications={notifications}
        onSearch={handleSearch}
      />

      <main className="flex-1 max-w-container-max w-full mx-auto px-margin-mobile md:px-margin-desktop py-10">
        {error && (
          <div className="bg-error-container border border-error/20 text-on-error-container rounded-lg px-4 py-3 mb-6 text-[14px]">
            {String(error)}
          </div>
        )}

        {/* ---------------- PLAN ---------------- */}
        {page === "plan" && (
          <>
            <section className="relative rounded-xl overflow-hidden mb-10 premium-shadow min-h-[280px] flex items-center bg-primary-container">
              <div className="absolute inset-0 bg-gradient-to-r from-primary-container via-primary-container/90 to-secondary/30" />
              <span className="material-symbols-outlined absolute -bottom-8 -right-4 text-[220px] text-white/10 pointer-events-none">flight_takeoff</span>
              <div className="relative z-10 px-10 py-12 max-w-2xl">
                <p className="text-[12px] uppercase tracking-widest text-primary-fixed mb-3">AI Travel Concierge</p>
                <h1 className="text-white text-[40px] leading-tight font-bold mb-4">
                  Where shall your next journey take you?
                </h1>
                <p className="text-white/90 text-[18px] max-w-lg">
                  Tailored recommendations for the discerning traveler — set your preferences and let the model rank your perfect destinations.
                </p>
              </div>
            </section>

            <div className="grid lg:grid-cols-[400px_1fr] gap-8 pb-4">
              <div className="space-y-8">
                <TravelForm options={options} onSubmit={handleSubmit} loading={loading} />
                {result?.budget_breakdown && <BudgetBreakdown data={result.budget_breakdown} />}
              </div>

              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-[30px] font-semibold text-primary">
                      {searchTerm ? "Search Results" : "Recommended Destinations"}
                    </h2>
                    {searchTerm && (
                      <span className="inline-flex items-center gap-1 bg-secondary-container/40 text-on-secondary-container text-[13px] font-medium pl-3 pr-2 py-1 rounded-full">
                        “{searchTerm}”
                        <button onClick={clearSearch} aria-label="Clear search" className="material-symbols-outlined text-[16px] hover:opacity-70">close</button>
                      </span>
                    )}
                  </div>
                  {compare.length >= 2 && (
                    <button
                      onClick={() => setShowCompare(true)}
                      className="bg-primary text-on-primary text-[14px] font-medium px-4 py-2.5 rounded-lg flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[18px]">compare_arrows</span>
                      Compare {compare.length}
                    </button>
                  )}
                </div>

                {!result && !loading && (
                  <EmptyState icon="travel_explore">Set your preferences and get AI-ranked destinations.</EmptyState>
                )}
                {loading && <EmptyState icon="hourglass_top">Crunching recommendations…</EmptyState>}

                {result && result.recommendations.length === 0 && !loading && (
                  <EmptyState icon="search_off">
                    No destination found for “{searchTerm}”. Try another city (e.g. Lahore, Bali, Dubai).
                  </EmptyState>
                )}

                {result && result.recommendations.length > 0 && (
                  <>
                    <p className="text-[12px] uppercase tracking-wide text-on-surface-variant mb-4">
                      Model: <span className="font-semibold text-primary">{result.model}</span> · {result.recommendations.length} results
                    </p>
                    <div className="grid sm:grid-cols-2 gap-5">
                      {result.recommendations.map((rec) => (
                        <RecommendationCard
                          key={rec.id}
                          rec={rec}
                          isFavorite={isFav(rec.id)}
                          onFavorite={toggleFavorite}
                          onCompareToggle={toggleCompare}
                          comparing={compare.some((x) => x.id === rec.id)}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* ---------------- FAVORITES ---------------- */}
        {page === "favorites" && (
          <>
            <h1 className="text-[30px] font-semibold text-primary mb-6">Your Favorites</h1>
            {favorites.length === 0 ? (
              <EmptyState icon="bookmark_border">No favorites yet. Save destinations from the Plan page.</EmptyState>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {favorites.map((f) => (
                  <div key={f.destinationId} className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6 hover:shadow-premium transition-shadow">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-[20px] font-semibold text-on-surface">{f.name}</h3>
                        <p className="text-[14px] text-on-surface-variant">{f.country}</p>
                      </div>
                      <button
                        onClick={() => removeFavorite(f.destinationId).then(refreshFavorites)}
                        className="text-on-surface-variant hover:text-error"
                      >
                        <span className="material-symbols-outlined">delete</span>
                      </button>
                    </div>
                    <div className="mt-4 flex gap-3 text-[14px]">
                      <span className="bg-surface-container rounded-lg px-3 py-2">Suitability <b className="text-primary">{f.suitability}%</b></span>
                      <span className="bg-surface-container rounded-lg px-3 py-2">Rs {f.estimatedCost?.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ---------------- HISTORY ---------------- */}
        {page === "history" && (
          <>
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-[30px] font-semibold text-primary">Travel History</h1>
              {history.length > 0 && (
                <button onClick={onClearHistory} className="text-[14px] text-error hover:underline flex items-center gap-1">
                  <span className="material-symbols-outlined text-[18px]">delete_sweep</span>
                  Clear history
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <EmptyState icon="history">No searches yet.</EmptyState>
            ) : (
              <div className="space-y-3">
                {history.map((h) => (
                  <div key={h._id} className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5 flex justify-between items-center">
                    <div className="text-[14px] text-on-surface-variant">
                      <span className="font-semibold text-on-surface capitalize">{h.request.category}</span> ·{" "}
                      {h.request.trip_type} · {h.request.days} days · {MONTHS[h.request.month]} · Rs{" "}
                      {h.request.budget?.toLocaleString()}
                    </div>
                    {h.topRecommendation && (
                      <div className="text-[14px] font-semibold text-primary flex items-center gap-1">
                        <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                        {h.topRecommendation.name} ({h.topRecommendation.suitability}%)
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <Footer />

      {showCompare && <CompareModal items={compare} onClose={() => setShowCompare(false)} />}
    </div>
  );
}
