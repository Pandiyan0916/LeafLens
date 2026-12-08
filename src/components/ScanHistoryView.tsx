import React from "react";
import { ArrowUpRight, Camera, Download, History, Trash2 } from "lucide-react";
import type { ScanDiagnosisRecord } from "../types/leaflens";

interface ScanHistoryViewProps {
  history: ScanDiagnosisRecord[];
  onOpenScan: (scan: ScanDiagnosisRecord) => void;
  onClearHistory: () => void;
  onGoToScanner: () => void;
}

export const ScanHistoryView: React.FC<ScanHistoryViewProps> = ({
  history,
  onOpenScan,
  onClearHistory,
  onGoToScanner,
}) => {
  const handleExportHistory = () => {
    const clean = history.map(({ imageDataUrl: _omit, ...rest }) => rest);
    const blob = new Blob([JSON.stringify(clean, null, 2)], {
      type: "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "leaflens_scan_history.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Your Saved Leaf Checks</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Past leaf checks saved in your browser. Click any item to view its care tips again.
          </p>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportHistory}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Save List
            </button>
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear All
            </button>
          </div>
        )}
      </section>

      {history.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4 max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <History className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">No Saved Checks Yet</h2>
          <p className="text-sm text-slate-600">
            After you check a leaf, your result and care advice will appear here automatically.
          </p>
          <button
            type="button"
            onClick={onGoToScanner}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            Check Your First Leaf
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {history.map((scan) => (
            <button
              key={scan.id}
              type="button"
              onClick={() => onOpenScan(scan)}
              className="text-left bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-emerald-400 transition-colors cursor-pointer flex items-start gap-3.5"
            >
              <img
                src={scan.imageDataUrl}
                alt={scan.plantName}
                className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 truncate">
                    {scan.plantName}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                </div>
                <div className="text-xs font-medium text-slate-700 truncate">
                  {scan.isLeafSubject === false || scan.visualCategory === "Unsupported"
                    ? "Not a Leaf Photo"
                    : scan.abstained
                    ? "Uncertain / Held Back"
                    : scan.diseaseName}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span
                    className={`font-semibold ${
                      scan.isLeafSubject === false || scan.visualCategory === "Unsupported"
                        ? "text-rose-700"
                        : scan.abstained
                        ? "text-amber-700"
                        : scan.healthStatus === "Healthy"
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }`}
                  >
                    {scan.isLeafSubject === false || scan.visualCategory === "Unsupported"
                      ? "Not a Leaf"
                      : scan.healthStatus}
                  </span>
                  <span className="font-mono tabular-nums">
                    {(scan.confidence * 100).toFixed(0)}%{" "}
                    {scan.isLeafSubject === false ? "match" : "conf"} ·{" "}
                    {new Date(scan.timestamp).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
