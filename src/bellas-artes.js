import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { GROUND } from "./detail.js";
import { orientedBox } from "./geo.js";

export const BELLAS_ARTES_ATTRIBUTION = {
  title: "Palace of Fine Arts photogrammetry (aerial)",
  author: "Miguel Bandera",
  authorUrl: "https://sketchfab.com/miguelbandera",
  source: "https://sketchfab.com/3d-models/palace-of-fine-arts-photogrammetry-aerial-5eb98df6ad204542af3054071e3c4883",
  license: "CC-BY-NC-SA-4.0",
  licenseUrl: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
  modifications:
    "cropped to the palace footprint, scaled, rotated, converted to a lit material and placed on a stone base",
};

const MODEL_URL = `${import.meta.env.BASE_URL}bellasartes.glb`;

const CROP = {
  buildingThreshold: 0.2, // fraction of height used to isolate the building
  lowPercentile: 0.01,
  highPercentile: 0.99,
  margin: 0.028, // fraction of the plan size
  margins: {
    xMin: 1.0,
    xMax: 0.8,
    zMin: 0.6,
    zMax: 3.8,
  },
  maxGroundFraction: 0.14,
  minGroundFraction: 0.07,
  wallMinFraction: 0.55,
  groundCutOffset: 0.12, // cut above the detected ground level to drop the scan apron
  baseHeight: 0.9,
  baseLift: 0.18,
};

const MATERIAL = {
  color: "#ffffff",
  roughness: 0.9,
  metalness: 0,
  envMapIntensity: 0.35,
  emissive: "#3f392f",
  emissiveIntensity: 0.4,
};

function disposeObject(object) {
  object.traverse((child) => {
    if (!child.isMesh) return;
    child.geometry?.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) {
      material?.map?.dispose();
      material?.dispose();
    }
  });
}

export async function loadBellasArtes(url = MODEL_URL, timeoutMs = 15000) {
  const loader = new GLTFLoader();
  let cancelled = false;
  let timer = 0;

  const loadPromise = loader
    .loadAsync(url)
    .then((gltf) => {
      if (cancelled) {
        disposeObject(gltf.scene);
        return null;
      }
      return gltf;
    })
    .catch((error) => {
      console.warn("[Bellas Artes] No se pudo cargar el GLB; se usará el fallback.", error);
      return null;
    })
    .finally(() => window.clearTimeout(timer));

  const timeoutPromise = new Promise((resolve) => {
    timer = window.setTimeout(() => {
      cancelled = true;
      console.warn(`[Bellas Artes] Tiempo de carga agotado (${timeoutMs} ms); se usará el fallback.`);
      resolve(null);
    }, timeoutMs);
  });

  return Promise.race([loadPromise, timeoutPromise]);
}

function unionBounds(geometries) {
  const bounds = new THREE.Box3();
  for (const geometry of geometries) {
    geometry.computeBoundingBox();
    if (geometry.boundingBox) bounds.union(geometry.boundingBox);
  }
  return bounds;
}

function bakeGeometries(gltf) {
  gltf.scene.updateMatrixWorld(true);
  const items = [];
  gltf.scene.traverse((object) => {
    if (!object.isMesh) return;
    const source = object.geometry.index
      ? object.geometry.toNonIndexed()
      : object.geometry.clone();
    source.applyMatrix4(object.matrixWorld);
    const material = Array.isArray(object.material) ? object.material[0] : object.material;
    items.push({ geometry: source, material, name: object.name });
  });
  return items;
}

function percentile(sorted, value) {
  if (!sorted.length) return 0;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * value)));
  return sorted[index];
}

function computeGroundLevel(items, bounds) {
  const minY = bounds.min.y;
  const height = bounds.max.y - minY;
  let weightedY = 0;
  let weight = 0;


  for (const item of items) {
    const position = item.geometry.getAttribute("position");
    for (let i = 0; i < position.count; i += 3) {
      const ax = position.getX(i);
      const ay = position.getY(i);
      const az = position.getZ(i);
      const bx = position.getX(i + 1);
      const by = position.getY(i + 1);
      const bz = position.getZ(i + 1);
      const cx = position.getX(i + 2);
      const cy = position.getY(i + 2);
      const cz = position.getZ(i + 2);
      const abx = bx - ax;
      const aby = by - ay;
      const abz = bz - az;
      const acx = cx - ax;
      const acy = cy - ay;
      const acz = cz - az;
      const nx = aby * acz - abz * acy;
      const ny = abz * acx - abx * acz;
      const nz = abx * acy - aby * acx;
      const length = Math.hypot(nx, ny, nz);
      if (length < 1e-6) continue;
      const centroidY = (ay + by + cy) / 3;
      if (ny / length > 0.5 && centroidY < minY + height * 0.2) {
        const area = length * 0.5;
        weightedY += centroidY * area;
        weight += area;
      }
    }
  }

  const estimated = weight < 1e-6 ? minY + height * CROP.minGroundFraction : weightedY / weight;
  return Math.min(
    minY + height * CROP.maxGroundFraction,
    Math.max(minY + height * CROP.minGroundFraction, estimated),
  );
}

