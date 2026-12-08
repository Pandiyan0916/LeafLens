export type PythonBackendState =
  | "checking"
  | "connected"
  | "unavailable"
  | "model_not_configured";

export type PythonBackendErrorKind =
  | "unavailable"
  | "timeout"
  | "invalid_image"
  | "model_not_configured"
  | "server_error";

export interface PythonBackendStatus {
  state: PythonBackendState;
  backendUrl: string;
  online: boolean;
  modelLoaded: boolean;
  modelVersion: string | null;
  species: string[];
  classes: string[];
  message: string;
  checkedAt: string;
}

export interface PythonPredictResult {
  predictedClass: string;
  predictedSpecies: string;
  healthStatus: "Healthy" | "Diseased" | "Uncertain";
  confidence: number;
  probabilities: Record<string, number>;
  availableClasses: string[];
  abstained: boolean;
  abstainReason: string;
  modelVersion: string | null;
  preprocessingNote: string;
  warnings: string[];
  visibleSymptoms: string[];
  possibleCauses: string[];
  recommendedTreatments: string[];
  preventionTips: string[];
  diagnosticNotes: string;
  latencyMs: number;
}

export class PythonBackendError extends Error {
  readonly kind: PythonBackendErrorKind;
  readonly statusCode?: number;

  constructor(
    kind: PythonBackendErrorKind,
    message: string,
    statusCode?: number
  ) {
    super(message);
    this.name = "PythonBackendError";
    this.kind = kind;
    this.statusCode = statusCode;
  }
}

const RAW_ENV_URL =
  typeof import.meta !== "undefined" &&
  import.meta.env &&
  typeof import.meta.env.VITE_PYTHON_API_URL === "string"
    ? import.meta.env.VITE_PYTHON_API_URL.trim()
    : "";

