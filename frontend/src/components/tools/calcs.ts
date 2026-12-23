/** Pure calculator math, kept separate from the UI so it can be checked on its own. */

export const SF_PER_ACRE = 43_560;
export const SF_PER_HECTARE = 107_639.104;
export const SF_PER_M2 = 10.7639104;

export type AreaUnit = 'ac' | 'sf' | 'ha' | 'm2';
export const AREA_UNITS: { value: AreaUnit; label: string }[] = [
  { value: 'ac', label: 'acres' },
  { value: 'sf', label: 'sq ft' },
  { value: 'ha', label: 'hectares' },
  { value: 'm2', label: 'sq m' },
];

export function toSqFt(value: number, unit: AreaUnit): number {
  switch (unit) {
    case 'ac':
      return value * SF_PER_ACRE;
    case 'ha':
      return value * SF_PER_HECTARE;
    case 'm2':
      return value * SF_PER_M2;
    default:
      return value;
  }
}

/** du/ha → du/ac */
export const perHaToPerAc = (v: number) => (v * SF_PER_ACRE) / SF_PER_HECTARE;

export { adaRequired } from '@/lib/geo';

/** One van-accessible space for every six (or fraction of six) accessible spaces (208.2.4). */
export const vanRequired = (accessible: number) => Math.ceil(accessible / 6);

/** Gallons of runoff from 1 inch of rain falling on 1 square foot. */
export const GALLONS_PER_SF_INCH = 0.6234;

export function cutFill(input: {
  cutAreaSf: number;
  cutDepthFt: number;
  fillAreaSf: number;
  fillDepthFt: number;
  shrinkPct: number; // bank → compacted
  swellPct: number; // bank → loose
  truckCy: number;
}) {
  const cutBank = (input.cutAreaSf * input.cutDepthFt) / 27;
  const fillCompacted = (input.fillAreaSf * input.fillDepthFt) / 27;
  const shrink = Math.min(0.9, Math.max(0, input.shrinkPct / 100));
  const swell = Math.max(0, input.swellPct / 100);
  const fillBankNeeded = fillCompacted / (1 - shrink);
  const reusedBank = Math.min(cutBank, fillBankNeeded);
  const importBank = Math.max(0, fillBankNeeded - cutBank);
  const exportBank = Math.max(0, cutBank - fillBankNeeded);
  const exportLoose = exportBank * (1 + swell);
  const importLoose = importBank * (1 + swell);
  const truck = input.truckCy > 0 ? input.truckCy : NaN;
  return {
    cutBank,
    fillCompacted,
    fillBankNeeded,
    reusedBank,
    importBank,
    exportBank,
    exportLoose,
    exportLoads: Math.ceil(exportLoose / truck),
    importLoads: Math.ceil(importLoose / truck),
  };
}

export function proForma(i: {
  units: number;
  unitSf: number;
  efficiencyPct: number;
  landCost: number;
  hardPerGsf: number;
  softPct: number;
  contingencyPct: number;
  financingPct: number;
  rent: number;
  otherIncome: number;
  vacancyPct: number;
  opexPerUnit: number;
  capRatePct: number;
}) {
  const nrsf = i.units * i.unitSf;
  const gsf = i.efficiencyPct > 0 ? nrsf / (i.efficiencyPct / 100) : NaN;
  const hard = gsf * i.hardPerGsf;
  const soft = hard * (i.softPct / 100);
  const contingency = hard * (i.contingencyPct / 100);
  const beforeFinancing = i.landCost + hard + soft + contingency;
  const financing = beforeFinancing * (i.financingPct / 100);
  const total = beforeFinancing + financing;
  const gpr = i.units * i.rent * 12;
  const other = i.units * i.otherIncome * 12;
  const egi = (gpr + other) * (1 - i.vacancyPct / 100);
  const opex = i.units * i.opexPerUnit;
  const noi = egi - opex;
  const yieldOnCost = total > 0 ? noi / total : NaN;
  const value = i.capRatePct > 0 ? noi / (i.capRatePct / 100) : NaN;
  const profit = value - total;
  return {
    nrsf,
    gsf,
    hard,
    soft,
    contingency,
    financing,
    total,
    perUnit: i.units > 0 ? total / i.units : NaN,
    gpr,
    egi,
    opex,
    noi,
    yieldOnCost,
    value,
    profit,
    margin: total > 0 ? profit / total : NaN,
    spreadBps: (yieldOnCost - i.capRatePct / 100) * 10_000,
  };
}