function computeCrop(items, bounds, groundY) {
  const minY = bounds.min.y;
  const height = bounds.max.y - minY;
  const points = [];
  const xs = [];
  const zs = [];

  for (const item of items) {
    const position = item.geometry.getAttribute("position");
    for (let i = 0; i < position.count; i += 3) {
      const ax = position.getX(i);
      const ay = position.getY(i);
      const az = position.getZ(i);
      const bx = position.getX(i + 1);
      const by = position.getY(i + 1);
      const bz = position.getZ(i + 1);
      const cx = position.getX(i + 2);
      const cy = position.getY(i + 2);
      const cz = position.getZ(i + 2);
      const abx = bx - ax;
      const aby = by - ay;
      const abz = bz - az;
      const acx = cx - ax;
      const acy = cy - ay;
      const acz = cz - az;
      const nx = aby * acz - abz * acy;
      const ny = abz * acx - abx * acz;
      const nz = abx * acy - aby * acx;
      const length = Math.hypot(nx, ny, nz);
      if (length < 1e-6) continue;

      const centroidX = (ax + bx + cx) / 3;
      const centroidY = (ay + by + cy) / 3;
      const centroidZ = (az + bz + cz) / 3;
      const vertical = Math.abs(ny) / length < 0.45;
      if (!vertical || centroidY <= minY + height * CROP.wallMinFraction || centroidY >= minY + height * 0.94) {
        continue;
      }
      points.push({ x: centroidX, z: centroidZ });
      xs.push(centroidX);
      zs.push(centroidZ);
    }
  }

  // Cluster vertical-wall samples on a coarse grid. The palace perimeter is a
  // large connected loop; trees and street furniture are small isolated clusters.
  const cell = 3.0;
  const grid = new Map();
  for (const point of points) {
    const gx = Math.floor(point.x / cell);
    const gz = Math.floor(point.z / cell);
    const key = `${gx},${gz}`;
    const entry = grid.get(key) || { gx, gz, count: 0 };
    entry.count += 1;
    grid.set(key, entry);
  }

  const visited = new Set();
  let main = null;
  for (const startKey of grid.keys()) {
    if (visited.has(startKey)) continue;
    const stack = [startKey];
    const component = {
      count: 0,
      minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity,
    };
    while (stack.length) {
      const key = stack.pop();
      if (visited.has(key)) continue;
      visited.add(key);
      const entry = grid.get(key);
      if (!entry) continue;
      component.count += entry.count;
      component.minX = Math.min(component.minX, entry.gx * cell);
      component.maxX = Math.max(component.maxX, (entry.gx + 1) * cell);
      component.minZ = Math.min(component.minZ, entry.gz * cell);
      component.maxZ = Math.max(component.maxZ, (entry.gz + 1) * cell);
      for (let dx = -1; dx <= 1; dx += 1) {
        for (let dz = -1; dz <= 1; dz += 1) {
          const neighbor = `${entry.gx + dx},${entry.gz + dz}`;
          if (grid.has(neighbor) && !visited.has(neighbor)) stack.push(neighbor);
        }
      }
    }
    if (!main || component.count > main.count) main = component;
  }

  let minX;
  let maxX;
  let minZ;
  let maxZ;

  if (main && main.maxX - main.minX > 20 && main.maxZ - main.minZ > 20) {
    minX = main.minX;
    maxX = main.maxX;
    minZ = main.minZ;
    maxZ = main.maxZ;
  } else {
    xs.sort((a, b) => a - b);
    zs.sort((a, b) => a - b);
    minX = percentile(xs, CROP.lowPercentile);
    maxX = percentile(xs, CROP.highPercentile);
    minZ = percentile(zs, CROP.lowPercentile);
    maxZ = percentile(zs, CROP.highPercentile);
  }

  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const margin = Math.max(3.2, Math.max(spanX, spanZ) * CROP.margin);

  minX = Math.max(bounds.min.x, minX - Math.max(CROP.margins.xMin, margin * 0.7));
  maxX = Math.min(bounds.max.x, maxX + Math.max(CROP.margins.xMax, margin * 0.6));
  minZ = Math.max(bounds.min.z, minZ - Math.max(CROP.margins.zMin, margin * 0.6));
  maxZ = Math.min(bounds.max.z, maxZ + Math.max(CROP.margins.zMax, margin * 1.2));

  return {
    minX,
    maxX,
    minZ,
    maxZ,
    groundY,
    margin,
    cluster: main ? main.count : 0,
  };
}

