import {
  DamageSeverity,
  DamageSize,
  PaintType,
  VehicleBodyClass,
} from '../types';

/** Quotes expire after 3 days if not approved by the customer. */
export const QUOTE_EXPIRY_DAYS = 3;

export type DamageCategory =
  | 'paint_surface'
  | 'dents'
  | 'bumper_plastic'
  | 'rust'
  | 'collision'
  | 'lights_trim_wheels';

export type PanelId =
  | 'front_bumper'
  | 'rear_bumper'
  | 'hood'
  | 'roof'
  | 'trunk_lid'
  | 'front_left_fender'
  | 'front_right_fender'
  | 'rear_left_quarter'
  | 'rear_right_quarter'
  | 'front_left_door'
  | 'front_right_door'
  | 'rear_left_door'
  | 'rear_right_door'
  | 'side_mirror'
  | 'headlight_taillight'
  | 'grille'
  | 'side_skirt'
  | 'pillar'
  | 'wheel'
  | 'fuel_lid'
  | 'spoiler'
  | 'vehicle_frame';

export interface PanelOption {
  id: PanelId;
  label: string;
  factor: number;
  group: 'metal_body' | 'bumper' | 'light' | 'wheel' | 'mirror' | 'trim' | 'frame';
}

export const PANELS: PanelOption[] = [
  { id: 'front_bumper', label: 'Front Bumper', factor: 1.0, group: 'bumper' },
  { id: 'rear_bumper', label: 'Rear Bumper', factor: 1.0, group: 'bumper' },
  { id: 'hood', label: 'Hood', factor: 1.4, group: 'metal_body' },
  { id: 'roof', label: 'Roof', factor: 1.5, group: 'metal_body' },
  { id: 'trunk_lid', label: 'Trunk Lid', factor: 1.2, group: 'metal_body' },
  { id: 'front_left_fender', label: 'Front Left Fender', factor: 1.0, group: 'metal_body' },
  { id: 'front_right_fender', label: 'Front Right Fender', factor: 1.0, group: 'metal_body' },
  { id: 'rear_left_quarter', label: 'Rear Left Quarter Panel', factor: 1.4, group: 'metal_body' },
  { id: 'rear_right_quarter', label: 'Rear Right Quarter Panel', factor: 1.4, group: 'metal_body' },
  { id: 'front_left_door', label: 'Front Left Door', factor: 1.1, group: 'metal_body' },
  { id: 'front_right_door', label: 'Front Right Door', factor: 1.1, group: 'metal_body' },
  { id: 'rear_left_door', label: 'Rear Left Door', factor: 1.1, group: 'metal_body' },
  { id: 'rear_right_door', label: 'Rear Right Door', factor: 1.1, group: 'metal_body' },
  { id: 'side_mirror', label: 'Side Mirror', factor: 0.6, group: 'mirror' },
  { id: 'headlight_taillight', label: 'Headlight / Taillight', factor: 0.7, group: 'light' },
  { id: 'grille', label: 'Grille / Trim', factor: 0.5, group: 'trim' },
  { id: 'side_skirt', label: 'Side Skirt', factor: 0.8, group: 'trim' },
  { id: 'pillar', label: 'Pillar', factor: 1.0, group: 'metal_body' },
  { id: 'wheel', label: 'Wheel / Rim', factor: 0.6, group: 'wheel' },
  { id: 'fuel_lid', label: 'Fuel Lid', factor: 0.5, group: 'metal_body' },
  { id: 'spoiler', label: 'Spoiler', factor: 0.6, group: 'trim' },
  { id: 'vehicle_frame', label: 'Vehicle Chassis / Frame', factor: 1.0, group: 'frame' },
];

export interface DamageTypeSpec {
  id: string;
  label: string;
  category: DamageCategory;
  /** Reference prices in IDR thousands (k) for Hatchback, 1 panel, 5-15cm */
  refPricesK: Record<DamageSeverity, number>;
  /** Duration range [minDays, maxDays] by severity */
  durationDays: Record<DamageSeverity, [number, number]>;
  ignoreSize?: boolean;
  includesCuringDay?: boolean;
  allowedPanelGroups: PanelOption['group'][];
}

