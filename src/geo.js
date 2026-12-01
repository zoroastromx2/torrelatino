import * as THREE from "three";


export function planarShape(rings) {
  const shape = new THREE.Shape();
  const outer = rings[0];
  shape.moveTo(outer[0][0], -outer[0][1]);
  for (let i = 1; i < outer.length; i += 1) {
    shape.lineTo(outer[i][0], -outer[i][1]);
  }
  shape.closePath();
  for (const hole of rings.slice(1)) {
    const path = new THREE.Path();
    path.moveTo(hole[0][0], -hole[0][1]);
    for (let i = 1; i < hole.length; i += 1) {
      path.lineTo(hole[i][0], -hole[i][1]);
    }
    path.closePath();
    shape.holes.push(path);
  }
  return shape;
}

export function flatGeometry(rings) {
  const geometry = new THREE.ShapeGeometry(planarShape(rings), 1);
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

export function ringCentroid(ring) {
  let area = 0;
  let x = 0;
  let z = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const cross = a[0] * b[1] - b[0] * a[1];
    area += cross;
    x += (a[0] + b[0]) * cross;
    z += (a[1] + b[1]) * cross;
  }
  if (Math.abs(area) < 1e-6) {
    return {
      x: ring.reduce((sum, p) => sum + p[0], 0) / ring.length,
      z: ring.reduce((sum, p) => sum + p[1], 0) / ring.length,
    };
  }
  return { x: x / (3 * area), z: z / (3 * area), area: area / 2 };
}

export function ringPerimeter(ring) {
  let total = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return total;
}

export function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const xi = ring[i][0];
    const zi = ring[i][1];
    const xj = ring[j][0];
    const zj = ring[j][1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function pointInRings(x, z, rings) {
  if (!pointInRing(x, z, rings[0])) return false;
  for (let i = 1; i < rings.length; i += 1) {
    if (pointInRing(x, z, rings[i])) return false;
  }
  return true;
}

export function distanceToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lengthSq = dx * dx + dz * dz;
  let t = lengthSq > 0 ? ((px - ax) * dx + (pz - az) * dz) / lengthSq : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

export function distanceToRing(x, z, ring) {
  let min = Infinity;
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    min = Math.min(min, distanceToSegment(x, z, a[0], a[1], b[0], b[1]));
  }
  return min;
}

export function polygonBounds(rings) {
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  for (const ring of rings) {
    for (const [x, z] of ring) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
  }
  return {
    minX, minZ, maxX, maxZ,
    centerX: (minX + maxX) / 2,
    centerZ: (minZ + maxZ) / 2,
    sizeX: maxX - minX,
    sizeZ: maxZ - minZ,
  };
}

/** Outward normal for outer rings, inward (towards the courtyard) for holes. */
export function outwardNormal(ring, index, centroid, hole = false) {
  const a = ring[index];
  const b = ring[(index + 1) % ring.length];
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz) || 1;
  let nx = -dz / length;
  let nz = dx / length;
  const mx = (a[0] + b[0]) / 2;
  const mz = (a[1] + b[1]) / 2;
  const side = nx * (mx - centroid.x) + nz * (mz - centroid.z);
  if ((hole && side > 0) || (!hole && side < 0)) {
    nx *= -1;
    nz *= -1;
  }
  return { x: nx, z: nz, dx, dz, length };
}

