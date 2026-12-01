import * as THREE from "three";
import { seededRandom } from "./geo.js";

function makeCanvas(size, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  draw(context, size);
  return canvas;
}

function canvasTexture(canvas, { repeat = [1, 1], srgb = true, anisotropy = 8 } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

function speckle(context, size, random, count, alpha, light = true) {
  for (let i = 0; i < count; i += 1) {
    const value = light
      ? `rgba(255,252,244,${alpha * random()})`
      : `rgba(78,68,54,${alpha * random()})`;
    context.fillStyle = value;
    const radius = 0.4 + random() * 1.7;
    context.beginPath();
    context.arc(random() * size, random() * size, radius, 0, Math.PI * 2);
    context.fill();
  }
}

function plasterCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(47);
    context.fillStyle = "#f5f1e8";
    context.fillRect(0, 0, size, size);
    speckle(context, size, random, 2400, 0.16, true);
    speckle(context, size, random, 1500, 0.1, false);
    // faint trowel streaks
    context.globalAlpha = 0.05;
    for (let i = 0; i < 40; i += 1) {
      context.strokeStyle = i % 2 ? "#ffffff" : "#8f806a";
      context.lineWidth = 1 + random() * 3;
      const y = random() * size;
      context.beginPath();
      context.moveTo(0, y);
      context.bezierCurveTo(size * 0.3, y + random() * 8, size * 0.6, y - random() * 8, size, y);
      context.stroke();
    }
    context.globalAlpha = 1;
  });
}

function bumpCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(91);
    context.fillStyle = "#808080";
    context.fillRect(0, 0, size, size);
    for (let i = 0; i < 3200; i += 1) {
      const shade = 96 + Math.floor(random() * 72);
      context.fillStyle = `rgb(${shade},${shade},${shade})`;
      const radius = 0.6 + random() * 2.4;
      context.beginPath();
      context.arc(random() * size, random() * size, radius, 0, Math.PI * 2);
      context.fill();
    }
  });
}

function stoneCanvas() {
  return makeCanvas(512, (context, size) => {
    const random = seededRandom(203);
    context.fillStyle = "#efe6d6";
    context.fillRect(0, 0, size, size);
    // ashlar joints: 2 x 4 blocks
    const rows = 4;
    const rowHeight = size / rows;
    for (let row = 0; row < rows; row += 1) {
      context.fillStyle = `rgba(255,252,244,${0.04 + random() * 0.05})`;
      context.fillRect(0, row * rowHeight, size, rowHeight);
      context.strokeStyle = "rgba(120,104,82,0.22)";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(0, row * rowHeight + 0.5);
      context.lineTo(size, row * rowHeight + 0.5);
      context.stroke();
      const offset = row % 2 ? rowHeight : 0;
      for (let x = offset; x < size; x += rowHeight * 1.6) {
        context.beginPath();
        context.moveTo(x, row * rowHeight);
        context.lineTo(x, row * rowHeight + rowHeight);
        context.stroke();
      }
    }
    speckle(context, size, random, 2600, 0.13, false);
    speckle(context, size, random, 1600, 0.14, true);
  });
}

function concreteCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(311);
    context.fillStyle = "#f1eee7";
    context.fillRect(0, 0, size, size);
    speckle(context, size, random, 2600, 0.1, false);
    speckle(context, size, random, 1200, 0.12, true);
    context.strokeStyle = "rgba(105,100,90,0.1)";
    context.lineWidth = 1;
    for (let x = 0; x < size; x += 64) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, size);
      context.stroke();
    }
  });
}

function brickCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(419);
    context.fillStyle = "#f4eee4";
    context.fillRect(0, 0, size, size);
    const height = 16;
    for (let row = 0; row < size / height; row += 1) {
      const offset = (row % 2) * 16;
      for (let x = -32; x < size + 32; x += 32) {
        const shade = 0.94 + random() * 0.06;
        context.fillStyle = `rgba(255,252,246,${1 - shade})`;
        context.fillRect(x + offset + 1, row * height + 1, 30, height - 2);
      }
      context.strokeStyle = "rgba(110,92,74,0.3)";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(0, row * height);
      context.lineTo(size, row * height);
      context.stroke();
    }
  });
}

function tezontleCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(523);
    context.fillStyle = "#f2ede4";
    context.fillRect(0, 0, size, size);
    for (let i = 0; i < 1800; i += 1) {
      const shade = 70 + Math.floor(random() * 50);
      context.fillStyle = `rgba(${shade},${shade - 4},${shade - 8},${0.8 + random() * 0.2})`;
      const radius = 1.4 + random() * 3.2;
      context.beginPath();
      context.arc(random() * size, random() * size, radius, 0, Math.PI * 2);
      context.fill();
    }
    speckle(context, size, random, 1400, 0.2, true);
  });
}

function marbleCanvas() {
  return makeCanvas(512, (context, size) => {
    const random = seededRandom(631);
    context.fillStyle = "#f8f5ed";
    context.fillRect(0, 0, size, size);
    for (let vein = 0; vein < 14; vein += 1) {
      let x = random() * size;
      let y = random() * size;
      context.strokeStyle = `rgba(${150 + Math.floor(random() * 40)},${148 + Math.floor(random() * 40)},${140},${0.08 + random() * 0.1})`;
      context.lineWidth = 0.6 + random() * 2.2;
      context.beginPath();
      context.moveTo(x, y);
      for (let step = 0; step < 24; step += 1) {
        x += (random() - 0.5) * 44;
        y += (random() - 0.42) * 34;
        context.lineTo(x, y);
      }
      context.stroke();
    }
    speckle(context, size, random, 1600, 0.06, false);
  });
}

function talaveraCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(739);
    context.fillStyle = "#f4f1e6";
    context.fillRect(0, 0, size, size);
    const tile = size / 2;
    context.strokeStyle = "#2f5f8f";
    context.fillStyle = "#2f5f8f";
    for (let row = 0; row < 2; row += 1) {
      for (let column = 0; column < 2; column += 1) {
        const cx = column * tile + tile / 2;
        const cy = row * tile + tile / 2;
        context.lineWidth = 2;
        context.strokeRect(column * tile + 6, row * tile + 6, tile - 12, tile - 12);
        // four-petal flower
        for (let petal = 0; petal < 4; petal += 1) {
          const angle = (petal / 4) * Math.PI * 2 + Math.PI / 4;
          context.beginPath();
          context.ellipse(
            cx + Math.cos(angle) * 20,
            cy + Math.sin(angle) * 20,
            9,
            15,
            angle,
            0,
            Math.PI * 2,
          );
          context.globalAlpha = 0.72;
          context.fill();
        }
        context.globalAlpha = 1;
        context.beginPath();
        context.arc(cx, cy, 7, 0, Math.PI * 2);
        context.fill();
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(column * tile + 6, row * tile + tile / 2);
        context.lineTo(column * tile + tile - 6, row * tile + tile / 2);
        context.stroke();
      }
    }
  });
}

function curtainCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(811);
    // one floor per tile: spandrel band at the bottom, glass above
    context.fillStyle = "#d9dfdd";
    context.fillRect(0, 0, size, size);
    const spandrel = size * 0.27;
    context.fillStyle = "#c2cac8";
    context.fillRect(0, size - spandrel, size, spandrel);
    context.fillStyle = "#6f8a90";
    context.fillRect(0, 0, size, size - spandrel);
    // glass panes with faint sky reflection stripes
    const panes = 3;
    for (let i = 0; i < panes; i += 1) {
      const width = size / panes;
      const gradient = context.createLinearGradient(i * width, 0, (i + 1) * width, 0);
      gradient.addColorStop(0, "rgba(255,255,255,0.16)");
      gradient.addColorStop(0.45, "rgba(210,225,226,0.05)");
      gradient.addColorStop(1, "rgba(120,145,150,0.16)");
      context.fillStyle = gradient;
      context.fillRect(i * width + 2, 0, width - 4, size - spandrel);
      context.fillStyle = "#e9edeb";
      context.fillRect(i * width, 0, 3, size);
    }
    context.fillStyle = "#eef1ee";
    context.fillRect(0, size - spandrel, size, 4);
    context.fillStyle = "#c3cbca";
    for (let y = 0; y < size - spandrel; y += 10) {
      context.fillRect(0, y, size, 1);
    }
    context.fillStyle = `rgba(255,255,255,${0.05 + random() * 0.05})`;
    context.fillRect(0, 0, size, 3);
  });
}

function flatRoofCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(907);
    context.fillStyle = "#f0ece3";
    context.fillRect(0, 0, size, size);
    speckle(context, size, random, 2400, 0.14, false);
    speckle(context, size, random, 1200, 0.2, true);
    context.strokeStyle = "rgba(110,102,88,0.16)";
    context.lineWidth = 2;
    for (let y = 0; y < size; y += 64) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(size, y);
      context.stroke();
    }
  });
}

function metalRoofCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(1217);
    context.fillStyle = "#f8f3e9";
    context.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 24) {
      context.fillStyle = "rgba(92,64,48,0.28)";
      context.fillRect(x, 0, 2, size);
      context.fillStyle = "rgba(255,250,240,0.45)";
      context.fillRect(x + 2, 0, 2, size);
    }
    for (let i = 0; i < 260; i += 1) {
      context.fillStyle = `rgba(90,66,48,${0.02 + random() * 0.06})`;
      context.fillRect(0, random() * size, size, 0.8 + random() * 2);
    }
    speckle(context, size, random, 700, 0.08, true);
  });
}

function tileRoofCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(1013);
    context.fillStyle = "#fffaf0";
    context.fillRect(0, 0, size, size);
    const rowHeight = 22;
    for (let y = 0; y < size + rowHeight; y += rowHeight) {
      const offset = (Math.floor(y / rowHeight) % 2) * 18;
      for (let x = -36; x < size + 36; x += 36) {
        const shade = 0.9 + random() * 0.1;
        context.fillStyle = `rgba(255,255,255,${1 - shade})`;
        context.beginPath();
        context.ellipse(x + offset + 18, y + rowHeight / 2, 16, rowHeight / 2, 0, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = "rgba(86,58,38,0.22)";
        context.lineWidth = 1.6;
        context.stroke();
      }
    }
    context.strokeStyle = "rgba(86,58,38,0.3)";
    context.lineWidth = 3;
    for (let y = 0; y < size; y += rowHeight) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(size, y);
      context.stroke();
    }
  });
}

function pavingCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(1103);
    context.fillStyle = "#f4efe4";
    context.fillRect(0, 0, size, size);
    const cell = size / 4;
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 4; column += 1) {
        context.fillStyle = `rgba(120,108,90,${0.02 + random() * 0.05})`;
        context.fillRect(column * cell, row * cell, cell, cell);
        context.strokeStyle = "rgba(112,100,82,0.24)";
        context.lineWidth = 1.4;
        context.strokeRect(column * cell + 0.7, row * cell + 0.7, cell - 1.4, cell - 1.4);
      }
    }
    speckle(context, size, random, 2000, 0.12, false);
  });
}

function asphaltCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(1201);
    context.fillStyle = "#d9d9d4";
    context.fillRect(0, 0, size, size);
    for (let i = 0; i < 7000; i += 1) {
      const shade = 150 + Math.floor(random() * 90);
      context.fillStyle = `rgba(${shade},${shade},${shade - 4},${0.16 + random() * 0.24})`;
      const radius = 0.5 + random() * 1.4;
      context.beginPath();
      context.arc(random() * size, random() * size, radius, 0, Math.PI * 2);
      context.fill();
    }
    speckle(context, size, random, 900, 0.06, true);
  });
}

