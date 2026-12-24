'use client';

import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Edges, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useEditorStore } from '@/lib/store';
import { RETAIL_FLOOR_FT, boundingBox, buildingHeightFt, elementCorners, insetBounds, polygonToLocalFt, retailShare, type LocalPt } from '@/lib/geo';
import type { PlanElement, UnitTypology } from '@/lib/types';
import { elementColor } from './colors';

const FLOOR_HEIGHT_FT = 10.5;
const ROT_X: [number, number, number] = [-Math.PI / 2, 0, 0];

/** Extruded footprint: shape in plan (x east, y north) → world (x, up, -north). */
function footprintGeometry(pts: LocalPt[], height: number) {
  const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p.xFt, p.yFt)));
  return new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
}

function heightFor(el: PlanElement, typologies: UnitTypology[]) {
  switch (el.type) {
    case 'unit':
      // Floor-to-floor height follows the use: ~10.5 ft homes, 13.5 ft offices, 36–40 ft clear warehouses
      return buildingHeightFt(typologies.find((x) => x.id === el.typologyId));
    case 'parking_garage':
      return (el.levels ?? 1) * FLOOR_HEIGHT_FT;
    case 'street':
      return 0.15;
    case 'lot':
      return 0.05;
    case 'trash_enclosure':
      return 7;
    case 'mail_kiosk':
      return 5;
    case 'bike_parking':
      return 3;
    case 'fencing':
    case 'gate':
      return 6;
    case 'custom':
      return 10;
    case 'playground':
      return 0.6;
    case 'retention_pond':
      return 0.12;
    default:
      return 0.25; // paving, stalls, lawns
  }
}

/**
 * Approximate sun path for a mid-latitude northern site: rises east, sets west,
 * sits to the south at noon. For massing/shadow intuition only.
 */
function sunPosition(hour: number, radius: number): [number, number, number] {
  const t = Math.min(1, Math.max(0, (hour - 6) / 14)); // 06:00 → 20:00
  const angle = t * Math.PI;
  return [Math.cos(angle) * radius, Math.max(0.08, Math.sin(angle)) * radius * 0.9, radius * 0.45];
}

export function Plan3D({ className = '', interactive = true }: { className?: string; interactive?: boolean }) {
  const boundary = useEditorStore((s) => s.boundary);
  const centroid = useEditorStore((s) => s.centroid);
  const params = useEditorStore((s) => s.params);
  const elements = useEditorStore((s) => s.elements);
  const typologies = useEditorStore((s) => s.typologies);
  const selectedId = useEditorStore((s) => s.selectedId);
  const hidden = useEditorStore((s) => s.hiddenCategories);
  const sunHour = useEditorStore((s) => s.sunHour);
  const setSelectedId = useEditorStore((s) => s.setSelectedId);

  const site = useMemo(() => polygonToLocalFt(boundary, centroid), [boundary, centroid]);
  const box = useMemo(() => boundingBox(site), [site]);
  const center = { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2 };
  const tallest = elements.reduce((h, e) => (e.type === 'unit' || e.type === 'parking_garage' ? Math.max(h, heightFor(e, typologies)) : h), 0);
  const span = Math.max(80, box.maxX - box.minX, box.maxY - box.minY);
  // Step the camera back for towers so the whole building is in frame
  const view = Math.max(span, tallest * 2.2);
  const buildable = insetBounds(box, params.frontSetbackFt, params.sideSetbackFt, params.rearSetbackFt);

  const parcelGeom = useMemo(() => footprintGeometry(site, 0.1), [site]);
  const visible = elements.filter((e) => e.visible !== false && !hidden.includes(e.category));
  const sun = sunPosition(sunHour, span * 1.6);

  const outline = (pts: LocalPt[], y: number) =>
    [...pts, pts[0]].map((p) => [p.xFt, y, -p.yFt] as [number, number, number]);

  return (
    <div className={`h-full w-full ${className}`}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: [center.x - view * 0.55, view * 0.75, -center.y + view * 1.05],
          fov: 40,
          // Scale the near plane with the site so depth precision holds on 100+ acre parcels (no roof flicker)
          near: Math.max(1, view / 1500),
          far: view * 30,
        }}
        onPointerMissed={() => interactive && setSelectedId(null)}
      >
        <color attach="background" args={['#dbe7ef']} />
        <fog attach="fog" args={['#dbe7ef', view * 3, view * 9]} />
        <hemisphereLight args={['#ffffff', '#8fa69a', 0.75]} />
        <directionalLight
          castShadow
          position={[center.x + sun[0], sun[1], -center.y + sun[2]]}
          intensity={1.6}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-span}
          shadow-camera-right={span}
          shadow-camera-top={span}
          shadow-camera-bottom={-span}
          shadow-camera-far={span * 6}
          shadow-bias={-0.0004}
          // One shadow-map texel covers ~span/1000 ft; offset along normals by about that to avoid speckled roofs
          shadow-normalBias={span / 900}
        />
        {/* the light aims at the world origin = parcel centroid */}

        {/* surrounding ground */}
        <mesh rotation={ROT_X} position={[center.x, -0.2, -center.y]} receiveShadow>
          <planeGeometry args={[span * 14, span * 14]} />
          <meshStandardMaterial color="#b9c8b4" />
        </mesh>

        {/* parcel lawn + boundary + setback line */}
        <mesh geometry={parcelGeom} rotation={ROT_X} receiveShadow>
          <meshStandardMaterial color="#cfe8c4" />
        </mesh>
        <Line points={outline(site, 0.4)} color="#0f766e" lineWidth={2.5} />
        {buildable.maxX > buildable.minX && buildable.maxY > buildable.minY && (
          <Line
            points={outline(
              [
                { xFt: buildable.minX, yFt: buildable.minY },
                { xFt: buildable.maxX, yFt: buildable.minY },
                { xFt: buildable.maxX, yFt: buildable.maxY },
                { xFt: buildable.minX, yFt: buildable.maxY },
              ],
              0.45,
            )}
            color="#f97316"
            lineWidth={1.2}
            dashed
            dashSize={4}
            gapSize={3}
          />
        )}

        {visible.map((el) => (
          <ElementMesh
            key={el.id}
            el={el}
            typologies={typologies}
            selected={el.id === selectedId}
            onSelect={interactive ? () => setSelectedId(el.id) : undefined}
          />
        ))}

        <OrbitControls
          makeDefault
          target={[center.x, 0, -center.y]}
          maxPolarAngle={Math.PI / 2.15}
          minDistance={20}
          maxDistance={span * 6}
          enableZoom={interactive}
        />
      </Canvas>
    </div>
  );
}

