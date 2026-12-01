import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as G from "./geo.js";

export const GROUND = 0.05;
export const UP = new THREE.Vector3(0, 1, 0);

export class Batch {
  constructor(geometry, material, { castShadow = false, receiveShadow = true } = {}) {
    this.geometry = geometry;
    this.material = material;
    this.castShadow = castShadow;
    this.receiveShadow = receiveShadow;
    this.matrices = [];
    this.colors = [];
  }

  add(matrix, color = "#ffffff") {
    this.matrices.push(matrix.clone());
    this.colors.push(color);
  }

  addAt(x, y, z, sx, sy, sz, ry = 0, color = "#ffffff", rx = 0, rz = 0) {
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(rx, ry, rz, "YXZ"),
    );
    matrix.compose(new THREE.Vector3(x, y, z), quaternion, new THREE.Vector3(sx, sy, sz));
    this.add(matrix, color);
  }

  get length() {
    return this.matrices.length;
  }

  build(scene) {
    if (!this.matrices.length) return null;
    const mesh = new THREE.InstancedMesh(this.geometry, this.material, this.matrices.length);
    const color = new THREE.Color();
    this.matrices.forEach((matrix, index) => {
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, color.set(this.colors[index]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = this.castShadow;
    mesh.receiveShadow = this.receiveShadow;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
}

export function addMesh(scene, geometry, material, { castShadow = true, receiveShadow = true, x = 0, y = 0, z = 0, rotation = 0 } = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if (rotation) mesh.rotation.y = rotation;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  scene.add(mesh);
  return mesh;
}

export function colorizeGeometry(geometry, color) {
  const base = new THREE.Color(color);
  const count = geometry.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    colors[i * 3] = base.r;
    colors[i * 3 + 1] = base.g;
    colors[i * 3 + 2] = base.b;
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

export function wallMaterial(style, materials) {
  switch (style) {
    case "stone":
    case "cantera":
      return materials.stoneWall;
    case "marble":
      return materials.marbleWall;
    case "talavera":
      return materials.talaveraWall;
    case "tezontle":
      return materials.tezontleWall;
    case "brick":
      return materials.brickWall;
    case "concrete":
      return materials.concreteWall;
    case "glass":
      return materials.curtainWall;
    default:
      return materials.wall;
  }
}

export const FACADE = {
  stucco: {
    bay: 3.0, width: 1.3, height: 1.65, margin: 1.0, arch: false,
    balcony: 0.26, shop: true, groundH: 3.9, frame: "#efe7d6", glass: "#5d777d",
    parapet: 0.9,
  },
  stone: {
    bay: 3.4, width: 1.5, height: 2.0, margin: 1.1, arch: true,
    balcony: 0.12, shop: true, groundH: 4.4, frame: "#e8e0cf", glass: "#5a7379",
    parapet: 1.0,
  },
  cantera: {
    bay: 3.6, width: 1.55, height: 2.25, margin: 1.2, arch: true,
    balcony: 0.16, shop: false, arcade: true, groundH: 4.8, frame: "#e9e1d0",
    glass: "#5d777d", parapet: 1.1,
  },
  tezontle: {
    bay: 3.4, width: 1.5, height: 2.1, margin: 1.1, arch: true,
    balcony: 0.3, shop: false, arcade: true, groundH: 4.6, frame: "#e2d8c4",
    glass: "#5b747a", parapet: 1.0,
  },
  marble: {
    bay: 3.8, width: 1.7, height: 2.6, margin: 1.2, arch: true,
    balcony: 0.04, shop: false, arcade: true, groundH: 5.0, frame: "#f4eee2",
    glass: "#5a7379", parapet: 1.2,
  },
  talavera: {
    bay: 3.2, width: 1.45, height: 2.2, margin: 1.0, arch: true,
    balcony: 0.22, shop: false, arcade: true, groundH: 4.4, frame: "#e9e0cd",
    glass: "#5b7379", parapet: 1.0,
  },
  brick: {
    bay: 3.1, width: 1.35, height: 1.7, margin: 1.0, arch: false,
    balcony: 0.3, shop: true, groundH: 3.9, frame: "#eee5d3", glass: "#5d777d",
    parapet: 0.9,
  },
  concrete: {
    bay: 3.6, width: 1.2, height: 1.55, margin: 0.8, ribbon: true,
    balcony: 0.05, shop: true, groundH: 4.5, frame: "#4a4f4b", glass: "#6d888e",
    parapet: 0.7,
  },
  glass: {
    bay: 3.6, width: 1.0, height: 1.5, margin: 0.6, ribbon: true,
    balcony: 0, shop: true, groundH: 5.5, frame: "#c7ccca", glass: "#8faeb3",
    parapet: 0.5,
  },
  modern: {
    bay: 3.4, width: 1.1, height: 1.5, margin: 0.7, ribbon: true,
    balcony: 0.02, shop: true, groundH: 4.6, frame: "#7b817d", glass: "#6b878d",
    parapet: 0.8,
  },
  artdeco: {
    bay: 3.2, width: 1.2, height: 1.9, margin: 0.8, ribbon: true,
    balcony: 0.05, shop: true, groundH: 4.8, frame: "#c9c2b2", glass: "#5f7a80",
    parapet: 1.1,
  },
};

const AWNING_COLORS = ["#a85441", "#3f6a61", "#b48a4f", "#c8c0ab", "#7b4f49", "#5c6f78"];
const IRON = "#3c3a34";
const ROOF_PROP_COLORS = ["#2b3336", "#5d7178", "#d8d1c1", "#8a8579"];

export function buildBatchSet(materials) {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 10);
  const cone = new THREE.ConeGeometry(0.55, 0.28, 10);
  const sphereHead = new THREE.SphereGeometry(0.16, 8, 6);
  const capsule = new THREE.CapsuleGeometry(0.2, 0.62, 3, 8);
  const canopyGeometry = new THREE.IcosahedronGeometry(1, 1);
  const cypressGeometry = new THREE.ConeGeometry(1, 1, 7);
  const plane = new THREE.PlaneGeometry(1, 1);
  const arch = new THREE.ShapeGeometry(archShape(), 8);

  return {
    box,
    cylinder,
    cone,
    sphereHead,
    capsule,
    canopyGeometry,
    cypressGeometry,
    plane,
    arch,
    windowRect: new Batch(box, materials.windowGlass),
    windowArch: new Batch(arch, materials.windowGlass),
    windowRibbon: new Batch(box, materials.windowGlass),
    frameRect: new Batch(box, materials.frameMaterial),
    frameArch: new Batch(arch, materials.frameMaterial),
    sill: new Batch(box, materials.frameMaterial),
    balcony: new Batch(box, materials.frameMaterial),
    railing: new Batch(box, materials.lampMetal),
    shopFront: new Batch(box, materials.storefrontGlass),
    awning: new Batch(box, materials.awning, { castShadow: true }),
    entrance: new Batch(box, materials.bronze),
    tinaco: new Batch(cylinder, materials.roofProp, { castShadow: true }),
    tinacoLid: new Batch(cone, materials.roofProp, { castShadow: true }),
    bulkhead: new Batch(box, materials.bulkheadMaterial, { castShadow: true }),
    ac: new Batch(box, materials.metal),
    antenna: new Batch(cylinder, materials.metal),
    antennaBar: new Batch(box, materials.metal),
    personBody: new Batch(capsule, materials.people, { castShadow: true }),
    personHead: new Batch(sphereHead, materials.people, { castShadow: true }),
    treeTrunk: new Batch(cylinder, materials.trunk, { castShadow: true }),
    treeCanopy: new Batch(canopyGeometry, materials.canopy, { castShadow: true }),
    treeCypress: new Batch(cypressGeometry, materials.canopy, { castShadow: true }),
    carBody: new Batch(box, materials.carBody, { castShadow: true }),
    carCabin: new Batch(box, materials.carGlass, { castShadow: true }),
    carWheel: new Batch(box, materials.lampMetal, { castShadow: true }),
    lampPole: new Batch(cylinder, materials.lampMetal, { castShadow: true }),
    lampArm: new Batch(box, materials.lampMetal),
    lampHead: new Batch(box, materials.lampMetal),
    benchSeat: new Batch(box, materials.trunk),
    benchBack: new Batch(box, materials.trunk),
    flagPole: new Batch(cylinder, materials.metal, { castShadow: true }),
    flag: new Batch(plane, materials.flag),
    crosswalk: new Batch(box, materials.whitePaint),
    stopLine: new Batch(box, materials.yellowPaint),
  };
}

function archShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.5, 0);
  shape.lineTo(0.5, 0);
  shape.lineTo(0.5, 0.5);
  shape.absarc(0, 0.5, 0.5, 0, Math.PI, false);
  shape.lineTo(-0.5, 0.5);
  shape.closePath();
  return shape;
}

/** Outward-facing normal for the edge that ends at `ring[index + 1]`. */
export function edgeInfo(ring, index) {
  const a = ring[index];
  const b = ring[(index + 1) % ring.length];
  const centroid = G.ringCentroid(ring);
  const normal = G.outwardNormal(ring, index, centroid, false);
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz) || 1;
  return {
    a, b,
    dx: dx / length,
    dz: dz / length,
    length,
    nx: normal.x, nz: normal.z,
    mx: (a[0] + b[0]) / 2,
    mz: (a[1] + b[1]) / 2,
    angle: Math.atan2(normal.x, normal.z),
  };
}

