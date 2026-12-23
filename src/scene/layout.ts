export type Vec3 = readonly [number, number, number]

// World scale: one unit is one metre. Roomy 90 cm x 88 cm lab bench
// so all 14 reagent bottles and the active workspace are clearly separated.
export const BENCH_WIDTH = 0.9
export const BENCH_DEPTH = 0.88
export const BENCH_HEIGHT = 0.03
export const BENCH_TOP_Y = BENCH_HEIGHT
export const BENCH_CENTER_Z = 0.02

// Elevated back reagent shelf so Row 1 is clearly visible behind Row 2.
export const SHELF_HEIGHT = 0.055
export const SHELF_DEPTH = 0.16
export const SHELF_Z = -0.3

// Tripod & wire-gauze height above the bench top (clears the Bunsen burner barrel).
export const TRIPOD_TOP_Y = 0.195

export const BEAKER_DROP_RADIUS = 0.11
export const BURNER_DROP_RADIUS = 0.13
export const BEAKER_HIT_RADIUS = 0.088
export const BEAKER_HIT_HEIGHT = 0.18
export const BEAKER_HIT_Y = 0.09

// Hit volumes end at the cap so a front bottle never blocks the one behind it.
export const BOTTLE_HIT_RADIUS = 0.055
export const BOTTLE_HIT_HEIGHT = 0.21
export const BOTTLE_HIT_Y = 0.105

// Active front workspace: burner left, beaker center-right, dropper far right.
export const BURNER_POSITION: Vec3 = [-0.2, BENCH_TOP_Y, 0.31]
export const BEAKER_POSITION: Vec3 = [0.1, BENCH_TOP_Y, 0.31]
export const BEAKER_ON_BURNER_POSITION: Vec3 = [
  BURNER_POSITION[0],
  BENCH_TOP_Y + TRIPOD_TOP_Y,
  BURNER_POSITION[2],
]
export const DROPPER_POSITION: Vec3 = [0.31, BENCH_TOP_Y, 0.31]

export function getActiveBeakerPosition(onBurner: boolean): Vec3 {
  return onBurner ? BEAKER_ON_BURNER_POSITION : BEAKER_POSITION
}

export interface ReagentBottleSpec {
  id: string
  arabicName: string
  labelLines: readonly string[]
  formula: string
  color: string
  position: Vec3
}

// Three spacious rows (5 + 5 + 4) with 17 cm horizontal spacing and ~20 cm depth spacing.
const COL_5 = [-0.34, -0.17, 0, 0.17, 0.34] as const
const COL_4 = [-0.255, -0.085, 0.085, 0.255] as const
const ROW_1_Y = BENCH_TOP_Y + SHELF_HEIGHT
const ROW_1_Z = SHELF_Z
const ROW_2_Z = -0.1
const ROW_3_Z = 0.09

