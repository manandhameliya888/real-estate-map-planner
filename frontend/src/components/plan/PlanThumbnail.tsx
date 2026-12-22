import { boundingBox, elementCorners, polygonToLocalFt } from '@/lib/geo';
import type { GeoPoint, GeoPolygon, PlanElement, UnitTypology } from '@/lib/types';
import { CATEGORY_ORDER, elementColor } from './colors';

/** Static SVG rendering of a plan (north up) for project cards. */
export function PlanThumbnail({
  boundary,
  centroid,
  elements,
  typologies,
  className,
}: {
  boundary: GeoPolygon;
  centroid: GeoPoint;
  elements: PlanElement[];
  typologies: UnitTypology[];
  className?: string;
}) {
  const site = polygonToLocalFt(boundary, centroid);
  const box = boundingBox(site);
  const pad = Math.max(box.maxX - box.minX, box.maxY - box.minY) * 0.06;
  const vb = [box.minX - pad, -box.maxY - pad, box.maxX - box.minX + pad * 2, box.maxY - box.minY + pad * 2];
  const pts = (p: Array<{ xFt: number; yFt: number }>) =>
    p.map((q) => `${q.xFt.toFixed(1)},${(-q.yFt).toFixed(1)}`).join(' ');
  const sorted = [...elements].sort(
    (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category),
  );

  return (
    <svg viewBox={vb.join(' ')} className={className} preserveAspectRatio="xMidYMid meet">
      <polygon points={pts(site)} fill="#ecfdf5" stroke="#0f766e" strokeWidth={pad * 0.12} />
      {sorted.map((el) => (
        <polygon key={el.id} points={pts(elementCorners(el))} fill={elementColor(el, typologies)} />
      ))}
    </svg>
  );
}
