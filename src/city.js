import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import city from "./city-data.json";
import * as G from "./geo.js";
import { createMaterials } from "./materials.js";
import {
  Batch, FACADE, GROUND, addDome, addFacade, addFlatSurface, addLedges,
  addMansardRoof, addPitchedRoof, addRoofProps, addWall, buildBatchSet,
  wallMaterial,
} from "./detail.js";
import {
  buildBellasArtes, buildChurch, buildPostal, buildTorreLatino,
} from "./landmarks.js";
import { addBellasArtes } from "./bellas-artes.js";

const DATA = city;
const BASE_HALF = DATA.meta.radius;
const BASE_SIZE = BASE_HALF * 2;

const CLOTHING = [
  "#93483f", "#3f5b78", "#c9c1ad", "#5c6b54", "#a6823f", "#7a4b63",
  "#4a4a48", "#d8d2c3", "#496f6a", "#b06a4c",
];
const SKIN = ["#c99b74", "#a97952", "#8a5f3f", "#d8b08a", "#6f4c33"];

const JACARANDA = ["#7d6f9c", "#8a7caa", "#6f6392", "#8477a4"];

function makeGroundTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  context.fillStyle = "#b7a992";
  context.fillRect(0, 0, size, size);
  const random = G.seededRandom(21);
  for (let i = 0; i < 2600; i += 1) {
    const alpha = 0.025 + random() * 0.035;
    context.fillStyle = random() > 0.55
      ? `rgba(86,72,53,${alpha})`
      : `rgba(255,250,238,${alpha})`;
    context.fillRect(
      random() * size,
      random() * size,
      random() * 1.4 + 0.3,
      random() * 1.4 + 0.3,
    );
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(7, 7);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeShadowTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(
    size / 2, size / 2, 0, size / 2, size / 2, size / 2,
  );
  gradient.addColorStop(0, "rgba(36,39,31,0.34)");
  gradient.addColorStop(0.45, "rgba(36,39,31,0.2)");
  gradient.addColorStop(1, "rgba(36,39,31,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makePlaque() {
  const plaqueCanvas = document.createElement("canvas");
  plaqueCanvas.width = 1024;
  plaqueCanvas.height = 256;
  const context = plaqueCanvas.getContext("2d");
  context.fillStyle = "#e2d8c4";
  context.fillRect(0, 0, 1024, 256);
  context.strokeStyle = "#9e7a49";
  context.lineWidth = 3;
  context.strokeRect(18, 18, 988, 220);
  context.fillStyle = "#26332d";
  context.font = "600 56px Georgia, serif";
  context.fillText("BELLAS ARTES", 58, 112);
  context.fillStyle = "#746b5c";
  context.font = "22px 'Courier New', monospace";
  context.letterSpacing = "5px";
  context.fillText("CIUDAD DE MÉXICO · 200 M", 60, 160);
  context.fillStyle = "#9a4c38";
  context.fillRect(60, 184, 904, 3);
  context.font = "16px 'Courier New', monospace";
  context.fillStyle = "#6e6658";
  context.fillText("POCKET CITY MODEL", 60, 216);
  context.textAlign = "right";
  context.fillText(
    `${DATA.meta.latitude.toFixed(4)} N / ${Math.abs(DATA.meta.longitude).toFixed(4)} W`,
    962,
    216,
  );
  const texture = new THREE.CanvasTexture(plaqueCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(58, 14.5),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
}

function buildBase(scene, materials) {
  const base = new THREE.Group();
  const plate = new THREE.Mesh(
    new RoundedBoxGeometry(BASE_SIZE + 1.2, 2.5, BASE_SIZE + 1.2, 2, 0.55),
    new THREE.MeshStandardMaterial({ color: "#a4947c", roughness: 0.97 }),
  );
  plate.position.y = -1.25;
  plate.receiveShadow = true;
  plate.castShadow = true;
  base.add(plate);

  const brassBand = new THREE.Mesh(
    new RoundedBoxGeometry(BASE_SIZE + 0.5, 0.45, BASE_SIZE + 0.5, 2, 0.2),
    new THREE.MeshStandardMaterial({
      color: "#a88655", roughness: 0.35, metalness: 0.62,
    }),
  );
  brassBand.position.y = -2.72;
  brassBand.receiveShadow = true;
  brassBand.castShadow = true;
  base.add(brassBand);

  const soil = new THREE.Mesh(
    new RoundedBoxGeometry(BASE_SIZE - 4, 7.8, BASE_SIZE - 4, 2, 1.2),
    new THREE.MeshStandardMaterial({ color: "#6a4f3d", roughness: 1 }),
  );
  soil.position.y = -6.85;
  soil.receiveShadow = true;
  soil.castShadow = true;
  base.add(soil);

  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(BASE_SIZE - 22, 5.2, BASE_SIZE - 22, 2, 1.4),
    new THREE.MeshStandardMaterial({ color: "#26332d", roughness: 0.82 }),
  );
  plinth.position.y = -13.3;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  base.add(plinth);

  const plaque = makePlaque();
  plaque.position.set(0, -13.2, (BASE_SIZE - 22) / 2 + 0.12);
  base.add(plaque);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(BASE_SIZE, BASE_SIZE),
    new THREE.MeshStandardMaterial({
      map: makeGroundTexture(),
      color: "#b7a992",
      roughness: 0.98,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.012;
  ground.receiveShadow = true;
  base.add(ground);

  const grid = new THREE.GridHelper(BASE_SIZE - 8, 20, "#695c4b", "#796a58");
  grid.position.y = 0.02;
  grid.material.transparent = true;
  grid.material.opacity = 0.14;
  grid.material.depthWrite = false;
  grid.userData.noExport = true;
  base.add(grid);

  const rimMaterial = new THREE.MeshStandardMaterial({
    color: "#ad8b58", metalness: 0.55, roughness: 0.36,
  });
  const rimOffset = BASE_HALF - 2.2;
  for (const [x, z, width, depth] of [
    [0, -rimOffset, BASE_SIZE - 4.4, 0.45],
    [0, rimOffset, BASE_SIZE - 4.4, 0.45],
    [-rimOffset, 0, 0.45, BASE_SIZE - 4.4],
    [rimOffset, 0, 0.45, BASE_SIZE - 4.4],
  ]) {
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.12, depth),
      rimMaterial,
    );
    rim.position.set(x, 0.08, z);
    base.add(rim);
  }

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(540, 64),
    new THREE.MeshBasicMaterial({
      map: makeShadowTexture(),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -17.2;
  shadow.userData.noExport = true;
  base.add(shadow);

  scene.add(base);
  return base;
}

function addSurfaces(scene, materials) {
  const styles = [
    ["green", 0.03, materials.grass],
    ["garden", 0.036, materials.garden],
    ["commercial", 0.04, materials.plaza],
    ["retail", 0.041, materials.plaza],
    ["parking", 0.042, materials.path],
    ["plaza", 0.048, materials.plaza],
  ];
  for (const [kind, y, material] of styles) {
    for (const surface of DATA.surfaces[kind] || []) {
      addFlatSurface(scene, [surface.outer, ...surface.holes], y, material);
    }
  }

  for (const water of DATA.surfaces.water || []) {
    const ring = water.outer;
    const area = Math.abs(G.ringCentroid(ring).area || 0);
    const rimWidth = area > 70 ? 1.4 : 0.6;
    addLedges(scene, ring, [
      { y: 0.34, width: rimWidth, color: "#d5cbb6", thickness: 0.32 },
    ], materials.stoneRim);
    addFlatSurface(scene, [ring], 0.2, materials.water);
    const centre = G.ringCentroid(ring);
    if (area > 40) {
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 2.0, 0.9, 12),
        materials.stoneRim,
      );
      pedestal.position.set(centre.x, 0.55, centre.z);
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      scene.add(pedestal);
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 1.2, 0.5, 14),
        materials.stoneRim,
      );
      bowl.position.set(centre.x, 1.2, centre.z);
      bowl.castShadow = true;
      scene.add(bowl);
      const finial = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 10, 8),
        materials.bronze,
      );
      finial.position.set(centre.x, 1.75, centre.z);
      scene.add(finial);
    }
  }
}