// All 14 reactants of the 11 reactions are selectable on the bench.
export const REAGENT_BOTTLES: readonly ReagentBottleSpec[] = [
  // Row 1 (elevated back shelf)
  {
    id: 'hcl',
    arabicName: 'حمض الهيدروكلوريك',
    labelLines: ['حمض', 'الهيدروكلوريك'],
    formula: 'HCl',
    color: '#f8fafc',
    position: [COL_5[0], ROW_1_Y, ROW_1_Z],
  },
  {
    id: 'naoh',
    arabicName: 'هيدروكسيد الصوديوم',
    labelLines: ['هيدروكسيد', 'الصوديوم'],
    formula: 'NaOH',
    color: '#f8fafc',
    position: [COL_5[1], ROW_1_Y, ROW_1_Z],
  },
  {
    id: 'agno3',
    arabicName: 'نترات الفضة',
    labelLines: ['نترات الفضة'],
    formula: 'AgNO₃',
    color: '#f8fafc',
    position: [COL_5[2], ROW_1_Y, ROW_1_Z],
  },
  {
    id: 'cuso4',
    arabicName: 'كبريتات النحاس',
    labelLines: ['كبريتات النحاس'],
    formula: 'CuSO₄',
    color: '#3b82f6',
    position: [COL_5[3], ROW_1_Y, ROW_1_Z],
  },
  {
    id: 'nacl',
    arabicName: 'كلوريد الصوديوم',
    labelLines: ['كلوريد', 'الصوديوم'],
    formula: 'NaCl',
    color: '#f8fafc',
    position: [COL_5[4], ROW_1_Y, ROW_1_Z],
  },

  // Row 2 (middle)
  {
    id: 'zn',
    arabicName: 'الزنك',
    labelLines: ['زنك'],
    formula: 'Zn',
    color: '#94a3b8',
    position: [COL_5[0], BENCH_TOP_Y, ROW_2_Z],
  },
  {
    id: 'caco3',
    arabicName: 'كربونات الكالسيوم',
    labelLines: ['كربونات', 'الكالسيوم'],
    formula: 'CaCO₃',
    color: '#e2e8f0',
    position: [COL_5[1], BENCH_TOP_Y, ROW_2_Z],
  },
  {
    id: 'cuso4_5h2o',
    arabicName: 'كبريتات النحاس الخماسية المائية',
    labelLines: ['كبريتات نحاس', 'خماسية الماء'],
    formula: 'CuSO₄.5H₂O',
    color: '#3b82f6',
    position: [COL_5[2], BENCH_TOP_Y, ROW_2_Z],
  },
  {
    id: 'nahco3',
    arabicName: 'بيكربونات الصوديوم',
    labelLines: ['بيكربونات', 'الصوديوم'],
    formula: 'NaHCO₃',
    color: '#f8fafc',
    position: [COL_5[3], BENCH_TOP_Y, ROW_2_Z],
  },
  {
    id: 'fecl3',
    arabicName: 'كلوريد الحديد الثالث',
    labelLines: ['كلوريد الحديد', 'الثالث'],
    formula: 'FeCl₃',
    color: '#b45309',
    position: [COL_5[4], BENCH_TOP_Y, ROW_2_Z],
  },

  // Row 3 (front-mid)
  {
    id: 'pbno32',
    arabicName: 'نترات الرصاص',
    labelLines: ['نترات', 'الرصاص'],
    formula: 'Pb(NO₃)₂',
    color: '#f8fafc',
    position: [COL_4[0], BENCH_TOP_Y, ROW_3_Z],
  },
  {
    id: 'ki',
    arabicName: 'يوديد البوتاسيوم',
    labelLines: ['يوديد', 'البوتاسيوم'],
    formula: 'KI',
    color: '#f8fafc',
    position: [COL_4[1], BENCH_TOP_Y, ROW_3_Z],
  },
  {
    id: 'bacl2',
    arabicName: 'كلوريد الباريوم',
    labelLines: ['كلوريد', 'الباريوم'],
    formula: 'BaCl₂',
    color: '#f8fafc',
    position: [COL_4[2], BENCH_TOP_Y, ROW_3_Z],
  },
  {
    id: 'na2so4',
    arabicName: 'كبريتات الصوديوم',
    labelLines: ['كبريتات', 'الصوديوم'],
    formula: 'Na₂SO₄',
    color: '#f8fafc',
    position: [COL_4[3], BENCH_TOP_Y, ROW_3_Z],
  },
]

export function bottlePosition(id: string): Vec3 | null {
  const bottle = REAGENT_BOTTLES.find((spec) => spec.id === id)
  return bottle === undefined ? null : bottle.position
}

export function clampToBench(x: number, z: number, margin: number): readonly [number, number] {
  const maxX = BENCH_WIDTH / 2 - margin
  const maxZ = BENCH_DEPTH / 2 - margin
  return [
    Math.min(Math.max(x, -maxX), maxX),
    Math.min(Math.max(z, BENCH_CENTER_Z - maxZ), BENCH_CENTER_Z + maxZ),
  ]
}

export function isOverBeaker(x: number, z: number, beakerPos: Vec3 = BEAKER_POSITION): boolean {
  return Math.hypot(x - beakerPos[0], z - beakerPos[2]) <= BEAKER_DROP_RADIUS
}

export function isOverBurner(x: number, z: number): boolean {
  return Math.hypot(x - BURNER_POSITION[0], z - BURNER_POSITION[2]) <= BURNER_DROP_RADIUS
}