export function offsetRing(ring, distance, centroid = ringCentroid(ring)) {
  const result = [];
  for (let i = 0; i < ring.length; i += 1) {
    const previous = ring[(i - 1 + ring.length) % ring.length];
    const current = ring[i];
    const next = ring[(i + 1) % ring.length];
    const d1x = current[0] - previous[0];
    const d1z = current[1] - previous[1];
    const l1 = Math.hypot(d1x, d1z) || 1;
    const d2x = next[0] - current[0];
    const d2z = next[1] - current[1];
    const l2 = Math.hypot(d2x, d2z) || 1;
    let n1x = -d1z / l1;
    let n1z = d1x / l1;
    let n2x = -d2z / l2;
    let n2z = d2x / l2;
    if (n1x * (current[0] - centroid.x) + n1z * (current[1] - centroid.z) < 0) {
      n1x *= -1;
      n1z *= -1;
    }
    if (n2x * (current[0] - centroid.x) + n2z * (current[1] - centroid.z) < 0) {
      n2x *= -1;
      n2z *= -1;
    }
    let mx = n1x + n2x;
    let mz = n1z + n2z;
    const length = Math.hypot(mx, mz) || 1;
    mx /= length;
    mz /= length;
    let scale = 1 / Math.max(0.4, mx * n1x + mz * n1z);
    scale = Math.min(scale, 2.4);
    result.push([
      current[0] + mx * distance * scale,
      current[1] + mz * distance * scale,
    ]);
  }
  return result;
}

export function convexHull(points) {
  const sorted = points
    .map(([x, z]) => [x, z])
    .sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]));
  if (sorted.length <= 3) return sorted;
  const cross = (o, a, b) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const point of sorted) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0
    ) {
      lower.pop();
    }
    lower.push(point);
  }
  const upper = [];
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const point = sorted[i];
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0
    ) {
      upper.pop();
    }
    upper.push(point);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

/**
 * Minimum-area rectangle around a footprint.  Returns the centre, the long
 * axis (ux, uz), the short axis (vx, vz) and the local extents.
 */
export function orientedBox(ring) {
  const hull = convexHull(ring);
  if (hull.length < 3) {
    const bounds = polygonBounds([ring]);
    return {
      x: bounds.centerX, z: bounds.centerZ,
      ux: 1, uz: 0, vx: 0, vz: 1,
      length: bounds.sizeX, width: bounds.sizeZ, angle: 0,
    };
  }
  let best = null;
  for (let i = 0; i < hull.length; i += 1) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const length = Math.hypot(dx, dz);
    if (length < 1e-6) continue;
    let ux = dx / length;
    let uz = dz / length;
    const vx = -uz;
    const vz = ux;
    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const point of hull) {
      const u = point[0] * ux + point[1] * uz;
      const v = point[0] * vx + point[1] * vz;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const area = (maxU - minU) * (maxV - minV);
    if (!best || area < best.area) {
      best = { area, ux, uz, vx, vz, minU, maxU, minV, maxV };
    }
  }
  if (!best) {
    const bounds = polygonBounds([ring]);
    return {
      x: bounds.centerX, z: bounds.centerZ,
      ux: 1, uz: 0, vx: 0, vz: 1,
      length: bounds.sizeX, width: bounds.sizeZ, angle: 0,
    };
  }
  const uc = (best.minU + best.maxU) / 2;
  const vc = (best.minV + best.maxV) / 2;
  const x = uc * best.ux + vc * best.vx;
  const z = uc * best.uz + vc * best.vz;
  let { ux, uz, vx, vz } = best;
  let length = best.maxU - best.minU;
  let width = best.maxV - best.minV;
  if (width > length) {
    [ux, uz, vx, vz] = [vx, vz, -ux, -uz];
    [length, width] = [width, length];
  }
  return { x, z, ux, uz, vx, vz, length, width, angle: Math.atan2(-uz, ux) };
}

export function localToWorld(box, u, v) {
  return {
    x: box.x + u * box.ux + v * box.vx,
    z: box.z + u * box.uz + v * box.vz,
  };
}

/**
 * Wall strip geometry for one or more rings.  Vertex colours carry the wall
 * tone plus a soft contact gradient near the ground; UVs are in metres so the
 * shared plaster texture tiles without stretching.
 */
