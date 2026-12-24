import type { PlanElement, PlanElementCategory, UnitTypology } from '@/lib/types';

/** One colour per unit typology, in order — so the unit mix is readable at a glance. */
export const TYPOLOGY_COLORS = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#0891b2', '#65a30d'];

const TYPE_COLORS: Record<string, string> = {
  parking_stall: '#64748b',
  ada_stall: '#0284c7',
  ev_stall: '#16a34a',
  guest_parking: '#475569',
  drive_aisle: '#334155',
  street: '#3f3f46',
  lot: '#ecfccb',
  parking_garage: '#94a3b8',
  flex_plot: '#86efac',
  garden: '#16a34a',
  retention_pond: '#38bdf8',
  playground: '#f59e0b',
  trash_enclosure: '#78716c',
  mail_kiosk: '#a855f7',
  bike_parking: '#14b8a6',
  fencing: '#1e293b',
  gate: '#0f172a',
  custom: '#a78bfa',
};

export function typologyColor(typologies: UnitTypology[], typologyId?: string) {
  const i = typologies.findIndex((t) => t.id === typologyId);
  return TYPOLOGY_COLORS[(i < 0 ? 0 : i) % TYPOLOGY_COLORS.length];
}

export function elementColor(el: PlanElement, typologies: UnitTypology[]) {
  if (el.type === 'unit') return typologyColor(typologies, el.typologyId);
  if (el.type === 'flex_plot') {
    return el.flexUse === 'guest_parking'
      ? '#cbd5e1'
      : el.flexUse === 'manual_review'
        ? '#fde68a'
        : '#86efac';
  }
  return TYPE_COLORS[el.type] || '#94a3b8';
}

export const CATEGORY_LABELS: Record<PlanElementCategory, string> = {
  building: 'Buildings',
  parking: 'Parking',
  circulation: 'Streets & drive aisles',
  lot: 'Lots',
  flex: 'Flex / open space',
  landscaping: 'Landscaping',
  amenity: 'Amenities',
  custom: 'Custom',
};

/** Draw order: ground-level things first, buildings on top. */
export const CATEGORY_ORDER: PlanElementCategory[] = [
  'lot',
  'circulation',
  'flex',
  'landscaping',
  'parking',
  'amenity',
  'custom',
  'building',
];