export function addLedges(scene, ring, parts, material) {
  const geometries = [];
  for (const part of parts) {
    const { y, width, color, thickness = 0.26 } = part;
    const offset = G.offsetRing(ring, width);
    const face = G.buildWallGeometry([offset], y - thickness, y, {
      color,
      shadeBase: 0.97,
      shadeTop: 1,
      shadeHeight: 1,
      uScale: 5,
      vScale: 5,
    });
    const top = G.buildRingTopGeometry(ring, offset, y, color);
    const merged = mergeGeometries([face, top], false);
    face.dispose();
    top.dispose();
    if (merged) geometries.push(merged);
  }
  if (!geometries.length) return null;
  const geometry = mergeGeometries(geometries, false);
  geometries.forEach((item) => item.dispose());
  return addMesh(scene, geometry, material, { castShadow: true });
}

export function addLedge(scene, ring, y, width, color, material, thickness = 0.26) {
  return addLedges(scene, ring, [{ y, width, color, thickness }], material);
}

export function addWall(scene, rings, y0, y1, color, material, options = {}) {
  const geometry = G.buildWallGeometry(rings, y0, y1, {
    color,
    uScale: options.uScale ?? 7,
    vScale: options.vScale ?? 4,
    shadeBase: options.shadeBase ?? 0.74,
    shadeTop: 1,
  });
  return addMesh(scene, geometry, material, { castShadow: true, receiveShadow: true });
}

