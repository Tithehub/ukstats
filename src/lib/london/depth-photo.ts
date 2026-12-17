/** Geometry shared by the depth-photograph renderer and the markers that sit on it. All positions are fractions of the picture. */
export const FOCUS = 0.2; // depth of the buildings: they stay put while sky and water move around them
export const OVERSCAN = 1.05; // spare picture round the edge so looking around never shows a gap
export const MAX_LOOK: readonly [number, number] = [0.05, 0.02];

export interface Cover { fx: number; fy: number; ox: number; oy: number }
export interface Look { x: number; y: number; zoom: number; mag: number; cx: number; cy: number }

/** Which part of the picture fills a box, matching CSS object-fit: cover at the given horizontal position. */
export function coverRect(w: number, h: number, iw: number, ih: number, posX: number, posY = 0.5): Cover {
  const scale = Math.max(w / iw, h / ih) * OVERSCAN;
  const fx = w / (iw * scale);
  const fy = h / (ih * scale);
  return { fx, fy, ox: (1 - fx) * posX, oy: (1 - fy) * posY };
}

/** Where a point of the picture (with its depth) lands on screen, as a fraction of the box. */
export function project(sx: number, sy: number, depth: number, look: Look, c: Cover): [number, number] {
  const k = depth - FOCUS;
  const div = 1 - look.zoom * k;
  const px = look.cx + (sx + look.x * k - look.cx) / div;
  const py = look.cy + (sy + look.y * k - look.cy) / div;
  const qx = look.cx + (px - look.cx) * look.mag;
  const qy = look.cy + (py - look.cy) * look.mag;
  return [(qx - c.ox) / c.fx, (qy - c.oy) / c.fy];
}
