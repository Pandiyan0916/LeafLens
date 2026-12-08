import type {
  LeafCategory,
  LeafManifestRecord,
  LeafSpecies,
  LightingGroup,
  PerturbationParams,
} from "../types/leaflens";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function kelvinToRgbMultiplier(kelvin: number): [number, number, number] {
  // Normalized white-balance multiplier relative to ~5800K daylight
  const k = Math.max(2500, Math.min(8000, kelvin));
  if (k < 5800) {
    const t = (5800 - k) / 3300; // 0 to 1 as it gets warmer
    return [1 + 0.34 * t, 1 + 0.06 * t, 1 - 0.44 * t];
  } else {
    const t = (k - 5800) / 2200; // 0 to 1 as it gets cooler
    return [1 - 0.14 * t, 1 + 0.02 * t, 1 + 0.24 * t];
  }
}

function addOvalLeafSubpath(
  ctx: CanvasRenderingContext2D,
  lx: number,
  ly: number,
  len: number,
  wid: number,
  rot: number,
  tipSharpness = 0.6
) {
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(rot);
  ctx.moveTo(0, len * 0.5);
  ctx.bezierCurveTo(
    wid * 0.85,
    len * 0.25,
    wid * (0.95 - tipSharpness * 0.25),
    -len * 0.22,
    0,
    -len * 0.5
  );
  ctx.bezierCurveTo(
    -wid * (0.95 - tipSharpness * 0.25),
    -len * 0.22,
    -wid * 0.85,
    len * 0.25,
    0,
    len * 0.5
  );
  ctx.closePath();
  ctx.restore();
}

function addSerratedLeafSubpath(
  ctx: CanvasRenderingContext2D,
  lx: number,
  ly: number,
  len: number,
  wid: number,
  rot: number,
  teeth = 7,
  toothDepth = 0.14
) {
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(rot);
  const startY = len * 0.48;
  const endY = -len * 0.52;
  ctx.moveTo(0, startY);

  // Right serrated edge (bottom -> tip)
  for (let i = 1; i <= teeth; i++) {
    const t0 = (i - 0.5) / (teeth + 0.5);
    const t1 = i / (teeth + 0.5);
    const env0 = Math.sin(t0 * Math.PI * 0.92);
    const env1 = Math.sin(t1 * Math.PI * 0.92);
    const y0 = startY + (endY - startY) * t0;
    const y1 = startY + (endY - startY) * t1;
    ctx.lineTo(wid * env0 * (1 + toothDepth), y0);
    ctx.lineTo(wid * env1 * (1 - toothDepth * 0.5), y1);
  }
  ctx.lineTo(0, endY);

  // Left serrated edge (tip -> bottom)
  for (let i = teeth; i >= 1; i--) {
    const t1 = i / (teeth + 0.5);
    const t0 = (i - 0.5) / (teeth + 0.5);
    const env1 = Math.sin(t1 * Math.PI * 0.92);
    const env0 = Math.sin(t0 * Math.PI * 0.92);
    const y1 = startY + (endY - startY) * t1;
    const y0 = startY + (endY - startY) * t0;
    ctx.lineTo(-wid * env1 * (1 - toothDepth * 0.5), y1);
    ctx.lineTo(-wid * env0 * (1 + toothDepth), y0);
  }
  ctx.closePath();
  ctx.restore();
}

function addSickleLeafletSubpath(
  ctx: CanvasRenderingContext2D,
  lx: number,
  ly: number,
  len: number,
  wid: number,
  rot: number,
  side: 1 | -1
) {
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(rot);
  const teeth = 5;
  const startY = len * 0.48;
  const endY = -len * 0.52;
  ctx.moveTo(0, startY);

  for (let i = 1; i <= teeth; i++) {
    const t = i / (teeth + 0.5);
    const curveShift = side * Math.sin(t * Math.PI) * wid * 0.35;
    const env = Math.sin(t * Math.PI * 0.9);
    const y = startY + (endY - startY) * t;
    ctx.lineTo(wid * env * 0.92 + curveShift, y + len * 0.03);
    ctx.lineTo(wid * env * 0.7 + curveShift, y);
  }
  ctx.lineTo(side * wid * 0.28, endY);
  for (let i = teeth; i >= 1; i--) {
    const t = i / (teeth + 0.5);
    const curveShift = side * Math.sin(t * Math.PI) * wid * 0.35;
    const env = Math.sin(t * Math.PI * 0.9);
    const y = startY + (endY - startY) * t;
    ctx.lineTo(-wid * env * 0.72 + curveShift, y);
    ctx.lineTo(-wid * env * 0.9 + curveShift, y + len * 0.03);
  }
  ctx.closePath();
  ctx.restore();
}