export const DAMAGE_TYPES: DamageTypeSpec[] = [
  // Paint surface
  {
    id: 'light_scratch',
    label: 'Light scratch',
    category: 'paint_surface',
    refPricesK: { Minor: 150, Moderate: 230, Severe: 370 },
    durationDays: { Minor: [0.5, 1], Moderate: [1, 2], Severe: [2, 3] },
    allowedPanelGroups: ['metal_body', 'bumper', 'trim', 'mirror'],
  },
  {
    id: 'deep_scratch',
    label: 'Deep scratch',
    category: 'paint_surface',
    refPricesK: { Minor: 400, Moderate: 650, Severe: 1000 },
    durationDays: { Minor: [0.5, 1], Moderate: [1, 2], Severe: [2, 3] },
    includesCuringDay: true,
    allowedPanelGroups: ['metal_body', 'bumper', 'trim'],
  },
  {
    id: 'key_vandalism_scratch',
    label: 'Key / vandalism scratch',
    category: 'paint_surface',
    refPricesK: { Minor: 450, Moderate: 750, Severe: 1250 },
    durationDays: { Minor: [0.5, 1], Moderate: [1, 2], Severe: [2, 3] },
    includesCuringDay: true,
    allowedPanelGroups: ['metal_body', 'bumper'],
  },
  {
    id: 'scuff_paint_transfer',
    label: 'Scuff / paint transfer',
    category: 'paint_surface',
    refPricesK: { Minor: 110, Moderate: 170, Severe: 280 },
    durationDays: { Minor: [0.5, 1], Moderate: [1, 2], Severe: [2, 3] },
    allowedPanelGroups: ['metal_body', 'bumper', 'trim', 'mirror'],
  },
  {
    id: 'stone_chips',
    label: 'Stone chips',
    category: 'paint_surface',
    refPricesK: { Minor: 180, Moderate: 300, Severe: 530 },
    durationDays: { Minor: [0.5, 1], Moderate: [1, 2], Severe: [2, 3] },
    allowedPanelGroups: ['metal_body', 'bumper'],
  },
  {
    id: 'clear_coat_peeling',
    label: 'Clear coat peeling',
    category: 'paint_surface',
    refPricesK: { Minor: 600, Moderate: 1000, Severe: 1500 },
    durationDays: { Minor: [0.5, 1], Moderate: [1, 2], Severe: [2, 3] },
    includesCuringDay: true,
    allowedPanelGroups: ['metal_body', 'bumper', 'trim'],
  },
  {
    id: 'paint_fading',
    label: 'Paint fading / oxidation',
    category: 'paint_surface',
    refPricesK: { Minor: 450, Moderate: 700, Severe: 1100 },
    durationDays: { Minor: [0.5, 1], Moderate: [1, 2], Severe: [2, 3] },
    includesCuringDay: true,
    allowedPanelGroups: ['metal_body', 'bumper', 'trim'],
  },
  {
    id: 'full_panel_repaint',
    label: 'Full panel repaint',
    category: 'paint_surface',
    refPricesK: { Minor: 750, Moderate: 950, Severe: 1200 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 4] },
    ignoreSize: true,
    includesCuringDay: true,
    allowedPanelGroups: ['metal_body', 'bumper', 'trim'],
  },

  // Dents
  {
    id: 'small_dent_pdr',
    label: 'Small dent no paint damage (PDR)',
    category: 'dents',
    refPricesK: { Minor: 170, Moderate: 340, Severe: 560 },
    durationDays: { Minor: [0.5, 1], Moderate: [1, 2], Severe: [2, 3] },
    allowedPanelGroups: ['metal_body'],
  },
  {
    id: 'door_ding',
    label: 'Door ding',
    category: 'dents',
    refPricesK: { Minor: 110, Moderate: 170, Severe: 280 },
    durationDays: { Minor: [0.5, 1], Moderate: [1, 2], Severe: [2, 3] },
    allowedPanelGroups: ['metal_body'],
  },
  {
    id: 'hail_damage',
    label: 'Hail damage',
    category: 'dents',
    refPricesK: { Minor: 450, Moderate: 800, Severe: 1300 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 5] },
    ignoreSize: true,
    allowedPanelGroups: ['metal_body'],
  },
  {
    id: 'dent_with_paint',
    label: 'Dent with paint damage',
    category: 'dents',
    refPricesK: { Minor: 600, Moderate: 1000, Severe: 1400 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 5] },
    includesCuringDay: true,
    allowedPanelGroups: ['metal_body'],
  },
  {
    id: 'crease_dent',
    label: 'Crease dent',
    category: 'dents',
    refPricesK: { Minor: 700, Moderate: 1150, Severe: 1750 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 5] },
    includesCuringDay: true,
    allowedPanelGroups: ['metal_body'],
  },
  {
    id: 'panel_buckling',
    label: 'Panel buckling',
    category: 'dents',
    refPricesK: { Minor: 1000, Moderate: 1600, Severe: 2400 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 5] },
    includesCuringDay: true,
    allowedPanelGroups: ['metal_body'],
  },

  // Bumper & plastic
  {
    id: 'cracked_bumper',
    label: 'Cracked / broken bumper',
    category: 'bumper_plastic',
    refPricesK: { Minor: 700, Moderate: 1300, Severe: 2200 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 5] },
    includesCuringDay: true,
    allowedPanelGroups: ['bumper'],
  },
  {
    id: 'bumper_scuff',
    label: 'Bumper scuff',
    category: 'bumper_plastic',
    refPricesK: { Minor: 230, Moderate: 380, Severe: 600 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 5] },
    allowedPanelGroups: ['bumper'],
  },
  {
    id: 'bumper_replacement',
    label: 'Bumper replacement + paint',
    category: 'bumper_plastic',
    refPricesK: { Minor: 1700, Moderate: 2700, Severe: 4400 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 5] },
    ignoreSize: true,
    includesCuringDay: true,
    allowedPanelGroups: ['bumper'],
  },

  // Rust
  {
    id: 'rust_spot',
    label: 'Rust spot',
    category: 'rust',
    refPricesK: { Minor: 450, Moderate: 750, Severe: 1150 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 5] },
    includesCuringDay: true,
    allowedPanelGroups: ['metal_body'],
  },
  {
    id: 'rust_perforation',
    label: 'Rust perforation',
    category: 'rust',
    refPricesK: { Minor: 900, Moderate: 1400, Severe: 2200 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 5] },
    includesCuringDay: true,
    allowedPanelGroups: ['metal_body'],
  },

  // Collision
  {
    id: 'collision_structural',
    label: 'Collision / structural panel damage',
    category: 'collision',
    refPricesK: { Minor: 1500, Moderate: 2800, Severe: 4800 },
    durationDays: { Minor: [4, 7], Moderate: [7, 10], Severe: [10, 14] },
    includesCuringDay: true,
    allowedPanelGroups: ['metal_body', 'bumper'],
  },
  {
    id: 'frame_straightening',
    label: 'Frame straightening',
    category: 'collision',
    refPricesK: { Minor: 2600, Moderate: 4500, Severe: 8000 },
    durationDays: { Minor: [4, 7], Moderate: [7, 10], Severe: [10, 14] },
    ignoreSize: true,
    allowedPanelGroups: ['frame'],
  },

  // Lights, trim, wheels
  {
    id: 'cracked_light_housing',
    label: 'Cracked headlight / taillight housing',
    category: 'lights_trim_wheels',
    refPricesK: { Minor: 350, Moderate: 700, Severe: 1300 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 4] },
    allowedPanelGroups: ['light'],
  },
  {
    id: 'foggy_headlight',
    label: 'Foggy headlight',
    category: 'lights_trim_wheels',
    refPricesK: { Minor: 250, Moderate: 380, Severe: 570 },
    durationDays: { Minor: [0.5, 1], Moderate: [1, 1.5], Severe: [1, 2] },
    ignoreSize: true,
    allowedPanelGroups: ['light'],
  },
  {
    id: 'wheel_curb_rash',
    label: 'Wheel curb rash',
    category: 'lights_trim_wheels',
    refPricesK: { Minor: 280, Moderate: 500, Severe: 800 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 4] },
    ignoreSize: true,
    allowedPanelGroups: ['wheel'],
  },
  {
    id: 'side_mirror_cover',
    label: 'Side mirror cover damage',
    category: 'lights_trim_wheels',
    refPricesK: { Minor: 180, Moderate: 300, Severe: 550 },
    durationDays: { Minor: [0.5, 1], Moderate: [1, 2], Severe: [2, 3] },
    ignoreSize: true,
    allowedPanelGroups: ['mirror'],
  },
  {
    id: 'trim_grille_damage',
    label: 'Trim / grille damage',
    category: 'lights_trim_wheels',
    refPricesK: { Minor: 200, Moderate: 450, Severe: 850 },
    durationDays: { Minor: [1, 2], Moderate: [2, 3], Severe: [3, 4] },
    allowedPanelGroups: ['trim'],
  },
];

