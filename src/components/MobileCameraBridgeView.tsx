import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  Leaf,
  Loader2,
  RefreshCw,
  Smartphone,
  WifiOff,
  XCircle,
} from "lucide-react";

interface MobileCameraBridgeViewProps {
  sessionId: string;
}

export const MobileCameraBridgeView: React.FC<MobileCameraBridgeViewProps> = ({
  sessionId,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCamRef = useRef<HTMLInputElement | null>(null);
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

  const supportsLiveWebCam =
    typeof window !== "undefined" &&
    (window.isSecureContext ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1") &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [connectStatus, setConnectStatus] = useState<
    "connecting" | "connected" | "expired" | "unreachable"
  >("connecting");
  const [sending, setSending] = useState(false);
  const [sentCount, setSentCount] = useState(0);
  const [lastPreviewUrl, setLastPreviewUrl] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  const connectToDesktop = useCallback(() => {
    setConnectStatus("connecting");
    fetch(`/api/mobile-cam/session/${encodeURIComponent(sessionId)}/connect`, {
      method: "POST",
    })
      .then((res) => {
        if (res.ok) {
          setConnectStatus("connected");
        } else if (res.status === 404 || res.status === 400) {
          setConnectStatus("expired");
        } else {
          setConnectStatus("unreachable");
        }
      })
      .catch(() => setConnectStatus("unreachable"));
  }, [sessionId]);

  useEffect(() => {
    connectToDesktop();
  }, [connectToDesktop]);

  useEffect(() => {
    if (!supportsLiveWebCam) return;

    let active = true;
    const stopCurrent = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };

    const startCam = async () => {
      stopCurrent();
      setCameraReady(false);
      setCameraError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 } },
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
      } catch {
        if (active) {
          setCameraError(
            "Live browser camera permission was declined. Use the Phone Camera button below instead."
          );
        }
      }
    };

    startCam();
    return () => {
      active = false;
      stopCurrent();
    };
  }, [facingMode, supportsLiveWebCam]);

  const sendScaledCanvasToDesktop = async (source: HTMLVideoElement | HTMLImageElement) => {
    setSending(true);
    setSendError(null);
    try {
      const srcW =
        source instanceof HTMLVideoElement
          ? source.videoWidth || 1280
          : source.naturalWidth || 1280;
      const srcH =
        source instanceof HTMLVideoElement
          ? source.videoHeight || 960
          : source.naturalHeight || 960;

      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
      const w = Math.max(1, Math.round(srcW * scale));
      const h = Math.max(1, Math.round(srcH * scale));

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not prepare photo.");
      ctx.drawImage(source, 0, 0, w, h);

      const imageDataUrl = canvas.toDataURL("image/jpeg", 0.88);
      const resp = await fetch(
        `/api/mobile-cam/session/${encodeURIComponent(sessionId)}/photo`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageDataUrl }),
        }
      );
      const data = await resp.json();
      if (!resp.ok) {
        if (resp.status === 404) setConnectStatus("expired");
        throw new Error(data.error || "Could not send photo.");
      }

      setLastPreviewUrl(imageDataUrl);
      setSentCount((c) => c + 1);
      setConnectStatus("connected");
    } catch (err: unknown) {
      setSendError(err instanceof Error ? err.message : "Failed to send photo.");
    } finally {
      setSending(false);
    }
  };

  const handleSnapLive = () => {
    if (!videoRef.current) return;
    sendScaledCanvasToDesktop(videoRef.current);
  };

  const handleNativeFile = (file: File) => {
    setSending(true);
    setSendError(null);
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      sendScaledCanvasToDesktop(img).finally(() => URL.revokeObjectURL(objUrl));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      setSending(false);
      setSendError("Could not open that photo. Please try taking another shot.");
    };
    img.src = objUrl;
  };

  return (
    <div className="min-h-screen bg-[#f6f8f6] text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
            <Leaf className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">LeafLens Phone Camera</div>
            <div className="text-[11px] text-slate-500">
              Code <span className="font-mono font-semibold">{sessionId}</span>
            </div>
          </div>
        </div>

        <div
          className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${
            connectStatus === "connected"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : connectStatus === "expired" || connectStatus === "unreachable"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-amber-50 border-amber-200 text-amber-800"
          }`}
        >
          {connectStatus === "connected"
            ? "Linked to Computer"
            : connectStatus === "expired"
            ? "Session Expired"
            : connectStatus === "unreachable"
            ? "Cannot Reach Computer"
            : "Connecting..."}
        </div>
      </header>

      <main className="flex-1 p-4 max-w-md w-full mx-auto space-y-4">
        {connectStatus === "expired" ? (
          <div className="bg-white border border-rose-200 rounded-xl p-6 text-center space-y-3">
            <XCircle className="w-10 h-10 text-rose-600 mx-auto" aria-hidden="true" />
            <h1 className="text-base font-bold text-slate-900">QR Session Expired</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              This camera link is no longer active. Click <strong>Open Camera</strong> on your computer to generate a fresh QR code and scan it again.
            </p>
          </div>
        ) : connectStatus === "unreachable" ? (
          <div className="bg-white border border-amber-200 rounded-xl p-6 text-center space-y-3">
            <WifiOff className="w-10 h-10 text-amber-600 mx-auto" aria-hidden="true" />
            <h1 className="text-base font-bold text-slate-900">Could Not Connect to Computer</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Make sure your phone and VS Code computer are on the <strong>same Wi-Fi network</strong>, and allow Node.js / port 3000 through your computer&apos;s firewall (or use a VS Code Dev Tunnel URL).
            </p>
            <button
              type="button"
              onClick={connectToDesktop}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry Connection
            </button>
          </div>
        ) : (
          <>
            {sentCount > 0 && lastPreviewUrl && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-3">
                <img
                  src={lastPreviewUrl}
                  alt="Sent leaf"
                  className="w-14 h-14 rounded-lg object-cover border border-white shadow-xs shrink-0"
                />
                <div className="text-xs text-emerald-950 space-y-0.5">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    Photo sent to your computer!
                  </div>
                  <p className="text-emerald-800">
                    Check your computer screen to scan the leaf, or snap another photo below.
                  </p>
                </div>
              </div>
            )}

            {sendError && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800">
                {sendError}
              </div>
            )}

            {supportsLiveWebCam && (
              <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    Live Phone Camera
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((m) => (m === "environment" ? "user" : "environment"))
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-md cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" aria-hidden="true" />
                    Flip
                  </button>
                </div>

                {cameraError ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
                    {cameraError}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="relative rounded-xl overflow-hidden bg-slate-900 aspect-[4/3]">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />
                      {!cameraReady && (
                        <div className="absolute inset-0 flex items-center justify-center text-xs text-white gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          Starting phone camera...
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!cameraReady || sending}
                      onClick={handleSnapLive}
                      className="w-full py-3.5 px-4 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {sending ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Camera className="w-4 h-4" aria-hidden="true" />
                      )}
                      {sending ? "Sending to Computer..." : "Snap & Send to Computer"}
                    </button>
                  </div>
                )}
              </section>
            )}

            <section className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
              <div className="space-y-1">
                <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  {supportsLiveWebCam
                    ? "Or Use Native Phone Camera (Sharpest Focus)"
                    : "Take a Leaf Photo with Your Phone Camera"}
                </div>
                {!supportsLiveWebCam && (
                  <p className="text-xs text-slate-600">
                    Connected over local Wi-Fi — tap below to open your phone&apos;s camera app directly and send the photo to your computer.
                  </p>
                )}
              </div>

              <input
                ref={nativeCamRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleNativeFile(f);
                  e.target.value = "";
                }}
                className="sr-only"
              />
              <input
                ref={galleryFileRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleNativeFile(f);
                  e.target.value = "";
                }}
                className="sr-only"
              />

              <button
                type="button"
                disabled={sending}
                onClick={() => nativeCamRef.current?.click()}
                className={`w-full py-3.5 px-4 text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer ${
                  supportsLiveWebCam
                    ? "text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200"
                    : "text-white bg-emerald-700 hover:bg-emerald-800 shadow-xs"
                }`}
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="w-4 h-4" aria-hidden="true" />
                )}
                {sending ? "Sending to Computer..." : "Open Phone Camera & Snap Leaf"}
              </button>

              <button
                type="button"
                disabled={sending}
                onClick={() => galleryFileRef.current?.click()}
                className="w-full py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" aria-hidden="true" />
                Choose Leaf Photo from Gallery
              </button>
            </section>
          </>
        )}
      </main>
    </div>
  );
};
