import * as THREE from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { BELLAS_ARTES_ATTRIBUTION } from "./bellas-artes.js";

const WHITE = new THREE.Color(1, 1, 1);

function shouldSkip(object) {
  if (!object.visible) return true;
  if (object.isLight || object.isCamera) return true;
  if (object.userData?.noExport) return true;
  if (object.isLine || object.isLineSegments || object.isSprite) return true;
  return false;
}

function instanceMaterial(mesh) {
  const source = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const material = source.clone();
  material.vertexColors = true;
  material.color = new THREE.Color(1, 1, 1);
  material.bumpMap = null;
  material.bumpScale = 0;
  material.name = `${mesh.name || "detail"}-${source.name || "material"}`;
  return material;
}

/**
 * Flatten an InstancedMesh into a regular BufferGeometry with baked instance
 * colours.  GLB consumers vary in their support for EXT_mesh_gpu_instancing, so
 * the downloadable model keeps every instance as real geometry.
 */
function flattenInstancedMesh(mesh) {
  const geometry = mesh.geometry;
  const position = geometry.getAttribute("position");
  if (!position) return null;

  const normal = geometry.getAttribute("normal");
  const uv = geometry.getAttribute("uv");
  const baseColor = geometry.getAttribute("color");
  const index = geometry.getIndex();
  const count = mesh.count;
  const vertexCount = position.count;
  if (count === 0 || vertexCount === 0) return null;

  const totalVertices = count * vertexCount;
  const indicesPerInstance = index ? index.count : vertexCount;
  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const uvs = new Float32Array(totalVertices * 2);
  const colors = new Float32Array(totalVertices * 3);
  const indices = new Uint32Array(count * indicesPerInstance);

  const sourceColor = Array.isArray(mesh.material) ? mesh.material[0].color : mesh.material.color;
  const materialColor = (sourceColor || WHITE).clone();
  const instanceColor = mesh.instanceColor;
  const matrix = new THREE.Matrix4();
  const normalMatrix = new THREE.Matrix3();
  const vertex = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const color = new THREE.Color();

  let vertexOffset = 0;
  let indexOffset = 0;

  for (let instance = 0; instance < count; instance += 1) {
    mesh.getMatrixAt(instance, matrix);
    normalMatrix.getNormalMatrix(matrix);

    color.copy(materialColor);
    if (instanceColor) {
      color.multiply(new THREE.Color(
        instanceColor.getX(instance),
        instanceColor.getY(instance),
        instanceColor.getZ(instance),
      ));
    }

    for (let i = 0; i < vertexCount; i += 1) {
      const target = (vertexOffset + i) * 3;
      vertex.fromBufferAttribute(position, i).applyMatrix4(matrix);
      positions[target] = vertex.x;
      positions[target + 1] = vertex.y;
      positions[target + 2] = vertex.z;

      if (normal) {
        direction.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize();
        normals[target] = direction.x;
        normals[target + 1] = direction.y;
        normals[target + 2] = direction.z;
      } else {
        normals[target + 1] = 1;
      }

      if (uv) {
        uvs[(vertexOffset + i) * 2] = uv.getX(i);
        uvs[(vertexOffset + i) * 2 + 1] = uv.getY(i);
      }

      let red = color.r;
      let green = color.g;
      let blue = color.b;
      if (baseColor) {
        red *= baseColor.getX(i);
        green *= baseColor.getY(i);
        blue *= baseColor.getZ(i);
      }
      colors[(vertexOffset + i) * 3] = red;
      colors[(vertexOffset + i) * 3 + 1] = green;
      colors[(vertexOffset + i) * 3 + 2] = blue;
    }

    if (index) {
      for (let i = 0; i < index.count; i += 1) {
        indices[indexOffset + i] = index.getX(i) + vertexOffset;
      }
    } else {
      for (let i = 0; i < vertexCount; i += 1) {
        indices[indexOffset + i] = vertexOffset + i;
      }
    }

    vertexOffset += vertexCount;
    indexOffset += indicesPerInstance;
  }

  const result = new THREE.BufferGeometry();
  result.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  result.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  result.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  result.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  result.setIndex(new THREE.BufferAttribute(indices, 1));
  result.name = mesh.name || "instances";
  result.computeBoundingSphere();
  return new THREE.Mesh(result, instanceMaterial(mesh));
}

function cloneForExport(object, target) {
  if (!object.isMesh || object.isInstancedMesh) return;
  const clone = object.clone();
  clone.name = object.name || clone.name;
  target.add(clone);
}

function exportGroup(group, target) {
  const clone = new THREE.Group();
  clone.name = group.name;
  clone.position.copy(group.position);
  clone.quaternion.copy(group.quaternion);
  clone.scale.copy(group.scale);
  for (const child of group.children) {
    if (shouldSkip(child)) continue;
    if (child.isInstancedMesh) {
      const flattened = flattenInstancedMesh(child);
      if (flattened) clone.add(flattened);
    } else if (child.isGroup) {
      exportGroup(child, clone);
    } else if (child.isMesh) {
      cloneForExport(child, clone);
    }
  }
  if (clone.children.length) target.add(clone);
}

export function buildExportRoot(scene) {
  const root = new THREE.Group();
  root.name = "BellasArtesPocketCity";
  root.userData = {
    title: "Palacio de Bellas Artes — Pocket City",
    units: "meters",
    source: "OpenStreetMap contributors (ODbL) + photogrammetry + procedural architecture",
    attribution: {
      palacio: BELLAS_ARTES_ATTRIBUTION,
      openStreetMap: {
        credit: "© OpenStreetMap contributors",
        license: "ODbL 1.0",
        url: "https://www.openstreetmap.org/copyright",
      },
    },
  };

  for (const child of scene.children) {
    if (shouldSkip(child)) continue;
    if (child.isInstancedMesh) {
      const flattened = flattenInstancedMesh(child);
      if (flattened) root.add(flattened);
    } else if (child.isGroup) {
      exportGroup(child, root);
    } else if (child.isMesh) {
      cloneForExport(child, root);
    }
  }

  return root;
}

function countTriangles(root) {
  let triangles = 0;
  let meshes = 0;
  root.traverse((object) => {
    if (!object.isMesh) return;
    meshes += 1;
    const geometry = object.geometry;
    if (!geometry) return;
    const index = geometry.getIndex();
    const position = geometry.getAttribute("position");
    if (index) triangles += index.count / 3;
    else if (position) triangles += position.count / 3;
  });
  return { triangles: Math.round(triangles), meshes };
}

export async function buildCityGlb(scene) {
  const root = buildExportRoot(scene);
  const stats = countTriangles(root);
  const exporter = new GLTFExporter();
  const data = await exporter.parseAsync(root, {
    binary: true,
    onlyVisible: true,
    maxTextureSize: 2048,
    trs: true,
  });
  if (!(data instanceof ArrayBuffer)) {
    throw new Error("GLTFExporter did not return a binary buffer");
  }
  return { buffer: data, ...stats };
}

export async function downloadCityGlb(scene, filename = "bellas-artes-pocket-city.glb") {
  const { buffer, triangles, meshes } = await buildCityGlb(scene);
  const blob = new Blob([buffer], { type: "model/gltf-binary" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 8000);
  return { bytes: buffer.byteLength, triangles, meshes };
}
