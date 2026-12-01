import * as THREE from "three";
import * as G from "./geo.js";
import {
  Batch, GROUND, addArchWindow, addDome, addFlatSurface, addLedges,
  addMansardRoof, addMesh, addPitchedRoof, addWall, edgeInfo,
} from "./detail.js";

function scaleRing(ring, factor, center) {
  return ring.map(([x, z]) => [
    center.x + (x - center.x) * factor,
    center.z + (z - center.z) * factor,
  ]);
}

function cross(scene, materials, x, y, z, height = 2.2, width = 1.1) {
  const vertical = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, height, 0.16),
    materials.lampMetal,
  );
  vertical.position.set(x, y + height / 2, z);
  vertical.castShadow = true;
  scene.add(vertical);
  const horizontal = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.14, 0.14),
    materials.lampMetal,
  );
  horizontal.position.set(x, y + height * 0.68, z);
  horizontal.castShadow = true;
  scene.add(horizontal);
}

function barrelVault(scene, materials, { x, z, y, rotation, radius, length }) {
  const segments = 14;
  const positions = [];
  for (let i = 0; i < segments; i += 1) {
    const t0 = -Math.PI / 2 + (i / segments) * Math.PI;
    const t1 = -Math.PI / 2 + ((i + 1) / segments) * Math.PI;
    const y0 = Math.cos(t0) * radius;
    const z0 = Math.sin(t0) * radius;
    const y1 = Math.cos(t1) * radius;
    const z1 = Math.sin(t1) * radius;
    const x0 = -length / 2;
    const x1 = length / 2;
    // two triangles per segment; the outward normal points away from the axis
    positions.push(x0, y0, z0, x1, y0, z0, x1, y1, z1);
    positions.push(x0, y0, z0, x1, y1, z1, x0, y1, z1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, materials.whitePaint);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotation;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

/**
 * Palacio de Bellas Artes: marble body, red roof decks, three ribbed domes,
 * west colonnade, south entrance portico and the white barrel vaults.
 */
export function buildBellasArtes(building, { scene, materials, batches }) {
  const originalRing = building.polygons[0].outer;
  const box = G.orientedBox(originalRing);
  const height = building.height;
  const parapet = 1.15;
  const wallTop = height + parapet;

  // The OSM footprint carries a lot of survey waviness.  The palace is modelled
  // from its oriented envelope so the marble block reads cleanly.
  const halfLength = box.length / 2;
  const halfWidth = box.width / 2;
  const corner = (u, v) => {
    const point = G.localToWorld(box, u, v);
    return [point.x, point.z];
  };
  const ring = [
    corner(-halfLength, -halfWidth),
    corner(halfLength, -halfWidth),
    corner(halfLength, halfWidth),
    corner(-halfLength, halfWidth),
  ];

  addWall(
    scene,
    [ring],
    GROUND,
    wallTop,
    "#efe8da",
    materials.marbleWall,
    { uScale: 5, vScale: 5, shadeBase: 0.88 },
  );

  addFlatSurface(scene, [ring], height + 0.04, materials.roofMetal, "#933a2c");
  addLedges(scene, ring, [
    { y: GROUND + 2.4, width: 0.55, color: "#cbb894", thickness: 0.42 },
    { y: 30.4, width: 0.62, color: "#f3ecdd", thickness: 0.42 },
    { y: height - 0.5, width: 0.95, color: "#f3ecdd", thickness: 0.6 },
    { y: wallTop, width: 0.32, color: "#f3ecdd", thickness: 0.18 },
  ], materials.trim);

  // Arched windows in two rows on every elevation.
  {
    const outer = ring;
    for (let i = 0; i < outer.length; i += 1) {
      const edge = edgeInfo(outer, i);
      if (edge.length < 5) continue;
      const count = Math.max(1, Math.floor(edge.length / 6.2));
      const step = edge.length / count;
      for (const [row, windowHeight] of [[13.4, 6.0], [27.6, 5.4]]) {
        for (let k = 0; k < count; k += 1) {
          const t = step * (k + 0.5);
          addArchWindow(
            batches,
            edge.a[0] + edge.dx * t,
            edge.a[1] + edge.dz * t,
            row + windowHeight / 2,
            Math.min(3.1, step * 0.5),
            windowHeight,
            edge,
            "#f4eee2",
            k % 3 === 0 ? "#5f5442" : "#2e4248",
          );
        }
      }
    }
  }

  // West colonnade along the Alameda.
  const westSign = box.vx <= 0 ? 1 : -1;
  const colonnadeV = (box.width / 2) * westSign + westSign * 1.15;
  const columnSpan = box.length * 0.52;
  const columnCount = 9;
  for (let i = 0; i < columnCount; i += 1) {
    const u = -columnSpan / 2 + (columnSpan * i) / (columnCount - 1);
    const point = G.localToWorld(box, u, colonnadeV);
    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.7, 17.5, 12),
      materials.marblePlain,
    );
    column.position.set(point.x, GROUND + 6.5 + 17.5 / 2, point.z);
    column.castShadow = true;
    column.receiveShadow = true;
    scene.add(column);
    const capital = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.7, 1.7),
      materials.stoneRim,
    );
    capital.position.set(point.x, GROUND + 24.2, point.z);
    capital.rotation.y = box.angle;
    capital.castShadow = true;
    scene.add(capital);
  }
  const entablaturePoint = G.localToWorld(box, 0, colonnadeV);
  const loggia = new THREE.Mesh(
    new THREE.BoxGeometry(columnSpan + 6, 6.5, 3.8),
    materials.marblePlain,
  );
  loggia.position.set(entablaturePoint.x, GROUND + 3.25, entablaturePoint.z);
  loggia.rotation.y = box.angle;
  loggia.castShadow = true;
  loggia.receiveShadow = true;
  scene.add(loggia);
  const loggiaCornice = new THREE.Mesh(
    new THREE.BoxGeometry(columnSpan + 7, 0.65, 4.4),
    materials.stoneRim,
  );
  loggiaCornice.position.set(entablaturePoint.x, GROUND + 6.55, entablaturePoint.z);
  loggiaCornice.rotation.y = box.angle;
  loggiaCornice.castShadow = true;
  scene.add(loggiaCornice);
  const entablature = new THREE.Mesh(
    new THREE.BoxGeometry(columnSpan + 3.2, 1.5, 2.0),
    materials.stoneRim,
  );
  entablature.position.set(entablaturePoint.x, GROUND + 25.2, entablaturePoint.z);
  entablature.rotation.y = box.angle;
  entablature.castShadow = true;
  entablature.receiveShadow = true;
  scene.add(entablature);

  // Main south entrance: three arches, canopy, steps and corner sculpture.
  const southSign = box.uz >= 0 ? 1 : -1;
  const frontU = (box.length / 2) * southSign;
  const front = G.localToWorld(box, frontU, 0);
  const frontNormal = { x: box.ux * southSign, z: box.uz * southSign };
  const frontAngle = Math.atan2(frontNormal.x, frontNormal.z);
  const facadeWidth = box.width * 0.78;
  const frontEdge = {
    a: [front.x - box.vx * facadeWidth / 2, front.z - box.vz * facadeWidth / 2],
    dx: box.vx,
    dz: box.vz,
    length: facadeWidth,
    nx: frontNormal.x,
    nz: frontNormal.z,
    angle: frontAngle,
  };
  for (const fraction of [0.18, 0.5, 0.82]) {
    const t = fraction * facadeWidth;
    addArchWindow(
      batches,
      frontEdge.a[0] + frontEdge.dx * t,
      frontEdge.a[1] + frontEdge.dz * t,
      GROUND + 4.4,
      4.6,
      8.2,
      frontEdge,
      "#f4eee2",
      "#3a2f24",
    );
  }

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(facadeWidth * 0.5, 0.42, 5.2),
    materials.stoneRim,
  );
  canopy.position.set(
    front.x + frontNormal.x * 2.9,
    GROUND + 10.4,
    front.z + frontNormal.z * 2.9,
  );
  canopy.rotation.y = frontAngle;
  canopy.castShadow = true;
  scene.add(canopy);
  for (const offset of [-0.22, -0.09, 0.09, 0.22]) {
    const point = G.localToWorld(
      box,
      frontU + southSign * 4.6,
      offset * box.width,
    );
    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.5, 9.6, 10),
      materials.stoneRim,
    );
    column.position.set(point.x, GROUND + 4.8, point.z);
    column.castShadow = true;
    scene.add(column);
  }
  for (let step = 0; step < 3; step += 1) {
    const stepMesh = new THREE.Mesh(
      new THREE.BoxGeometry(facadeWidth * 0.62 + step * 1.4, 0.18, 1.0 + step * 0.7),
      materials.stoneRim,
    );
    stepMesh.position.set(
      front.x + frontNormal.x * (1.2 + step * 0.7),
      GROUND + 0.09 + step * 0.14,
      front.z + frontNormal.z * (1.2 + step * 0.7),
    );
    stepMesh.rotation.y = frontAngle;
    stepMesh.receiveShadow = true;
    scene.add(stepMesh);
  }

  // Balustrade posts along the roof line.
  const postBatch = new Batch(
    new THREE.BoxGeometry(0.24, 0.95, 0.24),
    materials.stoneRim,
    { castShadow: true },
  );
  {
    const outer = ring;
    for (let i = 0; i < outer.length; i += 1) {
      const a = outer[i];
      const b = outer[(i + 1) % outer.length];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const count = Math.floor(length / 1.7);
      for (let k = 0; k < count; k += 1) {
        const t = (k + 0.5) / count;
        postBatch.addAt(
          a[0] + (b[0] - a[0]) * t,
          wallTop + 0.48,
          a[1] + (b[1] - a[1]) * t,
          1, 1, 1, 0, "#e9e0cf",
        );
      }
    }
  }
  postBatch.build(scene);
  addLedges(scene, ring, [
    { y: wallTop + 0.95, width: 0.2, color: "#f3ecdd", thickness: 0.14 },
  ], materials.trim);

  // Pilasters aligned to the window bays give the marble elevation its rhythm.
  const pilasterBatch = new Batch(
    new THREE.BoxGeometry(1, 1, 1),
    materials.stoneRim,
    { castShadow: true },
  );
  {
    const outer = ring;
    for (let i = 0; i < outer.length; i += 1) {
      const edge = edgeInfo(outer, i);
      if (edge.length < 5) continue;
      const count = Math.max(1, Math.floor(edge.length / 6.2));
      const step = edge.length / count;
      for (let k = 0; k <= count; k += 1) {
        const t = step * k;
        pilasterBatch.addAt(
          edge.a[0] + edge.dx * t + edge.nx * 0.16,
          21.2,
          edge.a[1] + edge.dz * t + edge.nz * 0.16,
          0.78, 38, 0.52, edge.angle, "#f3ecdf",
        );
      }
    }
  }
  pilasterBatch.build(scene);

  // Corner quoins and a dentil course under the main cornice.
  const quoinBatch = new Batch(
    new THREE.BoxGeometry(1, 1, 1),
    materials.stoneRim,
    { castShadow: true },
  );
  {
    const outer = ring;
    for (let i = 0; i < outer.length; i += 1) {
      const edge = edgeInfo(outer, i);
      if (edge.length < 4) continue;
      quoinBatch.addAt(
        edge.a[0] + edge.nx * 0.12,
        20.5,
        edge.a[1] + edge.nz * 0.12,
        1.0, 35, 0.62, edge.angle, "#f0e8d8",
      );
    }
  }
  quoinBatch.build(scene);

  const dentils = new Batch(
    new THREE.BoxGeometry(0.55, 0.5, 0.45),
    materials.stoneRim,
    { castShadow: true },
  );
  {
    const outer = ring;
    for (let i = 0; i < outer.length; i += 1) {
      const edge = edgeInfo(outer, i);
      if (edge.length < 4) continue;
      const count = Math.floor(edge.length / 2.1);
      for (let k = 0; k < count; k += 1) {
        const t = (k + 0.5) / count;
        dentils.addAt(
          edge.a[0] + edge.dx * t * edge.length + edge.nx * 0.28,
          height - 0.9,
          edge.a[1] + edge.dz * t * edge.length + edge.nz * 0.28,
          1, 1, 1, edge.angle, "#f1eadb",
        );
      }
    }
  }
  dentils.build(scene);

  // Roof sculpture groups at the front corners.
  for (const offset of [-1, 1]) {
    const point = G.localToWorld(box, frontU - southSign * 3, offset * box.width * 0.34);
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.2, 2.2),
      materials.stoneRim,
    );
    pedestal.position.set(point.x, wallTop + 1.1, point.z);
    pedestal.rotation.y = box.angle;
    pedestal.castShadow = true;
    scene.add(pedestal);
    const figure = new THREE.Mesh(
      new THREE.SphereGeometry(1.25, 10, 8),
      materials.stoneRim,
    );
    figure.scale.set(1.3, 1.5, 0.9);
    figure.position.set(point.x, wallTop + 3.1, point.z);
    figure.castShadow = true;
    scene.add(figure);
  }

  // Three ribbed domes along the long axis.
  const domes = [
    { offset: 0, radius: 11.0, drum: 4.0, rise: 6.3, lantern: 1.4 },
    { offset: -33, radius: 6.2, drum: 2.0, rise: 4.0, lantern: 0.8 },
    { offset: 33, radius: 6.2, drum: 2.0, rise: 4.0, lantern: 0.8 },
  ];
  for (const dome of domes) {
    const point = G.localToWorld(box, dome.offset, 0);
    addDome(scene, {
      materials,
      x: point.x,
      z: point.z,
      baseY: height + 0.2,
      radius: dome.radius,
      rise: dome.rise,
      drumHeight: dome.drum,
      lanternHeight: dome.lantern,
      drumMaterial: materials.marblePlain,
      lanternMaterial: materials.marblePlain,
    });

    if (dome.offset === 0) {
      const drumRadius = dome.radius * 0.97;
      const drumBase = height + 0.2;
      const cornice = new THREE.Mesh(
        new THREE.CylinderGeometry(drumRadius * 1.04, drumRadius * 1.08, 0.4, 28),
        materials.stoneRim,
      );
      cornice.position.set(point.x, drumBase + dome.drum, point.z);
      cornice.castShadow = true;
      scene.add(cornice);
      for (let i = 0; i < 12; i += 1) {
        const theta = (i / 12) * Math.PI * 2 + Math.PI / 12;
        const nx = Math.sin(theta);
        const nz = Math.cos(theta);
        const edge = {
          a: [point.x + nx * drumRadius, point.z + nz * drumRadius],
          dx: 0, dz: 0, length: 1, nx, nz, angle: theta,
        };
        addArchWindow(
          batches,
          point.x + nx * drumRadius,
          point.z + nz * drumRadius,
          drumBase + dome.drum * 0.58,
          1.35,
          1.9,
          edge,
          "#f4eee2",
          "#5b4a35",
        );
      }
    }
  }

  // White barrel vaults over the stage and foyer.
  barrelVault(scene, materials, {
    x: G.localToWorld(box, -20, 0).x,
    z: G.localToWorld(box, -20, 0).z,
    y: height + 0.1,
    rotation: box.angle,
    radius: 8.2,
    length: 24,
  });
  barrelVault(scene, materials, {
    x: G.localToWorld(box, 18, 0).x,
    z: G.localToWorld(box, 18, 0).z,
    y: height + 0.1,
    rotation: box.angle,
    radius: 6.6,
    length: 16,
  });

}

