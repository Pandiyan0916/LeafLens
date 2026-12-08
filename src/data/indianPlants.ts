import type { LeafCategory, LeafSpecies } from "../types/leaflens";

export interface IndianPlantDiseaseInfo {
  id: string;
  diseaseName: string;
  visualCategory: LeafCategory;
  affectedPlants: string[];
  severity: "Low" | "Moderate" | "High";
  symptoms: string[];
  causes: string[];
  treatments: string[];
  prevention: string[];
}

export interface IndianPlantProfile {
  id: string;
  commonName: string;
  tamilName: string;
  scientificName: string;
  renderSpecies: LeafSpecies;
  category: "Fruit Tree" | "Flowering Ornamental" | "Vegetable Crop" | "Medicinal & Herb";
  commonDiseases: string[];
  primaryCategoryDemo: LeafCategory;
  careSummary: string;
  soilAndWater: string;
  imageUrl: string;
  seed: number;
}

export const INDIAN_PLANTS: IndianPlantProfile[] = [
  {
    id: "mango",
    commonName: "Mango",
    tamilName: "Maa / Maamaram (மா)",
    scientificName: "Mangifera indica",
    renderSpecies: "Capsicum annuum",
    category: "Fruit Tree",
    commonDiseases: ["Mango Anthracnose", "Powdery Mildew", "Bacterial Canker"],
    primaryCategoryDemo: "Fungal Spot",
    careSummary: "Thrives in warm tropical summers with full sun and dry flowering weather.",
    soilAndWater: "Deep well-drained loamy soil; avoid overhead watering during panicle bloom.",
    imageUrl: "/plants/mango.jpg",
    seed: 1101,
  },
  {
    id: "guava",
    commonName: "Guava",
    tamilName: "Koyya (கொய்யா)",
    scientificName: "Psidium guajava",
    renderSpecies: "Capsicum annuum",
    category: "Fruit Tree",
    commonDiseases: ["Cercospora Leaf Spot", "Algal Leaf Spot", "Guava Wilt"],
    primaryCategoryDemo: "Fungal Spot",
    careSummary: "Hardy Indian orchard tree sensitive to waterlogged winter soils.",
    soilAndWater: "Sandy loam pH 5.5–7.5; mulch base with Trichoderma-enriched compost.",
    imageUrl: "/plants/guava.jpg",
    seed: 1202,
  },
  {
    id: "hibiscus",
    commonName: "Hibiscus",
    tamilName: "Sembaruthi (செம்பருத்தி)",
    scientificName: "Hibiscus rosa-sinensis",
    renderSpecies: "Phaseolus vulgaris",
    category: "Flowering Ornamental",
    commonDiseases: ["Powdery Mildew", "Iron/Magnesium Chlorosis", "Leaf Spot"],
    primaryCategoryDemo: "Nutrient Stress",
    careSummary: "Beloved Indian balcony & temple shrub needing potassium and trace minerals.",
    soilAndWater: "Moist well-draining potting mix; 5–6 hours morning sunlight.",
    imageUrl: "/plants/hibiscus.jpg",
    seed: 1303,
  },
  {
    id: "rose",
    commonName: "Rose",
    tamilName: "Roja (ரோஜா)",
    scientificName: "Rosa indica",
    renderSpecies: "Solanum lycopersicum",
    category: "Flowering Ornamental",
    commonDiseases: ["Rose Black Spot", "Powdery Mildew", "Rose Rust"],
    primaryCategoryDemo: "Fungal Spot",
    careSummary: "Prone to black spot and powdery mildew during humid monsoon evenings.",
    soilAndWater: "Water strictly at soil level in the morning; avoid wetting foliage at night.",
    imageUrl: "/plants/rose.jpg",
    seed: 1404,
  },
  {
    id: "almond",
    commonName: "Almond",
    tamilName: "Vaadhumai (வாதுமை)",
    scientificName: "Prunus dulcis",
    renderSpecies: "Capsicum annuum",
    category: "Fruit Tree",
    commonDiseases: ["Shot Hole (Coryneum Blight)", "Leaf Curl", "Almond Rust"],
    primaryCategoryDemo: "Fungal Spot",
    careSummary: "Grown across northern Indian foothills; requires chill hours and airy pruning.",
    soilAndWater: "Light gravelly loam; zero standing water around root crown.",
    imageUrl: "/plants/almond.jpg",
    seed: 1505,
  },
  {
    id: "pomegranate",
    commonName: "Pomegranate",
    tamilName: "Maadhulai (மாதுளை)",
    scientificName: "Punica granatum",
    renderSpecies: "Capsicum annuum",
    category: "Fruit Tree",
    commonDiseases: ["Bacterial Blight (Telya)", "Cercospora Leaf Spot"],
    primaryCategoryDemo: "Fungal Spot",
    careSummary: "Drought-tolerant semi-arid crop vulnerable to monsoon bacterial blight.",
    soilAndWater: "Drip irrigation preferred; sanitize pruning shears between trees.",
    imageUrl: "/plants/pomegranate.jpg",
    seed: 1606,
  },
  {
    id: "jackfruit",
    commonName: "Jackfruit",
    tamilName: "Palaa (பலா)",
    scientificName: "Artocarpus heterophyllus",
    renderSpecies: "Phaseolus vulgaris",
    category: "Fruit Tree",
    commonDiseases: ["Colletotrichum Leaf Spot", "Pink Disease", "Zinc Deficiency"],
    primaryCategoryDemo: "Healthy",
    careSummary: "Resilient humid-tropics tree producing broad glossy dark-green leaves.",
    soilAndWater: "Rich alluvial or lateritic soil with good monsoon drainage.",
    imageUrl: "/plants/jackfruit.jpg",
    seed: 1707,
  },
  {
    id: "neem",
    commonName: "Neem",
    tamilName: "Veppilai / Vembu (வேம்பு)",
    scientificName: "Azadirachta indica",
    renderSpecies: "Solanum lycopersicum",
    category: "Medicinal & Herb",
    commonDiseases: ["Neem Powdery Mildew", "Alternaria Leaf Blight", "Nutrient Chlorosis"],
    primaryCategoryDemo: "Healthy",
    careSummary: "Naturally pest-repellent Indian shade tree; young saplings can get mildew in winter.",
    soilAndWater: "Thrives even in dry rocky soil; requires minimal supplemental watering.",
    imageUrl: "/plants/neem.jpg",
    seed: 1808,
  },
  {
    id: "jasmine",
    commonName: "Jasmine",
    tamilName: "Malligai (மல்லிகை)",
    scientificName: "Jasminum sambac",
    renderSpecies: "Phaseolus vulgaris",
    category: "Flowering Ornamental",
    commonDiseases: ["Alternaria Leaf Blight", "Jasmine Rust", "Iron Chlorosis"],
    primaryCategoryDemo: "Nutrient Stress",
    careSummary: "Fragrant summer bloomer sensitive to alkaline soil iron lockup.",
    soilAndWater: "Slightly acidic compost-rich mix; prune lightly after peak bloom.",
    imageUrl: "/plants/jasmine.jpg",
    seed: 1909,
  },
  {
    id: "amla",
    commonName: "Indian Gooseberry (Amla)",
    tamilName: "Nellikai (நெல்லிக்காய்)",
    scientificName: "Phyllanthus emblica",
    renderSpecies: "Solanum lycopersicum",
    category: "Fruit Tree",
    commonDiseases: ["Amla Rust (Ravenelia)", "Anthracnose Leaf Spot"],
    primaryCategoryDemo: "Fungal Spot",
    careSummary: "Hardy dryland orchard tree; monsoon humidity can trigger rust pustules.",
    soilAndWater: "Tolerates sodic/alkaline soils well; prune crowded inner branches.",
    imageUrl: "/plants/amla.jpg",
    seed: 2010,
  },
  {
    id: "tomato",
    commonName: "Tomato",
    tamilName: "Thakkali (தக்காளி)",
    scientificName: "Solanum lycopersicum",
    renderSpecies: "Solanum lycopersicum",
    category: "Vegetable Crop",
    commonDiseases: ["Early Blight (Alternaria)", "Septoria Leaf Spot", "Magnesium Chlorosis"],
    primaryCategoryDemo: "Fungal Spot",
    careSummary: "Widely grown Indian kitchen-garden crop requiring staking and bottom-leaf pruning.",
    soilAndWater: "Even soil moisture prevents blossom-end rot and fungal splash.",
    imageUrl: "/plants/tomato.jpg",
    seed: 2111,
  },
  {
    id: "chilli",
    commonName: "Chilli",
    tamilName: "Milagai (மிளகாய்)",
    scientificName: "Capsicum annuum",
    renderSpecies: "Capsicum annuum",
    category: "Vegetable Crop",
    commonDiseases: ["Chilli Leaf Curl", "Cercospora Frog-Eye Spot", "Powdery Mildew"],
    primaryCategoryDemo: "Powdery Mildew",
    careSummary: "Warm-season crop sensitive to sap-sucking thrips, mites, and powdery mildew.",
    soilAndWater: "Well-aerated raised beds; spray diluted neem oil fortnightly as preventive.",
    imageUrl: "/plants/chilli.jpg",
    seed: 2212,
  },
  {
    id: "brinjal",
    commonName: "Brinjal",
    tamilName: "Kathirikkai (கத்திரிக்காய்)",
    scientificName: "Solanum melongena",
    renderSpecies: "Phaseolus vulgaris",
    category: "Vegetable Crop",
    commonDiseases: ["Phomopsis Blight", "Cercospora Leaf Spot", "Nitrogen Deficiency"],
    primaryCategoryDemo: "Nutrient Stress",
    careSummary: "High-yielding warm crop needing steady organic compost and good spacing.",
    soilAndWater: "Water deeply 2–3 times weekly; remove yellow lower leaves early.",
    imageUrl: "/plants/brinjal.jpg",
    seed: 2313,
  },
  {
    id: "banana",
    commonName: "Banana",
    tamilName: "Vaazhai (வாழை)",
    scientificName: "Musa paradisiaca",
    renderSpecies: "Zea mays",
    category: "Fruit Tree",
    commonDiseases: ["Yellow/Black Sigatoka", "Panama Wilt Chlorosis"],
    primaryCategoryDemo: "Fungal Spot",
    careSummary: "Tropical staple with broad blades where fungal streaks spread rapidly in rain.",
    soilAndWater: "Rich organic mulch + steady moisture without stagnant puddles.",
    imageUrl: "/plants/banana.jpg",
    seed: 2414,
  },
  {
    id: "curry_leaves",
    commonName: "Curry Leaves",
    tamilName: "Karuveppilai (கறிவேப்பிலை)",
    scientificName: "Murraya koenigii",
    renderSpecies: "Solanum lycopersicum",
    category: "Medicinal & Herb",
    commonDiseases: ["Colletotrichum Leaf Spot", "Iron Chlorosis", "Powdery Mildew"],
    primaryCategoryDemo: "Healthy",
    careSummary: "Essential Indian kitchen plant; thrives on sunlight, buttermilk spray, and pruning.",
    soilAndWater: "Allow top inch of soil to dry between waterings; feed diluted vermicompost.",
    imageUrl: "/plants/curry_leaves.jpg",
    seed: 2515,
  },
];