function addRoads(scene, materials, batches, segments) {
  const asphalt = materials.asphalt;
  const sidewalk = materials.sidewalk;
  const path = materials.path;
  const pedestrian = materials.pedestrian;
  const curbMaterial = new THREE.MeshStandardMaterial({
    color: "#8f8778", roughness: 0.95, side: THREE.DoubleSide,
  });
  const pathClasses = new Set(["footway", "path", "steps"]);

  let index = 0;
  for (const road of DATA.roads) {
    index += 1;
    const lift = index * 0.00015;
    if (pathClasses.has(road.class)) {
      const mesh = new THREE.Mesh(
        G.ribbonGeometry(road.points, Math.max(road.width, 2.2)),
        path,
      );
      mesh.position.y = 0.09 + lift;
      mesh.receiveShadow = true;
      scene.add(mesh);
      continue;
    }
    if (road.class === "pedestrian") {
      const mesh = new THREE.Mesh(
        G.ribbonGeometry(road.points, road.width),
        pedestrian,
      );
      mesh.position.y = 0.112 + lift;
      mesh.receiveShadow = true;
      scene.add(mesh);
      continue;
    }

    if (road.sidewalk) {
      const walk = new THREE.Mesh(
        G.ribbonGeometry(road.points, road.width + 4.6),
        sidewalk,
      );
      walk.position.y = 0.104 + lift;
      walk.receiveShadow = true;
      scene.add(walk);
      const curb = new THREE.Mesh(
        G.ribbonGeometry(road.points, road.width + 0.55),
        curbMaterial,
      );
      curb.position.y = 0.118 + lift;
      curb.receiveShadow = true;
      scene.add(curb);
    }

    const mesh = new THREE.Mesh(
      G.ribbonGeometry(road.points, road.width),
      asphalt,
    );
    mesh.position.y = 0.13 + lift;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (!road.marking) continue;
    const totalLength = road.points.reduce((total, point, i) => {
      if (i === 0) return total;
      const previous = road.points[i - 1];
      return total + Math.hypot(point[0] - previous[0], point[1] - previous[1]);
    }, 0);
    let traveled = 6;
    while (traveled < totalLength - 6) {
      const point = pointAtDistance(road.points, traveled);
      const ahead = pointAtDistance(road.points, Math.min(totalLength, traveled + 3));
      const angle = Math.atan2(ahead.x - point.x, ahead.z - point.z);
      batches.stopLine.addAt(
        point.x, 0.145 + lift, point.z,
        0.2, 0.02, 2.9, angle, "#e5d6b3",
      );
      traveled += 7.4;
    }
  }

  // Zebra crossings derived from OSM crossing nodes.
  for (const crossing of DATA.props.crossings || []) {
    const angle = crossing.angle;
    const normalAngle = -angle - Math.PI / 2;
    const direction = { x: Math.cos(angle), z: Math.sin(angle) };
    const stripes = 6;
    for (let i = 0; i < stripes; i += 1) {
      const offset = (i - (stripes - 1) / 2) * 0.95;
      batches.crosswalk.addAt(
        crossing.x + direction.x * offset,
        0.152,
        crossing.z + direction.z * offset,
        crossing.width * 0.82,
        0.02,
        0.5,
        normalAngle,
        "#e9e2d1",
      );
    }
  }


}