export function addFlatSurface(scene, rings, y, material, color = "#ffffff") {
  const geometry = G.flatGeometry(rings);
  colorizeGeometry(geometry, color);
  return addMesh(scene, geometry, material, { castShadow: false, receiveShadow: true, y });
}

export function addPitchedRoof(scene, building, roof, materials) {
  const ring = building.polygons[0].outer;
  const box = G.orientedBox(ring);
  const kind = roof.type === "hipped" ? "hipped" : roof.type === "pyramidal" ? "pyramidal" : "gabled";
  const geometry = G.makePrismRoof({
    length: box.length,
    width: box.width,
    roofHeight: roof.height || 4,
    kind,
    overhang: 0.55,
  });
  colorizeGeometry(geometry, roof.color);
  const material = roof.tile ? materials.roofTile : materials.roofSlate;
  return addMesh(scene, geometry, material, {
    castShadow: true, receiveShadow: true,
    x: box.x, y: building.height, z: box.z, rotation: box.angle,
  });
}

export function addMansardRoof(scene, building, roof, materials) {
  const ring = building.polygons[0].outer;
  const box = G.orientedBox(ring);
  const geometry = G.makeFrustumRoof({
    length: box.length,
    width: box.width,
    roofHeight: roof.height || 6,
    inset: 0.3,
  });
  colorizeGeometry(geometry, roof.color);
  return addMesh(scene, geometry, materials.roofSlate, {
    castShadow: true, receiveShadow: true,
    x: box.x, y: building.height, z: box.z, rotation: box.angle,
  });
}

