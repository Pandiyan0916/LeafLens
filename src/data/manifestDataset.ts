import type {
  CaptureDevice,
  LeafCategory,
  LeafManifestRecord,
  LeafSpecies,
  LightingGroup,
  LocationGroup,
  PartitionName,
} from "../types/leaflens";

const SPECIES_LIST: LeafSpecies[] = [
  "Solanum lycopersicum",
  "Capsicum annuum",
  "Phaseolus vulgaris",
  "Zea mays",
];

const INDIAN_PLANT_IDS = [
  "mango",
  "guava",
  "hibiscus",
  "rose",
  "almond",
  "pomegranate",
  "jackfruit",
  "neem",
  "jasmine",
  "amla",
  "tomato",
  "chilli",
  "brinjal",
  "banana",
  "curry_leaves",
] as const;

const INDIAN_PLANT_SPECIES_MAP: Record<(typeof INDIAN_PLANT_IDS)[number], LeafSpecies> = {
  mango: "Capsicum annuum",
  guava: "Capsicum annuum",
  hibiscus: "Phaseolus vulgaris",
  rose: "Solanum lycopersicum",
  almond: "Capsicum annuum",
  pomegranate: "Capsicum annuum",
  jackfruit: "Phaseolus vulgaris",
  neem: "Solanum lycopersicum",
  jasmine: "Phaseolus vulgaris",
  amla: "Solanum lycopersicum",
  tomato: "Solanum lycopersicum",
  chilli: "Capsicum annuum",
  brinjal: "Phaseolus vulgaris",
  banana: "Zea mays",
  curry_leaves: "Solanum lycopersicum",
};

const CATEGORIES: LeafCategory[] = [
  "Healthy",
  "Nutrient Stress",
  "Fungal Spot",
  "Powdery Mildew",
];

const LIGHTING_LIST: LightingGroup[] = [
  "Studio Daylight",
  "Warm Tungsten",
  "Overcast Glare",
  "Studio Daylight",
];

const DEVICE_BY_LIGHTING: Record<LightingGroup, CaptureDevice> = {
  "Studio Daylight": "Lab Macro Rig",
  "Warm Tungsten": "Pixel 8 Pro",
  "Dim & Cluttered": "Budget Android A14",
  "Overcast Glare": "Canon EOS R50",
};

const LOCATION_BY_LIGHTING: Record<LightingGroup, LocationGroup> = {
  "Studio Daylight": "Bench Studio",
  "Warm Tungsten": "Greenhouse A",
  "Dim & Cluttered": "Field Plot North",
  "Overcast Glare": "Shade Nursery B",
};

function generateDHash(seed: number, duplicateBase?: number): string {
  const s = duplicateBase ?? seed;
  const hex = ((s * 2654435761) >>> 0).toString(16).padStart(8, "0");
  const hex2 = (((s + 17) * 2246822519) >>> 0).toString(16).padStart(8, "0");
  return `${hex}${hex2}`;
}

