'use client';

import { create } from 'zustand';
import {
  DEFAULT_FINANCE,
  DEFAULT_SITE_PARAMS,
  DEFAULT_TYPOLOGIES,
  type DealStatus,
  type FinanceInputs,
  type PlanScheme,
  type GeoPoint,
  type GeoPolygon,
  type PlanElement,
  type PlanElementCategory,
  type ProjectDocument,
  type ProjectMetrics,
  type SiteParams,
  type UnitTypology,
} from './types';
import { computeMetrics, demoParcelPolygon } from './geo';
import { packSitePlan } from './packing';
import { api } from './api';
import { newId } from './id';
import type { UnitSystem } from './format';
import { findTemplate, templateParams } from './templates';

export type ViewMode = 'map' | '2d' | '3d';
export type PlanSource = 'auto' | 'claude' | 'heuristic' | 'manual';
export type SaveState = 'saved' | 'dirty' | 'saving' | 'error';
export type ControlsTab = 'site' | 'units' | 'parking' | 'finance' | 'elements';
export const MAX_SCHEMES = 12;

/** The parts of a plan that undo/redo restores. */
type Snapshot = {
  boundary: GeoPolygon;
  params: SiteParams;
  typologies: UnitTypology[];
  elements: PlanElement[];
  autoPlan: boolean;
  finance: FinanceInputs;
};

type EditorState = {
  projectId: string | null;
  name: string;
  address: string;
  boundary: GeoPolygon;
  /** Origin of the local-feet coordinate system; fixed for the life of a project. */
  centroid: GeoPoint;
  params: SiteParams;
  typologies: UnitTypology[];
  elements: PlanElement[];
  metrics: ProjectMetrics;
  finance: FinanceInputs;
  schemes: PlanScheme[];
  status: DealStatus;

  view: ViewMode;
  controlsTab: ControlsTab;
  selectedId: string | null;
  /** When on, every input change re-plans the site instantly. */
  autoPlan: boolean;
  source: PlanSource;
  unitSystem: UnitSystem;
  sunHour: number;
  hiddenCategories: PlanElementCategory[];

  past: Snapshot[];
  future: Snapshot[];
  /** Bumped on every content change; the editor autosaves when it settles. */
  revision: number;
  saveState: SaveState;
  busy: boolean;
  error: string | null;

  loadProject: (doc: ProjectDocument) => void;
  loadDemo: (opts?: { template?: string; widthFt?: number; depthFt?: number }) => void;
  setFinance: (patch: Partial<FinanceInputs>) => void;
  setStatus: (status: DealStatus) => void;
  saveScheme: (name: string) => string | null;
  loadScheme: (id: string) => void;
  renameScheme: (id: string, name: string) => void;
  deleteScheme: (id: string) => void;
  applyOption: (opt: { params: SiteParams; typologies: UnitTypology[] }) => void;
  setControlsTab: (t: ControlsTab) => void;
  setName: (name: string) => void;
  setParams: (patch: Partial<SiteParams>) => void;
  setBoundary: (boundary: GeoPolygon) => void;
  updateTypology: (id: string, patch: Partial<UnitTypology>) => void;
  addTypology: (t?: Partial<UnitTypology>) => void;
  removeTypology: (id: string) => void;
  updateElement: (id: string, patch: Partial<PlanElement>) => void;
  addElement: (el: Omit<PlanElement, 'id'>) => void;
  removeElement: (id: string) => void;
  duplicateElement: (id: string) => void;
  replan: () => void;
  generateAI: () => Promise<void>;
  setAutoPlan: (on: boolean) => void;
  undo: () => void;
  redo: () => void;
  setView: (v: ViewMode) => void;
  setSelectedId: (id: string | null) => void;
  setUnitSystem: (u: UnitSystem) => void;
  setSunHour: (h: number) => void;
  toggleCategory: (c: PlanElementCategory) => void;
  save: () => Promise<void>;
  clearError: () => void;
};

const DEMO_CENTER: GeoPoint = { lat: 30.2672, lng: -97.7431 };
const demoBoundary = demoParcelPolygon(DEMO_CENTER, 360, 260);

function metricsOf(s: Pick<EditorState, 'boundary' | 'centroid' | 'elements' | 'params' | 'typologies'>) {
  return computeMetrics(s.boundary, s.centroid, s.elements, s.params, s.typologies);
}

function packed(s: Pick<EditorState, 'boundary' | 'centroid' | 'params' | 'typologies'>) {
  return packSitePlan({
    boundary: s.boundary,
    centroid: s.centroid,
    params: s.params,
    typologies: s.typologies,
  });
}