export function addDome(scene, { x, z, baseY, radius, rise, lantern = true, drumHeight = 2.2, lanternHeight = null, drumMaterial = null, lanternMaterial = null, materials }) {
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.86, radius * 0.94, drumHeight, 28),
    drumMaterial || materials.stoneRim,
  );
  drum.position.set(x, baseY + drumHeight / 2, z);
  drum.castShadow = true;
  drum.receiveShadow = true;
  scene.add(drum);

  const domeGeometry = new THREE.SphereGeometry(radius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  domeGeometry.scale(1, rise / radius, 1);
  const dome = new THREE.Mesh(domeGeometry, materials.dome);
  dome.position.set(x, baseY + drumHeight, z);
  dome.castShadow = true;
  dome.receiveShadow = true;
  scene.add(dome);

  if (!lantern) return;

  const lanternSize = lanternHeight ?? radius * 0.55;
  const lanternMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.2, radius * 0.24, lanternSize, 12),
    lanternMaterial || materials.stoneRim,
  );
  lanternMesh.position.set(x, baseY + drumHeight + rise + lanternSize / 2, z);
  lanternMesh.castShadow = true;
  scene.add(lanternMesh);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.16, 10, 8),
    materials.bronze,
  );
  cap.position.set(x, baseY + drumHeight + rise + lanternSize + radius * 0.1, z);
  scene.add(cap);
}

function nearestRoadDistance(x, z, segments) {
  let min = Infinity;
  for (let i = 0; i < segments.length; i += 1) {
    const segment = segments[i];
    const distance = G.distanceToSegment(x, z, segment.ax, segment.az, segment.bx, segment.bz);
    if (distance < min) min = distance;
    if (min < 4) break;
  }
  return min;
}

function pickWindowColor(glass, random) {
  const roll = random();
  if (roll > 0.93) return "#cfc7b4";
  if (roll > 0.87) return "#8f7c62";
  if (roll > 0.78) return "#3d5459";
  return glass;
}

/**
 * Facade dressing for a generic building: recessed windows, frames and sills,
 * balconies, shopfronts and awnings.  Everything lands in instanced batches so
 * the whole district stays cheap to draw.
 */
export function addFacade(building, { batches, materials, roadSegments }) {
  const style = FACADE[building.style] || FACADE.stucco;
  const random = G.seededRandom(G.hashString(`${building.id}-facade`));
  const height = building.height;
  const floors = Math.max(1, building.floors);
  const groundH = Math.min(style.groundH, height * 0.46);
  const upperFloors = Math.max(0, floors - 1);
  const upperH = upperFloors > 0 ? (height - groundH) / upperFloors : 0;
  const windowHeight = Math.min(style.height, Math.max(1.2, upperH * 0.56));
  const frameColor = style.frame || building.trim || "#efe7d6";
  const glassColor = style.glass || "#33474b";

  for (const polygon of building.polygons) {
    const ring = polygon.outer;
    if (ring.length < 3) continue;
    for (let i = 0; i < ring.length; i += 1) {
      const edge = edgeInfo(ring, i);
      if (edge.length < 2.4) continue;
      const street = nearestRoadDistance(edge.mx, edge.mz, roadSegments) < 22;

      if (style.ribbon) {
        if (edge.length < 4) continue;
        const inset = Math.min(0.9, edge.length * 0.08);
        for (let floor = 1; floor < floors; floor += 1) {
          const y = GROUND + groundH + (floor - 0.5) * upperH;
          const span = edge.length - inset * 2;
          batches.windowRibbon.addAt(
            edge.mx + edge.nx * 0.05,
            y,
            edge.mz + edge.nz * 0.05,
            span,
            Math.max(1.15, upperH * 0.42),
            0.08,
            edge.angle,
            pickWindowColor(glassColor, random),
          );
        }
        if (street && style.shop) addShopfront(edge, batches, trimFallback(building, frameColor), random);
        continue;
      }

      const margin = Math.min(style.margin, edge.length * 0.2);
      const usable = edge.length - margin * 2;
      if (usable < 1.2) continue;
      const count = Math.max(1, Math.floor(usable / style.bay));
      const step = usable / count;

      for (let bay = 0; bay < count; bay += 1) {
        const t = margin + step * (bay + 0.5);
        const cx = edge.a[0] + edge.dx * t;
        const cz = edge.a[1] + edge.dz * t;
        const width = Math.min(style.width, step * 0.64);

        if (style.arch) {
          for (let floor = 1; floor < floors; floor += 1) {
            const y = GROUND + groundH + (floor - 0.5) * upperH;
            addArchWindow(
              batches, cx, cz, y, width, windowHeight, edge, frameColor,
              pickWindowColor(glassColor, random),
            );
            maybeBalcony(batches, building, style, edge, cx, cz, y, width, floor, floors, random);
          }
        } else {
          for (let floor = 1; floor < floors; floor += 1) {
            const y = GROUND + groundH + (floor - 0.5) * upperH;
            addRectWindow(
              batches, cx, cz, y, width, windowHeight, edge, frameColor,
              pickWindowColor(glassColor, random),
            );
            maybeBalcony(batches, building, style, edge, cx, cz, y, width, floor, floors, random);
          }
        }
      }

      if (street && style.shop) {
        addShopfront(edge, batches, trimFallback(building, frameColor), random);
      } else if (style.arcade && street) {
        addArcade(edge, batches, frameColor, glassColor, random);
      } else if (street && count > 0) {
        const t = margin + step * 0.5;
        const cx = edge.a[0] + edge.dx * t;
        const cz = edge.a[1] + edge.dz * t;
        batches.entrance.addAt(
          cx + edge.nx * 0.12, GROUND + 1.3, cz + edge.nz * 0.12,
          Math.min(1.7, step * 0.5), 2.6, 0.14, edge.angle, "#4a3a2c",
        );
      }
    }
  }
}