function grassCanvas() {
  return makeCanvas(256, (context, size) => {
    const random = seededRandom(1307);
    context.fillStyle = "#cdd3b4";
    context.fillRect(0, 0, size, size);
    for (let i = 0; i < 3200; i += 1) {
      const shade = 90 + Math.floor(random() * 90);
      context.strokeStyle = `rgba(${shade + 20},${shade + 30},${shade},${0.2 + random() * 0.3})`;
      context.lineWidth = 0.8 + random();
      const x = random() * size;
      const y = random() * size;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + (random() - 0.5) * 3, y - 2 - random() * 4);
      context.stroke();
    }
    speckle(context, size, random, 900, 0.1, true);
  });
}

function domeCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  const gradient = context.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#f4c46b");
  gradient.addColorStop(0.45, "#e8a749");
  gradient.addColorStop(0.78, "#c9823c");
  gradient.addColorStop(1, "#a9673a");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 256);
  const ribs = 20;
  for (let i = 0; i < ribs; i += 1) {
    const x = (i / ribs) * 512;
    context.fillStyle = "rgba(70,48,32,0.72)";
    context.fillRect(x, 0, 5, 256);
    context.fillStyle = "rgba(255,226,164,0.35)";
    context.fillRect(x + 5, 0, 3, 256);
  }
  const random = seededRandom(1409);
  for (let i = 0; i < 240; i += 1) {
    context.fillStyle = `rgba(255,240,200,${0.05 + random() * 0.1})`;
    context.fillRect(random() * 512, random() * 256, 2 + random() * 10, 1 + random() * 3);
  }
  return canvas;
}

function flagCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  context.fillStyle = "#2e6b4f";
  context.fillRect(0, 0, 32, 64);
  context.fillStyle = "#f1ede0";
  context.fillRect(32, 0, 32, 64);
  context.fillStyle = "#a83b31";
  context.fillRect(64, 0, 32, 64);
  context.fillStyle = "rgba(160,120,60,0.85)";
  context.beginPath();
  context.arc(48, 32, 5, 0, Math.PI * 2);
  context.fill();
  return canvas;
}

function radialShadowCanvas() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(
    size / 2, size / 2, 0, size / 2, size / 2, size / 2,
  );
  gradient.addColorStop(0, "rgba(42,40,32,0.34)");
  gradient.addColorStop(0.5, "rgba(42,40,32,0.2)");
  gradient.addColorStop(1, "rgba(42,40,32,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return canvas;
}

function skyCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  const gradient = context.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#aebfcb");
  gradient.addColorStop(0.42, "#cfd8d8");
  gradient.addColorStop(0.62, "#f0e6d3");
  gradient.addColorStop(0.8, "#e8dcc6");
  gradient.addColorStop(1, "#cbbfa9");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 256);
  const sun = context.createRadialGradient(150, 104, 0, 150, 104, 120);
  sun.addColorStop(0, "rgba(255,250,232,0.95)");
  sun.addColorStop(0.35, "rgba(255,241,207,0.5)");
  sun.addColorStop(1, "rgba(255,241,207,0)");
  context.fillStyle = sun;
  context.fillRect(0, 0, 512, 256);
  return canvas;
}

