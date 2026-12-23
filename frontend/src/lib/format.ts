export type UnitSystem = 'imperial' | 'metric';

const M_PER_FT = 0.3048;
const SQM_PER_SQFT = 0.09290304;
const SQFT_PER_ACRE = 43560;
const SQM_PER_HA = 10000;

export function fmtLength(ft: number, sys: UnitSystem, digits = 0): string {
  return sys === 'metric'
    ? `${(ft * M_PER_FT).toFixed(digits === 0 ? 1 : digits)} m`
    : `${ft.toFixed(digits)} ft`;
}

/** Floor / building area: sf or m² */
export function fmtArea(sqft: number, sys: UnitSystem): string {
  return sys === 'metric'
    ? `${Math.round(sqft * SQM_PER_SQFT).toLocaleString()} m²`
    : `${Math.round(sqft).toLocaleString()} sf`;
}

/** Land area: acres or hectares */
export function fmtLand(sqft: number, sys: UnitSystem): string {
  return sys === 'metric'
    ? `${((sqft * SQM_PER_SQFT) / SQM_PER_HA).toFixed(2)} ha`
    : `${(sqft / SQFT_PER_ACRE).toFixed(2)} ac`;
}

/** Density from units per acre: du/ac or du/ha */
export function fmtDensity(unitsPerAcre: number, sys: UnitSystem): string {
  return sys === 'metric'
    ? `${(unitsPerAcre / 0.404686).toFixed(1)} du/ha`
    : `${unitsPerAcre.toFixed(1)} du/ac`;
}

export const lengthUnit = (sys: UnitSystem) => (sys === 'metric' ? 'm' : 'ft');
export const toDisplayLength = (ft: number, sys: UnitSystem) =>
  sys === 'metric' ? ft * M_PER_FT : ft;
export const fromDisplayLength = (v: number, sys: UnitSystem) =>
  sys === 'metric' ? v / M_PER_FT : v;

/** Compact currency, e.g. $1.25M, $840K, $1,900. */
export function fmtMoney(v: number): string {
  if (!Number.isFinite(v)) return '—';
  const sign = v < 0 ? '-' : '';
  const a = Math.abs(v);
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e4) return `${sign}$${Math.round(a / 1e3)}K`;
  return `${sign}$${Math.round(a).toLocaleString()}`;
}

/** Fraction to percent, e.g. 0.0591 → 5.9%. */
export function fmtPct(fraction: number, digits = 1): string {
  return Number.isFinite(fraction) ? `${(fraction * 100).toFixed(digits)}%` : '—';
}
