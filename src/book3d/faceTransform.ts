type Vec = { x: number; y: number; z: number };
export type Matrix = [number, number, number, number, number, number, number, number,
  number, number, number, number, number, number, number, number];
/**
 * The ribbon is a plane like the covers, halfway between them, seen from both sides. `page` is the
 * first one, under the front cover, and `inside` the back of that cover: both need it open.
 */
export type Face = 'front' | 'back' | 'spine' | 'pages' | 'ribbon' | 'page' | 'inside';
export type Pose = {
  width: number;
  thickness: number;
  rotateX: number;
  rotateY: number;
  distance: number;
  /** How far the front cover turned around the spine, in radians. 0: closed. */
  open?: number;
};

/** The angle every book settles at, the spine in view. */
export const REST = 0.45;
export const TURN = 2 * Math.PI;

function rotate(p: Vec, rotateX: number, rotateY: number): Vec {
  'worklet';
  const x = p.x * Math.cos(rotateY) + p.z * Math.sin(rotateY);
  const z = p.z * Math.cos(rotateY) - p.x * Math.sin(rotateY);
  return { x, y: p.y * Math.cos(rotateX) - z * Math.sin(rotateX), z: p.y * Math.sin(rotateX) + z * Math.cos(rotateX) };
}

/** Flat on the screen. */
function spin({ x, y, z }: Vec, angle: number): Vec {
  'worklet';
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return { x: x * cos - y * sin, y: x * sin + y * cos, z };
}

/** Where a face is on the book itself, before the book turns: its centre, right and outside. */
function place(face: Face, width: number, thickness: number, open: number): { c: Vec; right: Vec; normal: Vec } {
  'worklet';
  if (face === 'spine' || face === 'pages') {
    const side = face === 'spine' ? -1 : 1;
    return { c: { x: (side * width) / 2, y: 0, z: 0 }, right: { x: 0, y: 0, z: -side }, normal: { x: side, y: 0, z: 0 } };
  }
  const side = face === 'back' || face === 'inside' ? -1 : 1;
  // Only the front cover, seen from either side, turns around the edge it shares with the spine.
  const hinge = face === 'front' || face === 'inside' ? open : 0;
  const along = { x: Math.cos(hinge), y: 0, z: Math.sin(hinge) };
  const depth = face === 'ribbon' ? 0 : face === 'back' ? -thickness / 2 : thickness / 2;
  return {
    c: { x: (width / 2) * (along.x - 1), y: 0, z: depth + (width / 2) * along.z },
    right: { x: side * along.x, y: 0, z: side * along.z },
    normal: { x: -side * along.z, y: 0, z: side * along.x },
  };
}

/**
 * Android rebuilds each face with a camera facing the centre of its own view. Far from the centre
 * of the book, as an open cover is, that moves and slants its edges. `slant` is the turn, flat on
 * the screen, that puts the hinge back along the spine, and `c` where the face then goes.
 */
function pinHinge(edge: number, u: Vec, v: Vec, c: Vec, d: number): { slant: number; c: Vec } {
  'worklet';
  const w = 1 - c.z / d;
  // Any height does: the hinge is straight.
  const at = (y: number) => {
    const local = { x: edge * u.x + y * v.x, y: edge * u.y + y * v.y };
    const depth = w - (edge * u.z + y * v.z) / d;
    return {
      drawn: { x: local.x / depth, y: local.y / depth },
      wanted: { x: (c.x + local.x) / depth, y: (c.y + local.y) / depth },
    };
  };
  const [low, middle, high] = [at(-edge), at(0), at(edge)];
  const lean = (from: { x: number; y: number }, to: { x: number; y: number }) =>
    Math.atan2(to.y - from.y, to.x - from.x);
  const slant = lean(low.wanted, high.wanted) - lean(low.drawn, high.drawn);
  const turned = spin({ ...middle.drawn, z: 0 }, slant);
  return { slant, c: { x: (middle.wanted.x - turned.x) * w, y: (middle.wanted.y - turned.y) * w, z: c.z } };
}

export function faceTransform(face: Face, pose: Pose, flatten: boolean): { matrix: Matrix; visible: boolean } {
  'worklet';
  const { width, thickness, rotateX, rotateY, distance: d, open = 0 } = pose;
  const { c: centre, right, normal } = place(face, width, thickness, open);
  let u = rotate(right, rotateX, rotateY);
  let v = rotate({ x: 0, y: 1, z: 0 }, rotateX, rotateY);
  let n = rotate(normal, rotateX, rotateY);
  let c = rotate(centre, rotateX, rotateY);
  const w = 1 - c.z / d;
  const facing = n.z * d - (n.x * c.x + n.y * c.y + n.z * c.z) > 0;
  const covered = open === 0 && (face === 'page' || face === 'inside');
  // `flatten` is iOS, which draws the matrix as it is.
  if (!flatten && open !== 0 && (face === 'front' || face === 'inside')) {
    const pinned = pinHinge(face === 'front' ? -width / 2 : width / 2, u, v, c, d);
    [u, v, n] = [spin(u, pinned.slant), spin(v, pinned.slant), spin(n, pinned.slant)];
    c = pinned.c;
  }
  return {
    visible: face === 'ribbon' || (facing && !covered),
    matrix: [
      u.x, u.y, flatten ? 0 : u.z, -u.z / d,
      v.x, v.y, flatten ? 0 : v.z, -v.z / d,
      n.x, n.y, flatten ? 1 : n.z, -n.z / d,
      c.x, c.y, flatten ? 0 : c.z, w,
    ],
  };
}