export function createMaterials(renderer) {
  const plaster = canvasTexture(plasterCanvas());
  const bump = canvasTexture(bumpCanvas(), { srgb: false });
  const stone = canvasTexture(stoneCanvas());
  const concrete = canvasTexture(concreteCanvas());
  const brick = canvasTexture(brickCanvas());
  const tezontle = canvasTexture(tezontleCanvas());
  const marble = canvasTexture(marbleCanvas());
  const talavera = canvasTexture(talaveraCanvas());
  const curtain = canvasTexture(curtainCanvas());
  const flatRoof = canvasTexture(flatRoofCanvas(), { repeat: [1, 1] });
  const tileRoof = canvasTexture(tileRoofCanvas(), { repeat: [1, 1] });
  const metalRoof = canvasTexture(metalRoofCanvas(), { repeat: [1 / 6, 1 / 6] });
  const paving = canvasTexture(pavingCanvas(), { repeat: [0.5, 0.5] });
  const plazaPaving = canvasTexture(pavingCanvas(), { repeat: [0.25, 0.25] });
  const asphalt = canvasTexture(asphaltCanvas());
  const grass = canvasTexture(grassCanvas(), { repeat: [0.16, 0.16] });
  const dome = canvasTexture(domeCanvas());
  const flag = canvasTexture(flagCanvas(), { repeat: [1, 1] });

  const envTexture = (() => {
    const texture = new THREE.CanvasTexture(skyCanvas());
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromEquirectangular(texture);
    texture.dispose();
    pmrem.dispose();
    return target.texture;
  })();

  const wall = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: plaster,
    bumpMap: bump,
    bumpScale: 0.35,
    roughness: 0.94,
    metalness: 0,
  });
  const stoneWall = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: stone,
    bumpMap: bump,
    bumpScale: 0.25,
    roughness: 0.9,
  });
  const concreteWall = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: concrete,
    bumpMap: bump,
    bumpScale: 0.2,
    roughness: 0.86,
  });
  const brickWall = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: brick,
    bumpMap: bump,
    bumpScale: 0.3,
    roughness: 0.93,
  });
  const tezontleWall = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: tezontle,
    bumpMap: bump,
    bumpScale: 0.5,
    roughness: 0.96,
  });
  const marbleWall = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: marble,
    roughness: 0.56,
    metalness: 0.02,
    envMapIntensity: 0.5,
  });
  const marblePlain = new THREE.MeshStandardMaterial({
    color: "#f2ebdf",
    map: marble,
    roughness: 0.56,
    metalness: 0.02,
    envMapIntensity: 0.5,
  });
  const stonePlain = new THREE.MeshStandardMaterial({
    color: "#d6c9b0",
    map: stone,
    bumpMap: bump,
    bumpScale: 0.2,
    roughness: 0.9,
  });
  const slatePlain = new THREE.MeshStandardMaterial({
    color: "#5f6b66",
    roughness: 0.62,
    metalness: 0.16,
    side: THREE.DoubleSide,
  });
  const talaveraWall = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: talavera,
    roughness: 0.5,
    envMapIntensity: 0.5,
  });
  const curtainWall = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: curtain,
    metalness: 0.55,
    roughness: 0.26,
    envMapIntensity: 1.7,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    roughness: 0.76,
  });
  // Instanced variants: no vertex colours on the geometry, colours come from
  // the instance attribute instead.
  const frameMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.76,
  });
  const roofProp = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.8,
    metalness: 0.05,
  });
  const bulkheadMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: plaster,
    bumpMap: bump,
    bumpScale: 0.2,
    roughness: 0.94,
  });
  const roofFlat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: flatRoof,
    roughness: 0.96,
  });
  const roofTile = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: tileRoof,
    bumpMap: bump,
    bumpScale: 0.3,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const roofMetal = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: metalRoof,
    roughness: 0.52,
    metalness: 0.18,
  });
  const roofSlate = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    map: flatRoof,
    roughness: 0.72,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });
  const windowGlass = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    metalness: 0.12,
    roughness: 0.3,
    envMapIntensity: 1.0,
  });
  const storefrontGlass = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    metalness: 0.42,
    roughness: 0.18,
    envMapIntensity: 1.7,
  });
  const frame = frameMaterial;
  const awning = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const asphaltMaterial = new THREE.MeshStandardMaterial({
    color: "#77756f",
    map: asphalt,
    roughness: 0.97,
    side: THREE.DoubleSide,
  });
  const sidewalkMaterial = new THREE.MeshStandardMaterial({
    color: "#e4dccd",
    map: paving,
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  const plazaMaterial = new THREE.MeshStandardMaterial({
    color: "#e6dcc9",
    map: plazaPaving,
    roughness: 0.94,
    side: THREE.DoubleSide,
  });
  const pathMaterial = new THREE.MeshStandardMaterial({
    color: "#dccfb8",
    map: paving,
    roughness: 0.98,
    side: THREE.DoubleSide,
  });
  const pedestrianMaterial = new THREE.MeshStandardMaterial({
    color: "#dfd3bd",
    map: paving,
    roughness: 0.96,
    side: THREE.DoubleSide,
  });
  const grassMaterial = new THREE.MeshStandardMaterial({
    color: "#9aaa7c",
    map: grass,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const gardenMaterial = new THREE.MeshStandardMaterial({
    color: "#a9b789",
    map: grass,
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const waterMaterial = new THREE.MeshStandardMaterial({
    color: "#3f6667",
    metalness: 0.35,
    roughness: 0.08,
    envMapIntensity: 2.2,
  });
  const stoneRim = new THREE.MeshStandardMaterial({
    color: "#cec4ae",
    roughness: 0.86,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: "#8b918d",
    metalness: 0.72,
    roughness: 0.36,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: "#7e6444",
    metalness: 0.7,
    roughness: 0.42,
  });
  const trunk = new THREE.MeshStandardMaterial({
    color: "#6a5541",
    roughness: 1,
  });
  const canopy = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.95,
    flatShading: true,
  });
  const people = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.92,
  });
  const carBody = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    metalness: 0.3,
    roughness: 0.36,
    envMapIntensity: 1.1,
  });
  const carGlass = new THREE.MeshStandardMaterial({
    color: "#2c383b",
    metalness: 0.5,
    roughness: 0.12,
    envMapIntensity: 1.4,
  });
  const lampMetal = new THREE.MeshStandardMaterial({
    color: "#404844",
    metalness: 0.55,
    roughness: 0.44,
  });
  const whitePaint = new THREE.MeshStandardMaterial({
    color: "#eee7d6",
    roughness: 0.9,
    side: THREE.DoubleSide,
    emissive: "#2e2b24",
    emissiveIntensity: 0.4,
  });
  const yellowPaint = new THREE.MeshStandardMaterial({
    color: "#d9c28a",
    roughness: 0.9,
  });
  const domeMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: dome,
    metalness: 0.36,
    roughness: 0.34,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });
  const flagMaterial = new THREE.MeshStandardMaterial({
    map: flag,
    side: THREE.DoubleSide,
    roughness: 0.9,
  });
  const railingGlass = new THREE.MeshStandardMaterial({
    color: "#a8bcbe",
    metalness: 0.45,
    roughness: 0.08,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    envMapIntensity: 1.9,
  });
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map: canvasTexture(radialShadowCanvas(), { repeat: [1, 1] }),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });

  return {
    envTexture,
    wall, stoneWall, concreteWall, brickWall, tezontleWall, marbleWall,
    talaveraWall, curtainWall, trim, roofFlat, roofTile, roofSlate, roofMetal,
    marblePlain, stonePlain, slatePlain,
    windowGlass, storefrontGlass, frame, awning, frameMaterial, roofProp, bulkheadMaterial,
    asphalt: asphaltMaterial,
    sidewalk: sidewalkMaterial,
    plaza: plazaMaterial,
    path: pathMaterial,
    pedestrian: pedestrianMaterial,
    grass: grassMaterial,
    garden: gardenMaterial,
    water: waterMaterial,
    stoneRim, metal, bronze, trunk, canopy, people, carBody, carGlass,
    lampMetal, whitePaint, yellowPaint, dome: domeMaterial, flag: flagMaterial,
    railingGlass,
    shadow: shadowMaterial,
  };
}