function ElementMesh({
  el,
  typologies,
  selected,
  onSelect,
}: {
  el: PlanElement;
  typologies: UnitTypology[];
  selected: boolean;
  onSelect?: () => void;
}) {
  const height = heightFor(el, typologies);
  const color = elementColor(el, typologies);
  const corners = useMemo(() => elementCorners(el), [el]);
  const geom = useMemo(() => footprintGeometry(corners, height), [corners, height]);
  const isStall = el.type === 'parking_stall' || el.type === 'ada_stall' || el.type === 'ev_stall' || el.type === 'guest_parking';
  const isUnit = el.type === 'unit';
  // Ground-floor retail in mixed-use buildings: a darker glazed podium
  const typo = isUnit ? typologies.find((x) => x.id === el.typologyId) : undefined;
  const podium = typo && retailShare(typo) > 0 ? Math.min(height - 1, Math.round(typo.stories * retailShare(typo)) * RETAIL_FLOOR_FT) : 0;
  const podiumGeom = useMemo(() => {
    if (podium <= 0) return null;
    const cx = corners.reduce((a, q) => a + q.xFt, 0) / 4;
    const cy = corners.reduce((a, q) => a + q.yFt, 0) / 4;
    return footprintGeometry(corners.map((q) => ({ xFt: cx + (q.xFt - cx) * 1.01, yFt: cy + (q.yFt - cy) * 1.01 })), podium);
  }, [corners, podium]);

  // Parking stalls: asphalt plus a painted stripe along one side
  const stripe = useMemo(() => {
    if (!isStall) return null;
    const a = corners[0];
    const b = corners[3];
    return [
      [a.xFt, 0.32, -a.yFt],
      [b.xFt, 0.32, -b.yFt],
    ] as [number, number, number][];
  }, [isStall, corners]);

  const trees = useMemo(() => {
    const green = el.type === 'garden' || (el.type === 'flex_plot' && el.flexUse === 'landscaping');
    if (!green) return [];
    const cx = el.xFt + el.widthFt / 2;
    const cy = el.yFt + el.depthFt / 2;
    const n = Math.max(1, Math.min(5, Math.round((el.widthFt * el.depthFt) / 250)));
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + 0.6;
      const r = n === 1 ? 0 : Math.min(el.widthFt, el.depthFt) * 0.28;
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, s: 0.8 + ((i * 37) % 5) / 10 };
    });
  }, [el]);

  return (
    <group
      onClick={
        onSelect
          ? (e) => {
              e.stopPropagation();
              onSelect();
            }
          : undefined
      }
    >
      <mesh geometry={geom} rotation={ROT_X} castShadow={isUnit || height > 2} receiveShadow>
        <meshStandardMaterial
          color={isStall ? (el.type === 'ada_stall' ? '#3b82f6' : el.type === 'ev_stall' ? '#16a34a' : '#4b5563') : color}
          emissive={selected ? '#facc15' : '#000000'}
          emissiveIntensity={selected ? 0.45 : 0}
          roughness={isUnit ? 0.65 : 0.95}
          transparent={el.type === 'retention_pond'}
          opacity={el.type === 'retention_pond' ? 0.85 : 1}
        />
        {isUnit && <Edges color={selected ? '#facc15' : '#0f172a'} threshold={20} />}
      </mesh>
      {isUnit && <Roof corners={corners} height={height} />}
      {podium > 0 && (
        <mesh geometry={podiumGeom!} rotation={ROT_X} castShadow receiveShadow>
          <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.2} />
        </mesh>
      )}
      {stripe && <Line points={stripe} color="#f8fafc" lineWidth={1.2} />}
      {trees.map((t, i) => (
        <group key={i} position={[t.x, 0, -t.y]} scale={t.s}>
          <mesh position={[0, 3, 0]} castShadow>
            <cylinderGeometry args={[0.5, 0.7, 6, 6]} />
            <meshStandardMaterial color="#7c5a3a" />
          </mesh>
          <mesh position={[0, 11, 0]} castShadow>
            <coneGeometry args={[5, 12, 8]} />
            <meshStandardMaterial color="#2f7d3a" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Slightly inset, darker roof slab so units read as buildings, not blocks. */
function Roof({ corners, height }: { corners: LocalPt[]; height: number }) {
  const geom = useMemo(() => {
    const cx = corners.reduce((s, p) => s + p.xFt, 0) / 4;
    const cy = corners.reduce((s, p) => s + p.yFt, 0) / 4;
    const inset = corners.map((p) => ({ xFt: cx + (p.xFt - cx) * 0.92, yFt: cy + (p.yFt - cy) * 0.92 }));
    return footprintGeometry(inset, 0.8);
  }, [corners]);
  return (
    <mesh geometry={geom} rotation={ROT_X} position={[0, height + 0.25, 0]} castShadow>
      <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
    </mesh>
  );
}
