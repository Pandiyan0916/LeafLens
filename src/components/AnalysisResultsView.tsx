import React from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Cpu,
  ShieldAlert,
  Sparkles,
  Sprout,
  Stethoscope,
  XCircle,
} from "lucide-react";
import type { ScanDiagnosisRecord } from "../types/leaflens";

interface AnalysisResultsViewProps {
  result: ScanDiagnosisRecord | null;
  onScanAnother: () => void;
}

export const AnalysisResultsView: React.FC<AnalysisResultsViewProps> = ({
  result,
  onScanAnother,
}) => {
  if (!result) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4 max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
          <Stethoscope className="w-6 h-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold text-slate-900">No Leaf Checked Yet</h1>
        <p className="text-sm text-slate-600">
          Snap or upload a leaf photo first to see the backend prediction, confidence score, and class probabilities.
        </p>
        <button
          type="button"
          onClick={onScanAnother}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
        >
          <Camera className="w-4 h-4" aria-hidden="true" />
          Check a Leaf Now
        </button>
      </div>
    );
  }

  const isNotLeaf =
    result.isLeafSubject === false || result.visualCategory === "Unsupported";
  const isHealthy = !isNotLeaf && !result.abstained && result.healthStatus === "Healthy";
  const isUncertain = !isNotLeaf && (result.abstained || result.healthStatus === "Uncertain");

  const sortedProbabilities = Object.entries(result.probabilities || {}).sort(
    ([, a], [, b]) => b - a
  );

  return (
    <div className="space-y-6">
      {/* Visual Health Status Banner */}
      <section
        className={`rounded-xl border p-6 shadow-xs ${
          isNotLeaf
            ? "bg-rose-50 border-rose-200 text-rose-950"
            : isUncertain
            ? "bg-amber-50 border-amber-200 text-amber-950"
            : isHealthy
            ? "bg-emerald-50 border-emerald-200 text-emerald-950"
            : "bg-rose-50/70 border-rose-200 text-rose-950"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <img
              src={result.imageDataUrl}
              alt={result.plantName}
              className="w-20 h-20 rounded-lg object-cover border border-white shadow-xs shrink-0"
            />
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                {isNotLeaf ? (
                  <>
                    <XCircle className="w-4 h-4 text-rose-700" aria-hidden="true" />
                    Not a Leaf Image
                  </>
                ) : isUncertain ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-700" aria-hidden="true" />
                    Uncertain / Deferred Prediction
                  </>
                ) : isHealthy ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    Looks Healthy
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-rose-700" aria-hidden="true" />
                    Needs Care — Condition Detected
                  </>
                )}
              </div>

              <h1 className="text-2xl font-bold text-slate-900">
                {isNotLeaf
                  ? "No Clear Plant Leaf Detected"
                  : `${result.plantName} — ${isUncertain ? "Uncertain" : result.diseaseName}`}
              </h1>

              <p className="text-xs text-slate-700">
                Checked {new Date(result.timestamp).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="bg-white/90 border border-slate-200 rounded-lg p-4 md:w-56 shrink-0">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>{isNotLeaf ? "Leaf Match Score" : "Model Confidence"}</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {isNotLeaf
                  ? `${((result.leafPresenceScore ?? result.confidence) * 100).toFixed(0)}%`
                  : `${(result.confidence * 100).toFixed(1)}%`}
              </span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden mt-2">
              <div
                className={`h-full ${
                  isNotLeaf
                    ? "bg-rose-600"
                    : isUncertain
                    ? "bg-amber-500"
                    : isHealthy
                    ? "bg-emerald-600"
                    : "bg-rose-600"
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    (isNotLeaf ? result.leafPresenceScore ?? result.confidence : result.confidence) *
                      100
                  )}%`,
                }}
              />
            </div>
            <button
              type="button"
              onClick={onScanAnother}
              className="mt-3 w-full py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200 cursor-pointer"
            >
              {isNotLeaf ? "Upload a Leaf Photo" : "Check Another Leaf"}
            </button>
          </div>
        </div>

        {result.abstained && result.abstainReason && (
          <div className="mt-4 bg-white/90 border border-amber-300 rounded-lg p-3 text-xs text-amber-950">
            <strong>{isNotLeaf ? "Why this was flagged:" : "Why prediction was deferred:"}</strong>{" "}
            {result.abstainReason}
          </div>
        )}
      </section>

      {isNotLeaf ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Camera className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              How to Take a Clear Leaf Photo
            </h2>
            <ul className="space-y-2 text-xs text-slate-700 list-disc pl-4 leading-relaxed">
              <li>Hold the camera 15–25 cm away and tap your screen to focus directly on one leaf.</li>
              <li>Avoid blurry background light circles (bokeh) — the leaf veins and edges must look sharp.</li>
              <li>Use bright natural daylight without harsh flash glare or deep shadows.</li>
              <li>Make sure at least half of the frame shows the actual plant leaf surface.</li>
            </ul>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              Photo Diagnostics
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#f6f8f6] border border-slate-200 rounded-lg p-3">
                <div className="text-slate-500">Sharpness Score</div>
                <div className="font-mono font-bold text-slate-900 mt-0.5">
                  {result.quality.laplacianVariance.toFixed(1)}
                </div>
              </div>
              <div className="bg-[#f6f8f6] border border-slate-200 rounded-lg p-3">
                <div className="text-slate-500">Brightness</div>
                <div className="font-mono font-bold text-slate-900 mt-0.5">
                  {(result.quality.meanLuminance * 100).toFixed(0)}%
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              LeafLens will not guess a plant disease when the image does not show a focused leaf. Try uploading another leaf photo.
            </p>
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  What We See on the Leaf
                </h2>
                {result.visibleSymptoms.length > 0 ? (
                  <ul className="space-y-2 text-xs text-slate-700 list-disc pl-4 leading-relaxed">
                    {result.visibleSymptoms.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">
                    No symptom notes provided by the local backend for {result.visualCategory}.
                  </p>
                )}
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Sprout className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  Why This Happens
                </h2>
                {result.possibleCauses.length > 0 ? (
                  <ul className="space-y-2 text-xs text-slate-700 list-disc pl-4 leading-relaxed">
                    {result.possibleCauses.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">
                    No cause notes provided by the local backend.
                  </p>
                )}
              </section>
            </div>

            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                How to Treat &amp; Prevent It
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
                <div className="space-y-2">
                  <div className="font-semibold text-slate-800">What to Do Now</div>
                  {result.recommendedTreatments.length > 0 ? (
                    <ul className="space-y-1.5 text-slate-700 list-disc pl-4 leading-relaxed">
                      {result.recommendedTreatments.map((t, idx) => (
                        <li key={idx}>{t}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500">
                      Consult your Disease Guide or local agricultural advisor for treatment steps.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="font-semibold text-slate-800">How to Stop It Returning</div>
                  {result.preventionTips.length > 0 ? (
                    <ul className="space-y-1.5 text-slate-700 list-disc pl-4 leading-relaxed">
                      {result.preventionTips.map((p, idx) => (
                        <li key={idx}>{p}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500">
                      Follow standard hygiene, pruning, and watering practices for your crop.
                    </p>
                  )}
                </div>
              </div>
            </section>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Class Probabilities
                </h2>
                {sortedProbabilities.length > 0 && (
                  <span className="text-[11px] font-mono text-slate-500">
                    {sortedProbabilities.length} classes
                  </span>
                )}
              </div>

              {sortedProbabilities.length > 0 ? (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {sortedProbabilities.map(([cat, prob]) => {
                    const isTop = result.visualCategory === cat;
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between gap-2 text-xs">
                          <span
                            className={`truncate ${
                              isTop ? "font-semibold text-slate-900" : "text-slate-600"
                            }`}
                          >
                            {cat}
                          </span>
                          <span className="font-mono tabular-nums text-slate-800 shrink-0">
                            {(prob * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${isTop ? "bg-emerald-700" : "bg-slate-300"}`}
                            style={{ width: `${Math.min(100, prob * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No per-class probability map was returned by the backend.
                </p>
              )}

              {result.diagnosticNotes && (
                <p className="text-xs text-slate-600 bg-[#f6f8f6] border border-slate-200 rounded-lg p-3 leading-relaxed">
                  {result.diagnosticNotes}
                </p>
              )}
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Cpu className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                Inference Source
              </div>
              <div className="text-xs text-slate-700 space-y-1">
                <div>
                  Engine: <strong className="text-slate-900">{result.inferenceEngine}</strong>
                </div>
                {result.modelVersion && (
                  <div>
                    Model version:{" "}
                    <span className="font-mono text-slate-900">{result.modelVersion}</span>
                  </div>
                )}
              </div>
            </section>

            <section className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-amber-950">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Note:</strong> LeafLens gives helpful first guidance, not a final farm diagnosis. Check with a local plant expert or Krishi Vigyan Kendra before spraying major crops.
              </span>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