export function buildWallGeometry(rings, y0, y1, options = {}) {
  const {
    color = "#d8c7ac",
    uScale = 7,
    vScale = 4,
    shadeBase = 0.74,
    shadeTop = 1.0,
    shadeHeight = 4.2,
  } = options;
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const base = new THREE.Color(color);

  const shadeAt = (y) => {
    const t = Math.max(0, Math.min(1, (y - y0) / shadeHeight));
    return shadeBase + (shadeTop - shadeBase) * (t * t * (3 - 2 * t));
  };

  rings.forEach((ring, ringIndex) => {
    if (ring.length < 3) return;
    const centroid = ringCentroid(ring);
    const hole = ringIndex > 0;
    let u = 0;
    for (let i = 0; i < ring.length; i += 1) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const length = Math.hypot(dx, dz);
      if (length < 1e-4) continue;
      const normal = outwardNormal(ring, i, centroid, hole);
      const rawNx = -dz / length;
      const rawNz = dx / length;
      const flipped = normal.x * rawNx + normal.z * rawNz < 0;

      const u0 = u / uScale;
      const u1 = (u + length) / uScale;
      const v0 = y0 / vScale;
      const v1 = y1 / vScale;
      const quad = flipped
        ? [
            [b[0], y0, b[1], u1, v0],
            [a[0], y0, a[1], u0, v0],
            [a[0], y1, a[1], u0, v1],
            [b[0], y1, b[1], u1, v1],
          ]
        : [
            [a[0], y0, a[1], u0, v0],
            [b[0], y0, b[1], u1, v0],
            [b[0], y1, b[1], u1, v1],
            [a[0], y1, a[1], u0, v1],
          ];

      const start = positions.length / 3;
      for (const point of quad) {
        positions.push(point[0], point[1], point[2]);
        normals.push(normal.x, 0, normal.z);
        uvs.push(point[3], point[4]);
        const shade = shadeAt(point[1]);
        colors.push(base.r * shade, base.g * shade, base.b * shade);
      }
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
      u += length;
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

export function buildRingTopGeometry(inner, outer, y, color) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const base = new THREE.Color(color);
  for (let i = 0; i < inner.length; i += 1) {
    const j = (i + 1) % inner.length;
    const quad = [
      [inner[i][0], y, inner[i][1]],
      [outer[i][0], y, outer[i][1]],
      [outer[j][0], y, outer[j][1]],
      [inner[j][0], y, inner[j][1]],
    ];
    const start = positions.length / 3;
    for (const point of quad) {
      positions.push(point[0], point[1], point[2]);
      normals.push(0, 1, 0);
      uvs.push(point[0] / 2, point[2] / 2);
      colors.push(base.r, base.g, base.b);
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

export function ribbonGeometry(points, width, uvScale = 4) {
  const half = width / 2;
  const vectors = points.map(([x, z]) => new THREE.Vector2(x, z));
  const positions = [];
  const uvs = [];
  const indices = [];
  let distance = 0;

  for (let i = 0; i < vectors.length; i += 1) {
    const current = vectors[i];
    const previous = vectors[Math.max(0, i - 1)];
    const next = vectors[Math.min(vectors.length - 1, i + 1)];
    const previousDirection = current.clone().sub(previous);
    const nextDirection = next.clone().sub(current);
    if (previousDirection.lengthSq() === 0) previousDirection.copy(nextDirection);
    if (nextDirection.lengthSq() === 0) nextDirection.copy(previousDirection);
    previousDirection.normalize();
    nextDirection.normalize();

    const previousNormal = new THREE.Vector2(-previousDirection.y, previousDirection.x);
    const nextNormal = new THREE.Vector2(-nextDirection.y, nextDirection.x);
    const miter = previousNormal.clone().add(nextNormal).normalize();
    let scale = 1 / Math.max(0.35, miter.dot(previousNormal));
    scale = Math.min(scale, 2.4);
    const offset = miter.multiplyScalar(half * scale);

    if (i > 0) distance += current.distanceTo(vectors[i - 1]);
    positions.push(current.x + offset.x, 0, current.y + offset.y);
    positions.push(current.x - offset.x, 0, current.y - offset.y);
    uvs.push(0, distance / uvScale, 1, distance / uvScale);
  }

  for (let i = 0; i < vectors.length - 1; i += 1) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Add a triangle, flipping its winding when the normal points away from the hint. */
function addFace(positions, a, b, c, hint) {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const acx = c[0] - a[0];
  const acy = c[1] - a[1];
  const acz = c[2] - a[2];
  const nx = aby * acz - abz * acy;
  const ny = abz * acx - abx * acz;
  const nz = abx * acy - aby * acx;
  if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) {
    positions.push(...a, ...c, ...b);
  } else {
    positions.push(...a, ...b, ...c);
  }
}

function addQuad(positions, a, b, c, d, hint) {
  addFace(positions, a, b, c, hint);
  addFace(positions, a, c, d, hint);
}

/**
 * Pitched roof over a minimum-area rectangle.  `kind` is gabled, hipped or
 * pyramidal.  The geometry is authored around the origin along +X and later
 * placed with the building's oriented box.
 */
export function makePrismRoof({ length, width, roofHeight, kind = "gabled", overhang = 0.5 }) {
  const l = length / 2 + overhang;
  const w = width / 2 + overhang;
  const positions = [];
  const y0 = 0;
  const nw = [-l, y0, -w];
  const ne = [l, y0, -w];
  const se = [l, y0, w];
  const sw = [-l, y0, w];

  if (kind === "pyramidal") {
    const apex = [0, roofHeight, 0];
    addFace(positions, nw, ne, apex, [0, 1, -0.2]);
    addFace(positions, ne, se, apex, [1, 1, 0]);
    addFace(positions, se, sw, apex, [0, 1, 0.2]);
    addFace(positions, sw, nw, apex, [-1, 1, 0]);
  } else {
    const inset = kind === "hipped" ? Math.min(w * 1.05, l * 0.4) : 0;
    const rn = [-l + inset, roofHeight, 0];
    const rs = [l - inset, roofHeight, 0];
    addQuad(positions, nw, ne, rs, rn, [0, 1, -0.18]);
    addQuad(positions, se, sw, rn, rs, [0, 1, 0.18]);
    if (inset > 0) {
      addFace(positions, nw, sw, rn, [-1, 1, 0]);
      addFace(positions, ne, rs, se, [1, 1, 0]);
    } else {
      addFace(positions, nw, sw, rn, [-1, 0.9, 0]);
      addFace(positions, ne, rs, se, [1, 0.9, 0]);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const position = geometry.getAttribute("position");
  const uv = [];
  for (let i = 0; i < position.count; i += 1) {
    uv.push(position.getX(i) / 2.4, position.getZ(i) / 2.4 + position.getY(i) / 3.2);
  }
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geometry;
}

/** Steep mansard-like frustum with a flat top. */
export function makeFrustumRoof({ length, width, roofHeight, inset = 0.3 }) {
  const l = length / 2;
  const w = width / 2;
  const lt = l * (1 - inset);
  const wt = w * (1 - inset);
  const positions = [];
  const bottom = [[-l, 0, -w], [l, 0, -w], [l, 0, w], [-l, 0, w]];
  const top = [
    [-lt, roofHeight, -wt], [lt, roofHeight, -wt],
    [lt, roofHeight, wt], [-lt, roofHeight, wt],
  ];
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4;
    const hint = [
      (bottom[i][0] + bottom[j][0]) / 2,
      1.2,
      (bottom[i][2] + bottom[j][2]) / 2,
    ];
    addQuad(positions, bottom[i], bottom[j], top[j], top[i], hint);
  }
  addQuad(positions, top[0], top[1], top[2], top[3], [0, 1, 0]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const position = geometry.getAttribute("position");
  const uv = [];
  for (let i = 0; i < position.count; i += 1) {
    uv.push(position.getX(i) / 3.2, position.getY(i) / 2.4 + position.getZ(i) / 3.2);
  }
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geometry;
}

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
