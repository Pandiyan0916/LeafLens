export type LeafCategory =
  | "Healthy"
  | "Nutrient Stress"
  | "Fungal Spot"
  | "Powdery Mildew";

export const LEAF_CATEGORIES: LeafCategory[] = [
  "Healthy",
  "Nutrient Stress",
  "Fungal Spot",
  "Powdery Mildew",
];

export type LightingGroup =
  | "Studio Daylight"
  | "Warm Tungsten"
  | "Dim & Cluttered"
  | "Overcast Glare";

export type CaptureDevice =
  | "Lab Macro Rig"
  | "Canon EOS R50"
  | "Pixel 8 Pro"
  | "Budget Android A14";

export type LocationGroup =
  | "Bench Studio"
  | "Greenhouse A"
  | "Shade Nursery B"
  | "Field Plot North";

export type PartitionName = "train" | "val" | "test";

export type SplitStrategy = "plant_group" | "naive_random";

export type LeafSpecies =
  | "Solanum lycopersicum"
  | "Capsicum annuum"
  | "Phaseolus vulgaris"
  | "Zea mays";

export interface LeafManifestRecord {
  image_id: string;
  plant_id: string;
  indian_plant_id?: string;
  plant_species: LeafSpecies;
  label: LeafCategory;
  capture_device: CaptureDevice;
  location_group: LocationGroup;
  lighting_group: LightingGroup;
  annotator: string;
  license: string;
  split_group: PartitionName;
  split_naive: PartitionName;
  is_duplicate_of: string | null;
  dhash: string;
  label_uncertainty: boolean;
  uncertainty_note?: string;
  is_original_team_photo: boolean;
  seed: number;
  brightnessGain: number;
  kelvinTemp: number;
  blurRadiusPx: number;
  bgClutterLevel: number;
}

export interface PreprocessingSpec {
  targetWidth: number;
  targetHeight: number;
  cropPolicy: string;
  colorSpace: string;
  normalization: string;
  blurThreshold: number;
  minLuminance: number;
  maxLuminance: number;
  maxClutterDensity: number;
}

export interface QualityMetrics {
  laplacianVariance: number;
  peakSharpness?: number;
  sharpEdgeRatio?: number;
  meanLuminance: number;
  kelvinEst: number;
  highlightClipRatio: number;
  bgEdgeDensity: number;
  warnings: string[];
  passesQualityGate: boolean;
}

export interface ExtractedVisualFeatures {
  exgMean: number;
  yellowRatio: number;
  lesionSpotRatio: number;
  powderyWhiteRatio: number;
  centerEdgeDensity: number;
  rgRatio: number;
  invExg: number;
  invYellowMargin: number;
  invLesionContrast: number;
  invPowderyTexture: number;
  leafCoverage: number;
  veinChlorosisContrast: number;
  hueGreenRatio: number;
  hueYellowRatio: number;
  hueBrownRatio: number;
  saturationMean: number;
  spotClusterScore: number;
  matteWhiteScore: number;
}

export interface ModelPrediction {
  modelName:
    | "Baseline (Color/Texture)"
    | "Transfer Candidate (MobileNetV3-FT)"
    | "TensorFlow.js CNN"
  predictedLabel: LeafCategory | "Unsupported";
  confidence: number;
  probabilities: Record<LeafCategory, number>;
  abstained: boolean;
  abstainReason: string;
  qualityWarnings: string[];
  latencyMs: number;
  notes?: string;
}

export interface EvaluatedSample {
  record: LeafManifestRecord;
  quality: QualityMetrics;
  features: ExtractedVisualFeatures;
  baseline: ModelPrediction;
  transfer: ModelPrediction;
}

export interface ClassMetrics {
  label: LeafCategory;
  support: number;
  precision: number;
  recall: number;
  f1: number;
  abstainedCount: number;
}

export interface CalibrationBin {
  binLabel: string;
  midpoint: number;
  avgConfidence: number;
  empiricalAccuracy: number;
  count: number;
}

export interface RiskCoveragePoint {
  threshold: number;
  coverage: number;
  abstentionRate: number;
  selectiveAccuracy: number;
}

export interface ModelEvaluationSummary {
  modelName: string;
  totalSamples: number;
  evaluatedSamples: number;
  abstainedSamples: number;
  abstentionRate: number;
  rawAccuracy: number;
  selectiveAccuracy: number;
  macroRecall: number;
  macroF1: number;
  ece: number;
  confusionMatrix: number[][];
  fullConfusionMatrix: number[][];
  perClass: ClassMetrics[];
  calibrationBins: CalibrationBin[];
  riskCoverage: RiskCoveragePoint[];
}

export interface AcceptanceTestResult {
  id: "AT-01" | "AT-02" | "AT-03";
  title: string;
  condition: string;
  expectedEvidence: string;
  passed: boolean;
  timestamp: string;
  actualOutcome: string;
  metricsSnapshot: Record<string, string | number>;
  sampleIds: string[];
}

export interface PerturbationParams {
  brightnessGain: number;
  kelvinTemp: number;
  blurRadiusPx: number;
  bgClutterLevel: number;
}

export interface EpochHistoryPoint {
  epoch: number;
  loss: number;
  acc: number;
  valLoss: number;
  valAcc: number;
}

export interface RealTrainedEvaluation {
  architecture: "Local LeafLens CNN (Conv2D)" | "MobileNetV2 Transfer Head";
  trainedAt: string;
  trainSamples: number;
  valSamples: number;
  testSamples: number;
  epochsCompleted: number;
  epochHistory: EpochHistoryPoint[];
  testAccuracy: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  speciesAccuracy?: number;
  speciesClassCount?: number;
  confusionMatrix: number[][];
  perClass: {
    label: LeafCategory;
    precision: number;
    recall: number;
    f1: number;
    support: number;
  }[];
}

export interface ScanDiagnosisRecord {
  id: string;
  timestamp: string;
  imageDataUrl: string;
  sourceName: string;
  plantName: string;
  healthStatus: "Healthy" | "Diseased" | "Uncertain";
  diseaseName: string;
  visualCategory: string;
  availableClasses?: string[];
  isLeafSubject?: boolean;
  leafPresenceScore?: number;
  confidence: number;
  speciesConfidence?: number;
  probabilities: Record<string, number>;
  quality: QualityMetrics;
  abstained: boolean;
  abstainReason: string;
  visibleSymptoms: string[];
  possibleCauses: string[];
  recommendedTreatments: string[];
  preventionTips: string[];
  inferenceEngine: string;
  modelVersion?: string | null;
  diagnosticNotes: string;
  cloudFallbackNotice?: string;
  cnnPrediction?: {
    label: string;
    confidence: number;
    probabilities: Record<string, number>;
  } | null;
}