function pointAtDistance(points, distance) {
  let remaining = distance;
  for (let i = 1; i < points.length; i += 1) {
    const previous = points[i - 1];
    const current = points[i];
    const segment = Math.hypot(current[0] - previous[0], current[1] - previous[1]);
    if (remaining <= segment) {
      const t = remaining / segment;
      return {
        x: previous[0] + (current[0] - previous[0]) * t,
        z: previous[1] + (current[1] - previous[1]) * t,
      };
    }
    remaining -= segment;
  }
  const last = points[points.length - 1];
  return { x: last[0], z: last[1] };
}

function compileSegments() {
  const segments = [];
  for (const road of DATA.roads) {
    if (["footway", "path", "steps"].includes(road.class)) continue;
    const points = road.points;
    for (let i = 1; i < points.length; i += 1) {
      segments.push({
        ax: points[i - 1][0], az: points[i - 1][1],
        bx: points[i][0], bz: points[i][1],
      });
    }
  }
  return segments;
}

function nearestRoad(x, z, segments) {
  let best = Infinity;
  let bestSegment = null;
  for (const segment of segments) {
    const distance = G.distanceToSegment(x, z, segment.ax, segment.az, segment.bx, segment.bz);
    if (distance < best) {
      best = distance;
      bestSegment = segment;
    }
  }
  return { distance: best, segment: bestSegment };
}