function trimFallback(building, frameColor) {
  return frameColor || building.trim || "#efe7d6";
}

export function addRectWindow(batches, cx, cz, y, width, height, edge, frameColor, glassColor) {
  batches.frameRect.addAt(
    cx + edge.nx * 0.02, y, cz + edge.nz * 0.02,
    width + 0.2, height + 0.24, 0.07, edge.angle, frameColor,
  );
  batches.windowRect.addAt(
    cx + edge.nx * 0.06, y, cz + edge.nz * 0.06,
    width, height, 0.08, edge.angle, glassColor,
  );
  batches.sill.addAt(
    cx + edge.nx * 0.1, y - height / 2 - 0.08, cz + edge.nz * 0.1,
    width + 0.36, 0.1, 0.28, edge.angle, frameColor,
  );
}

export function addArchWindow(batches, cx, cz, y, width, height, edge, frameColor, glassColor) {
  const baseY = y - height / 2;
  batches.frameArch.addAt(
    cx + edge.nx * 0.03, baseY - 0.08, cz + edge.nz * 0.03,
    width + 0.24, height + 0.3, 1, edge.angle, frameColor,
  );
  batches.windowArch.addAt(
    cx + edge.nx * 0.06, baseY, cz + edge.nz * 0.06,
    width, height, 1, edge.angle, glassColor,
  );
  batches.sill.addAt(
    cx + edge.nx * 0.1, baseY - 0.14, cz + edge.nz * 0.1,
    width + 0.4, 0.12, 0.3, edge.angle, frameColor,
  );
}

function maybeBalcony(batches, building, style, edge, cx, cz, y, width, floor, floors, random) {
  if (!style.balcony || floor < 1 || floor >= floors - 1) return;
  if (random() > style.balcony) return;
  const balconyWidth = width + 0.7;
  const baseY = y - Math.min(style.height, 2.4) / 2 - 0.02;
  batches.balcony.addAt(
    cx + edge.nx * 0.48, baseY, cz + edge.nz * 0.48,
    balconyWidth, 0.12, 0.9, edge.angle, building.trim,
  );
  batches.railing.addAt(
    cx + edge.nx * 0.9, baseY + 0.48, cz + edge.nz * 0.9,
    balconyWidth, 0.92, 0.06, edge.angle, IRON,
  );
}

function addShopfront(edge, batches, frameColor, random) {
  const count = Math.max(1, Math.floor(edge.length / 3.4));
  const step = edge.length / count;
  for (let i = 0; i < count; i += 1) {
    const t = step * (i + 0.5);
    const cx = edge.a[0] + edge.dx * t;
    const cz = edge.a[1] + edge.dz * t;
    const width = Math.min(3.0, step * 0.86);
    batches.shopFront.addAt(
      cx + edge.nx * 0.08, GROUND + 1.45, cz + edge.nz * 0.08,
      width, 2.35, 0.1, edge.angle,
      random() > 0.78 ? "#6a5943" : "#2c3a3a",
    );
    batches.sill.addAt(
      cx + edge.nx * 0.1, GROUND + 2.72, cz + edge.nz * 0.1,
      width + 0.2, 0.14, 0.24, edge.angle, frameColor,
    );
    if (random() > 0.52) {
      batches.awning.addAt(
        cx + edge.nx * 0.62, GROUND + 3.35, cz + edge.nz * 0.62,
        width + 0.35, 0.1, 1.15, edge.angle,
        AWNING_COLORS[Math.floor(random() * AWNING_COLORS.length)],
        0.2,
      );
      batches.awning.addAt(
        cx + edge.nx * 0.62, GROUND + 3.28, cz + edge.nz * 0.62,
        width + 0.35, 0.28, 0.06, edge.angle,
        "#e7dfcd",
      );
    }
  }
}