function planeDistance(vertex, plane) {
  const value = plane.axis === 0 ? vertex.x : plane.axis === 1 ? vertex.y : vertex.z;
  return plane.keepGreater ? value - plane.value : plane.value - value;
}

function lerpVertex(a, b, t) {
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const z = a.z + (b.z - a.z) * t;
  const nx = a.nx + (b.nx - a.nx) * t;
  const ny = a.ny + (b.ny - a.ny) * t;
  const nz = a.nz + (b.nz - a.nz) * t;
  const length = Math.hypot(nx, ny, nz) || 1;
  return {
    x,
    y,
    z,
    nx: nx / length,
    ny: ny / length,
    nz: nz / length,
    u: a.u + (b.u - a.u) * t,
    v: a.v + (b.v - a.v) * t,
  };
}

function clipPolygon(polygon, plane) {
  const result = [];
  for (let i = 0; i < polygon.length; i += 1) {
    const current = polygon[i];
    const next = polygon[(i + 1) % polygon.length];
    const currentDistance = planeDistance(current, plane);
    const nextDistance = planeDistance(next, plane);
    const currentInside = currentDistance >= 0;
    const nextInside = nextDistance >= 0;

    if (currentInside) result.push(current);
    if (currentInside !== nextInside) {
      const denominator = currentDistance - nextDistance;
      if (Math.abs(denominator) > 1e-9) {
        result.push(lerpVertex(current, next, currentDistance / denominator));
      }
    }
  }
  return result;
}

function clipGeometry(geometry, planes) {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = geometry.getAttribute("uv");
  const positions = [];
  const normals = [];
  const uvs = [];

  for (let i = 0; i < position.count; i += 3) {
    let polygon = [
      {
        x: position.getX(i),
        y: position.getY(i),
        z: position.getZ(i),
        nx: normal ? normal.getX(i) : 0,
        ny: normal ? normal.getY(i) : 1,
        nz: normal ? normal.getZ(i) : 0,
        u: uv ? uv.getX(i) : 0,
        v: uv ? uv.getY(i) : 0,
      },
      {
        x: position.getX(i + 1),
        y: position.getY(i + 1),
        z: position.getZ(i + 1),
        nx: normal ? normal.getX(i + 1) : 0,
        ny: normal ? normal.getY(i + 1) : 1,
        nz: normal ? normal.getZ(i + 1) : 0,
        u: uv ? uv.getX(i + 1) : 0,
        v: uv ? uv.getY(i + 1) : 0,
      },
      {
        x: position.getX(i + 2),
        y: position.getY(i + 2),
        z: position.getZ(i + 2),
        nx: normal ? normal.getX(i + 2) : 0,
        ny: normal ? normal.getY(i + 2) : 1,
        nz: normal ? normal.getZ(i + 2) : 0,
        u: uv ? uv.getX(i + 2) : 0,
        v: uv ? uv.getY(i + 2) : 0,
      },
    ];

    for (const plane of planes) {
      polygon = clipPolygon(polygon, plane);
      if (polygon.length < 3) break;
    }
    if (polygon.length < 3) continue;

    for (let k = 1; k < polygon.length - 1; k += 1) {
      for (const vertex of [polygon[0], polygon[k], polygon[k + 1]]) {
        positions.push(vertex.x, vertex.y, vertex.z);
        normals.push(vertex.nx, vertex.ny, vertex.nz);
        uvs.push(vertex.u, vertex.v);
      }
    }
  }

  const clipped = new THREE.BufferGeometry();
  clipped.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  clipped.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  clipped.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  clipped.computeBoundingBox();
  clipped.computeBoundingSphere();
  return clipped;
}