function buildGenericBuilding(building, ctx) {
  const { scene, materials, batches, roadSegments } = ctx;
  const style = FACADE[building.style] || FACADE.stucco;
  const flat = ["flat", "dome"].includes(building.roof.type);
  const parapet = building.roof.type === "flat" ? style.parapet : 0.4;
  const wallTop = flat ? building.height + parapet : building.height;
  const material = wallMaterial(building.style, materials);
  const uScale = building.style === "glass" ? 3.6 : building.style === "talavera" ? 3.0 : 5;
  const vScale = building.style === "glass" ? 3.6 : building.style === "talavera" ? 3.0 : 4;

  for (const polygon of building.polygons) {
    addWall(
      scene,
      [polygon.outer, ...polygon.holes],
      GROUND,
      wallTop,
      building.wall,
      material,
      { uScale, vScale, shadeBase: 0.74 },
    );
  }

  for (const polygon of building.polygons) {
    const ring = polygon.outer;
    const parts = [];
    if (flat) {
      parts.push({ y: building.height - 0.45, width: 0.42, color: building.trim, thickness: 0.32 });
      parts.push({ y: wallTop, width: 0.26, color: building.trim, thickness: 0.16 });
    } else {
      parts.push({ y: building.height - 0.25, width: 0.38, color: building.trim, thickness: 0.3 });
    }
    addLedges(scene, ring, parts, materials.trim);
  }

  if (building.roof.type === "flat") {
    for (const polygon of building.polygons) {
      addFlatSurface(
        scene,
        [polygon.outer, ...polygon.holes],
        building.height + 0.04,
        materials.roofFlat,
        building.roof.color,
      );
    }
  } else if (building.roof.type === "dome") {
    addFlatSurface(scene, [building.polygons[0].outer], building.height + 0.04, materials.roofFlat, building.roof.color);
    if (building.domes.length) {
      for (const dome of building.domes) {
        addDome(scene, {
          x: dome.x, z: dome.z, baseY: building.height,
          radius: dome.radius, rise: dome.rise,
          drumHeight: 1.2, lanternHeight: 1.0, materials,
        });
      }
    }
  } else if (building.roof.type === "mansard") {
    addMansardRoof(scene, building, building.roof, materials);
  } else {
    addPitchedRoof(scene, building, { ...building.roof, tile: true }, materials);
  }

  addFacade(building, { batches, materials, roadSegments });
  addRoofProps(building, { batches, materials });
}

function addContactShadows(scene, materials, buildings) {
  const batch = new Batch(
    new THREE.PlaneGeometry(1, 1),
    materials.shadow,
    { castShadow: false, receiveShadow: false },
  );
  for (const building of buildings) {
    const bounds = G.polygonBounds([building.polygons[0].outer]);
    batch.addAt(
      bounds.centerX,
      0.025,
      bounds.centerZ,
      bounds.sizeX * 1.16,
      bounds.sizeZ * 1.16,
      1,
      0,
      "#ffffff",
      -Math.PI / 2,
    );
  }
  const contact = batch.build(scene);
  if (contact) contact.userData.noExport = true;
}

function addTrees(scene, batches) {
  for (const tree of DATA.trees) {
    const height = tree.height;
    const trunkHeight = height * 0.44;
    const trunkRadius = 0.16 + height * 0.014;
    batches.treeTrunk.addAt(
      tree.x, GROUND + trunkHeight / 2, tree.z,
      trunkRadius * 2, trunkHeight, trunkRadius * 2, 0, "#6a5541",
    );
    if (tree.species === "cypress") {
      batches.treeCypress.addAt(
        tree.x, GROUND + trunkHeight + height * 0.3, tree.z,
        tree.radius * 0.55, height * 0.72, tree.radius * 0.55,
        0, tree.tone,
      );
      continue;
    }
    const tone = tree.species === "jacaranda" ? tree.tone : tree.tone;
    const canopyRadius = tree.radius;
    const canopyHeight = height - trunkHeight;
    batches.treeCanopy.addAt(
      tree.x,
      GROUND + trunkHeight + canopyHeight * 0.4,
      tree.z,
      canopyRadius,
      canopyHeight * 0.62,
      canopyRadius,
      tree.rotation,
      tone,
    );
    batches.treeCanopy.addAt(
      tree.x + Math.cos(tree.rotation) * canopyRadius * 0.34,
      GROUND + trunkHeight + canopyHeight * 0.46,
      tree.z + Math.sin(tree.rotation) * canopyRadius * 0.34,
      canopyRadius * 0.66,
      canopyHeight * 0.44,
      canopyRadius * 0.66,
      tree.rotation + 1.4,
      tree.species === "jacaranda" ? JACARANDA[Math.floor(tree.rotation * 10) % JACARANDA.length] : tone,
    );
  }

}