function addArcade(edge, batches, frameColor, glassColor, random) {
  const count = Math.max(1, Math.floor(edge.length / 3.8));
  const step = edge.length / count;
  for (let i = 0; i < count; i += 1) {
    const t = step * (i + 0.5);
    const cx = edge.a[0] + edge.dx * t;
    const cz = edge.a[1] + edge.dz * t;
    const width = Math.min(2.2, step * 0.62);
    batches.frameArch.addAt(
      cx + edge.nx * 0.03, GROUND + 0.2, cz + edge.nz * 0.03,
      width + 0.3, 4.0, 1, edge.angle, frameColor,
    );
    batches.windowArch.addAt(
      cx + edge.nx * 0.06, GROUND + 0.3, cz + edge.nz * 0.06,
      width, 3.75, 1, edge.angle,
      random() > 0.72 ? "#5d4a35" : glassColor,
    );
  }
}

export function addRoofProps(building, { batches, materials }) {
  if (building.roof.type !== "flat" || building.height > 120) return;
  const ring = building.polygons[0].outer;
  const area = Math.abs(G.ringCentroid(ring).area || 0);
  const random = G.seededRandom(G.hashString(`${building.id}-roof`));
  const roofY = building.height + 0.06;
  const margin = 1.6;

  const sample = (tries = 24) => {
    const bounds = G.polygonBounds([ring]);
    for (let i = 0; i < tries; i += 1) {
      const x = bounds.minX + margin + random() * (bounds.sizeX - margin * 2);
      const z = bounds.minZ + margin + random() * (bounds.sizeZ - margin * 2);
      if (
        G.pointInRings(x, z, [ring]) &&
        G.distanceToRing(x, z, ring) > margin
      ) {
        return { x, z };
      }
    }
    return null;
  };

  if (area < 45 || building.height < 4.5) return;

  const tinacoCount = Math.min(3, Math.max(1, Math.round(area / 480)));
  for (let i = 0; i < tinacoCount; i += 1) {
    const point = sample();
    if (!point) break;
    const diameter = 1.0 + random() * 0.7;
    const height = 1.25 + random() * 0.65;
    const color = ROOF_PROP_COLORS[Math.floor(random() * ROOF_PROP_COLORS.length)];
    batches.tinaco.addAt(point.x, roofY + height / 2, point.z, diameter, height, diameter, 0, color);
    batches.tinacoLid.addAt(point.x, roofY + height + 0.1, point.z, diameter * 1.02, 1, diameter * 1.02, 0, color);
  }

  if (area > 260 && random() > 0.25) {
    const point = sample();
    if (point) {
      batches.bulkhead.addAt(
        point.x, roofY + 1.25, point.z,
        2.6 + random() * 1.2, 2.5, 2.2 + random() * 0.8, 0, building.wall,
      );
    }
  }

  if (area > 420 && random() > 0.45) {
    const point = sample();
    if (point) {
      batches.ac.addAt(point.x, roofY + 0.32, point.z, 0.95, 0.62, 0.72, random() * Math.PI, "#b7b8b2");
    }
  }

  if (building.height > 16 && random() > 0.45) {
    const point = sample();
    if (point) {
      const height = 3.4 + random() * 3.6;
      batches.antenna.addAt(point.x, roofY + height / 2, point.z, 0.07, height, 0.07, 0, "#8b918d");
      batches.antennaBar.addAt(point.x, roofY + height * 0.72, point.z, 1.0, 0.05, 0.05, random() * Math.PI, "#8b918d");
      batches.antennaBar.addAt(point.x, roofY + height * 0.9, point.z, 0.7, 0.04, 0.04, random() * Math.PI, "#8b918d");
    }
  }
}

export { nearestRoadDistance, ROOF_PROP_COLORS, AWNING_COLORS, IRON };