function drawLeafSilhouette(
  ctx: CanvasRenderingContext2D,
  species: LeafSpecies,
  cx: number,
  cy: number,
  scale: number,
  angleRad: number,
  plantId?: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.beginPath();

  if (plantId === "mango") {
    // Long narrow drooping lanceolate leaf with slight asymmetric wave
    ctx.moveTo(-scale * 0.02, scale * 0.92);
    ctx.bezierCurveTo(scale * 0.34, scale * 0.46, scale * 0.3, -scale * 0.38, scale * 0.04, -scale * 0.96);
    ctx.bezierCurveTo(-scale * 0.28, -scale * 0.38, -scale * 0.36, scale * 0.44, -scale * 0.02, scale * 0.92);
    ctx.closePath();
  } else if (plantId === "guava") {
    // Broad rounded-tip oblong elliptical leaf
    ctx.moveTo(0, scale * 0.78);
    ctx.bezierCurveTo(scale * 0.64, scale * 0.62, scale * 0.62, -scale * 0.44, 0, -scale * 0.78);
    ctx.bezierCurveTo(-scale * 0.62, -scale * 0.44, -scale * 0.64, scale * 0.62, 0, scale * 0.78);
    ctx.closePath();
  } else if (plantId === "hibiscus") {
    // Broad ovate coarsely toothed hibiscus leaf
    addSerratedLeafSubpath(ctx, 0, 0, scale * 1.62, scale * 0.68, 0, 7, 0.16);
  } else if (plantId === "rose") {
    // Classic trifoliate rose sprig: 1 large terminal serrated leaflet + 2 side leaflets
    addSerratedLeafSubpath(ctx, 0, -scale * 0.34, scale * 0.95, scale * 0.38, 0, 6, 0.12);
    addSerratedLeafSubpath(ctx, -scale * 0.46, scale * 0.25, scale * 0.72, scale * 0.3, -0.78, 5, 0.12);
    addSerratedLeafSubpath(ctx, scale * 0.46, scale * 0.25, scale * 0.72, scale * 0.3, 0.78, 5, 0.12);
  } else if (plantId === "almond") {
    // Slender finely tapered almond leaf
    addSerratedLeafSubpath(ctx, 0, 0, scale * 1.76, scale * 0.34, 0, 9, 0.06);
  } else if (plantId === "pomegranate") {
    // Slender twig with opposite pairs of small narrow glossy leaves
    addOvalLeafSubpath(ctx, 0, -scale * 0.62, scale * 0.62, scale * 0.17, 0, 0.4);
    addOvalLeafSubpath(ctx, -scale * 0.32, -scale * 0.2, scale * 0.56, scale * 0.16, -0.82, 0.35);
    addOvalLeafSubpath(ctx, scale * 0.32, -scale * 0.2, scale * 0.56, scale * 0.16, 0.82, 0.35);
    addOvalLeafSubpath(ctx, -scale * 0.34, scale * 0.28, scale * 0.58, scale * 0.17, -0.92, 0.35);
    addOvalLeafSubpath(ctx, scale * 0.34, scale * 0.28, scale * 0.58, scale * 0.17, 0.92, 0.35);
  } else if (plantId === "jackfruit") {
    // Thick broad obovate leaf (widest near upper half)
    ctx.moveTo(0, scale * 0.82);
    ctx.bezierCurveTo(scale * 0.32, scale * 0.35, scale * 0.76, -scale * 0.24, 0, -scale * 0.84);
    ctx.bezierCurveTo(-scale * 0.76, -scale * 0.24, -scale * 0.32, scale * 0.35, 0, scale * 0.82);
    ctx.closePath();
  } else if (plantId === "neem") {
    // Iconic compound pinnate neem sprig with curved falcate serrated leaflets
    addSerratedLeafSubpath(ctx, 0, -scale * 0.72, scale * 0.56, scale * 0.14, 0, 5, 0.18);
    for (let i = 0; i < 4; i++) {
      const y = -scale * 0.36 + i * scale * 0.32;
      addSickleLeafletSubpath(ctx, -scale * 0.34, y, scale * 0.54, scale * 0.14, -0.95, -1);
      addSickleLeafletSubpath(ctx, scale * 0.34, y, scale * 0.54, scale * 0.14, 0.95, 1);
    }
  } else if (plantId === "jasmine") {
    // Opposite pair of glossy bright-green jasmine leaves + terminal leaf
    addOvalLeafSubpath(ctx, 0, -scale * 0.42, scale * 0.84, scale * 0.32, 0, 0.55);
    addOvalLeafSubpath(ctx, -scale * 0.42, scale * 0.24, scale * 0.72, scale * 0.28, -0.82, 0.5);
    addOvalLeafSubpath(ctx, scale * 0.42, scale * 0.24, scale * 0.72, scale * 0.28, 0.82, 0.5);
  } else if (plantId === "amla") {
    // Feathery pinnate branchlet with rows of tiny oblong leaflets
    for (let i = 0; i < 9; i++) {
      const y = -scale * 0.74 + i * scale * 0.18;
      const taper = 1 - Math.abs(i - 4) * 0.08;
      addOvalLeafSubpath(ctx, -scale * 0.25 * taper, y, scale * 0.36 * taper, scale * 0.075, -1.25, 0.2);
      addOvalLeafSubpath(ctx, scale * 0.25 * taper, y, scale * 0.36 * taper, scale * 0.075, 1.25, 0.2);
    }
  } else if (plantId === "tomato") {
    // Deeply lobed tomato leaf
    const pts: [number, number][] = [
      [0, scale * 0.82],
      [scale * 0.24, scale * 0.64],
      [scale * 0.62, scale * 0.54],
      [scale * 0.38, scale * 0.26],
      [scale * 0.68, scale * 0.05],
      [scale * 0.4, -scale * 0.18],
      [scale * 0.56, -scale * 0.46],
      [scale * 0.22, -scale * 0.64],
      [0, -scale * 0.9],
      [-scale * 0.22, -scale * 0.64],
      [-scale * 0.56, -scale * 0.46],
      [-scale * 0.4, -scale * 0.18],
      [-scale * 0.68, scale * 0.05],
      [-scale * 0.38, scale * 0.26],
      [-scale * 0.62, scale * 0.54],
      [-scale * 0.24, scale * 0.64],
    ];
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      ctx.quadraticCurveTo(prev[0], prev[1], (prev[0] + curr[0]) / 2, (prev[1] + curr[1]) / 2);
    }
    ctx.closePath();
  } else if (plantId === "chilli") {
    // Smooth tapered ovate-acuminate pepper leaf
    ctx.moveTo(0, scale * 0.82);
    ctx.bezierCurveTo(scale * 0.54, scale * 0.46, scale * 0.48, -scale * 0.36, 0, -scale * 0.9);
    ctx.bezierCurveTo(-scale * 0.48, -scale * 0.36, -scale * 0.54, scale * 0.46, 0, scale * 0.82);
    ctx.closePath();
  } else if (plantId === "brinjal") {
    // Wide wavy-lobed brinjal leaf
    const pts: [number, number][] = [
      [0, scale * 0.78],
      [scale * 0.52, scale * 0.72],
      [scale * 0.74, scale * 0.35],
      [scale * 0.62, scale * 0.12],
      [scale * 0.78, -scale * 0.16],
      [scale * 0.48, -scale * 0.44],
      [scale * 0.38, -scale * 0.68],
      [0, -scale * 0.88],
      [-scale * 0.38, -scale * 0.68],
      [-scale * 0.48, -scale * 0.44],
      [-scale * 0.78, -scale * 0.16],
      [-scale * 0.62, scale * 0.12],
      [-scale * 0.74, scale * 0.35],
      [-scale * 0.52, scale * 0.72],
    ];
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      ctx.quadraticCurveTo(prev[0], prev[1], (prev[0] + curr[0]) / 2, (prev[1] + curr[1]) / 2);
    }
    ctx.closePath();
  } else if (plantId === "banana") {
    // Broad paddle-oblong tropical banana blade with rounded top & two natural tear notches
    ctx.moveTo(0, scale * 0.88);
    ctx.bezierCurveTo(scale * 0.55, scale * 0.82, scale * 0.62, scale * 0.2, scale * 0.58, -scale * 0.15);
    ctx.lineTo(scale * 0.32, -scale * 0.22);
    ctx.lineTo(scale * 0.57, -scale * 0.28);
    ctx.bezierCurveTo(scale * 0.54, -scale * 0.7, scale * 0.26, -scale * 0.9, 0, -scale * 0.92);
    ctx.bezierCurveTo(-scale * 0.26, -scale * 0.9, -scale * 0.54, -scale * 0.7, -scale * 0.56, scale * 0.08);
    ctx.lineTo(-scale * 0.28, scale * 0.14);
    ctx.lineTo(-scale * 0.55, scale * 0.2);
    ctx.bezierCurveTo(-scale * 0.52, scale * 0.68, -scale * 0.32, scale * 0.84, 0, scale * 0.88);
    ctx.closePath();
  } else if (plantId === "curry_leaves") {
    // Pinnate kadi patta sprig with 9 glossy asymmetric ovate leaflets
    addOvalLeafSubpath(ctx, 0, -scale * 0.76, scale * 0.44, scale * 0.16, 0, 0.55);
    for (let i = 0; i < 4; i++) {
      const y = -scale * 0.42 + i * scale * 0.31;
      addOvalLeafSubpath(ctx, -scale * 0.3, y, scale * 0.45, scale * 0.16, -0.92, 0.55);
      addOvalLeafSubpath(ctx, scale * 0.3, y + scale * 0.04, scale * 0.45, scale * 0.16, 0.92, 0.55);
    }
  } else if (species === "Zea mays") {
    // Long lanceolate blade
    ctx.moveTo(0, scale * 0.88);
    ctx.bezierCurveTo(scale * 0.32, scale * 0.4, scale * 0.26, -scale * 0.45, 0, -scale * 0.92);
    ctx.bezierCurveTo(-scale * 0.26, -scale * 0.45, -scale * 0.32, scale * 0.4, 0, scale * 0.88);
  } else if (species === "Solanum lycopersicum") {
    // Lobed tomato leaflet
    const pts: [number, number][] = [
      [0, scale * 0.82],
      [scale * 0.25, scale * 0.62],
      [scale * 0.56, scale * 0.52],
      [scale * 0.42, scale * 0.25],
      [scale * 0.62, scale * 0.04],
      [scale * 0.44, -scale * 0.2],
      [scale * 0.52, -scale * 0.44],
      [scale * 0.22, -scale * 0.65],
      [0, -scale * 0.88],
      [-scale * 0.22, -scale * 0.65],
      [-scale * 0.52, -scale * 0.44],
      [-scale * 0.44, -scale * 0.2],
      [-scale * 0.62, scale * 0.04],
      [-scale * 0.42, scale * 0.25],
      [-scale * 0.56, scale * 0.52],
      [-scale * 0.25, scale * 0.62],
    ];
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const mx = (prev[0] + curr[0]) / 2;
      const my = (prev[1] + curr[1]) / 2;
      ctx.quadraticCurveTo(prev[0], prev[1], mx, my);
    }
    ctx.closePath();
  } else if (species === "Phaseolus vulgaris") {
    // Broad cordate bean leaf
    ctx.moveTo(0, scale * 0.78);
    ctx.bezierCurveTo(scale * 0.68, scale * 0.88, scale * 0.78, -scale * 0.12, 0, -scale * 0.86);
    ctx.bezierCurveTo(-scale * 0.78, -scale * 0.12, -scale * 0.68, scale * 0.88, 0, scale * 0.78);
  } else {
    // Ovate pepper leaf
    ctx.moveTo(0, scale * 0.82);
    ctx.bezierCurveTo(scale * 0.58, scale * 0.48, scale * 0.56, -scale * 0.36, 0, -scale * 0.88);
    ctx.bezierCurveTo(-scale * 0.56, -scale * 0.36, -scale * 0.58, scale * 0.48, 0, scale * 0.82);
  }

  ctx.restore();
}