function addPeople(scene, batches, roadSegments) {
  const random = G.seededRandom(8821);
  const points = [];
  const isInsideBuilding = (x, z) => {
    for (const building of DATA.buildings) {
      for (const polygon of building.polygons) {
        if (G.pointInRings(x, z, [polygon.outer, ...polygon.holes])) return true;
      }
    }
    return false;
  };
  const isInWater = (x, z) => {
    for (const water of DATA.surfaces.water || []) {
      if (G.pointInRing(x, z, water.outer)) return true;
    }
    return false;
  };

  for (const road of DATA.roads) {
    if (points.length >= 190) break;
    if (["footway", "path", "steps"].includes(road.class)) continue;
    const line = road.points;
    for (let i = 1; i < line.length; i += 1) {
      if (points.length >= 190) break;
      const a = line[i - 1];
      const b = line[i];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const count = Math.floor(length / 26);
      if (!count) continue;
      const dx = (b[0] - a[0]) / length;
      const dz = (b[1] - a[1]) / length;
      const nx = -dz;
      const nz = dx;
      for (let k = 0; k < count; k += 1) {
        if (random() > 0.5) continue;
        const t = (k + 0.3 + random() * 0.4) / count;
        const side = random() > 0.5 ? 1 : -1;
        const offset = road.width / 2 + 1.6 + random() * 0.8;
        const x = a[0] + (b[0] - a[0]) * t + nx * offset * side;
        const z = a[1] + (b[1] - a[1]) * t + nz * offset * side;
        if (isInsideBuilding(x, z) || isInWater(x, z)) continue;
        points.push({ x, z });
      }
    }
  }

  for (const kind of ["green", "garden", "plaza"]) {
    for (const surface of DATA.surfaces[kind] || []) {
      if (points.length >= 230) break;
      const bounds = G.polygonBounds([surface.outer]);
      for (let attempt = 0; attempt < 30; attempt += 1) {
        if (points.length >= 230) break;
        const x = bounds.minX + random() * bounds.sizeX;
        const z = bounds.minZ + random() * bounds.sizeZ;
        if (!G.pointInRings(x, z, [surface.outer, ...surface.holes])) continue;
        if (isInsideBuilding(x, z) || isInWater(x, z)) continue;
        points.push({ x, z });
      }
    }
  }

  for (const point of points) {
    const rotation = random() * Math.PI * 2;
    const color = CLOTHING[Math.floor(random() * CLOTHING.length)];
    batches.personBody.addAt(
      point.x, GROUND + 0.68, point.z,
      0.9, 1.22, 0.9, rotation, color,
    );
    batches.personHead.addAt(
      point.x, GROUND + 1.46, point.z,
      1, 1, 1, rotation,
      SKIN[Math.floor(random() * SKIN.length)],
    );
  }

}

function addPropShadows(scene, materials) {
  const material = materials.shadow.clone();
  material.opacity = 0.36;
  const batch = new Batch(
    new THREE.PlaneGeometry(1, 1),
    material,
    { castShadow: false, receiveShadow: false },
  );
  for (const tree of DATA.trees) {
    const size = tree.radius * 2.8;
    batch.addAt(tree.x, 0.042, tree.z, size, size, 1, 0, "#ffffff", -Math.PI / 2);
  }
  for (const car of DATA.cars) {
    batch.addAt(
      car.x, 0.158, car.z,
      4.8, 2.2, 1, -car.angle, "#ffffff", -Math.PI / 2,
    );
  }
  const mesh = batch.build(scene);
  if (mesh) {
    mesh.name = "propContactShadows";
    mesh.userData.noExport = true;
    mesh.renderOrder = 1;
  }
}

function addCars(scene, batches) {
  for (const car of DATA.cars) {
    const rotation = -car.angle;
    batches.carBody.addAt(
      car.x, GROUND + 0.38, car.z,
      4.2, 0.62, 1.8, rotation, car.tone,
    );
    batches.carCabin.addAt(
      car.x - Math.cos(rotation) * 0.25,
      GROUND + 0.75,
      car.z + Math.sin(rotation) * 0.25,
      2.2, 0.5, 1.5, rotation,
      "#2c383b",
    );
    for (const dx of [-1.3, 1.3]) {
      for (const dz of [-0.75, 0.75]) {
        const x = car.x + Math.cos(rotation) * dx - Math.sin(rotation) * dz;
        const z = car.z + Math.sin(rotation) * dx + Math.cos(rotation) * dz;
        batches.carWheel.addAt(x, GROUND + 0.26, z, 0.58, 0.58, 0.18, rotation, "#242424");
      }
    }
  }
}