/** Position fingerprint of a layout, ignoring element ids. */
function layoutSignature(elements: PlanElement[]) {
  return elements
    .map((e) => `${e.type}:${Math.round(e.xFt)}:${Math.round(e.yFt)}:${e.rotationDeg || 0}`)
    .sort()
    .join('|');
}

// Coalesce rapid edits of the same kind (e.g. dragging a slider) into one undo step
let lastPushKey = '';
let lastPushAt = 0;

export const TYPOLOGY_PRESETS: Array<Omit<UnitTypology, 'id' | 'mixRatio'>> = [
  { name: '3BR Townhome', widthFt: 28, depthFt: 48, stories: 3, beds: 3, minNeighborSetbackFt: 6, canMirror: true, canRotate: true },
  { name: 'Studio Flat', widthFt: 16, depthFt: 30, stories: 1, beds: 0, minNeighborSetbackFt: 6, canMirror: true, canRotate: true },
  { name: 'Duplex', widthFt: 40, depthFt: 40, stories: 2, beds: 4, minNeighborSetbackFt: 10, canMirror: true, canRotate: true },
  { name: 'Cottage', widthFt: 24, depthFt: 30, stories: 1, beds: 2, minNeighborSetbackFt: 10, canMirror: true, canRotate: true },
];

export const useEditorStore = create<EditorState>((set, get) => {
  /** Record an undo step, then apply a content change and recompute metrics. */
  const commit = (key: string, patch: Partial<EditorState>, opts?: { replan?: boolean }) => {
    const s = get();
    const now = Date.now();
    let past = s.past;
    if (!(key === lastPushKey && now - lastPushAt < 700)) {
      const snap: Snapshot = {
        boundary: s.boundary,
        params: s.params,
        typologies: s.typologies,
        elements: s.elements,
        autoPlan: s.autoPlan,
        finance: s.finance,
      };
      past = [...s.past, snap].slice(-100);
    }
    lastPushKey = key;
    lastPushAt = now;

    const next = { ...s, ...patch };
    if (opts?.replan && next.autoPlan) {
      next.elements = packed(next);
      next.source = 'auto';
    }
    set({
      ...patch,
      elements: next.elements,
      source: next.source,
      metrics: metricsOf(next),
      past,
      future: [],
      revision: s.revision + 1,
      saveState: s.projectId ? 'dirty' : s.saveState,
    });
  };

  /** A hand edit to the plan: stop auto re-planning so the edit isn't overwritten. */
  const manual = (key: string, elements: PlanElement[], extra: Partial<EditorState> = {}) =>
    commit(key, { elements, autoPlan: false, source: 'manual', ...extra });

  return {
    projectId: null,
    name: 'Untitled plan',
    address: '',
    boundary: demoBoundary,
    centroid: DEMO_CENTER,
    params: { ...DEFAULT_SITE_PARAMS },
    typologies: DEFAULT_TYPOLOGIES.map((t) => ({ ...t })),
    elements: [],
    metrics: computeMetrics(demoBoundary, DEMO_CENTER, [], DEFAULT_SITE_PARAMS, DEFAULT_TYPOLOGIES),
    finance: { ...DEFAULT_FINANCE },
    schemes: [],
    status: 'active',

    view: '2d',
    controlsTab: 'site',
    selectedId: null,
    autoPlan: true,
    source: 'auto',
    unitSystem: 'imperial',
    sunHour: 15,
    hiddenCategories: [],

    past: [],
    future: [],
    revision: 0,
    saveState: 'saved',
    busy: false,
    error: null,

    loadProject: (doc) => {
      const base = {
        boundary: doc.boundary,
        centroid: doc.centroid,
        params: { ...DEFAULT_SITE_PARAMS, ...doc.params },
        typologies: doc.typologies,
      };
      // A brand-new project has no elements yet: plan it straight away
      const fresh = !doc.elements.length;
      const auto = packed(base);
      const elements = fresh ? auto : doc.elements;
      // Use the saved auto-plan setting. Plans saved before it existed: treat the plan as
      // untouched if it matches what the packer produces now; otherwise protect the manual layout.
      const untouched =
        fresh ||
        (typeof doc.autoPlan === 'boolean'
          ? doc.autoPlan
          : layoutSignature(doc.elements) === layoutSignature(auto));
      set({
        projectId: doc.id,
        name: doc.name,
        address: doc.address || '',
        ...base,
        elements,
        metrics: metricsOf({ ...base, elements }),
        finance: { ...DEFAULT_FINANCE, ...(doc.finance || {}) },
        schemes: doc.schemes || [],
        status: doc.status || 'active',
        autoPlan: untouched,
        source: untouched ? 'auto' : 'manual',
        selectedId: null,
        view: '2d',
        past: [],
        future: [],
        revision: fresh ? 1 : 0, // fresh plans get saved immediately
        saveState: fresh ? 'dirty' : 'saved',
        error: null,
      });
    },

    loadDemo: (opts) => {
      const template = findTemplate(opts?.template);
      // Each building type has a typical parcel; an explicit size wins
      const size = opts?.widthFt && opts?.depthFt ? { widthFt: opts.widthFt, depthFt: opts.depthFt } : template?.demoParcel;
      const boundary = size ? demoParcelPolygon(DEMO_CENTER, size.widthFt, size.depthFt) : demoBoundary;
      const base = {
        boundary,
        centroid: DEMO_CENTER,
        params: template ? templateParams(template) : { ...DEFAULT_SITE_PARAMS },
        typologies: (template?.typologies ?? DEFAULT_TYPOLOGIES).map((t) => ({ ...t })),
      };
      const elements = packed(base);
      set({
        projectId: null,
        name: 'Demo parcel',
        address: '',
        ...base,
        elements,
        metrics: metricsOf({ ...base, elements }),
        finance: { ...DEFAULT_FINANCE },
        schemes: [],
        autoPlan: true,
        source: 'auto',
        selectedId: null,
        past: [],
        future: [],
        revision: 0,
        saveState: 'saved',
      });
    },

    setName: (name) =>
      set((s) => ({ name, revision: s.revision + 1, saveState: s.projectId ? 'dirty' : s.saveState })),

    setParams: (patch) => {
      const key = `params:${Object.keys(patch).join(',')}`;
      commit(key, { params: { ...get().params, ...patch } }, { replan: true });
    },

    setBoundary: (boundary) => commit('boundary', { boundary }, { replan: true }),

    updateTypology: (id, patch) => {
      const typologies = get().typologies.map((t) => (t.id === id ? { ...t, ...patch } : t));
      // Keep already-placed units in sync with a resized typology when planning by hand
      const elements = get().autoPlan
        ? get().elements
        : get().elements.map((e) =>
            e.typologyId === id
              ? {
                  ...e,
                  label: patch.name ?? e.label,
                  widthFt: patch.widthFt ?? e.widthFt,
                  depthFt: patch.depthFt ?? e.depthFt,
                }
              : e,
          );
      commit(`typo:${id}:${Object.keys(patch).join(',')}`, { typologies, elements }, { replan: true });
    },

    addTypology: (t) => {
      const preset = TYPOLOGY_PRESETS[get().typologies.length % TYPOLOGY_PRESETS.length];
      const typology: UnitTypology = { ...preset, ...t, id: newId(), mixRatio: t?.mixRatio ?? 0.3 };
      commit('typo:add', { typologies: [...get().typologies, typology] }, { replan: true });
    },

    removeTypology: (id) => {
      const s = get();
      commit(
        'typo:remove',
        {
          typologies: s.typologies.filter((t) => t.id !== id),
          elements: s.elements.filter((e) => e.typologyId !== id),
        },
        { replan: true },
      );
    },

    updateElement: (id, patch) =>
      manual(
        `el:${id}:${Object.keys(patch).join(',')}`,
        get().elements.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      ),

    addElement: (el) => {
      const created = { ...el, id: newId() };
      manual('el:add', [...get().elements, created], { selectedId: created.id });
    },

    removeElement: (id) =>
      manual(
        'el:remove',
        get().elements.filter((e) => e.id !== id),
        { selectedId: get().selectedId === id ? null : get().selectedId },
      ),

    duplicateElement: (id) => {
      const src = get().elements.find((e) => e.id === id);
      if (!src) return;
      const copy = { ...src, id: newId(), xFt: src.xFt + 6, yFt: src.yFt - 6, locked: false };
      manual('el:dup', [...get().elements, copy], { selectedId: copy.id });
    },

    replan: () => {
      const s = get();
      commit('replan', { elements: packed(s), autoPlan: true, source: 'auto', selectedId: null });
    },

    generateAI: async () => {
      const s = get();
      set({ busy: true, error: null });
      try {
        const res = await api.generateLayout({
          boundary: s.boundary,
          centroid: s.centroid,
          params: s.params,
          typologies: s.typologies,
        });
        commit('ai', {
          elements: res.elements,
          autoPlan: false,
          source: res.source,
          selectedId: null,
        });
      } catch (e) {
        set({ error: e instanceof Error ? e.message : String(e) });
      } finally {
        set({ busy: false });
      }
    },

    setFinance: (patch) =>
      commit(`finance:${Object.keys(patch).join(',')}`, { finance: { ...get().finance, ...patch } }),

    setStatus: (status) =>
      set((s) => ({ status, revision: s.revision + 1, saveState: s.projectId ? 'dirty' : s.saveState })),

    saveScheme: (name) => {
      const s = get();
      if (s.schemes.length >= MAX_SCHEMES) {
        set({ error: `You can keep up to ${MAX_SCHEMES} schemes per plan — delete one first.` });
        return null;
      }
      const scheme: PlanScheme = {
        id: newId(),
        name: name.trim() || `Scheme ${s.schemes.length + 1}`,
        createdAt: new Date().toISOString(),
        params: s.params,
        typologies: s.typologies,
        elements: s.elements,
        metrics: s.metrics,
        finance: s.finance,
      };
      set({ schemes: [...s.schemes, scheme], revision: s.revision + 1, saveState: s.projectId ? 'dirty' : s.saveState });
      return scheme.id;
    },

    loadScheme: (id) => {
      const sc = get().schemes.find((x) => x.id === id);
      if (!sc) return;
      commit('scheme:load', {
        params: { ...DEFAULT_SITE_PARAMS, ...sc.params },
        typologies: sc.typologies,
        elements: sc.elements,
        finance: { ...DEFAULT_FINANCE, ...(sc.finance || {}) },
        autoPlan: false,
        source: 'manual',
        selectedId: null,
      });
    },

    renameScheme: (id, name) =>
      set((s) => ({
        schemes: s.schemes.map((x) => (x.id === id ? { ...x, name: name.trim() || x.name } : x)),
        revision: s.revision + 1,
        saveState: s.projectId ? 'dirty' : s.saveState,
      })),

    deleteScheme: (id) =>
      set((s) => ({
        schemes: s.schemes.filter((x) => x.id !== id),
        revision: s.revision + 1,
        saveState: s.projectId ? 'dirty' : s.saveState,
      })),

    applyOption: (opt) =>
      commit(
        'option',
        { params: opt.params, typologies: opt.typologies, autoPlan: true, source: 'auto', selectedId: null },
        { replan: true },
      ),

    setControlsTab: (controlsTab) => set({ controlsTab }),

    setAutoPlan: (on) => {
      if (on) get().replan();
      else commit('autoplan', { autoPlan: false, source: 'manual' });
    },

    undo: () => {
      const s = get();
      const prev = s.past[s.past.length - 1];
      if (!prev) return;
      const current: Snapshot = {
        boundary: s.boundary,
        params: s.params,
        typologies: s.typologies,
        elements: s.elements,
        autoPlan: s.autoPlan,
        finance: s.finance,
      };
      lastPushKey = '';
      set({
        ...prev,
        metrics: metricsOf({ ...s, ...prev }),
        past: s.past.slice(0, -1),
        future: [current, ...s.future].slice(0, 100),
        selectedId: null,
        revision: s.revision + 1,
        saveState: s.projectId ? 'dirty' : s.saveState,
      });
    },

    redo: () => {
      const s = get();
      const next = s.future[0];
      if (!next) return;
      const current: Snapshot = {
        boundary: s.boundary,
        params: s.params,
        typologies: s.typologies,
        elements: s.elements,
        autoPlan: s.autoPlan,
        finance: s.finance,
      };
      lastPushKey = '';
      set({
        ...next,
        metrics: metricsOf({ ...s, ...next }),
        past: [...s.past, current],
        future: s.future.slice(1),
        selectedId: null,
        revision: s.revision + 1,
        saveState: s.projectId ? 'dirty' : s.saveState,
      });
    },

    setView: (view) => set({ view }),
    setSelectedId: (selectedId) => set({ selectedId }),
    setUnitSystem: (unitSystem) => set({ unitSystem }),
    setSunHour: (sunHour) => set({ sunHour }),
    toggleCategory: (c) =>
      set((s) => ({
        hiddenCategories: s.hiddenCategories.includes(c)
          ? s.hiddenCategories.filter((x) => x !== c)
          : [...s.hiddenCategories, c],
      })),

    save: async () => {
      const s = get();
      if (!s.projectId) return;
      const revision = s.revision;
      set({ saveState: 'saving' });
      try {
        await api.updateProject(s.projectId, {
          name: s.name,
          boundary: s.boundary,
          centroid: s.centroid,
          params: s.params,
          typologies: s.typologies,
          elements: s.elements,
          autoPlan: s.autoPlan,
          finance: s.finance,
          schemes: s.schemes,
          status: s.status,
        });
        // Edits made while the request was in flight keep the plan "dirty"
        set({ saveState: get().revision === revision ? 'saved' : 'dirty' });
      } catch (e) {
        set({ saveState: 'error', error: e instanceof Error ? e.message : String(e) });
      }
    },

    clearError: () => set({ error: null }),
  };
});