function toLitMaterial(source) {
  const map = source?.map || null;
  if (map) {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;
  }
  return new THREE.MeshStandardMaterial({
    map,
    color: MATERIAL.color,
    roughness: MATERIAL.roughness,
    metalness: MATERIAL.metalness,
    envMapIntensity: MATERIAL.envMapIntensity,
    emissive: MATERIAL.emissive,
    emissiveIntensity: MATERIAL.emissiveIntensity,
    side: THREE.DoubleSide,
  });
}

function buildModel(items) {
  const geometry = unionBounds(items.map((item) => item.geometry));
  const initialSize = geometry.getSize(new THREE.Vector3());
  const scaleToAnalysis = 100 / Math.max(initialSize.x, initialSize.z, 1e-6);

  for (const item of items) {
    item.geometry.scale(scaleToAnalysis, scaleToAnalysis, scaleToAnalysis);
  }

  const bounds = unionBounds(items.map((item) => item.geometry));
  const groundY = computeGroundLevel(items, bounds);
  const crop = computeCrop(items, bounds, groundY);

  const planes = [
    { axis: 0, value: crop.minX, keepGreater: true },
    { axis: 0, value: crop.maxX, keepGreater: false },
    { axis: 2, value: crop.minZ, keepGreater: true },
    { axis: 2, value: crop.maxZ, keepGreater: false },
    { axis: 1, value: crop.groundY + CROP.groundCutOffset, keepGreater: true },
  ];

  const meshes = [];
  const clippedBounds = new THREE.Box3();

  for (const item of items) {
    const clipped = clipGeometry(item.geometry, planes);
    if (clipped.getAttribute("position").count === 0) {
      clipped.dispose();
      item.geometry.dispose();
      continue;
    }
    const material = toLitMaterial(item.material);
    const mesh = new THREE.Mesh(clipped, material);
    mesh.name = item.name || "BellasArtes";
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    meshes.push(mesh);
    clippedBounds.union(clipped.boundingBox);
    item.geometry.dispose();
  }

  if (!meshes.length) throw new Error("El recorte del Palacio quedó vacío");

  const size = clippedBounds.getSize(new THREE.Vector3());
  const center = clippedBounds.getCenter(new THREE.Vector3());

  const model = new THREE.Group();
  model.name = "Palacio de Bellas Artes (fotogrametría)";
  model.userData.attribution = BELLAS_ARTES_ATTRIBUTION;
  model.position.set(-center.x, -clippedBounds.min.y, -center.z);
  for (const mesh of meshes) model.add(mesh);

  return { model, crop, bounds: clippedBounds, size };
}

export function addBellasArtes(scene, gltf, building, materials) {
  try {
    const items = bakeGeometries(gltf);
    const prepared = buildModel(items);
    const target = orientedBox(building.polygons[0].outer);

    const width = prepared.size.x;
    const length = prepared.size.z;
    const scale = Math.min(target.width / width, target.length / length);

    let longX = target.ux;
    let longZ = target.uz;
    if (longZ < 0) {
      longX = -longX;
      longZ = -longZ;
    }
    const rotation = Math.atan2(longX, longZ);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.7, CROP.baseHeight, length + 0.7),
      materials?.stoneRim || new THREE.MeshStandardMaterial({
        color: "#cec4ae",
        roughness: 0.9,
        metalness: 0,
      }),
    );
    base.name = "Base del Palacio";
    base.position.y = -CROP.baseHeight / 2 - 0.03;
    base.castShadow = true;
    base.receiveShadow = true;

    const group = new THREE.Group();
    group.name = "BellasArtesPhotogrammetry";
    group.add(base);
    group.add(prepared.model);
    group.scale.setScalar(scale);
    group.rotation.y = rotation;
    group.position.set(target.x, GROUND + CROP.baseLift, target.z);

    scene.add(group);
    group.updateMatrixWorld(true);
    const worldBounds = new THREE.Box3().setFromObject(group);
    const worldCenter = worldBounds.getCenter(new THREE.Vector3());

    const label = {
      x: worldCenter.x,
      y: worldBounds.max.y + 20,
      z: worldCenter.z,
    };

    return {
      group,
      model: prepared.model,
      label,
      bounds: worldBounds,
      details: {
        crop: prepared.crop,
        cropSize: prepared.size.toArray(),
        scale,
        rotation,
        worldSize: worldBounds.getSize(new THREE.Vector3()).toArray(),
      },
    };
  } catch (error) {
    console.warn("[Bellas Artes] No se pudo preparar el GLB; se usará el fallback.", error);
    return null;
  }
}