/**
 * Torre Latinoamericana: stone podium, glass-and-aluminium shaft with the
 * characteristic crown setbacks, observation deck, sign band and lattice mast.
 */
export function buildTorreLatino(building, { scene, materials, batches }) {
  const ring = building.polygons[0].outer;
  const centre = G.ringCentroid(ring);
  const height = building.height;

  const podium = scaleRing(ring, 1.14, centre);
  addWall(scene, [podium], GROUND, 12, building.wall, materials.stoneWall, {
    uScale: 6, vScale: 6, shadeBase: 0.8,
  });
  addLedges(scene, podium, [
    { y: 11.9, width: 0.5, color: building.trim, thickness: 0.32 },
  ], materials.trim);
  addFlatSurface(scene, [podium, ring], 12.1, materials.stoneRim, "#cfd3ce");

  const tiers = [
    { from: 12, to: 166, scale: 1 },
    { from: 166, to: 173, scale: 0.94 },
    { from: 173, to: 178, scale: 0.86 },
    { from: 178, to: 182, scale: 0.74 },
  ];
  for (const tier of tiers) {
    const tierRing = scaleRing(ring, tier.scale, centre);
    addWall(scene, [tierRing], tier.from, tier.to, "#ffffff", materials.curtainWall, {
      uScale: 3.6, vScale: 3.6, shadeBase: 0.9,
    });
    if (tier.to < height) {
      addLedges(scene, tierRing, [
        { y: tier.to, width: 0.3, color: building.trim, thickness: 0.22 },
      ], materials.trim);
    }
  }

  // Observation gallery on the 44th floor.
  const deckRing = scaleRing(ring, 1.04, centre);
  addLedges(scene, deckRing, [
    { y: 139.3, width: 1.7, color: "#d9dcd7", thickness: 0.45 },
  ], materials.trim);
  const galleryRing = G.offsetRing(ring, 1.5);
  const gallery = G.buildWallGeometry([galleryRing], 139.4, 143.2, {
    color: "#ffffff",
    uScale: 3.6,
    vScale: 3.6,
  });
  addMesh(scene, gallery, materials.railingGlass, { castShadow: false });
  addLedges(scene, galleryRing, [
    { y: 143.35, width: 0.75, color: "#d9dcd7", thickness: 0.3 },
  ], materials.trim);

  // Deep-blue sign band below the crown.
  const signRing = G.offsetRing(ring, 0.1);
  const signGeometry = G.buildWallGeometry([signRing], 157.2, 160.4, {
    color: "#1f3d70",
    shadeBase: 1,
    shadeTop: 1,
  });
  const sign = new THREE.Mesh(
    signGeometry,
    new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.55, vertexColors: true }),
  );
  sign.castShadow = true;
  scene.add(sign);

  addFlatSurface(scene, [scaleRing(ring, 0.74, centre)], height + 0.05, materials.roofFlat, "#b6bbb8");
  addLedges(scene, scaleRing(ring, 0.74, centre), [
    { y: height, width: 0.3, color: "#d9dcd7", thickness: 0.2 },
  ], materials.trim);

  // Mechanical penthouse.
  const penthouse = scaleRing(ring, 0.52, centre);
  addWall(scene, [penthouse], height, height + 3.4, "#b6b9b5", materials.concreteWall, {
    uScale: 4, vScale: 4, shadeBase: 0.95,
  });
  addFlatSurface(scene, [penthouse], height + 3.45, materials.stoneRim, "#9a9d99");

  // Lattice mast from 182 m to about 204 m.
  const beaconY = 204.2;
  batches.antenna.addAt(centre.x, height + (beaconY - height) / 2, centre.z, 0.55, beaconY - height, 0.55, 0, "#7f8580");
  batches.antenna.addAt(centre.x, height + 4, centre.z, 0.75, 8, 0.75, 0, "#8b918e");
  for (let i = 0; i < 7; i += 1) {
    const y = height + 5 + i * 2.7;
    const width = 2.2 - i * 0.24;
    batches.antennaBar.addAt(centre.x, y, centre.z, width, 0.09, 0.09, 0, "#8b918e");
    batches.antennaBar.addAt(centre.x, y, centre.z, 0.09, 0.09, width, 0, "#8b918e");
  }
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2;
    const x = centre.x + Math.cos(angle) * 0.3;
    const z = centre.z + Math.sin(angle) * 0.3;
    batches.antenna.addAt(x, height + 8, z, 0.12, 16, 0.12, 0, "#8b918e", 0, 0);
  }
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 8, 6),
    new THREE.MeshBasicMaterial({ color: "#b24e3e" }),
  );
  beacon.position.set(centre.x, beaconY + 0.4, centre.z);
  scene.add(beacon);

}