export const SIZE_FACTORS: Record<DamageSize, number> = {
  'Under 5 cm': 0.6,
  '5-15 cm': 1.0,
  '15-30 cm': 1.4,
  'Over 30 cm': 1.8,
  'Entire panel': 2.2,
};

export const BODY_CLASS_FACTORS: Record<VehicleBodyClass, number> = {
  'Small/City': 0.85,
  Hatchback: 1.0,
  Sedan: 1.1,
  'SUV/MPV': 1.25,
  'Luxury/Premium': 1.8,
};

export const PAINT_TYPE_FACTORS: Record<PaintType, number> = {
  Solid: 1.0,
  Metallic: 1.2,
  'Pearl/Tri-coat': 1.5,
};

export const SEVERITY_HELPER: Record<DamageSeverity, string> = {
  Minor: 'Surface only',
  Moderate: 'Visible deformation or paint damage',
  Severe: 'Deep deformation, cracked material, or part replacement',
};

export interface AddOnOption {
  id: string;
  label: string;
  price: number; // IDR
}

export const ADD_ONS: AddOnOption[] = [
  { id: 'addon-polishing', label: 'Polishing', price: 350000 },
  { id: 'addon-clearcoat', label: 'Clear coat upgrade', price: 500000 },
  { id: 'addon-rust', label: 'Rust treatment', price: 450000 },
  { id: 'addon-headlight', label: 'Headlight restoration', price: 400000 },
  { id: 'addon-ceramic', label: 'Ceramic coating', price: 2500000 },
  { id: 'addon-nano', label: 'Nano coating', price: 1200000 },
];

