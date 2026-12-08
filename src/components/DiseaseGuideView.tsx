import React, { useMemo, useState } from "react";
import { Search, ShieldCheck, Sprout, Stethoscope } from "lucide-react";
import { INDIAN_DISEASE_GUIDE } from "../data/indianPlants";

export const DiseaseGuideView: React.FC = () => {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return INDIAN_DISEASE_GUIDE;
    return INDIAN_DISEASE_GUIDE.filter((d) => {
      const hay = `${d.diseaseName} ${d.affectedPlants.join(" ")} ${d.symptoms.join(" ")} ${d.treatments.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query]);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Simple Plant Care &amp; Disease Guide
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Learn what common leaf problems look like, why they happen, and easy home-garden treatments.
          </p>
        </div>

        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search disease, plant, neem..."
            className="text-xs border border-slate-200 rounded-lg pl-8 pr-3 py-2 w-60 text-slate-800"
          />
        </div>
      </section>

      <div className="space-y-5">
        {filtered.map((d) => (
          <article
            key={d.id}
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{d.diseaseName}</h2>
                <div className="text-xs text-slate-500 mt-0.5">
                  Common on: {d.affectedPlants.join(", ")} · Looks like: {d.visualCategory}
                </div>
              </div>
              <span
                className={`text-xs font-semibold ${
                  d.severity === "High"
                    ? "text-rose-700"
                    : d.severity === "Moderate"
                    ? "text-amber-700"
                    : "text-emerald-700"
                }`}
              >
                Severity: {d.severity}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
              <div className="space-y-2">
                <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  Visible Symptoms
                </div>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4 leading-relaxed">
                  {d.symptoms.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <Sprout className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  Common Causes
                </div>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4 leading-relaxed">
                  {d.causes.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-slate-900">
                  Indian Garden & Farm Remedies
                </div>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4 leading-relaxed">
                  {d.treatments.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  Prevention Tips
                </div>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4 leading-relaxed">
                  {d.prevention.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
