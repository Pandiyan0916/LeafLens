import React, { useMemo, useState } from "react";
import { Camera, Search } from "lucide-react";
import { INDIAN_PLANTS, type IndianPlantProfile } from "../data/indianPlants";

interface PlantLibraryViewProps {
  onTestPlantInScanner: (plantId: string) => void;
}

type CategoryFilter = "All" | IndianPlantProfile["category"];

export const PlantLibraryView: React.FC<PlantLibraryViewProps> = ({
  onTestPlantInScanner,
}) => {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("All");

  const filteredPlants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INDIAN_PLANTS.filter((p) => {
      if (categoryFilter !== "All" && p.category !== categoryFilter) return false;
      if (q) {
        const hay = `${p.commonName} ${p.tamilName} ${p.scientificName} ${p.commonDiseases.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [search, categoryFilter]);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            15 Indian Plants You Can Check
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Browse Indian fruit trees, flowers, vegetables, and herbs—or test any leaf right away.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search plant or disease..."
              className="text-xs border border-slate-200 rounded-lg pl-8 pr-3 py-2 w-52 text-slate-800"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
            aria-label="Filter plant category"
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-800"
          >
            <option value="All">All Categories (15)</option>
            <option value="Fruit Tree">Fruit Trees</option>
            <option value="Flowering Ornamental">Flowering Ornamentals</option>
            <option value="Vegetable Crop">Vegetable Crops</option>
            <option value="Medicinal & Herb">Medicinal & Herbs</option>
          </select>
        </div>
      </section>

      {filteredPlants.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No Indian plants match your filter. Try clearing the search box.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPlants.map((plant) => (
            <article
              key={plant.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  <img
                    src={plant.imageUrl}
                    alt={`${plant.commonName} real leaves`}
                    loading="lazy"
                    className="w-20 h-20 rounded-lg object-cover bg-slate-100 border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-emerald-700 font-medium">
                      {plant.category}
                    </div>
                    <h2 className="text-base font-bold text-slate-900">
                      {plant.commonName}
                    </h2>
                    <div className="text-xs text-slate-500">
                      {plant.tamilName} · <em>{plant.scientificName}</em>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {plant.careSummary}
                </p>

                <div className="text-xs space-y-1">
                  <div className="font-semibold text-slate-800">Common Indian Diseases:</div>
                  <div className="text-slate-600">
                    {plant.commonDiseases.join(" · ")}
                  </div>
                </div>

                <div className="text-xs text-slate-600 bg-[#f6f8f6] border border-slate-200 rounded-lg p-2.5">
                  <strong className="text-slate-800">Soil & Watering:</strong>{" "}
                  {plant.soilAndWater}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onTestPlantInScanner(plant.id)}
                className="w-full py-2 px-3 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                Scan {plant.commonName} Sample
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