export const PYTHON_BACKEND_URL = (
  RAW_ENV_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

function parseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function normalizeProbabilities(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const entries = Object.entries(raw as Record<string, unknown>);
  const out: Record<string, number> = {};
  for (const [key, val] of entries) {
    if (typeof val === "number" && Number.isFinite(val)) {
      out[key] = Math.max(0, Math.min(1, val));
    }
  }
  return out;
}

function inferHealthStatus(
  rawStatus: unknown,
  predictedClass: string,
  abstained: boolean
): "Healthy" | "Diseased" | "Uncertain" {
  if (abstained) return "Uncertain";
  if (typeof rawStatus === "string") {
    const lower = rawStatus.trim().toLowerCase();
    if (lower === "healthy") return "Healthy";
    if (lower === "diseased" || lower === "unhealthy") return "Diseased";
    if (lower === "uncertain" || lower === "abstained") return "Uncertain";
  }
  if (/healthy/i.test(predictedClass)) return "Healthy";
  if (/unknown|uncertain|unsupported|abstain/i.test(predictedClass)) return "Uncertain";
  return "Diseased";
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export async function checkPythonBackendHealth(
  timeoutMs = 5000
): Promise<PythonBackendStatus> {
  const checkedAt = new Date().toISOString();
  try {
    const resp = await fetchWithTimeout(
      `${PYTHON_BACKEND_URL}/health`,
      { method: "GET" },
      timeoutMs
    );

    const payload = await resp.json().catch(() => null);
    if (!resp.ok) {
      return {
        state: resp.status === 503 ? "model_not_configured" : "unavailable",
        backendUrl: PYTHON_BACKEND_URL,
        online: resp.status === 503,
        modelLoaded: false,
        modelVersion: null,
        species: parseStringArray(payload?.species),
        classes: parseStringArray(payload?.classes),
        message:
          (typeof payload?.detail === "string" && payload.detail) ||
          (typeof payload?.message === "string" && payload.message) ||
          (resp.status === 503
            ? "Local model not configured on the Python backend."
            : `Python backend returned HTTP ${resp.status}.`),
        checkedAt,
      };
    }

    const modelLoaded = Boolean(payload?.model_loaded ?? payload?.modelLoaded);
    const modelVersion =
      typeof payload?.model_version === "string"
        ? payload.model_version
        : typeof payload?.modelVersion === "string"
        ? payload.modelVersion
        : null;
    const species = parseStringArray(payload?.species);
    const classes = parseStringArray(payload?.classes);

    if (!modelLoaded) {
      return {
        state: "model_not_configured",
        backendUrl: PYTHON_BACKEND_URL,
        online: true,
        modelLoaded: false,
        modelVersion,
        species,
        classes,
        message:
          (typeof payload?.message === "string" && payload.message) ||
          "Local model not configured. Start your Python backend with a saved model file to enable predictions.",
        checkedAt,
      };
    }

    return {
      state: "connected",
      backendUrl: PYTHON_BACKEND_URL,
      online: true,
      modelLoaded: true,
      modelVersion,
      species,
      classes,
      message: "Local Python backend connected with trained model loaded.",
      checkedAt,
    };
  } catch (err: unknown) {
    const isAbort = err instanceof DOMException && err.name === "AbortError";
    return {
      state: "unavailable",
      backendUrl: PYTHON_BACKEND_URL,
      online: false,
      modelLoaded: false,
      modelVersion: null,
      species: [],
      classes: [],
      message: isAbort
        ? `Timed out reaching the local Python backend at ${PYTHON_BACKEND_URL}.`
        : `Python backend unavailable at ${PYTHON_BACKEND_URL}. Start your local FastAPI server and try again.`,
      checkedAt,
    };
  }
}

export async function predictWithPythonBackend(
  imageBlob: Blob,
  filename: string,
  options?: {
    plantHint?: string;
    confidenceThreshold?: number;
    timeoutMs?: number;
  }
): Promise<PythonPredictResult> {
  if (!imageBlob || imageBlob.size === 0) {
    throw new PythonBackendError(
      "invalid_image",
      "The selected image is empty or invalid. Please choose another leaf photo."
    );
  }
  if (imageBlob.size > 20 * 1024 * 1024) {
    throw new PythonBackendError(
      "invalid_image",
      "Photo exceeds the 20 MB limit. Please select a smaller image."
    );
  }
  if (
    imageBlob.type &&
    !imageBlob.type.startsWith("image/") &&
    !/\.(jpe?g|png|webp|gif|bmp|avif|tiff?)$/i.test(filename)
  ) {
    throw new PythonBackendError(
      "invalid_image",
      "Unsupported file type. Please upload a valid leaf image."
    );
  }

  const formData = new FormData();
  formData.append("file", imageBlob, filename || "leaf.jpg");
  if (options?.plantHint && options.plantHint !== "Auto-detect") {
    formData.append("plant_hint", options.plantHint);
  }
  if (typeof options?.confidenceThreshold === "number") {
    formData.append("confidence_threshold", options.confidenceThreshold.toFixed(2));
  }

  const timeoutMs = options?.timeoutMs ?? 20000;
  const startedAt = performance.now();

  let resp: Response;
  try {
    resp = await fetchWithTimeout(
      `${PYTHON_BACKEND_URL}/predict`,
      {
        method: "POST",
        body: formData,
      },
      timeoutMs
    );
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new PythonBackendError(
        "timeout",
        `Local Python backend timed out after ${Math.round(timeoutMs / 1000)}s while analyzing the image.`
      );
    }
    throw new PythonBackendError(
      "unavailable",
      `Local Python backend unavailable at ${PYTHON_BACKEND_URL}. Make sure FastAPI is running locally (no cloud fallback is used).`
    );
  }

  const payload = await resp.json().catch(() => null);

  if (!resp.ok) {
    const detail =
      (typeof payload?.detail === "string" && payload.detail) ||
      (typeof payload?.error === "string" && payload.error) ||
      (typeof payload?.message === "string" && payload.message) ||
      `Backend returned HTTP ${resp.status}.`;

    if (resp.status === 400 || resp.status === 415 || resp.status === 422) {
      throw new PythonBackendError("invalid_image", detail, resp.status);
    }
    if (resp.status === 503) {
      throw new PythonBackendError(
        "model_not_configured",
        detail || "Local model not configured on the Python backend.",
        resp.status
      );
    }
    throw new PythonBackendError("server_error", detail, resp.status);
  }

  if (!payload || typeof payload !== "object") {
    throw new PythonBackendError(
      "server_error",
      "Python backend returned an empty or malformed response."
    );
  }

  if (payload.model_loaded === false || payload.modelLoaded === false) {
    throw new PythonBackendError(
      "model_not_configured",
      (typeof payload.message === "string" && payload.message) ||
        "Local model not configured on the Python backend."
    );
  }

  const predictedClass =
    (typeof payload.predicted_class === "string" && payload.predicted_class) ||
    (typeof payload.predictedLabel === "string" && payload.predictedLabel) ||
    (typeof payload.label === "string" && payload.label) ||
    "";

  if (!predictedClass) {
    throw new PythonBackendError(
      "server_error",
      "Python backend response did not include a predicted class."
    );
  }

  const probabilities = normalizeProbabilities(payload.probabilities);
  const availableClasses =
    parseStringArray(payload.classes).length > 0
      ? parseStringArray(payload.classes)
      : Object.keys(probabilities);

  const rawConfidence =
    typeof payload.confidence === "number" && Number.isFinite(payload.confidence)
      ? Math.max(0, Math.min(1, payload.confidence))
      : probabilities[predictedClass] ?? 0;

  const abstained = Boolean(payload.abstained ?? payload.abstain);
  const predictedSpecies =
    (typeof payload.predicted_species === "string" && payload.predicted_species) ||
    (typeof payload.species === "string" && payload.species) ||
    (typeof payload.plant_name === "string" && payload.plant_name) ||
    (options?.plantHint && options.plantHint !== "Auto-detect"
      ? options.plantHint
      : "Unspecified Species");

  const healthStatus = inferHealthStatus(
    payload.health_status ?? payload.healthStatus,
    predictedClass,
    abstained
  );

  return {
    predictedClass,
    predictedSpecies,
    healthStatus,
    confidence: rawConfidence,
    probabilities,
    availableClasses,
    abstained,
    abstainReason:
      (typeof payload.abstain_reason === "string" && payload.abstain_reason) ||
      (typeof payload.abstainReason === "string" && payload.abstainReason) ||
      "",
    modelVersion:
      (typeof payload.model_version === "string" && payload.model_version) ||
      (typeof payload.modelVersion === "string" && payload.modelVersion) ||
      null,
    preprocessingNote:
      (typeof payload.preprocessing === "string" && payload.preprocessing) || "",
    warnings: parseStringArray(payload.warnings),
    visibleSymptoms: parseStringArray(payload.visible_symptoms ?? payload.visibleSymptoms),
    possibleCauses: parseStringArray(payload.possible_causes ?? payload.possibleCauses),
    recommendedTreatments: parseStringArray(
      payload.recommended_treatments ?? payload.recommendedTreatments
    ),
    preventionTips: parseStringArray(payload.prevention_tips ?? payload.preventionTips),
    diagnosticNotes:
      (typeof payload.diagnostic_notes === "string" && payload.diagnostic_notes) ||
      (typeof payload.notes === "string" && payload.notes) ||
      "",
    latencyMs: Math.round(performance.now() - startedAt),
  };
}