/**
 * Palacio Postal: cantera palace, mansard roof and central clock tower.
 */
export function buildPostal(building, ctx) {
  const { scene, materials } = ctx;
  const ring = building.polygons[0].outer;
  const box = G.orientedBox(ring);
  const height = building.height;
  const parapet = 1.0;

  for (const polygon of building.polygons) {
    addWall(
      scene,
      [polygon.outer, ...polygon.holes],
      GROUND,
      height + parapet,
      building.wall,
      materials.stoneWall,
      { uScale: 7, vScale: 5, shadeBase: 0.8 },
    );
  }
  addLedges(scene, ring, [
    { y: height - 0.6, width: 0.8, color: building.trim, thickness: 0.5 },
    { y: height + parapet, width: 0.32, color: building.trim, thickness: 0.18 },
  ], materials.trim);
  const roof = { ...building.roof, tile: false };
  addMansardRoof(scene, building, roof, materials);

  const southSign = box.uz >= 0 ? 1 : -1;
  const frontU = (box.length / 2) * southSign;
  const front = G.localToWorld(box, frontU, 0);
  const frontNormal = { x: box.ux * southSign, z: box.uz * southSign };
  const frontAngle = Math.atan2(frontNormal.x, frontNormal.z);

  // Clock tower.
  const towerHeight = 17;
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, towerHeight, 8.5),
    materials.stonePlain,
  );
  tower.position.set(
    front.x + frontNormal.x * 1.6,
    height + towerHeight / 2,
    front.z + frontNormal.z * 1.6,
  );
  tower.rotation.y = frontAngle;
  tower.castShadow = true;
  tower.receiveShadow = true;
  scene.add(tower);
  const towerCornice = new THREE.Mesh(
    new THREE.BoxGeometry(10, 0.7, 10),
    materials.stoneRim,
  );
  towerCornice.position.set(
    front.x + frontNormal.x * 1.6,
    height + towerHeight,
    front.z + frontNormal.z * 1.6,
  );
  towerCornice.rotation.y = frontAngle;
  towerCornice.castShadow = true;
  scene.add(towerCornice);
  const towerRoof = new THREE.Mesh(
    new THREE.ConeGeometry(5.6, 5.2, 4),
    materials.slatePlain,
  );
  towerRoof.position.set(
    front.x + frontNormal.x * 1.6,
    height + towerHeight + 2.6,
    front.z + frontNormal.z * 1.6,
  );
  towerRoof.rotation.y = frontAngle + Math.PI / 4;
  towerRoof.castShadow = true;
  scene.add(towerRoof);
  const clock = new THREE.Group();
  clock.position.set(
    front.x + frontNormal.x * 5.9,
    height + towerHeight * 0.62,
    front.z + frontNormal.z * 5.9,
  );
  clock.rotation.y = frontAngle;
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(2.1, 24),
    materials.whitePaint,
  );
  clock.add(clockFace);
  const clockRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.13, 0.1, 6, 28),
    materials.bronze,
  );
  clockRing.position.z = 0.02;
  clock.add(clockRing);
  const hourHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 1.15, 0.05),
    materials.lampMetal,
  );
  hourHand.position.set(0, 0.42, 0.07);
  hourHand.rotation.z = -0.35;
  clock.add(hourHand);
  const minuteHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.7, 0.05),
    materials.lampMetal,
  );
  minuteHand.position.set(0, 0.7, 0.08);
  minuteHand.rotation.z = 0.9;
  clock.add(minuteHand);
  scene.add(clock);

  // Pavilions with small mansards at the front corners.
  for (const offset of [-1, 1]) {
    const point = G.localToWorld(box, frontU + southSign * 0.5, offset * box.width * 0.4);
    const pavilion = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 4.6, 6.4),
      materials.stonePlain,
    );
    pavilion.position.set(point.x, height + 5.4, point.z);
    pavilion.rotation.y = box.angle;
    pavilion.castShadow = true;
    scene.add(pavilion);
    const pavilionRoof = new THREE.Mesh(
      new THREE.ConeGeometry(4.6, 3.4, 4),
      materials.slatePlain,
    );
    pavilionRoof.position.set(point.x, height + 9.6, point.z);
    pavilionRoof.rotation.y = box.angle + Math.PI / 4;
    pavilionRoof.castShadow = true;
    scene.add(pavilionRoof);
  }
}