function getHealthyLeafPalette(plantId?: string): [string, string, string] {
  switch (plantId) {
    case "mango":
      return ["#2f7a38", "#23632c", "#1a4d22"];
    case "guava":
      return ["#589b44", "#448335", "#356a29"];
    case "hibiscus":
      return ["#3da644", "#2e8b36", "#226e29"];
    case "rose":
      return ["#418c3c", "#32722f", "#265a24"];
    case "almond":
      return ["#68a358", "#538a45", "#407034"];
    case "pomegranate":
      return ["#48963c", "#387e2f", "#2a6323"];
    case "jackfruit":
      return ["#2a7234", "#1f5b28", "#16461e"];
    case "neem":
      return ["#4c9942", "#3b8033", "#2d6627"];
    case "jasmine":
      return ["#52ad47", "#3d9136", "#2f7529"];
    case "amla":
      return ["#64a84f", "#4f8f3d", "#3d732f"];
    case "banana":
      return ["#4ea83c", "#3c8e2e", "#2d7122"];
    case "curry_leaves":
      return ["#2c6e31", "#215826", "#18441c"];
    case "brinjal":
      return ["#4e8a48", "#3d7239", "#2f5a2c"];
    default:
      return ["#3a8c44", "#2e7838", "#24632f"];
  }
}

