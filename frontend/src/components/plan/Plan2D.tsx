'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Group, Layer, Line, Rect, Stage, Text } from 'react-konva';
import type Konva from 'konva';
import { Maximize, Minus, Plus } from 'lucide-react';
import { useEditorStore } from '@/lib/store';
import {
  boundingBox,
  elementBounds,
  elementCorners,
  insetBounds,
  pointInPolygon,
  polygonEdgeLengthsFt,
  polygonToLocalFt,
} from '@/lib/geo';
import { fmtLength } from '@/lib/format';
import type { PlanElement } from '@/lib/types';
import { CATEGORY_ORDER, elementColor } from './colors';

type View = { scale: number; x: number; y: number };

const SNAP_FT = 2;
const NICE_STEPS = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];

/**
 * True-scale 2D site plan. World units are feet (x east, y north); one Konva group
 * applies zoom/pan and flips y so north is up on screen.
 */
export function Plan2D({ interactive = true, className = '' }: { interactive?: boolean; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  const [dragging, setDragging] = useState<string | null>(null);
  const pan = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  const boundary = useEditorStore((s) => s.boundary);
  const centroid = useEditorStore((s) => s.centroid);
  const params = useEditorStore((s) => s.params);
  const elements = useEditorStore((s) => s.elements);
  const typologies = useEditorStore((s) => s.typologies);
  const selectedId = useEditorStore((s) => s.selectedId);
  const hidden = useEditorStore((s) => s.hiddenCategories);
  const unitSystem = useEditorStore((s) => s.unitSystem);
  const setSelectedId = useEditorStore((s) => s.setSelectedId);
  const updateElement = useEditorStore((s) => s.updateElement);

  const site = useMemo(() => polygonToLocalFt(boundary, centroid), [boundary, centroid]);
  const box = useMemo(() => boundingBox(site), [site]);
  const buildable = useMemo(
    () => insetBounds(box, params.frontSetbackFt, params.sideSetbackFt, params.rearSetbackFt),
    [box, params.frontSetbackFt, params.sideSetbackFt, params.rearSetbackFt],
  );

  // ---- sizing & fit -------------------------------------------------------
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = useCallback(() => {
    if (!size.w || !size.h) return;
    const pad = 56;
    const bw = Math.max(1, box.maxX - box.minX);
    const bh = Math.max(1, box.maxY - box.minY);
    const scale = Math.min((size.w - pad * 2) / bw, (size.h - pad * 2) / bh);
    const cx = (box.minX + box.maxX) / 2;
    const cy = (box.minY + box.maxY) / 2;
    setView({ scale, x: size.w / 2 - cx * scale, y: size.h / 2 + cy * scale });
  }, [size.w, size.h, box]);

  // Refit when the canvas size or the parcel extent changes
  const boxKey = `${Math.round(box.minX)}:${Math.round(box.maxX)}:${Math.round(box.minY)}:${Math.round(box.maxY)}`;
  useEffect(() => {
    fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h, boxKey]);

  const toScreen = (xFt: number, yFt: number) => ({
    x: view.x + xFt * view.scale,
    y: view.y - yFt * view.scale,
  });

  const zoomAt = (px: number, py: number, factor: number) => {
    setView((v) => {
      const scale = Math.min(60, Math.max(0.05, v.scale * factor));
      const wx = (px - v.x) / v.scale;
      const wy = (v.y - py) / v.scale;
      return { scale, x: px - wx * scale, y: py + wy * scale };
    });
  };

  // ---- derived drawing data ----------------------------------------------
  const visible = useMemo(
    () =>
      elements
        .filter((e) => e.visible !== false && !hidden.includes(e.category))
        .sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)),
    [elements, hidden],
  );

  const flagged = useMemo(() => {
    const ids = new Set<string>();
    for (const el of elements) {
      if (el.category !== 'building') continue;
      const bb = elementBounds(el);
      const outSetback =
        bb.minX < buildable.minX - 0.01 ||
        bb.minY < buildable.minY - 0.01 ||
        bb.maxX > buildable.maxX + 0.01 ||
        bb.maxY > buildable.maxY + 0.01;
      const outParcel = !elementCorners(el).every((p) => pointInPolygon(p.xFt, p.yFt, site));
      if (outSetback || outParcel) ids.add(el.id);
    }
    return ids;
  }, [elements, buildable, site]);

  const sitePts = useMemo(() => site.flatMap((p) => [p.xFt, p.yFt]), [site]);
  const edgeLengths = useMemo(() => polygonEdgeLengthsFt(site), [site]);

  const scaleBar = useMemo(() => {
    const targetPx = 110;
    const ft = NICE_STEPS.find((s) => s * view.scale >= targetPx * 0.6) ?? NICE_STEPS[NICE_STEPS.length - 1];
    return { ft, px: ft * view.scale };
  }, [view.scale]);

  const onWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    if (!interactive) return;
    e.evt.preventDefault();
    const p = e.target.getStage()?.getPointerPosition();
    if (p) zoomAt(p.x, p.y, e.evt.deltaY < 0 ? 1.12 : 1 / 1.12);
  };

  return (
    <div ref={containerRef} className={`relative h-full w-full overflow-hidden bg-[#f1f5f4] ${className}`}>
      {/* faint grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'linear-gradient(#e2e8f0 1px, transparent 1px), linear-gradient(90deg, #e2e8f0 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      {size.w > 0 && (
        <Stage
          width={size.w}
          height={size.h}
          onWheel={onWheel}
          onMouseDown={(e) => {
            if (!interactive) return;
            const isBackground = e.target === e.target.getStage() || e.target.name() === 'bg';
            if (!isBackground) return;
            setSelectedId(null);
            const p = e.target.getStage()?.getPointerPosition();
            if (p) pan.current = { px: p.x, py: p.y, x: view.x, y: view.y };
          }}
          onMouseMove={(e) => {
            if (!pan.current) return;
            const p = e.target.getStage()?.getPointerPosition();
            if (!p) return;
            const start = pan.current;
            setView((v) => ({ ...v, x: start.x + p.x - start.px, y: start.y + p.y - start.py }));
          }}
          onMouseUp={() => (pan.current = null)}
          onMouseLeave={() => (pan.current = null)}
          style={{ cursor: pan.current ? 'grabbing' : 'default' }}
        >
          <Layer>
            <Group x={view.x} y={view.y} scaleX={view.scale} scaleY={-view.scale}>
              {/* parcel */}
              <Line
                name="bg"
                points={sitePts}
                closed
                fill="#ecfdf5"
                stroke="#0f766e"
                strokeWidth={2.5}
                strokeScaleEnabled={false}
              />
              {/* setback envelope */}
              {buildable.maxX > buildable.minX && buildable.maxY > buildable.minY && (
                <Rect
                  name="bg"
                  x={buildable.minX}
                  y={buildable.minY}
                  width={buildable.maxX - buildable.minX}
                  height={buildable.maxY - buildable.minY}
                  stroke="#f97316"
                  strokeWidth={1.2}
                  dash={[6 / view.scale, 4 / view.scale]}
                  strokeScaleEnabled={false}
                  listening={false}
                />
              )}
              {visible.map((el) => (
                <ElementShape
                  key={el.id}
                  el={el}
                  color={elementColor(el, typologies)}
                  selected={el.id === selectedId}
                  flagged={flagged.has(el.id)}
                  interactive={interactive}
                  onSelect={() => setSelectedId(el.id)}
                  onDragState={(on) => setDragging(on ? el.id : null)}
                  onMove={(xFt, yFt) => updateElement(el.id, { xFt, yFt })}
                />
              ))}
            </Group>
          </Layer>

          {/* screen-space labels (constant size, never mirrored) */}
          <Layer listening={false}>
            {site.map((p, i) => {
              const q = site[(i + 1) % site.length];
              const len = edgeLengths[i];
              if (len * view.scale < 50) return null;
              const a = toScreen(p.xFt, p.yFt);
              const b = toScreen(q.xFt, q.yFt);
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              // push the label outward from the parcel centre
              const c = toScreen((box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2);
              const dx = mx - c.x;
              const dy = my - c.y;
              const d = Math.hypot(dx, dy) || 1;
              return (
                <Text
                  key={`edge-${i}`}
                  x={mx + (dx / d) * 16 - 40}
                  y={my + (dy / d) * 16 - 7}
                  width={80}
                  align="center"
                  text={fmtLength(len, unitSystem)}
                  fontSize={11}
                  fontStyle="bold"
                  fill="#0f766e"
                />
              );
            })}
            {visible.map((el) => {
              const labelled = el.category === 'building' || el.type === 'parking_garage' || el.type === 'street' || (el.type === 'garden' && /park/i.test(el.label));
              if (!labelled || el.id === dragging) return null;
              const bb = elementBounds(el);
              const wPx = (bb.maxX - bb.minX) * view.scale;
              const hPx = (bb.maxY - bb.minY) * view.scale;
              if (wPx < 34 || hPx < 22) return null;
              const c = toScreen((bb.minX + bb.maxX) / 2, (bb.minY + bb.maxY) / 2);
              const short = el.label.replace(/townhome/i, 'TH').replace(/flat/i, 'Flat');
              return (
                <Text
                  key={`lbl-${el.id}`}
                  x={c.x - wPx / 2}
                  y={c.y - 6}
                  width={wPx}
                  align="center"
                  text={short}
                  fontSize={Math.min(11, Math.max(8, wPx / 7))}
                  fill="#ffffff"
                  fontStyle="bold"
                />
              );
            })}
          </Layer>
        </Stage>
      )}

      {/* north arrow */}
      <div className="pointer-events-none absolute right-3 top-3 flex flex-col items-center rounded-md bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-600 shadow-sm">
        <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">
          <path d="M7 0 L13 16 L7 12 L1 16 Z" fill="#0f172a" />
        </svg>
        N
      </div>

      {/* scale bar */}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-white/90 px-2 py-1 text-[10px] text-slate-600 shadow-sm">
        <div className="h-1.5 border-x-2 border-b-2 border-slate-700" style={{ width: scaleBar.px }} />
        <div className="mt-0.5">{fmtLength(scaleBar.ft, unitSystem)}</div>
      </div>

      {interactive && (
        <div className="absolute bottom-3 right-3 flex overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
          <button type="button" className="p-2 hover:bg-slate-50" title="Zoom in" onClick={() => zoomAt(size.w / 2, size.h / 2, 1.25)}>
            <Plus size={15} />
          </button>
          <button type="button" className="border-x border-slate-200 p-2 hover:bg-slate-50" title="Zoom out" onClick={() => zoomAt(size.w / 2, size.h / 2, 0.8)}>
            <Minus size={15} />
          </button>
          <button type="button" className="p-2 hover:bg-slate-50" title="Fit to parcel" onClick={fit}>
            <Maximize size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

function ElementShape({
  el,
  color,
  selected,
  flagged,
  interactive,
  onSelect,
  onDragState,
  onMove,
}: {
  el: PlanElement;
  color: string;
  selected: boolean;
  flagged: boolean;
  interactive: boolean;
  onSelect: () => void;
  onDragState: (on: boolean) => void;
  onMove: (xFt: number, yFt: number) => void;
}) {
  const cx = el.xFt + el.widthFt / 2;
  const cy = el.yFt + el.depthFt / 2;
  const points = elementCorners(el).flatMap((p) => [p.xFt - cx, p.yFt - cy]);
  const isStall = el.type === 'parking_stall' || el.type === 'ada_stall' || el.type === 'ev_stall' || el.type === 'guest_parking';
  const draggable = interactive && !el.locked;

  return (
    <Group
      x={cx}
      y={cy}
      draggable={draggable}
      onMouseDown={(e) => {
        if (!interactive) return;
        e.cancelBubble = true;
        onSelect();
      }}
      onTap={() => interactive && onSelect()}
      onMouseEnter={(e) => {
        const c = e.target.getStage()?.container();
        if (c && draggable) c.style.cursor = 'move';
      }}
      onMouseLeave={(e) => {
        const c = e.target.getStage()?.container();
        if (c) c.style.cursor = 'default';
      }}
      onDragStart={() => onDragState(true)}
      onDragMove={(e) => {
        const n = e.target;
        n.x(Math.round(n.x() / SNAP_FT) * SNAP_FT);
        n.y(Math.round(n.y() / SNAP_FT) * SNAP_FT);
      }}
      onDragEnd={(e) => {
        onDragState(false);
        const n = e.target;
        onMove(n.x() - el.widthFt / 2, n.y() - el.depthFt / 2);
      }}
    >
      <Line
        points={points}
        closed
        fill={color}
        opacity={el.type === 'flex_plot' ? 0.75 : 1}
        stroke={selected ? '#facc15' : flagged ? '#ef4444' : isStall ? '#e2e8f0' : el.type === 'lot' ? '#84cc16' : '#0f172a'}
        strokeWidth={selected ? 3 : flagged ? 2.5 : isStall ? 1 : el.category === 'building' ? 1.2 : 0.6}
        strokeScaleEnabled={false}
        dash={el.type === 'flex_plot' ? [4, 3] : el.type === 'lot' ? [3, 3] : undefined}
      />
    </Group>
  );
}
