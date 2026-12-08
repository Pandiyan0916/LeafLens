import React, { useState } from "react";
import {
  BookOpen,
  Camera,
  ClipboardCheck,
  Cpu,
  History,
  Home,
  Leaf,
  Menu,
  Sprout,
  X,
} from "lucide-react";

import type { PythonBackendStatus } from "../lib/pythonBackendClient";

export type NavPage =
  | "home"
  | "scanner"
  | "results"
  | "plants"
  | "diseases"
  | "history"
  | "about";

interface SidebarLayoutProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  hasActiveResult: boolean;
  historyCount: number;
  backendStatus: PythonBackendStatus;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "scanner", label: "Check a Leaf", icon: Camera },
  { id: "results", label: "Results", icon: ClipboardCheck },
  { id: "plants", label: "15 Plants", icon: Sprout },
  { id: "diseases", label: "Care Guide", icon: BookOpen },
  { id: "history", label: "Saved Scans", icon: History },
  { id: "about", label: "Model & Info", icon: Cpu },
];

const PAGE_TITLES: Record<NavPage, string> = {
  home: "Home",
  scanner: "Check a Leaf",
  results: "Your Leaf Results",
  plants: "15 Indian Plants",
  diseases: "Simple Care Guide",
  history: "Saved Scans",
  about: "Model Training & Project Info",
};

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  activePage,
  onSelectPage,
  hasActiveResult,
  historyCount,
  backendStatus,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (page: NavPage) => {
    onSelectPage(page);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
          <Leaf className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="text-base font-bold tracking-tight text-slate-900 font-display whitespace-nowrap">
            LeafLens
          </div>
          <div className="text-[11px] text-slate-500 whitespace-nowrap">
            Plant Health Helper
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Sidebar navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-emerald-50 text-emerald-900"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? "text-emerald-700" : "text-slate-400"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>

              {item.id === "history" && historyCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {historyCount}
                </span>
              )}
              {item.id === "results" && hasActiveResult && (
                <span className="text-[11px] font-medium text-emerald-700">
                  Ready
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Status Summary */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-500">Python Model</span>
          <span
            className={`font-semibold text-right ${
              backendStatus.state === "connected" && backendStatus.modelLoaded
                ? "text-emerald-700"
                : backendStatus.state === "unavailable"
                ? "text-rose-700"
                : "text-amber-700"
            }`}
          >
            {backendStatus.state === "connected" && backendStatus.modelLoaded
              ? "Ready"
              : backendStatus.state === "unavailable"
              ? "Backend Unavailable"
              : backendStatus.state === "checking"
              ? "Checking..."
              : "Not Configured"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Classes</span>
          <span className="font-mono font-semibold text-slate-800">
            {backendStatus.classes.length > 0
              ? `${backendStatus.classes.length} loaded`
              : "Not loaded"}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f6f8f6] text-slate-900">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-3 p-1.5 rounded-md text-slate-500 hover:text-slate-900"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline">LeafLens</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h2 className="font-semibold text-slate-900 truncate">
                {PAGE_TITLES[activePage]}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick("scanner")}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              Check a Leaf
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-6">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 no-print">
          <span>LeafLens · Simple Plant &amp; Leaf Health Helper</span>
          <span>
            Helpful first guidance — always confirm with a local plant expert before spraying major crops
          </span>
        </footer>
      </div>
    </div>
  );
};