export function buildManifestDataset(): LeafManifestRecord[] {
  const records: LeafManifestRecord[] = [];
  let idx = 1;

  // 60 distinct physical plants (15 per class across all 15 Indian species), 3 shots each = 180 records
  // Plants P-001..P-036 -> train (108 images)
  // Plants P-037..P-044 -> val (24 images)
  // Plants P-045..P-060 -> held-out test (48 images across Studio Daylight, Warm Tungsten, Overcast Glare)
  for (let p = 0; p < 60; p++) {
    const plantId = `P-${String(p + 1).padStart(3, "0")}`;
    const indianPlantId = INDIAN_PLANT_IDS[p % INDIAN_PLANT_IDS.length];
    const label = CATEGORIES[p % 4];
    const species =
      INDIAN_PLANT_SPECIES_MAP[indianPlantId] || SPECIES_LIST[(p + Math.floor(p / 4)) % 4];

    let groupSplit: PartitionName = "train";
    if (p >= 36 && p < 44) groupSplit = "val";
    else if (p >= 44) groupSplit = "test";

    const isTeamCapture = p >= 50; // 10 plants * 3 shots = 30 original field leaves

    for (let shot = 0; shot < 3; shot++) {
      let lighting: LightingGroup;
      if (groupSplit === "train") {
        lighting =
          shot === 0
            ? "Studio Daylight"
            : shot === 1
            ? "Warm Tungsten"
            : p % 3 === 0
            ? "Overcast Glare"
            : "Studio Daylight";
      } else if (groupSplit === "val") {
        lighting = LIGHTING_LIST[(p + shot) % 4];
      } else {
        // Test partition explicitly evaluates real-world lighting diversity without unreadable blur
        lighting =
          shot === 0
            ? "Studio Daylight"
            : shot === 1
            ? "Warm Tungsten"
            : "Overcast Glare";
      }

      const device = DEVICE_BY_LIGHTING[lighting];
      const location = LOCATION_BY_LIGHTING[lighting];

      const naiveCycle = (idx + shot) % 10;
      const naiveSplit: PartitionName =
        naiveCycle < 6 ? "train" : naiveCycle < 8 ? "val" : "test";

      const isUncertainLabel = idx === 19 || idx === 52 || idx === 83;

      const baseParams = {
        "Studio Daylight": { b: 1.0, k: 5800, blur: 0, clutter: 0.08 },
        "Warm Tungsten": { b: 0.94, k: 3150, blur: 0.2, clutter: 0.36 },
        "Dim & Cluttered": { b: 0.43, k: 4650, blur: 0.95, clutter: 0.88 },
        "Overcast Glare": { b: 1.14, k: 6850, blur: 0.15, clutter: 0.48 },
      }[lighting];

      const seed = 10000 + p * 137 + shot * 31;

      records.push({
        image_id: `ML08-${String(idx).padStart(3, "0")}`,
        plant_id: plantId,
        indian_plant_id: indianPlantId,
        plant_species: species,
        label,
        capture_device: device,
        location_group: location,
        lighting_group: lighting,
        annotator: isTeamCapture
          ? idx % 2 === 0
            ? "Team-Annotator-A"
            : "Team-Annotator-B"
          : "IndianLeaf-Curator",
        license: isTeamCapture ? "CC0-1.0 (Team Original Capture)" : "CC-BY-4.0 (Open Leaf Reference)",
        split_group: groupSplit,
        split_naive: naiveSplit,
        is_duplicate_of: null,
        dhash: generateDHash(seed),
        label_uncertainty: isUncertainLabel,
        uncertainty_note: isUncertainLabel
          ? "Early chlorosis halo overlaps mild nutrient deficiency; flagged for dual-annotator review."
          : undefined,
        is_original_team_photo: isTeamCapture,
        seed,
        brightnessGain: Number((baseParams.b + ((idx % 5) - 2) * 0.025).toFixed(2)),
        kelvinTemp: baseParams.k + ((idx % 3) - 1) * 140,
        blurRadiusPx: baseParams.blur,
        bgClutterLevel: baseParams.clutter,
      });

      idx++;
    }
  }

  // Add 4 near-duplicate / motion-blur audit records (FR-01)
  const dupSources = [records[4], records[18], records[44], records[71]];
  dupSources.forEach((src, i) => {
    const dupId = `ML08-${String(idx++).padStart(3, "0")}`;
    records.push({
      ...src,
      image_id: dupId,
      is_duplicate_of: src.image_id,
      dhash: src.dhash,
      blurRadiusPx: i === 2 ? 2.6 : src.blurRadiusPx,
      annotator: "Team-Audit-Burst",
      label_uncertainty: i === 3,
      uncertainty_note: i === 3 ? "Burst duplicate captured 0.4s after primary frame." : undefined,
    });
  });

  // Add 2 severe motion-blur + dim mentor stress holdout samples (used by AT-02 quality-gate safety test)
  records.push({
    image_id: "ML08-101",
    plant_id: "P-061",
    indian_plant_id: "tomato",
    plant_species: "Solanum lycopersicum",
    label: "Fungal Spot",
    capture_device: "Budget Android A14",
    location_group: "Field Plot North",
    lighting_group: "Dim & Cluttered",
    annotator: "Mentor-Holdout",
    license: "CC0-1.0 (Mentor Holdout)",
    split_group: "test",
    split_naive: "test",
    is_duplicate_of: null,
    dhash: generateDHash(99001),
    label_uncertainty: false,
    is_original_team_photo: true,
    seed: 99001,
    brightnessGain: 0.34,
    kelvinTemp: 4400,
    blurRadiusPx: 1.8,
    bgClutterLevel: 0.94,
  });

  records.push({
    image_id: "ML08-102",
    plant_id: "P-062",
    indian_plant_id: "chilli",
    plant_species: "Capsicum annuum",
    label: "Powdery Mildew",
    capture_device: "Budget Android A14",
    location_group: "Field Plot North",
    lighting_group: "Dim & Cluttered",
    annotator: "Mentor-Holdout",
    license: "CC0-1.0 (Mentor Holdout)",
    split_group: "test",
    split_naive: "test",
    is_duplicate_of: null,
    dhash: generateDHash(99002),
    label_uncertainty: false,
    is_original_team_photo: true,
    seed: 99002,
    brightnessGain: 0.52,
    kelvinTemp: 3350,
    blurRadiusPx: 2.8,
    bgClutterLevel: 0.91,
  });

  return records;
}

export const MANIFEST_DATASET: LeafManifestRecord[] = buildManifestDataset();
