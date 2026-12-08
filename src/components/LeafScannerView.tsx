import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Laptop,
  Loader2,
  QrCode,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Sliders,
  Smartphone,
  Upload,
  Video,
  VideoOff,
  XCircle,
} from "lucide-react";
import { INDIAN_PLANTS } from "../data/indianPlants";
import {
  centerCropAndResizeTo224,
  LIGHTING_PRESETS,
} from "../lib/leafRenderer";
import {
  predictWithPythonBackend,
  PythonBackendError,
  type PythonBackendErrorKind,
  type PythonBackendStatus,
} from "../lib/pythonBackendClient";
import {
  analyzeImagePixels,
  PREPROCESSING_SPEC,
} from "../lib/visionBaseline";
import type {
  PerturbationParams,
  QualityMetrics,
  ScanDiagnosisRecord,
} from "../types/leaflens";

interface LeafScannerViewProps {
  selectedPlantId: string;
  onSelectPlantId: (id: string) => void;
  confidenceThreshold: number;
  enforceQualityGate: boolean;
  backendStatus: PythonBackendStatus;
  onRefreshBackendStatus: () => Promise<PythonBackendStatus>;
  onScanComplete: (diagnosis: ScanDiagnosisRecord) => void;
}

export const LeafScannerView: React.FC<LeafScannerViewProps> = ({
  selectedPlantId,
  onSelectPlantId,
  confidenceThreshold,
  enforceQualityGate,
  backendStatus,
  onRefreshBackendStatus,
  onScanComplete,
}) => {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const uploadedObjectUrlRef = useRef<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const lastPhotoCounterRef = useRef<number>(0);

  const selectedPlant = useMemo(
    () => INDIAN_PLANTS.find((p) => p.id === selectedPlantId) || INDIAN_PLANTS[0],
    [selectedPlantId]
  );

  const [uploadedImage, setUploadedImage] = useState<{
    name: string;
    imgElement: HTMLImageElement;
    blob: Blob;
  } | null>(null);
  const [sampleImage, setSampleImage] = useState<{
    plantId: string;
    imgElement: HTMLImageElement;
  } | null>(null);
  const [plantHint, setPlantHint] = useState<string>("Auto-detect");

  const [cameraPanelOpen, setCameraPanelOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState<"qr" | "integrated">("qr");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");

  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

  const [lanCandidates, setLanCandidates] = useState<
    Array<{ interfaceName: string; address: string; url: string; isLikelyVirtual: boolean }>
  >([]);
  const [selectedOrigin, setSelectedOrigin] = useState<string>(
    typeof window !== "undefined" ? window.location.origin : ""
  );
  const [customOriginInput, setCustomOriginInput] = useState<string>("");

  const [mobileSessionId, setMobileSessionId] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [mobileJoinUrl, setMobileJoinUrl] = useState<string>("");
  const [mobileStatus, setMobileStatus] = useState<
    "creating" | "waiting" | "connected" | "error"
  >("creating");
  const [mobileError, setMobileError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [phonePhotoNotice, setPhonePhotoNotice] = useState<string | null>(null);

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [showLightSim, setShowLightSim] = useState(false);
  const [perturbation, setPerturbation] = useState<PerturbationParams>({
    brightnessGain: 1.0,
    kelvinTemp: 5800,
    blurRadiusPx: 0,
    bgClutterLevel: 0.14,
  });

  const [isScanning, setIsScanning] = useState(false);
  const [isCheckingBackend, setIsCheckingBackend] = useState(false);
  const [scanStageText, setScanStageText] = useState("");
  const [scanError, setScanError] = useState<{
    kind: PythonBackendErrorKind | "no_image";
    message: string;
  } | null>(null);

  const [pixelSnapshot, setPixelSnapshot] = useState<{
    quality: QualityMetrics;
    dataUrl: string;
  } | null>(null);

  const stopWebcamStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const teardownMobileListeners = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const closeMobileSession = useCallback(
    (idToDelete: string | null) => {
      teardownMobileListeners();
      if (idToDelete) {
        fetch(`/api/mobile-cam/session/${encodeURIComponent(idToDelete)}`, {
          method: "DELETE",
          keepalive: true,
        }).catch(() => {});
      }
      setMobileSessionId(null);
      setQrDataUrl(null);
      setMobileJoinUrl("");
      lastPhotoCounterRef.current = 0;
    },
    [teardownMobileListeners]
  );

  useEffect(() => {
    return () => {
      stopWebcamStream();
      teardownMobileListeners();
      if (uploadedObjectUrlRef.current) {
        URL.revokeObjectURL(uploadedObjectUrlRef.current);
      }
    };
  }, [stopWebcamStream, teardownMobileListeners]);

  useEffect(() => {
    if (cameraActive && cameraMode === "integrated" && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraActive, cameraMode]);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) {
        setSampleImage({ plantId: selectedPlant.id, imgElement: img });
      }
    };
    img.src = selectedPlant.imageUrl;
    return () => {
      cancelled = true;
    };
  }, [selectedPlant.id, selectedPlant.imageUrl]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const activeSampleImg =
      !uploadedImage && sampleImage?.plantId === selectedPlant.id
        ? sampleImage.imgElement
        : null;
    const activeImg = uploadedImage?.imgElement || activeSampleImg;

    if (!activeImg) {
      canvas.width = 224;
      canvas.height = 224;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, 224, 224);
      setPixelSnapshot(null);
      return;
    }

    const processed = centerCropAndResizeTo224(
      activeImg,
      showLightSim ? perturbation : undefined
    );
    canvas.width = 224;
    canvas.height = 224;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.putImageData(processed.imageData, 0, 0);

    const { quality } = analyzeImagePixels(processed.imageData);
    setPixelSnapshot({
      quality,
      dataUrl: canvas.toDataURL("image/png"),
    });
  }, [uploadedImage, sampleImage, selectedPlant, perturbation, showLightSim]);

  const handleFile = (file: File) => {
    setUploadError(null);
    setScanError(null);
    const hasImageExt =
      /\.(jpe?g|jfif|pjpeg|pjp|png|apng|webp|gif|bmp|avif|svg|ico|cur|tiff?|heic|heif)$/i.test(
        file.name
      );
    const isImageMime = file.type.startsWith("image/");
    if (!isImageMime && !hasImageExt) {
      setUploadError(
        "Please choose an image file (JPG, PNG, WebP, GIF, BMP, AVIF, SVG, etc.)."
      );
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setUploadError("Photo is too large. Please pick one under 20 MB.");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (uploadedObjectUrlRef.current) {
        URL.revokeObjectURL(uploadedObjectUrlRef.current);
      }
      uploadedObjectUrlRef.current = objectUrl;
      setUploadedImage({ name: file.name, imgElement: img, blob: file });
      setPerturbation({
        brightnessGain: 1.0,
        kelvinTemp: 5800,
        blurRadiusPx: 0,
        bgClutterLevel: 0,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setUploadError(
        "Could not open this image file. Your browser may not support decoding this specific format."
      );
    };
    img.src = objectUrl;
  };

  const acceptIncomingDataUrl = useCallback(
    (dataUrl: string, label: string, sessionToClose: string | null) => {
      const img = new Image();
      img.onload = async () => {
        try {
          const blobResp = await fetch(dataUrl);
          const blob = await blobResp.blob();
          if (uploadedObjectUrlRef.current) {
            URL.revokeObjectURL(uploadedObjectUrlRef.current);
            uploadedObjectUrlRef.current = null;
          }
          setUploadedImage({ name: label, imgElement: img, blob });
          setPerturbation({
            brightnessGain: 1.0,
            kelvinTemp: 5800,
            blurRadiusPx: 0,
            bgClutterLevel: 0,
          });
          setScanError(null);
          setPhonePhotoNotice("Leaf photo received from your phone camera and ready to check!");
          stopWebcamStream();
          closeMobileSession(sessionToClose);
          setCameraPanelOpen(false);
        } catch {
          setUploadError("Could not decode the incoming phone camera photo.");
        }
      };
      img.src = dataUrl;
    },
    [closeMobileSession, stopWebcamStream]
  );

  const updateQrForOrigin = useCallback(async (sessionId: string, baseOrigin: string) => {
    const cleanOrigin = baseOrigin.trim().replace(/\/+$/, "");
    const joinUrl = `${cleanOrigin}/?mobileCam=${encodeURIComponent(sessionId)}`;
    const qrImg = await QRCode.toDataURL(joinUrl, {
      width: 220,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    });
    setMobileJoinUrl(joinUrl);
    setQrDataUrl(qrImg);
  }, []);

  const startMobileQrSession = useCallback(async () => {
    teardownMobileListeners();
    if (mobileSessionId) {
      fetch(`/api/mobile-cam/session/${encodeURIComponent(mobileSessionId)}`, {
        method: "DELETE",
      }).catch(() => {});
    }

    setMobileStatus("creating");
    setMobileError(null);
    setQrDataUrl(null);
    lastPhotoCounterRef.current = 0;

    try {
      const [resp, netResp] = await Promise.all([
        fetch("/api/mobile-cam/session", { method: "POST" }),
        isLocalhost
          ? fetch("/api/mobile-cam/network-info").catch(() => null)
          : Promise.resolve(null),
      ]);
      const data = await resp.json();
      if (!resp.ok || !data.sessionId) {
        throw new Error(data.error || "Could not create phone camera QR session.");
      }

      let resolvedOrigin = window.location.origin;
      if (isLocalhost && netResp && netResp.ok) {
        const netData = await netResp.json().catch(() => null);
        const candidates = Array.isArray(netData?.candidates) ? netData.candidates : [];
        setLanCandidates(candidates);
        if (customOriginInput.trim()) {
          resolvedOrigin = customOriginInput.trim();
        } else if (
          selectedOrigin &&
          !selectedOrigin.includes("localhost") &&
          !selectedOrigin.includes("127.0.0.1")
        ) {
          resolvedOrigin = selectedOrigin;
        } else if (typeof netData?.primaryLanUrl === "string" && netData.primaryLanUrl) {
          resolvedOrigin = netData.primaryLanUrl;
          setSelectedOrigin(netData.primaryLanUrl);
        }
      } else if (customOriginInput.trim()) {
        resolvedOrigin = customOriginInput.trim();
      }

      const id = String(data.sessionId);
      await updateQrForOrigin(id, resolvedOrigin);

      setMobileSessionId(id);
      setMobileStatus("waiting");

      const handlePhotoArrival = (counter: number, dataUrl: string) => {
        if (counter <= lastPhotoCounterRef.current) return;
        lastPhotoCounterRef.current = counter;
        acceptIncomingDataUrl(
          dataUrl,
          `Phone Camera (${new Date().toLocaleTimeString()})`,
          id
        );
      };

      const es = new EventSource(`/api/mobile-cam/session/${encodeURIComponent(id)}/events`);
      eventSourceRef.current = es;
      es.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === "connected" || msg.phoneConnected) {
            setMobileStatus("connected");
          }
          if (msg.type === "photo" && typeof msg.imageDataUrl === "string") {
            handlePhotoArrival(Number(msg.photoCounter || 1), msg.imageDataUrl);
          }
        } catch {
          // Ignore malformed keepalive events
        }
      };

      pollTimerRef.current = window.setInterval(async () => {
        try {
          const pollResp = await fetch(
            `/api/mobile-cam/session/${encodeURIComponent(id)}?since=${lastPhotoCounterRef.current}`
          );
          if (!pollResp.ok) return;
          const pollData = await pollResp.json();
          if (pollData.phoneConnected) {
            setMobileStatus("connected");
          }
          if (typeof pollData.latestPhotoDataUrl === "string" && pollData.latestPhotoDataUrl) {
            handlePhotoArrival(Number(pollData.photoCounter || 1), pollData.latestPhotoDataUrl);
          }
        } catch {
          // Transient poll error; will retry next tick
        }
      }, 1500);
    } catch (err: unknown) {
      setMobileStatus("error");
      setMobileError(
        err instanceof Error ? err.message : "Could not generate QR code for phone camera."
      );
    }
  }, [
    acceptIncomingDataUrl,
    customOriginInput,
    isLocalhost,
    mobileSessionId,
    selectedOrigin,
    teardownMobileListeners,
    updateQrForOrigin,
  ]);

  const handleOpenCameraHub = () => {
    setPhonePhotoNotice(null);
    setCameraError(null);
    setCameraMode("qr");
    setCameraPanelOpen(true);
    startMobileQrSession();
  };

  const handleCloseCameraHub = () => {
    stopWebcamStream();
    closeMobileSession(mobileSessionId);
    setCameraError(null);
    setCameraPanelOpen(false);
  };

  const handleStartIntegratedCamera = async (overrideDeviceId?: string) => {
    setCameraMode("integrated");
    setCameraError(null);
    stopWebcamStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Your browser does not support integrated camera access here. Use the Phone QR Code or Upload a photo instead."
      );
      return;
    }

    try {
      const targetDeviceId = overrideDeviceId ?? selectedDeviceId;
      const videoConstraints: MediaTrackConstraints = targetDeviceId
        ? { deviceId: { exact: targetDeviceId }, width: { ideal: 1280 } }
        : { facingMode: "environment", width: { ideal: 1280 } };

      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
      });
      streamRef.current = stream;
      setCameraActive(true);

      const allDevices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      const cams = allDevices.filter((d) => d.kind === "videoinput");
      setVideoDevices(cams);
      const activeTrackSettings = stream.getVideoTracks()[0]?.getSettings();
      if (activeTrackSettings?.deviceId) {
        setSelectedDeviceId(activeTrackSettings.deviceId);
      }

      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setCameraError(
        "Integrated camera permission was blocked or no webcam was found on this device. You can scan the Phone QR Code or upload a photo instead."
      );
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = video.videoWidth || 640;
    tempCanvas.height = video.videoHeight || 480;
    const ctx = tempCanvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);
    tempCanvas.toBlob((blob) => {
      if (!blob) return;
      const objectUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        if (uploadedObjectUrlRef.current) {
          URL.revokeObjectURL(uploadedObjectUrlRef.current);
        }
        uploadedObjectUrlRef.current = objectUrl;
        setUploadedImage({
          name: `Integrated Camera (${new Date().toLocaleTimeString()})`,
          imgElement: img,
          blob,
        });
        setPerturbation({
          brightnessGain: 1.0,
          kelvinTemp: 5800,
          blurRadiusPx: 0,
          bgClutterLevel: 0,
        });
        setScanError(null);
        handleCloseCameraHub();
      };
      img.src = objectUrl;
    }, "image/png");
  };

  const handleCopyPhoneLink = async () => {
    if (!mobileJoinUrl) return;
    try {
      await navigator.clipboard.writeText(mobileJoinUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const handleCheckBackend = async () => {
    setIsCheckingBackend(true);
    try {
      await onRefreshBackendStatus();
    } finally {
      setIsCheckingBackend(false);
    }
  };

  const handleScanLeaf = async () => {
    const canvas = previewCanvasRef.current;
    if (!pixelSnapshot) {
      setScanError({
        kind: "no_image",
        message: "Select or upload a leaf image before running an inference check.",
      });
      return;
    }

    setScanError(null);
    setIsScanning(true);
    setScanStageText("Preparing leaf image for local Python backend (/predict)...");

    try {
      let imageBlob: Blob;
      let filename: string;

      if (showLightSim && canvas) {
        imageBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Could not read simulated leaf preview image."));
          }, "image/png");
        });
        filename = uploadedImage ? `${uploadedImage.name}.png` : `${selectedPlant.id}_sim.png`;
      } else if (uploadedImage) {
        imageBlob = uploadedImage.blob;
        filename = uploadedImage.name;
      } else {
        const sampleResp = await fetch(selectedPlant.imageUrl);
        if (!sampleResp.ok) {
          throw new PythonBackendError(
            "invalid_image",
            "Could not load the selected plant sample image."
          );
        }
        imageBlob = await sampleResp.blob();
        filename = `${selectedPlant.id}.jpg`;
      }

      const effectivePlantHint =
        plantHint !== "Auto-detect"
          ? plantHint
          : uploadedImage
          ? undefined
          : selectedPlant.commonName;

      setScanStageText("Sending photo to local Python FastAPI backend (no cloud upload)...");
      const res = await predictWithPythonBackend(imageBlob, filename, {
        plantHint: effectivePlantHint,
        confidenceThreshold,
      });

      const localQualityFail =
        enforceQualityGate && !pixelSnapshot.quality.passesQualityGate;
      const finalAbstained = res.abstained || localQualityFail;
      const qualityWarningText =
        pixelSnapshot.quality.warnings.length > 0
          ? pixelSnapshot.quality.warnings.join("; ")
          : "Low sharpness or insufficient lighting";

      const combinedAbstainReason = res.abstainReason
        ? localQualityFail
          ? `${res.abstainReason} Photo quality check: ${qualityWarningText}.`
          : res.abstainReason
        : localQualityFail
        ? `Photo quality warning: ${qualityWarningText}.`
        : "";

      const record: ScanDiagnosisRecord = {
        id: `SCAN-${Date.now()}`,
        timestamp: new Date().toISOString(),
        imageDataUrl: pixelSnapshot.dataUrl,
        sourceName: uploadedImage
          ? uploadedImage.name
          : `${selectedPlant.commonName} Sample`,
        plantName: res.predictedSpecies,
        healthStatus: finalAbstained ? "Uncertain" : res.healthStatus,
        diseaseName: res.predictedClass,
        visualCategory: res.predictedClass,
        isLeafSubject: !/non-leaf|not a leaf|unsupported/i.test(res.predictedClass),
        leafPresenceScore: undefined,
        confidence: res.confidence,
        probabilities: res.probabilities,
        availableClasses: res.availableClasses,
        quality: pixelSnapshot.quality,
        abstained: finalAbstained,
        abstainReason: combinedAbstainReason,
        visibleSymptoms: res.visibleSymptoms,
        possibleCauses: res.possibleCauses,
        recommendedTreatments: res.recommendedTreatments,
        preventionTips: res.preventionTips,
        inferenceEngine: "Local Python Backend (FastAPI)",
        modelVersion: res.modelVersion,
        diagnosticNotes:
          res.diagnosticNotes ||
          (finalAbstained
            ? combinedAbstainReason
            : `Prediction returned by local Python backend (${res.latencyMs} ms). Single-photo predictions are advisory only.`),
        cnnPrediction: null,
      };

      setIsScanning(false);
      onScanComplete(record);
    } catch (err: unknown) {
      if (err instanceof PythonBackendError) {
        setScanError({ kind: err.kind, message: err.message });
        if (err.kind === "unavailable" || err.kind === "model_not_configured") {
          void onRefreshBackendStatus();
        }
      } else {
        setScanError({
          kind: "server_error",
          message:
            err instanceof Error
              ? err.message
              : "Unexpected error communicating with local Python backend.",
        });
      }
      setIsScanning(false);
    }
  };

  const quality = pixelSnapshot?.quality;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-5">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Take or Upload a Leaf Photo
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Works with any image format (JPG, PNG, WebP, GIF, AVIF, BMP, SVG, and more), your camera, or any of our 15 Indian plant samples.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFile(f);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`sm:col-span-2 rounded-lg border-2 border-dashed p-4 flex items-center gap-3 cursor-pointer transition-colors ${
                isDragging
                  ? "border-emerald-700 bg-emerald-50"
                  : "border-slate-300 bg-[#f6f8f6] hover:bg-emerald-50/40"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.heic,.heif,.avif,.webp,.bmp,.gif,.svg,.tif,.tiff,.ico,.jfif"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
                className="sr-only"
                aria-label="Upload leaf photo"
              />
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">
                  {uploadedImage ? "Pick a Different Photo" : "Choose or Drop Photo"}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {uploadedImage
                    ? uploadedImage.name
                    : "All image formats supported (JPG, PNG, WebP, GIF, AVIF, BMP, SVG · up to 20 MB)"}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={cameraPanelOpen ? handleCloseCameraHub : handleOpenCameraHub}
              className={`rounded-lg border p-3 flex flex-col items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                cameraPanelOpen
                  ? "bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100"
                  : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50"
              }`}
            >
              {cameraPanelOpen ? (
                <>
                  <VideoOff className="w-5 h-5" aria-hidden="true" />
                  Close Camera
                </>
              ) : (
                <>
                  <Video className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                  Open Camera
                </>
              )}
            </button>
          </div>

          {uploadError && (
            <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs text-rose-800">
              {uploadError}
            </div>
          )}

          {phonePhotoNotice && !cameraPanelOpen && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-900 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                {phonePhotoNotice}
              </span>
              <button
                type="button"
                onClick={() => setPhonePhotoNotice(null)}
                className="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {cameraPanelOpen && (
            <div className="bg-[#f6f8f6] border border-emerald-200 rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">Camera</h2>

                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      stopWebcamStream();
                      setCameraMode("qr");
                      if (!mobileSessionId) {
                        startMobileQrSession();
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      cameraMode === "qr"
                        ? "bg-emerald-700 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    Phone QR Code
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartIntegratedCamera()}
                    className={`px-2.5 py-1.5 rounded-md inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      cameraMode === "integrated"
                        ? "bg-emerald-700 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
                    Integrated Camera
                  </button>
                </div>
              </div>

              {cameraMode === "qr" ? (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                  <div className="sm:col-span-7 bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center text-center space-y-3">
                    <div className="flex items-center justify-between w-full text-xs">
                      <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                        Phone Camera QR
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          mobileStatus === "connected"
                            ? "bg-emerald-100 text-emerald-800"
                            : mobileStatus === "error"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {mobileStatus === "connected"
                          ? "Connected"
                          : mobileStatus === "error"
                          ? "Error"
                          : mobileStatus === "creating"
                          ? "Loading..."
                          : "Waiting"}
                      </span>
                    </div>

                    {qrDataUrl ? (
                      <div className="p-2.5 bg-white border border-slate-200 rounded-xl shadow-xs">
                        <img
                          src={qrDataUrl}
                          alt="Scan QR code to connect phone camera"
                          className="w-40 h-40 object-contain"
                        />
                      </div>
                    ) : mobileStatus === "error" ? (
                      <div className="w-40 h-40 rounded-xl border border-rose-200 bg-rose-50 flex items-center justify-center p-3 text-xs text-rose-800">
                        {mobileError || "QR error"}
                      </div>
                    ) : (
                      <div className="w-40 h-40 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="w-5 h-5 animate-spin text-emerald-700" aria-hidden="true" />
                        Generating QR...
                      </div>
                    )}

                    <div className="text-xs text-slate-600 space-y-2 w-full">
                      <p>
                        Scan QR with phone camera
                        {mobileSessionId && (
                          <>
                            {" · "}
                            <span className="font-mono font-bold text-slate-900">{mobileSessionId}</span>
                          </>
                        )}
                      </p>

                      {isLocalhost && (
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-left space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-800">
                            <span>Wi-Fi Address</span>
                            {selectedOrigin && !selectedOrigin.includes("localhost") && (
                              <span className="font-mono text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                {selectedOrigin}
                              </span>
                            )}
                          </div>

                          {lanCandidates.length > 1 && (
                            <select
                              value={selectedOrigin}
                              aria-label="Select network IP"
                              onChange={(e) => {
                                const nextUrl = e.target.value;
                                setCustomOriginInput("");
                                setSelectedOrigin(nextUrl);
                                if (mobileSessionId) {
                                  updateQrForOrigin(mobileSessionId, nextUrl);
                                }
                              }}
                              className="w-full border border-slate-200 rounded px-2 py-1 text-[11px] bg-white text-slate-800 font-mono"
                            >
                              {lanCandidates.map((cand) => (
                                <option key={cand.url} value={cand.url}>
                                  {cand.url} ({cand.interfaceName})
                                </option>
                              ))}
                            </select>
                          )}

                          <div className="flex items-center gap-1.5">
                            <input
                              type="url"
                              value={customOriginInput}
                              onChange={(e) => setCustomOriginInput(e.target.value)}
                              placeholder="http://192.168.x.x:3000 or tunnel URL"
                              aria-label="Custom URL"
                              className="flex-1 min-w-0 border border-slate-200 rounded px-2 py-1 text-[11px] bg-white text-slate-800 font-mono"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const target =
                                  customOriginInput.trim() ||
                                  selectedOrigin ||
                                  window.location.origin;
                                if (mobileSessionId && /^https?:\/\//i.test(target)) {
                                  updateQrForOrigin(mobileSessionId, target);
                                }
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer shrink-0"
                            >
                              Apply
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                      <button
                        type="button"
                        onClick={handleCopyPhoneLink}
                        disabled={!mobileJoinUrl}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedLink ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            Copy Link
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={startMobileQrSession}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        Refresh QR
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-5 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between space-y-4 h-full">
                    <div className="space-y-2">
                      <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                        <Laptop className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Use Integrated Camera
                      </h3>
                      <p className="text-xs text-slate-600">
                        Capture directly with this device&apos;s built-in camera.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStartIntegratedCamera()}
                      className="w-full py-2.5 px-3 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      Use Integrated Camera
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {cameraError && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 space-y-2">
                      <p>{cameraError}</p>
                      <button
                        type="button"
                        onClick={() => {
                          stopWebcamStream();
                          setCameraMode("qr");
                          if (!mobileSessionId) startMobileQrSession();
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                        Switch to Phone QR Code
                      </button>
                    </div>
                  )}

                  {videoDevices.length > 1 && (
                    <label className="block text-xs">
                      <span className="font-medium text-slate-600 block mb-1">
                        Select Integrated / Connected Camera
                      </span>
                      <select
                        value={selectedDeviceId}
                        onChange={(e) => handleStartIntegratedCamera(e.target.value)}
                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs bg-white text-slate-800"
                      >
                        {videoDevices.map((dev, idx) => (
                          <option key={dev.deviceId || idx} value={dev.deviceId}>
                            {dev.label || `Camera ${idx + 1}`}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {cameraActive && (
                    <div className="bg-slate-900 rounded-lg overflow-hidden border border-slate-300 space-y-2 p-2">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-56 object-cover rounded"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCaptureFrame}
                          className="flex-1 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer inline-flex items-center justify-center gap-1.5"
                        >
                          <Camera className="w-4 h-4" aria-hidden="true" />
                          Snap Photo
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            stopWebcamStream();
                            setCameraMode("qr");
                            if (!mobileSessionId) startMobileQrSession();
                          }}
                          className="px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                          Phone QR
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="block text-xs">
              <span className="font-medium text-slate-600 block mb-1">
                Or try one of our 15 plant samples
              </span>
              <select
                value={selectedPlantId}
                onChange={(e) => {
                  setUploadedImage(null);
                  onSelectPlantId(e.target.value);
                }}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs bg-white text-slate-800"
              >
                {INDIAN_PLANTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.commonName} ({p.primaryCategoryDemo})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-medium text-slate-600 block mb-1">
                Which plant is this? (optional)
              </span>
              <select
                value={plantHint}
                onChange={(e) => setPlantHint(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs bg-white text-slate-800"
              >
                <option value="Auto-detect">Find plant automatically</option>
                {Array.from(
                  new Set([
                    ...backendStatus.species,
                    "Guava",
                    "Jackfruit",
                    "Mango",
                    "Olive",
                    ...INDIAN_PLANTS.map((p) => p.commonName),
                  ])
                ).map((speciesName) => (
                  <option key={speciesName} value={speciesName}>
                    {speciesName}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowLightSim((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-emerald-800 cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                {showLightSim
                  ? "Hide lighting & blur test"
                  : "Test how dim light or blur affects results"}
              </button>
              {showLightSim && (
                <button
                  type="button"
                  onClick={() =>
                    setPerturbation({
                      brightnessGain: 1.0,
                      kelvinTemp: 5800,
                      blurRadiusPx: 0,
                      bgClutterLevel: 0.14,
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reset
                </button>
              )}
            </div>

            {showLightSim && (
              <div className="mt-3 space-y-3 bg-[#f6f8f6] border border-slate-200 rounded-lg p-3.5">
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { key: "Studio Daylight", label: "Daylight" },
                      { key: "Warm Tungsten", label: "Warm Lamp" },
                      { key: "Dim & Cluttered", label: "Dim Shade" },
                      { key: "Overcast Glare", label: "Sun Glare" },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => setPerturbation({ ...LIGHTING_PRESETS[preset.key] })}
                      className="px-2 py-1.5 text-[11px] font-medium bg-white border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="block">
                    <div className="flex justify-between text-slate-600 mb-1">
                      <span>Brightness</span>
                      <span className="font-mono tabular-nums">
                        {(perturbation.brightnessGain * 100).toFixed(0)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.35}
                      max={1.4}
                      step={0.05}
                      value={perturbation.brightnessGain}
                      onChange={(e) =>
                        setPerturbation((p) => ({
                          ...p,
                          brightnessGain: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-700"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-slate-600 mb-1">
                      <span>Light Warmth</span>
                      <span className="font-mono tabular-nums">
                        {perturbation.kelvinTemp < 4200
                          ? "Warm"
                          : perturbation.kelvinTemp > 6400
                          ? "Cool"
                          : "Neutral"}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2800}
                      max={7500}
                      step={100}
                      value={perturbation.kelvinTemp}
                      onChange={(e) =>
                        setPerturbation((p) => ({
                          ...p,
                          kelvinTemp: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-700"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-slate-600 mb-1">
                      <span>Camera Shake (Blur)</span>
                      <span className="font-mono tabular-nums">
                        {perturbation.blurRadiusPx.toFixed(1)} px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={3.2}
                      step={0.1}
                      value={perturbation.blurRadiusPx}
                      onChange={(e) =>
                        setPerturbation((p) => ({
                          ...p,
                          blurRadiusPx: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-700"
                    />
                  </label>

                  <label className="block">
                    <div className="flex justify-between text-slate-600 mb-1">
                      <span>Busy Background</span>
                      <span className="font-mono tabular-nums">
                        {(perturbation.bgClutterLevel * 100).toFixed(0)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={perturbation.bgClutterLevel}
                      onChange={(e) =>
                        setPerturbation((p) => ({
                          ...p,
                          bgClutterLevel: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-700"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Leaf Preview</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {uploadedImage
                  ? `Ready to check: ${uploadedImage.name}`
                  : `Sample: ${selectedPlant.commonName} (${selectedPlant.tamilName})`}
              </p>
            </div>
            <span className="text-xs text-slate-500">Auto-cropped</span>
          </div>

          <div className="bg-[#f6f8f6] border border-slate-200 rounded-xl p-5 flex flex-col items-center">
            <div className="relative w-[260px] h-[260px] sm:w-[290px] sm:h-[290px] rounded-xl overflow-hidden border border-slate-300 bg-slate-900 shadow-sm">
              <canvas
                ref={previewCanvasRef}
                width={224}
                height={224}
                className="w-full h-full block object-cover"
              />

              {isScanning && (
                <div className="absolute inset-0 bg-emerald-950/35 backdrop-blur-[1px] flex flex-col items-center justify-center">
                  <div className="absolute inset-x-0 top-0 h-7 bg-gradient-to-b from-emerald-400/40 via-emerald-300/70 to-transparent border-b-2 border-emerald-300 animate-leaf-scan" />
                  <div className="relative z-10 bg-slate-900/85 text-white px-4 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2 shadow-md">
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-400" aria-hidden="true" />
                    <span>Checking leaf...</span>
                  </div>
                </div>
              )}
            </div>

            {isScanning && (
              <p className="text-xs font-medium text-emerald-800 mt-3 text-center">
                {scanStageText}
              </p>
            )}
          </div>

          {quality && (
            <div
              className={`rounded-lg p-3.5 border text-xs space-y-1.5 ${
                quality.passesQualityGate && quality.warnings.length === 0
                  ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                  : quality.passesQualityGate
                  ? "bg-amber-50 border-amber-200 text-amber-950"
                  : "bg-rose-50 border-rose-200 text-rose-900"
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  {quality.passesQualityGate && quality.warnings.length === 0 ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      Photo Check: Clear & Bright
                    </>
                  ) : quality.passesQualityGate ? (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-700" aria-hidden="true" />
                      Lighting Notice
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-rose-700" aria-hidden="true" />
                      Photo Warning: Too Blurry or Dark
                    </>
                  )}
                </span>
                <span>
                  Focus:{" "}
                  {quality.laplacianVariance < PREPROCESSING_SPEC.blurThreshold
                    ? "Blurry"
                    : "Clear"}{" "}
                  · Light: {quality.meanLuminance < PREPROCESSING_SPEC.minLuminance ? "Dark" : "Good"}
                </span>
              </div>
              {quality.warnings.length > 0 && (
                <p className="opacity-90">{quality.warnings.join(" · ")}</p>
              )}
            </div>
          )}

          <div
            className={`rounded-lg p-3.5 border text-xs space-y-2 ${
              backendStatus.state === "connected"
                ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                : backendStatus.state === "model_not_configured"
                ? "bg-amber-50 border-amber-200 text-amber-950"
                : backendStatus.state === "checking"
                ? "bg-slate-50 border-slate-200 text-slate-700"
                : "bg-rose-50 border-rose-200 text-rose-950"
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                {backendStatus.state === "connected" ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    Local Python Backend Connected
                  </>
                ) : backendStatus.state === "model_not_configured" ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-700" aria-hidden="true" />
                    Local model not configured
                  </>
                ) : backendStatus.state === "checking" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-600" aria-hidden="true" />
                    Checking Local Python Backend...
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-700" aria-hidden="true" />
                    Python backend unavailable
                  </>
                )}
              </span>

              <button
                type="button"
                onClick={handleCheckBackend}
                disabled={isCheckingBackend}
                className="px-2.5 py-1 text-[11px] font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <RefreshCw
                  className={`w-3 h-3 ${isCheckingBackend ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                Check Connection
              </button>
            </div>
            <p className="opacity-90 leading-relaxed">
              {backendStatus.state === "connected"
                ? `Connected to ${backendStatus.backendUrl}${
                    backendStatus.classes.length > 0
                      ? ` · ${backendStatus.classes.length} trained classes loaded`
                      : ""
                  }${backendStatus.modelVersion ? ` (${backendStatus.modelVersion})` : ""}.`
                : backendStatus.message}
            </p>
          </div>

          <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
            <strong className="font-semibold text-slate-900">
              Local-Only Privacy &amp; Scope:
            </strong>{" "}
            Selected photos are sent only to your local Python API at{" "}
            <span className="font-mono text-slate-900">{backendStatus.backendUrl}</span>{" "}
            for inference—never uploaded to external cloud services. A single photo check is advisory only and does not guarantee disease certainty.
          </div>

          {scanError && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-xs text-amber-950 space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <div className="font-semibold">
                    {scanError.kind === "model_not_configured"
                      ? "Local model not configured"
                      : scanError.kind === "unavailable"
                      ? "Python backend unavailable"
                      : scanError.kind === "timeout"
                      ? "Local backend request timed out"
                      : scanError.kind === "invalid_image"
                      ? "Invalid leaf image"
                      : scanError.kind === "no_image"
                      ? "No leaf image selected"
                      : "Python backend error"}
                  </div>
                  <p>{scanError.message}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pl-6">
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={() => handleScanLeaf()}
                  className="px-3 py-1.5 font-semibold text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-md cursor-pointer"
                >
                  Retry Local Check
                </button>
                <button
                  type="button"
                  disabled={isCheckingBackend}
                  onClick={handleCheckBackend}
                  className="px-3 py-1.5 font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  Check Backend Status
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={isScanning || !pixelSnapshot}
            onClick={() => handleScanLeaf()}
            className="w-full py-3 px-5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <ScanLine className="w-4 h-4" aria-hidden="true" />
            {isScanning ? "Checking Leaf..." : "Check Leaf Health"}
          </button>
        </section>
      </div>
    </div>
  );
};