function addLamps(scene, batches, segments) {
  for (const [x, z] of DATA.props.lamps || []) {
    const nearest = nearestRoad(x, z, segments);
    let angle = 0;
    if (nearest.segment) {
      angle = Math.atan2(
        nearest.segment.bz - nearest.segment.az,
        nearest.segment.bx - nearest.segment.ax,
      );
    }
    const armAngle = angle + Math.PI / 2;
    batches.lampPole.addAt(x, GROUND + 2.3, z, 0.16, 4.6, 0.16, 0, "#404844");
    batches.lampArm.addAt(
      x + Math.cos(armAngle) * 0.55,
      GROUND + 4.55,
      z + Math.sin(armAngle) * 0.55,
      1.2, 0.08, 0.08, -armAngle, "#404844",
    );
    batches.lampHead.addAt(
      x + Math.cos(armAngle) * 1.05,
      GROUND + 4.45,
      z + Math.sin(armAngle) * 1.05,
      0.55, 0.14, 0.28, -armAngle, "#4c544f",
    );
  }
}

function addFlags(scene, batches) {
  for (const [x, z] of DATA.props.flags || []) {
    batches.flagPole.addAt(x, GROUND + 5, z, 0.12, 10, 0.12, 0, "#8b918d");
    batches.flag.addAt(x + 1.25, GROUND + 8.2, z, 2.5, 1.6, 1, 0.2, "#ffffff");
  }
}

function addBench(scene, batches, segments) {
  const random = G.seededRandom(5567);
  let count = 0;
  for (const road of DATA.roads) {
    if (count >= 26) break;
    if (!["footway", "path"].includes(road.class)) continue;
    const points = road.points;
    for (let i = 1; i < points.length && count < 26; i += 1) {
      const a = points[i - 1];
      const b = points[i];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length < 18) continue;
      const dx = (b[0] - a[0]) / length;
      const dz = (b[1] - a[1]) / length;
      const nx = -dz;
      const nz = dx;
      const t = 0.5;
      const x = a[0] + (b[0] - a[0]) * t + nx * 1.6;
      const z = a[1] + (b[1] - a[1]) * t + nz * 1.6;
      const inGreen = [...(DATA.surfaces.green || []), ...(DATA.surfaces.garden || [])]
        .some((surface) => G.pointInRing(x, z, surface.outer));
      if (!inGreen) continue;
      const angle = Math.atan2(dz, dx);
      batches.benchSeat.addAt(x, GROUND + 0.44, z, 1.8, 0.1, 0.5, -angle, "#7b5f42");
      batches.benchBack.addAt(
        x + nx * 0.22, GROUND + 0.72, z + nz * 0.22,
        1.8, 0.46, 0.09, -angle, "#7b5f42",
      );
      count += 1;
    }
  }



}

export function buildCity(scene, renderer, options = {}) {
  const materials = createMaterials(renderer);
  const batches = buildBatchSet(materials);
  const roadSegments = compileSegments();
  const ctx = { scene, materials, batches, roadSegments };

  buildBase(scene, materials);
  addSurfaces(scene, materials);
  addRoads(scene, materials, batches, roadSegments);

  const built = [];
  let bellas = null;
  for (const building of DATA.buildings) {
    if (building.landmark === "bellas-artes") {
      if (options.bellasAsset) {
        bellas = addBellasArtes(scene, options.bellasAsset, building, materials);
      }
      if (!bellas) buildBellasArtes(building, ctx);
    } else if (building.landmark === "torre-latino") {
      buildTorreLatino(building, ctx);
    } else if (building.landmark === "postal") {
      buildPostal(building, ctx);
    } else if (building.landmark === "church") {
      buildChurch(building, ctx);
    } else {
      buildGenericBuilding(building, ctx);
    }
    built.push(building);
  }

  addContactShadows(scene, materials, built);
  addTrees(scene, batches);
  addCars(scene, batches);
  addPropShadows(scene, materials);
  addPeople(scene, batches, roadSegments);
  addLamps(scene, batches, roadSegments);
  addFlags(scene, batches);
  addBench(scene, batches, roadSegments);

  const meshes = [];
  for (const [name, batch] of Object.entries(batches)) {
    if (batch instanceof Batch) {
      const mesh = batch.build(scene);
      if (mesh) {
        mesh.name = name;
        meshes.push(mesh);
      }
    }
  }

  return { materials, batches, buildings: built, roadSegments, instanceMeshes: meshes, bellas };
}

export { DATA, BASE_HALF, BASE_SIZE };
