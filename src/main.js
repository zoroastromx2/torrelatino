import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildCity, DATA } from "./city.js";
import { loadBellasArtes } from "./bellas-artes.js";
import { buildCityGlb, downloadCityGlb } from "./export.js";
import "./style.css";

const canvas = document.querySelector("#scene");
const landmarkLabel = document.querySelector("#landmark-label");
const resetButton = document.querySelector("#reset-view");
const exportButton = document.querySelector("#export-model");
const exportLabel = exportButton?.querySelector("span");
const compassNeedle = document.querySelector("#compass-needle");
const loadingElement = document.querySelector("#loading");

document.querySelector("#coordinate-lat").textContent =
  `${DATA.meta.latitude.toFixed(5)}° N`;
document.querySelector("#coordinate-lon").textContent =
  `${Math.abs(DATA.meta.longitude).toFixed(5)}° W`;
if (DATA.meta.label) {
  landmarkLabel.querySelector(".label-name").textContent = DATA.meta.label.name;
  landmarkLabel.querySelector(".label-detail").textContent = DATA.meta.label.detail;
}

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearAlpha(0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  31,
  window.innerWidth / window.innerHeight,
  20,
  2600,
);

const cameraTarget = new THREE.Vector3(-10, 30, -20);
const cameraHome = new THREE.Vector3(-560, 380, 520);
camera.position.copy(cameraHome);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(cameraTarget);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 260;
controls.maxDistance = 1150;
controls.minPolarAngle = 0.32;
controls.maxPolarAngle = 1.4;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.7;
controls.update();

const bellasAsset = await loadBellasArtes();
const city = buildCity(scene, renderer, { bellasAsset });
loadingElement?.classList.add("is-hidden");
scene.environment = city.materials.envTexture;
scene.environmentIntensity = 0.22;

scene.add(new THREE.HemisphereLight("#f8efdc", "#5d5649", 0.26));

const sun = new THREE.DirectionalLight("#fff0d0", 2.85);
sun.position.set(-260, 350, 310);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.camera.left = -285;
sun.shadow.camera.right = 285;
sun.shadow.camera.top = 285;
sun.shadow.camera.bottom = -285;
sun.shadow.camera.near = 60;
sun.shadow.camera.far = 1200;
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.55;
sun.shadow.radius = 3;
scene.add(sun);

const fill = new THREE.DirectionalLight("#d7e6e6", 0.24);
fill.position.set(340, 220, -300);
scene.add(fill);

const bounce = new THREE.DirectionalLight("#e7c7a1", 0.18);
bounce.position.set(180, 70, 360);
scene.add(bounce);

const palaceFill = new THREE.DirectionalLight("#ffe7cc", 0.55);
palaceFill.position.set(-320, 140, -80);
palaceFill.castShadow = false;
scene.add(palaceFill);

const modelLabel = city.bellas?.label;
const labelAnchor = new THREE.Vector3(
  modelLabel?.x ?? DATA.meta.label?.x ?? 0,
  modelLabel?.y ?? (DATA.meta.label?.height ?? 0) + 24,
  modelLabel?.z ?? DATA.meta.label?.z ?? 0,
);
let resetAnimation = null;

function updateLandmarkLabel() {
  const projected = labelAnchor.clone().project(camera);
  const width = window.innerWidth;
  const height = window.innerHeight;
  const x = (projected.x * 0.5 + 0.5) * width;
  const y = (-projected.y * 0.5 + 0.5) * height;
  const visible =
    projected.z > -1 &&
    projected.z < 1 &&
    x > 20 &&
    x < width - 20 &&
    y > 80 &&
    y < height - 30;
  landmarkLabel.style.left = `${x}px`;
  landmarkLabel.style.top = `${y - 52}px`;
  landmarkLabel.style.opacity = visible ? "1" : "0";
}

function updateCompass() {
  if (!compassNeedle) return;
  const center = new THREE.Vector3(0, 0, 0).project(camera);
  const north = new THREE.Vector3(0, 0, -120).project(camera);
  const dx = (north.x - center.x) * window.innerWidth;
  const dy = (north.y - center.y) * window.innerHeight;
  compassNeedle.style.transform = `rotate(${Math.atan2(dx, dy)}rad)`;
}

function animateReset(now) {
  if (!resetAnimation) return;
  const elapsed = Math.min(1, (now - resetAnimation.start) / 700);
  const eased = 1 - Math.pow(1 - elapsed, 3);
  camera.position.lerpVectors(resetAnimation.fromPosition, cameraHome, eased);
  controls.target.lerpVectors(resetAnimation.fromTarget, cameraTarget, eased);
  controls.update();
  if (elapsed >= 1) resetAnimation = null;
}

resetButton.addEventListener("click", () => {
  resetAnimation = {
    start: performance.now(),
    fromPosition: camera.position.clone(),
    fromTarget: controls.target.clone(),
  };
});

controls.addEventListener("start", () => {
  resetAnimation = null;
});

let exporting = false;
exportButton?.addEventListener("click", async () => {
  if (exporting || !exportLabel) return;
  exporting = true;
  exportButton.disabled = true;
  const original = exportLabel.textContent;
  exportLabel.textContent = "Preparing…";
  // Yield once so the button state paints before the geometry work starts.
  await new Promise((resolve) => window.setTimeout(resolve, 40));
  try {
    const { bytes } = await downloadCityGlb(scene);
    exportLabel.textContent = `${(bytes / (1024 * 1024)).toFixed(1)} MB · GLB`;
  } catch (error) {
    console.error("GLB export failed", error);
    exportLabel.textContent = "Export failed";
  } finally {
    window.setTimeout(() => {
      exportLabel.textContent = original;
      exportButton.disabled = false;
      exporting = false;
    }, 2600);
  }
});

function resize() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);

renderer.setAnimationLoop((time) => {
  controls.update();
  animateReset(time);
  updateLandmarkLabel();
  updateCompass();
  renderer.render(scene, camera);
});

window.__pocketCity = {
  scene,
  camera,
  controls,
  renderer,
  materials: city.materials,
  batches: city.batches,
  bellas: city.bellas,
  exportGlb: () => buildCityGlb(scene),
};
