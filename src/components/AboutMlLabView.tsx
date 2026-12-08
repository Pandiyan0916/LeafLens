import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  RefreshCw,
  Server,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { PythonBackendStatus } from "../lib/pythonBackendClient";

interface AboutMlLabViewProps {
  backendStatus: PythonBackendStatus;
  onRefreshBackendStatus: () => Promise<PythonBackendStatus>;
}

export const AboutMlLabView: React.FC<AboutMlLabViewProps> = ({
  backendStatus,
  onRefreshBackendStatus,
}) => {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshBackendStatus();
    } finally {
      setRefreshing(false);
    }
  };

  const isReady = backendStatus.state === "connected" && backendStatus.modelLoaded;
  const isOffline = backendStatus.state === "unavailable";

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <h1 className="text-xl font-bold text-slate-900">
              Local Python Backend &amp; Model Status
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              This frontend connects strictly to your local Python FastAPI inference service over loopback. Model training, preprocessing, and dataset management remain in your separate local Python project—no images are uploaded to external services.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-600 bg-[#f6f8f6] border border-slate-200 rounded-lg px-3.5 py-2.5 shrink-0">
            Endpoint: {backendStatus.backendUrl}
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              Backend Connection &amp; Saved Model Check
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Verifies <code className="font-mono bg-slate-100 px-1 rounded">GET /health</code> on your local FastAPI server and confirms whether a real trained model is loaded.
            </p>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            {refreshing ? "Checking..." : "Check Backend Status"}
          </button>
        </div>

        <div
          className={`rounded-lg border p-4 text-xs space-y-2 ${
            isReady
              ? "bg-emerald-50 border-emerald-200 text-emerald-950"
              : isOffline
              ? "bg-rose-50 border-rose-200 text-rose-950"
              : "bg-amber-50 border-amber-200 text-amber-950"
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {isReady ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                Python Backend Connected — Trained Model Loaded
              </>
            ) : isOffline ? (
              <>
                <XCircle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                Python Backend Unavailable
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                Local model not configured
              </>
            )}
          </div>
          <p className="leading-relaxed">{backendStatus.message}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-[#f6f8f6] border border-slate-200 rounded-lg p-3.5">
            <div className="text-xs text-slate-500">Backend Status</div>
            <div className="text-base font-bold font-mono text-slate-900 mt-1">
              {backendStatus.online ? "Online" : "Unavailable"}
            </div>
          </div>
          <div className="bg-[#f6f8f6] border border-slate-200 rounded-lg p-3.5">
            <div className="text-xs text-slate-500">Saved Model Loaded</div>
            <div className="text-base font-bold font-mono text-slate-900 mt-1">
              {backendStatus.modelLoaded
                ? backendStatus.modelVersion || "Yes"
                : "Not configured"}
            </div>
          </div>
          <div className="bg-[#f6f8f6] border border-slate-200 rounded-lg p-3.5">
            <div className="text-xs text-slate-500">Configured Condition Classes</div>
            <div className="text-base font-bold font-mono text-slate-900 mt-1">
              {backendStatus.classes.length > 0
                ? `${backendStatus.classes.length} classes`
                : "Pending backend"}
            </div>
          </div>
        </div>

        {(backendStatus.species.length > 0 || backendStatus.classes.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {backendStatus.species.length > 0 && (
              <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="font-semibold text-slate-900">
                  Species Reported by Backend ({backendStatus.species.length})
                </div>
                <div className="text-slate-700 font-mono leading-relaxed">
                  {backendStatus.species.join(" · ")}
                </div>
              </div>
            )}
            {backendStatus.classes.length > 0 && (
              <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="font-semibold text-slate-900">
                  Condition Taxonomy Reported by Backend ({backendStatus.classes.length})
                </div>
                <div className="text-slate-700 font-mono leading-relaxed">
                  {backendStatus.classes.join(" · ")}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            Local Integration Architecture &amp; Privacy Rules
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            How the React frontend communicates with your local Python FastAPI server
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-700 leading-relaxed">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              1. Local Inference Contract
            </h3>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                <strong>Health Check:</strong> <code className="font-mono bg-slate-100 px-1 rounded">GET {backendStatus.backendUrl}/health</code> checks whether the Python API is running and whether a real trained model is loaded (<code className="font-mono bg-slate-100 px-1 rounded">model_loaded: true</code>).
              </li>
              <li>
                <strong>Prediction Request:</strong> <code className="font-mono bg-slate-100 px-1 rounded">POST {backendStatus.backendUrl}/predict</code> sends the selected image via <code className="font-mono bg-slate-100 px-1 rounded">multipart/form-data</code> (<code className="font-mono bg-slate-100 px-1 rounded">file</code> field).
              </li>
              <li>
                <strong>No Synthetic Fallback:</strong> If the Python server is offline or no model is loaded, LeafLens displays an explicit status error instead of substituting synthetic predictions.
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">2. Running Locally</h3>
            <p>
              <strong>Frontend URL Variable:</strong> Set <code className="font-mono bg-slate-100 px-1 rounded">VITE_PYTHON_API_URL</code> in <code className="font-mono bg-slate-100 px-1 rounded">.env</code> (defaults to <code className="font-mono bg-slate-100 px-1 rounded">http://127.0.0.1:8000</code> in development).
            </p>
            <p>
              <strong>Commands:</strong> Start your local Python FastAPI service on port <code className="font-mono bg-slate-100 px-1 rounded">8000</code> (with CORS enabled for <code className="font-mono bg-slate-100 px-1 rounded">http://localhost:3000</code>), and run <code className="font-mono bg-slate-100 px-1 rounded">npm run dev</code> for the React frontend on port <code className="font-mono bg-slate-100 px-1 rounded">3000</code>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

