import React, { useMemo } from "react";
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import { INDIAN_PLANTS } from "../data/indianPlants";
import type { PythonBackendStatus } from "../lib/pythonBackendClient";
import type { ScanDiagnosisRecord } from "../types/leaflens";
import type { NavPage } from "./SidebarLayout";

interface HomeDashboardViewProps {
  onNavigate: (page: NavPage) => void;
  onQuickTestPlant: (plantId: string) => void;
  scanHistory: ScanDiagnosisRecord[];
  onOpenResult: (scan: ScanDiagnosisRecord) => void;
  backendStatus: PythonBackendStatus;
}

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  onNavigate,
  onQuickTestPlant,
  scanHistory,
  onOpenResult,
  backendStatus,
}) => {
  const featuredPlants = useMemo(() => {
    const popularIds = ["mango", "guava", "hibiscus", "rose", "banana", "curry_leaves"];
    return popularIds
      .map((id) => INDIAN_PLANTS.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, []);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-semibold text-emerald-700 tracking-wide">
              Simple Indian Plant & Garden Helper
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Is your plant leaf healthy? Check in seconds.
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Take or upload a leaf photo for Mango, Guava, Hibiscus, Tomato, Curry Leaves, and 10 more Indian plants. LeafLens checks if your photo is clear, spots signs of disease, and explains how to care for your plant in plain language.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate("scanner")}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                Check a Leaf Now
              </button>
              <button
                type="button"
                onClick={() => onNavigate("about")}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <Cpu className="w-4 h-4 text-slate-600" aria-hidden="true" />
                {backendStatus.modelLoaded ? "View Backend Status" : "Backend & Model Status"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3 lg:w-80 shrink-0">
            {[
              {
                step: "1. Snap or Upload",
                desc: "Choose a clear leaf photo from your phone or computer.",
              },
              {
                step: "2. Automatic Photo Check",
                desc: "Makes sure the photo is not too blurry or dark.",
              },
              {
                step: "3. Easy Care Advice",
                desc: "See what is wrong and simple ways to fix it.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-[#f6f8f6] border border-slate-200 rounded-lg p-3"
              >
                <div className="text-xs font-semibold text-slate-900">{item.step}</div>
                <div className="text-xs text-slate-600 mt-0.5">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Indian Plants Covered</span>
            <Sprout className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {INDIAN_PLANTS.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Fruits, flowers, herbs & vegetables
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Your Saved Checks</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {scanHistory.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {scanHistory.length === 0
              ? "Try your first leaf check today"
              : `Last checked: ${scanHistory[0].plantName}`}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Local Python Model</span>
            <Cpu className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {backendStatus.state === "connected" && backendStatus.modelLoaded
              ? backendStatus.modelVersion || "Loaded"
              : backendStatus.state === "unavailable"
              ? "Offline"
              : backendStatus.state === "checking"
              ? "Checking..."
              : "Not Configured"}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {backendStatus.state === "connected" && backendStatus.modelLoaded
              ? `${
                  backendStatus.classes.length > 0
                    ? `${backendStatus.classes.length} classes`
                    : "Ready"
                } via local FastAPI`
              : backendStatus.state === "unavailable"
              ? "Python backend unavailable"
              : backendStatus.state === "checking"
              ? "Connecting to local Python API"
              : "Local model not configured"}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Photo Quality Guard</span>
            <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-800 mt-2">
            On
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Warns you if a photo is blurry or dark
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Popular Indian Plants to Try
              </h2>
              <p className="text-xs text-slate-500">
                Tap any plant below to test its leaf right away
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("plants")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
            >
              See All 15 <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {featuredPlants.map((plant) => (
              <button
                key={plant.id}
                type="button"
                onClick={() => onQuickTestPlant(plant.id)}
                className="text-left border border-slate-200 rounded-lg p-3 bg-[#f6f8f6] hover:bg-emerald-50/60 hover:border-emerald-300 transition-colors cursor-pointer space-y-2"
              >
                <img
                  src={plant.imageUrl}
                  alt={`${plant.commonName} real leaves`}
                  loading="lazy"
                  className="w-full h-28 object-cover rounded border border-slate-200 bg-slate-100"
                />
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {plant.commonName}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {plant.tamilName}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Leaf Checks
              </h2>
              {scanHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate("history")}
                  className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  View All
                </button>
              )}
            </div>

            {scanHistory.length === 0 ? (
              <div className="bg-[#f6f8f6] border border-slate-200 rounded-lg p-5 text-center space-y-2">
                <BookOpen className="w-6 h-6 text-slate-400 mx-auto" aria-hidden="true" />
                <p className="text-xs text-slate-600">
                  When you check a leaf, your results will be saved right here.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("scanner")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-md cursor-pointer"
                >
                  Check First Leaf
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {scanHistory.slice(0, 4).map((scan) => (
                  <button
                    key={scan.id}
                    type="button"
                    onClick={() => onOpenResult(scan)}
                    className="w-full text-left flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <img
                      src={scan.imageDataUrl}
                      alt={scan.plantName}
                      className="w-12 h-12 rounded object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {scan.plantName} · {scan.diseaseName}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {scan.healthStatus} · {(scan.confidence * 100).toFixed(0)}% match
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
            <strong>Good to know:</strong> This tool gives helpful early hints. For big farm decisions, always confirm with a local plant expert.
          </div>
        </section>
      </div>
    </div>
  );
};
