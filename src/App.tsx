import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { SidebarLayout, type NavPage } from "./components/SidebarLayout";
import { HomeDashboardView } from "./components/HomeDashboardView";
import { LeafScannerView } from "./components/LeafScannerView";
import { AnalysisResultsView } from "./components/AnalysisResultsView";
import { PlantLibraryView } from "./components/PlantLibraryView";
import { DiseaseGuideView } from "./components/DiseaseGuideView";
import { ScanHistoryView } from "./components/ScanHistoryView";
import { AboutMlLabView } from "./components/AboutMlLabView";
import { MobileCameraBridgeView } from "./components/MobileCameraBridgeView";
import {
  checkPythonBackendHealth,
  PYTHON_BACKEND_URL,
  type PythonBackendStatus,
} from "./lib/pythonBackendClient";
import type { ScanDiagnosisRecord } from "./types/leaflens";

const HISTORY_STORAGE_KEY = "leaflens_scan_history_v1";

export default function App() {
  const mobileCamId =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("mobileCam")?.trim().toUpperCase() || null
      : null;

  if (mobileCamId && /^[A-Z0-9]{6,12}$/.test(mobileCamId)) {
    return <MobileCameraBridgeView sessionId={mobileCamId} />;
  }

  return <DesktopLeafLensApp />;
}

function DesktopLeafLensApp() {
  const [activePage, setActivePage] = useState<NavPage>("home");
  const [selectedPlantId, setSelectedPlantId] = useState<string>("mango");
  const [confidenceThreshold] = useState<number>(0.52);
  const [enforceQualityGate] = useState<boolean>(true);
  const [backendStatus, setBackendStatus] = useState<PythonBackendStatus>({
    state: "checking",
    backendUrl: PYTHON_BACKEND_URL,
    online: false,
    modelLoaded: false,
    modelVersion: null,
    species: [],
    classes: [],
    message: "Checking local Python backend...",
    checkedAt: "",
  });
  const [activeResult, setActiveResult] = useState<ScanDiagnosisRecord | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [scanHistory, setScanHistory] = useState<ScanDiagnosisRecord[]>(() => {
    try {
      const raw =
        localStorage.getItem(HISTORY_STORAGE_KEY) ||
        localStorage.getItem("leafcare_scan_history_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const refreshBackendStatus = useCallback(async () => {
    setBackendStatus((prev) => ({
      ...prev,
      state: "checking",
      message: "Checking local Python backend...",
    }));
    const next = await checkPythonBackendHealth();
    setBackendStatus(next);
    return next;
  }, []);

  useEffect(() => {
    let cancelled = false;
    checkPythonBackendHealth().then((status) => {
      if (!cancelled) {
        setBackendStatus(status);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(scanHistory.slice(0, 20)));
    } catch {
      // Ignore quota errors
    }
  }, [scanHistory]);

  const notify = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleQuickTestPlant = (plantId: string) => {
    setSelectedPlantId(plantId);
    setActivePage("scanner");
  };

  const handleScanComplete = (diagnosis: ScanDiagnosisRecord) => {
    setActiveResult(diagnosis);
    setScanHistory((prev) => [diagnosis, ...prev.slice(0, 19)]);
    setActivePage("results");
    notify(`Leaf check done: ${diagnosis.plantName}`);
  };

  const handleOpenResult = (scan: ScanDiagnosisRecord) => {
    setActiveResult(scan);
    setActivePage("results");
  };

  const handleClearHistory = () => {
    setScanHistory([]);
    notify("Saved leaf checks cleared");
  };

  return (
    <SidebarLayout
      activePage={activePage}
      onSelectPage={setActivePage}
      hasActiveResult={Boolean(activeResult)}
      historyCount={scanHistory.length}
      backendStatus={backendStatus}
    >
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2 no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {activePage === "home" && (
        <HomeDashboardView
          onNavigate={setActivePage}
          onQuickTestPlant={handleQuickTestPlant}
          scanHistory={scanHistory}
          onOpenResult={handleOpenResult}
          backendStatus={backendStatus}
        />
      )}

      {activePage === "scanner" && (
        <LeafScannerView
          selectedPlantId={selectedPlantId}
          onSelectPlantId={setSelectedPlantId}
          confidenceThreshold={confidenceThreshold}
          enforceQualityGate={enforceQualityGate}
          backendStatus={backendStatus}
          onRefreshBackendStatus={refreshBackendStatus}
          onScanComplete={handleScanComplete}
        />
      )}

      {activePage === "results" && (
        <AnalysisResultsView
          result={activeResult}
          onScanAnother={() => setActivePage("scanner")}
        />
      )}

      {activePage === "plants" && (
        <PlantLibraryView onTestPlantInScanner={handleQuickTestPlant} />
      )}

      {activePage === "diseases" && <DiseaseGuideView />}

      {activePage === "history" && (
        <ScanHistoryView
          history={scanHistory}
          onOpenScan={handleOpenResult}
          onClearHistory={handleClearHistory}
          onGoToScanner={() => setActivePage("scanner")}
        />
      )}

      {activePage === "about" && (
        <AboutMlLabView
          backendStatus={backendStatus}
          onRefreshBackendStatus={refreshBackendStatus}
        />
      )}
    </SidebarLayout>
  );
}