export const INDIAN_DISEASE_GUIDE: IndianPlantDiseaseInfo[] = [
  {
    id: "anthracnose",
    diseaseName: "Anthracnose & Fungal Leaf Spot",
    visualCategory: "Fungal Spot",
    affectedPlants: ["Mango", "Guava", "Tomato", "Chilli", "Curry Leaves", "Rose"],
    severity: "High",
    symptoms: [
      "Dark brown to black circular or irregular spots with yellow halos on leaves",
      "Tiny concentric rings inside older lesions (Early Blight / Frog-Eye pattern)",
      "Premature yellowing and leaf drop starting from older lower foliage",
    ],
    causes: [
      "Fungal pathogens (Colletotrichum, Alternaria, Cercospora) favored by warm monsoon humidity",
      "Overhead watering splashing fungal spores from infected soil onto lower leaves",
      "Dense, unpruned canopy trapping morning dew on leaf surfaces",
    ],
    treatments: [
      "Prune and safely discard badly spotted leaves (do not put infected leaves in home compost)",
      "Spray 0.5% Neem oil + mild soap emulsifier every 7–10 days for mild garden cases",
      "For severe orchard spread, consult local Krishi Vigyan Kendra (KVK) for Copper Oxychloride or Bordeaux mixture (1%)",
    ],
    prevention: [
      "Water at the root zone in the morning so leaves dry quickly",
      "Apply organic straw or dry-leaf mulch to block soil splash",
      "Space plants and prune inner branches for airflow",
    ],
  },
  {
    id: "powdery_mildew",
    diseaseName: "Powdery Mildew",
    visualCategory: "Powdery Mildew",
    affectedPlants: ["Mango", "Hibiscus", "Rose", "Chilli", "Neem", "Curry Leaves"],
    severity: "Moderate",
    symptoms: [
      "Chalky white or grayish talcum-like powder patches on upper leaf surfaces",
      "Curling or puckering of tender young shoots and flower buds",
      "Note: Unlike sunlight glare, powdery mildew looks matte and stays visible from every angle",
    ],
    causes: [
      "Dry days followed by cool, humid nights (common in Indian post-monsoon and winter months)",
      "Shaded balconies or crowded plantings with stagnant air",
      "Excessive nitrogen fertilizer creating overly soft, susceptible new growth",
    ],
    treatments: [
      "Spray diluted Potassium Bicarbonate or Baking Soda solution (1 tsp + few drops mild soap per liter of water) in shade",
      "Apply cold-pressed Neem oil spray (3–5 ml/L) in the evening",
      "Wipe or snip heavily coated shoots cleanly",
    ],
    prevention: [
      "Place potted hibiscus, rose, and chilli in bright morning sun",
      "Avoid over-feeding high-urea fertilizers during humid weather",
      "Keep spacing open between garden pots",
    ],
  },
  {
    id: "nutrient_chlorosis",
    diseaseName: "Nutrient Deficiency (Chlorosis)",
    visualCategory: "Nutrient Stress",
    affectedPlants: ["Hibiscus", "Jasmine", "Brinjal", "Tomato", "Curry Leaves"],
    severity: "Low",
    symptoms: [
      "Uniform or interveinal yellowing while leaf veins remain darker green",
      "No discrete dark necrotic spots or chalky white fungal dust",
      "Note: Warm indoor lamps can make healthy green leaves look yellowish in photos",
    ],
    causes: [
      "Magnesium, iron, or nitrogen depletion in heavily watered pots",
      "High soil pH (>7.5) locking up iron uptake (common in Jasmine and Hibiscus)",
      "Root compaction or waterlogging preventing nutrient absorption",
    ],
    treatments: [
      "Top-dress pots with aged vermicompost or well-rotted cow-dung manure",
      "For interveinal yellowing, apply foliar Epsom salt (1 tsp Magnesium Sulfate per liter water)",
      "For iron chlorosis on Hibiscus/Jasmine, use chelated iron or mild acidic compost tea",
    ],
    prevention: [
      "Refresh top 2 inches of potting soil every 3–4 months",
      "Ensure pot drainage holes stay clear during monsoon rains",
      "Feed balanced NPK or seaweed extract monthly during active growth",
    ],
  },
  {
    id: "sigatoka_blight",
    diseaseName: "Sigatoka & Bacterial Leaf Blight",
    visualCategory: "Fungal Spot",
    affectedPlants: ["Banana", "Pomegranate", "Almond", "Brinjal"],
    severity: "High",
    symptoms: [
      "Elongated yellow streaks turning rusty brown or dark necrotic patches along leaf margins",
      "Water-soaked dark spots on Pomegranate (Telya) or Banana leaf blades",
      "Rapid drying of leaf edges reducing fruit size and plant vigor",
    ],
    causes: [
      "Mycosphaerella fungi (Banana Sigatoka) or Xanthomonas bacteria (Pomegranate Telya)",
      "Wind-driven rain and contaminated pruning tools spreading inoculum",
    ],
    treatments: [
      "Remove and destroy severely blighted leaves to slow spore buildup",
      "Apply Trichoderma viride or Pseudomonas fluorescens bio-control as soil/foliar support",
      "Verify before chemical sprays with local agricultural extension officers (KVK)",
    ],
    prevention: [
      "Disinfect pruning blades with rubbing alcohol between plants",
      "Maintain clean field borders and proper drainage channels",
      "Use disease-free planting suckers or certified nursery saplings",
    ],
  },
  {
    id: "healthy_reference",
    diseaseName: "Healthy Leaf Baseline",
    visualCategory: "Healthy",
    affectedPlants: ["All 15 Indian Plant Categories"],
    severity: "Low",
    symptoms: [
      "Consistent natural green chlorophyll color across leaf lamina",
      "Crisp, intact venation without necrotic rings, white powder, or marginal burn",
    ],
    causes: [
      "Balanced sunlight, well-drained soil, and adequate macro/micronutrients",
    ],
    treatments: [
      "No disease treatment required — maintain regular watering and observation",
    ],
    prevention: [
      "Inspect undersides of leaves weekly for early pests",
      "Retake check photos in bright indirect daylight against a plain background",
    ],
  },
];