export interface RenderOptions {
  size?: number;
  perturbation?: Partial<PerturbationParams>;
}

export function renderLeafSpecimenToCanvas(
  canvas: HTMLCanvasElement,
  record: Pick<
    LeafManifestRecord,
    | "seed"
    | "plant_species"
    | "label"
    | "lighting_group"
    | "brightnessGain"
    | "kelvinTemp"
    | "blurRadiusPx"
    | "bgClutterLevel"
  > & { plant_id?: string; indian_plant_id?: string },
  options: RenderOptions = {}
): ImageData {
  const size = options.size ?? 224;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Could not acquire 2D canvas context.");
  }

  const effectivePlantId = record.indian_plant_id || record.plant_id;
  const rand = mulberry32(record.seed);
  const brightness = options.perturbation?.brightnessGain ?? record.brightnessGain;
  const kelvin = options.perturbation?.kelvinTemp ?? record.kelvinTemp;
  const blurPx = options.perturbation?.blurRadiusPx ?? record.blurRadiusPx;
  const clutter = options.perturbation?.bgClutterLevel ?? record.bgClutterLevel;

  // 1. Background surface
  if (clutter < 0.22) {
    // Clean lab/studio card background
    const bgGrad = ctx.createLinearGradient(0, 0, size, size);
    bgGrad.addColorStop(0, "#f1f5f0");
    bgGrad.addColorStop(1, "#e1e8df");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);
  } else {
    // Natural soil / field / wood table background with organic clutter
    const soilBase = record.lighting_group === "Warm Tungsten" ? "#4e3927" : "#443a31";
    ctx.fillStyle = soilBase;
    ctx.fillRect(0, 0, size, size);

    // Organic soil patches & mulch
    const patchCount = Math.floor(26 + clutter * 70);
    for (let i = 0; i < patchCount; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const r = (0.02 + rand() * 0.08) * size;
      const tone = Math.floor(45 + rand() * 65);
      ctx.fillStyle =
        rand() > 0.35
          ? `rgba(${tone + 18}, ${tone + 6}, ${tone - 6}, 0.55)`
          : `rgba(${tone - 10}, ${tone + 18}, ${tone - 15}, 0.35)`;
      ctx.beginPath();
      ctx.ellipse(px, py, r, r * (0.5 + rand() * 0.8), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dry twigs / grass blades across perimeter
    const twigCount = Math.floor(8 + clutter * 26);
    for (let i = 0; i < twigCount; i++) {
      const x1 = rand() * size;
      const y1 = rand() * size;
      const len = (0.14 + rand() * 0.28) * size;
      const ang = rand() * Math.PI * 2;
      ctx.strokeStyle =
        rand() > 0.45
          ? `rgba(148, 124, 84, ${0.4 + clutter * 0.35})`
          : `rgba(74, 108, 52, ${0.35 + clutter * 0.35})`;
      ctx.lineWidth = 1.2 + rand() * 2.4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
      ctx.stroke();
    }
  }

  // Leaf geometry
  const isCompoundShowcase = ["rose", "pomegranate", "neem", "jasmine", "amla", "curry_leaves"].includes(
    effectivePlantId || ""
  );
  const cx = size * (0.5 + (rand() - 0.5) * 0.04);
  const cy = size * (0.5 + (rand() - 0.5) * 0.04);
  const leafScale = size * (0.37 + rand() * 0.04);
  const angle = isCompoundShowcase ? (rand() - 0.5) * 0.24 : (rand() - 0.5) * 0.5;

  // Draw compound sprig connecting stem underneath leaflets if applicable
  if (isCompoundShowcase) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.strokeStyle =
      effectivePlantId === "rose" || effectivePlantId === "pomegranate" || effectivePlantId === "curry_leaves"
        ? "#6b543c"
        : "#4a7838";
    ctx.lineWidth = Math.max(2, size * 0.015);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, leafScale * 1.05);
    ctx.lineTo(0, -leafScale * 0.65);
    ctx.stroke();
    ctx.restore();
  }

  // Soft leaf drop shadow
  ctx.save();
  ctx.translate(size * 0.022, size * 0.026);
  drawLeafSilhouette(ctx, record.plant_species, cx, cy, leafScale, angle, effectivePlantId);
  ctx.fillStyle = "rgba(15, 23, 18, 0.22)";
  ctx.fill();
  ctx.restore();

  // Clip to leaf blade
  ctx.save();
  drawLeafSilhouette(ctx, record.plant_species, cx, cy, leafScale, angle, effectivePlantId);
  ctx.clip();

  // 2. Base lamina chlorophyll fill
  const baseGrad = ctx.createRadialGradient(
    cx - leafScale * 0.15,
    cy - leafScale * 0.2,
    leafScale * 0.1,
    cx,
    cy,
    leafScale * 1.05
  );

  if (record.label === "Nutrient Stress") {
    // Chlorotic yellow-green lamina
    baseGrad.addColorStop(0, "#7ea339");
    baseGrad.addColorStop(0.55, "#b7b932");
    baseGrad.addColorStop(1, "#c9a82b");
  } else if (record.label === "Fungal Spot") {
    baseGrad.addColorStop(0, "#3e803b");
    baseGrad.addColorStop(0.7, "#346e34");
    baseGrad.addColorStop(1, "#456b2e");
  } else if (record.label === "Powdery Mildew") {
    baseGrad.addColorStop(0, "#3c7c3e");
    baseGrad.addColorStop(1, "#2f6633");
  } else {
    const [c0, c1, c2] = getHealthyLeafPalette(effectivePlantId);
    baseGrad.addColorStop(0, c0);
    baseGrad.addColorStop(0.6, c1);
    baseGrad.addColorStop(1, c2);
  }

  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle cellular mottling
  for (let i = 0; i < 120; i++) {
    const mx = cx + (rand() - 0.5) * leafScale * 1.4;
    const my = cy + (rand() - 0.5) * leafScale * 1.6;
    const mr = size * (0.015 + rand() * 0.04);
    ctx.fillStyle =
      record.label === "Nutrient Stress"
        ? `rgba(218, 196, 56, ${0.12 + rand() * 0.16})`
        : `rgba(38, 108, 45, ${0.08 + rand() * 0.1})`;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Venation (midrib + lateral veins)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle =
    record.label === "Nutrient Stress"
      ? "rgba(64, 118, 46, 0.78)" // classic green veins against yellow interveinal chlorosis
      : effectivePlantId === "brinjal"
      ? "rgba(148, 118, 168, 0.58)"
      : effectivePlantId === "jackfruit" || effectivePlantId === "guava"
      ? "rgba(212, 232, 166, 0.65)"
      : "rgba(164, 214, 144, 0.48)";

  if (!isCompoundShowcase) {
    ctx.lineWidth = Math.max(1.4, size * 0.012);
    ctx.beginPath();
    ctx.moveTo(0, leafScale * 0.85);
    ctx.lineTo(0, -leafScale * 0.82);
    ctx.stroke();

    if (effectivePlantId === "banana") {
      // Dense perpendicular banana striations
      ctx.lineWidth = Math.max(0.8, size * 0.0045);
      for (let v = 0; v < 14; v++) {
        const y0 = leafScale * (0.72 - v * 0.11);
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, y0);
          ctx.lineTo(dir * leafScale * 0.58, y0 - leafScale * 0.06);
          ctx.stroke();
        }
      }
    } else if (effectivePlantId === "guava") {
      // Deeply impressed parallel guava ribs
      ctx.lineWidth = Math.max(1.1, size * 0.0075);
      for (let v = 0; v < 9; v++) {
        const y0 = leafScale * (0.6 - v * 0.15);
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, y0);
          ctx.quadraticCurveTo(dir * leafScale * 0.34, y0 - leafScale * 0.04, dir * leafScale * 0.52, y0 - leafScale * 0.18);
          ctx.stroke();
        }
      }
    } else {
      const veinPairs =
        effectivePlantId === "mango" ? 10 : record.plant_species === "Zea mays" ? 6 : 7;
      ctx.lineWidth = Math.max(0.9, size * 0.0055);
      for (let v = 0; v < veinPairs; v++) {
        const y0 = leafScale * (0.62 - v * (1.24 / veinPairs));
        const span =
          effectivePlantId === "mango"
            ? leafScale * 0.25
            : leafScale * (0.48 - Math.abs(v - veinPairs * 0.4) * 0.05);
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, y0);
          ctx.quadraticCurveTo(dir * span * 0.5, y0 - leafScale * 0.06, dir * span, y0 - leafScale * 0.18);
          ctx.stroke();
        }
      }
    }
  }
  ctx.restore();

  // 4. Symptom overlays
  if (record.label === "Fungal Spot") {
    const spotCount = 9 + Math.floor(rand() * 10);
    for (let s = 0; s < spotCount; s++) {
      const sx = cx + (rand() - 0.5) * leafScale * 0.9;
      const sy = cy + (rand() - 0.5) * leafScale * 1.25;
      const sr = size * (0.018 + rand() * 0.036);

      // Chlorotic yellow halo
      const halo = ctx.createRadialGradient(sx, sy, sr * 0.4, sx, sy, sr * 1.75);
      halo.addColorStop(0, "rgba(196, 178, 44, 0.75)");
      halo.addColorStop(1, "rgba(196, 178, 44, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 1.75, 0, Math.PI * 2);
      ctx.fill();

      // Necrotic dark brown lesion core
      ctx.fillStyle = rand() > 0.35 ? "#3b2014" : "#54301d";
      ctx.beginPath();
      ctx.ellipse(sx, sy, sr, sr * (0.72 + rand() * 0.4), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();

      // Inner concentric ring
      ctx.strokeStyle = "rgba(96, 56, 30, 0.75)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  } else if (record.label === "Powdery Mildew") {
    const colonyCount = 7 + Math.floor(rand() * 7);
    for (let c = 0; c < colonyCount; c++) {
      const px = cx + (rand() - 0.5) * leafScale * 0.85;
      const py = cy + (rand() - 0.5) * leafScale * 1.15;
      const pr = size * (0.045 + rand() * 0.075);

      const colony = ctx.createRadialGradient(px, py, pr * 0.1, px, py, pr);
      colony.addColorStop(0, "rgba(242, 245, 238, 0.88)");
      colony.addColorStop(0.55, "rgba(226, 232, 222, 0.62)");
      colony.addColorStop(1, "rgba(218, 226, 214, 0)");
      ctx.fillStyle = colony;
      ctx.beginPath();
      ctx.ellipse(px, py, pr, pr * (0.7 + rand() * 0.45), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();

      // Powdery speckled grains
      for (let g = 0; g < 18; g++) {
        const gx = px + (rand() - 0.5) * pr * 1.4;
        const gy = py + (rand() - 0.5) * pr * 1.4;
        ctx.fillStyle = `rgba(248, 250, 246, ${0.4 + rand() * 0.45})`;
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }
  }

  // Optional specular glare under Overcast Glare
  if (record.lighting_group === "Overcast Glare") {
    const gx = cx + (rand() - 0.5) * leafScale * 0.4;
    const gy = cy - leafScale * 0.18;
    const glare = ctx.createRadialGradient(gx, gy, 2, gx, gy, leafScale * 0.42);
    glare.addColorStop(0, "rgba(255, 255, 255, 0.52)");
    glare.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, size, size);
  }

  ctx.restore(); // End leaf silhouette clip

  // Petiole stem (for single leaves)
  if (!isCompoundShowcase) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.strokeStyle = record.label === "Nutrient Stress" ? "#8ca038" : "#3a7335";
    ctx.lineWidth = Math.max(2.5, size * 0.022);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, leafScale * 0.78);
    ctx.quadraticCurveTo(size * 0.02, leafScale * 0.98, size * 0.04, leafScale * 1.12);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Pixel-level Domain Shift: Color Temp, Brightness, Sensor Noise, and Blur
  let imgData = ctx.getImageData(0, 0, size, size);

  if (blurPx > 0.25) {
    // Apply directional motion/defocus box blur on pixel buffer
    imgData = applyMotionDefocusBlur(imgData, blurPx);
  }

  const data = imgData.data;
  const [rMult, gMult, bMult] = kelvinToRgbMultiplier(kelvin);
  const noiseAmp = brightness < 0.65 ? (0.7 - brightness) * 28 : 4;

  for (let i = 0; i < data.length; i += 4) {
    const n = (rand() - 0.5) * noiseAmp;
    data[i] = clampByte(data[i] * brightness * rMult + n);
    data[i + 1] = clampByte(data[i + 1] * brightness * gMult + n);
    data[i + 2] = clampByte(data[i + 2] * brightness * bMult + n);
  }

  ctx.putImageData(imgData, 0, 0);
  return imgData;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

export function applyMotionDefocusBlur(src: ImageData, radiusPx: number): ImageData {
  const { width, height, data } = src;
  const out = new Uint8ClampedArray(data.length);
  const rx = Math.max(1, Math.round(radiusPx * 1.6));
  const ry = Math.max(1, Math.round(radiusPx * 0.8));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let dy = -ry; dy <= ry; dy++) {
        const yy = Math.min(height - 1, Math.max(0, y + dy));
        for (let dx = -rx; dx <= rx; dx++) {
          const xx = Math.min(width - 1, Math.max(0, x + dx));
          const idx = (yy * width + xx) * 4;
          r += data[idx];
          g += data[idx + 1];
          b += data[idx + 2];
          count++;
        }
      }
      const oIdx = (y * width + x) * 4;
      out[oIdx] = r / count;
      out[oIdx + 1] = g / count;
      out[oIdx + 2] = b / count;
      out[oIdx + 3] = 255;
    }
  }
  return new ImageData(out, width, height);
}

