type Vec = { x: number; y: number; z: number };
export type Matrix = [number, number, number, number, number, number, number, number,
  number, number, number, number, number, number, number, number];
/** The ribbon is a plane like the covers, halfway between them, seen from both sides. */
export type Face = 'front' | 'back' | 'spine' | 'pages' | 'ribbon';
export type Pose = { width: number; thickness: number; rotateX: number; rotateY: number; distance: number };

function rotate(p: Vec, rotateX: number, rotateY: number): Vec {
  'worklet';
  const x = p.x * Math.cos(rotateY) + p.z * Math.sin(rotateY);
  const z = p.z * Math.cos(rotateY) - p.x * Math.sin(rotateY);
  return { x, y: p.y * Math.cos(rotateX) - z * Math.sin(rotateX), z: p.y * Math.sin(rotateX) + z * Math.cos(rotateX) };
}

export function faceTransform(face: Face, pose: Pose, flatten: boolean): { matrix: Matrix; visible: boolean } {
  'worklet';
  const { width, thickness, rotateX, rotateY, distance: d } = pose;
  const side = face === 'back' || face === 'spine' ? -1 : 1;
  const isCover = face !== 'spine' && face !== 'pages';
  const normal = isCover ? { x: 0, y: 0, z: side } : { x: side, y: 0, z: 0 };
  const right = isCover ? { x: side, y: 0, z: 0 } : { x: 0, y: 0, z: -side };
  const half = face === 'ribbon' ? 0 : (isCover ? thickness : width) / 2;
  const u = rotate(right, rotateX, rotateY);
  const v = rotate({ x: 0, y: 1, z: 0 }, rotateX, rotateY);
  const n = rotate(normal, rotateX, rotateY);
  const c = { x: n.x * half, y: n.y * half, z: n.z * half };
  const visible = face === 'ribbon' || n.z * d - half > 0;
  return {
    visible,
    matrix: [
      u.x, u.y, flatten ? 0 : u.z, -u.z / d,
      v.x, v.y, flatten ? 0 : v.z, -v.z / d,
      n.x, n.y, flatten ? 1 : n.z, -n.z / d,
      c.x, c.y, flatten ? 0 : c.z, 1 - c.z / d,
    ],
  };
}