/**
 * Parish churches: pitched tiled nave, dome over the crossing and a bell tower
 * against the street.
 */
export function buildChurch(building, { scene, materials, batches, roadSegments }) {
  const ring = building.polygons[0].outer;
  const box = G.orientedBox(ring);
  const height = building.height;
  const parapet = 0.6;

  for (const polygon of building.polygons) {
    addWall(
      scene,
      [polygon.outer, ...polygon.holes],
      GROUND,
      height + parapet,
      building.wall,
      materials.stoneWall,
      { uScale: 6, vScale: 5, shadeBase: 0.78 },
    );
  }
  addLedges(scene, ring, [
    { y: height - 0.3, width: 0.5, color: building.trim, thickness: 0.35 },
    { y: height + parapet, width: 0.3, color: building.trim, thickness: 0.16 },
  ], materials.trim);
  addPitchedRoof(scene, building, { ...building.roof, tile: true }, materials);

  // Side windows and buttresses along the nave.
  const buttressBatch = new Batch(
    new THREE.BoxGeometry(1, 1, 1),
    materials.stonePlain,
    { castShadow: true },
  );
  for (const side of [-1, 1]) {
    const v = (box.width / 2) * side;
    const nx = box.vx * side;
    const nz = box.vz * side;
    const start = G.localToWorld(box, -box.length / 2 + 3, v);
    const edge = {
      a: [start.x, start.z],
      dx: box.ux,
      dz: box.uz,
      length: box.length - 6,
      nx,
      nz,
      angle: Math.atan2(nx, nz),
    };
    for (let t = 4; t < edge.length - 2; t += 5.6) {
      addArchWindow(
        batches,
        edge.a[0] + edge.dx * t,
        edge.a[1] + edge.dz * t,
        7.8,
        1.8,
        3.6,
        edge,
        building.trim,
        "#5a7379",
      );
    }
    for (let t = 2.4; t < edge.length; t += 7.4) {
      buttressBatch.addAt(
        edge.a[0] + edge.dx * t + nx * 0.4,
        GROUND + 5.5,
        edge.a[1] + edge.dz * t + nz * 0.4,
        0.9, 11, 0.8, edge.angle, building.wall,
      );
    }
  }
  buttressBatch.build(scene);

  // Front is the end of the long axis closest to a road.
  const ends = [
    { sign: 1, u: box.length / 2 },
    { sign: -1, u: -box.length / 2 },
  ];
  let frontSign = ends[0].sign;
  let bestDistance = Infinity;
  for (const end of ends) {
    const point = G.localToWorld(box, end.u, 0);
    let distance = Infinity;
    for (const road of roadSegments) {
      distance = Math.min(
        distance,
        G.distanceToSegment(point.x, point.z, road.ax, road.az, road.bx, road.bz),
      );
    }
    if (distance < bestDistance) {
      bestDistance = distance;
      frontSign = end.sign;
    }
  }
  const frontU = (box.length / 2) * frontSign;
  const front = G.localToWorld(box, frontU, 0);
  const normal = { x: box.ux * frontSign, z: box.uz * frontSign };
  const angle = Math.atan2(normal.x, normal.z);

  // Door + rose window.
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 4.2, 0.3),
    materials.bronze,
  );
  door.position.set(front.x + normal.x * 0.2, GROUND + 2.1, front.z + normal.z * 0.2);
  door.rotation.y = angle;
  scene.add(door);
  const rose = new THREE.Mesh(
    new THREE.CircleGeometry(1.5, 20),
    materials.windowGlass,
  );
  rose.position.set(front.x + normal.x * 0.2, height * 0.62, front.z + normal.z * 0.2);
  rose.rotation.y = angle;
  scene.add(rose);

  cross(scene, materials, front.x, height + 0.6, front.z, 2.4, 1.2);

  // Bell tower at one front corner.
  const towerPoint = G.localToWorld(box, frontU - frontSign * 5.0, box.width * 0.32);
  const towerHeight = Math.max(24, height * 1.8);
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(7.0, towerHeight, 7.0),
    materials.stonePlain,
  );
  tower.position.set(towerPoint.x, GROUND + towerHeight / 2, towerPoint.z);
  tower.rotation.y = box.angle;
  tower.castShadow = true;
  scene.add(tower);
  const belfry = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.5, 7.6),
    materials.stoneRim,
  );
  belfry.position.set(towerPoint.x, GROUND + towerHeight * 0.8, towerPoint.z);
  belfry.rotation.y = box.angle;
  scene.add(belfry);
  const towerCap = new THREE.Mesh(
    new THREE.ConeGeometry(5.7, 5.8, 4),
    materials.slatePlain,
  );
  towerCap.position.set(towerPoint.x, GROUND + towerHeight + 2.9, towerPoint.z);
  towerCap.rotation.y = box.angle + Math.PI / 4;
  towerCap.castShadow = true;
  scene.add(towerCap);
  cross(scene, materials, towerPoint.x, GROUND + towerHeight + 5.8, towerPoint.z, 1.8, 0.9);

  // Arched openings on the belfry.
  for (let face = 0; face < 4; face += 1) {
    const theta = box.angle + (face * Math.PI) / 2;
    const x = towerPoint.x + Math.sin(theta) * 3.55;
    const z = towerPoint.z + Math.cos(theta) * 3.55;
    const edge = {
      a: [x, z], dx: 0.001, dz: 0.001, length: 1,
      nx: Math.sin(theta), nz: Math.cos(theta), angle: theta,
    };
    addArchWindow(batches, x, z, GROUND + towerHeight * 0.87, 2.0, 3.4, edge, building.trim, "#3a2f24");
  }

  // Dome over the crossing.
  if (building.domes && building.domes.length) {
    for (const dome of building.domes) {
      addDome(scene, { materials,
        x: dome.x,
        z: dome.z,
        baseY: height + 0.2,
        radius: dome.radius,
        rise: dome.rise,
        drumHeight: 1.6,
        lanternHeight: 1.4,
      });
    }
  }
}