export function applyLivePerturbationToImageData(
  src: ImageData,
  perturbation: PerturbationParams
): ImageData {
  let working = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
  if (perturbation.blurRadiusPx > 0.25) {
    working = applyMotionDefocusBlur(working, perturbation.blurRadiusPx);
  }

  const data = working.data;
  const [rMult, gMult, bMult] = kelvinToRgbMultiplier(perturbation.kelvinTemp);
  const rand = mulberry32(918273);

  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % working.width;
    const y = Math.floor(i / 4 / working.width);
    const dx = Math.abs(x / working.width - 0.5);
    const dy = Math.abs(y / working.height - 0.5);
    const isBorder = dx > 0.34 || dy > 0.34;

    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (isBorder && perturbation.bgClutterLevel > 0.15) {
      // Inject synthetic field clutter texture in peripheral region
      const speckle = (rand() - 0.5) * 110 * perturbation.bgClutterLevel;
      r = clampByte(r * (1 - 0.3 * perturbation.bgClutterLevel) + 62 * perturbation.bgClutterLevel + speckle);
      g = clampByte(g * (1 - 0.3 * perturbation.bgClutterLevel) + 52 * perturbation.bgClutterLevel + speckle * 0.8);
      b = clampByte(b * (1 - 0.3 * perturbation.bgClutterLevel) + 36 * perturbation.bgClutterLevel + speckle * 0.6);
    }

    data[i] = clampByte(r * perturbation.brightnessGain * rMult);
    data[i + 1] = clampByte(g * perturbation.brightnessGain * gMult);
    data[i + 2] = clampByte(b * perturbation.brightnessGain * bMult);
  }
  return working;
}