export const MODIFICATION_GUIDE = [
  { id: 'mod-same-color', label: 'Full repaint same color', price: 8000000 },
  { id: 'mod-color-change', label: 'Color change', price: 12000000 },
  { id: 'mod-two-tone', label: 'Two-tone roof', price: 2500000 },
  { id: 'mod-matte', label: 'Matte finish', price: 6000000 },
  { id: 'mod-stripes', label: 'Stripes / graphics', price: 1500000 },
  { id: 'mod-bodykit', label: 'Body kit install + paint', price: 3500000 },
];

export function getCompatibleDamageTypes(panelId: PanelId): DamageTypeSpec[] {
  const panel = PANELS.find((p) => p.id === panelId);
  if (!panel) return [];
  return DAMAGE_TYPES.filter((dt) => dt.allowedPanelGroups.includes(panel.group));
}

export function isPanelDamageCompatible(panelId: PanelId, damageTypeId: string): boolean {
  const panel = PANELS.find((p) => p.id === panelId);
  const dt = DAMAGE_TYPES.find((d) => d.id === damageTypeId);
  if (!panel || !dt) return false;
  return dt.allowedPanelGroups.includes(panel.group);
}

/**
 * Calculates the indicative price range (-15% to +15% around the factored reference)
 * and suggested midpoint + duration for a single damage item.
 */
export function calculateIndicativeRange(params: {
  panelId: PanelId;
  damageTypeId: string;
  severity: DamageSeverity;
  size: DamageSize;
  bodyClass: VehicleBodyClass;
  paintType: PaintType;
}): {
  min: number;
  max: number;
  midpoint: number;
  minDays: number;
  maxDays: number;
  suggestedDays: number;
} {
  const panel = PANELS.find((p) => p.id === params.panelId);
  const dt = DAMAGE_TYPES.find((d) => d.id === params.damageTypeId);

  if (!panel || !dt) {
    throw new Error('Invalid panel or damage type.');
  }
  if (!isPanelDamageCompatible(params.panelId, params.damageTypeId)) {
    throw new Error(`Damage type "${dt.label}" is not compatible with "${panel.label}".`);
  }

  const refIDR = dt.refPricesK[params.severity] * 1000;
  const sizeFactor = dt.ignoreSize ? 1.0 : SIZE_FACTORS[params.size];
  const panelFactor = panel.factor;
  const classFactor = BODY_CLASS_FACTORS[params.bodyClass];
  const paintFactor = PAINT_TYPE_FACTORS[params.paintType];

  const baseResult = refIDR * sizeFactor * panelFactor * classFactor * paintFactor;
  const roundTo10k = (n: number) => Math.round(n / 10000) * 10000;

  const min = roundTo10k(baseResult * 0.85);
  const max = roundTo10k(baseResult * 1.15);
  const midpoint = roundTo10k(baseResult);

  const [rawMinDays, rawMaxDays] = dt.durationDays[params.severity];
  const curingExtra = dt.includesCuringDay ? 1 : 0;
  const minDays = rawMinDays + curingExtra;
  const maxDays = rawMaxDays + curingExtra;
  const suggestedDays = Math.ceil((minDays + maxDays) / 2);

  return { min, max, midpoint, minDays, maxDays, suggestedDays };
}

/** Multi-panel discount percentage based on unique panel count. */
export function getMultiPanelDiscountPercent(panelCount: number): number {
  if (panelCount >= 5) return 10;
  if (panelCount >= 3) return 5;
  return 0;
}