export function centerCropAndResizeTo224(
  img: HTMLImageElement | HTMLCanvasElement,
  perturbation?: PerturbationParams
): { canvas: HTMLCanvasElement; imageData: ImageData } {
  const size = 224;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D context unavailable");

  const srcW =
    (img instanceof HTMLImageElement ? img.naturalWidth || img.width : img.width) || size;
  const srcH =
    (img instanceof HTMLImageElement ? img.naturalHeight || img.height : img.height) || size;
  const cropSide = Math.max(1, Math.min(srcW, srcH));
  const sx = Math.floor((srcW - cropSide) / 2);
  const sy = Math.floor((srcH - cropSide) / 2);

  ctx.fillStyle = "#f4f6f4";
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);

  let imageData = ctx.getImageData(0, 0, size, size);
  if (perturbation) {
    imageData = applyLivePerturbationToImageData(imageData, perturbation);
    ctx.putImageData(imageData, 0, 0);
  }
  return { canvas, imageData };
}

export const LIGHTING_PRESETS: Record<LightingGroup, PerturbationParams> = {
  "Studio Daylight": {
    brightnessGain: 1.0,
    kelvinTemp: 5800,
    blurRadiusPx: 0,
    bgClutterLevel: 0.08,
  },
  "Warm Tungsten": {
    brightnessGain: 0.94,
    kelvinTemp: 3100,
    blurRadiusPx: 0.3,
    bgClutterLevel: 0.42,
  },
  "Dim & Cluttered": {
    brightnessGain: 0.44,
    kelvinTemp: 4700,
    blurRadiusPx: 0.9,
    bgClutterLevel: 0.88,
  },
  "Overcast Glare": {
    brightnessGain: 1.18,
    kelvinTemp: 6900,
    blurRadiusPx: 0.2,
    bgClutterLevel: 0.55,
  },
};

export function createSpecimenDataUrl(
  record: LeafManifestRecord,
  size = 224,
  perturbation?: Partial<PerturbationParams>
): string {
  const canvas = document.createElement("canvas");
  renderLeafSpecimenToCanvas(canvas, record, { size, perturbation });
  return canvas.toDataURL("image/png");
}
