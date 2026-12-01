# Todo — Palacio de Bellas Artes desde `bellasartes.glb`

Plan: [plan.md](plan.md) · Spec: [../SPEC-bellasartes-glb.md](../SPEC-bellasartes-glb.md)

## Fase A — Recorte y base

- [x] **T1. Hornear y normalizar el GLB**
  - Acceptance: 4 mallas en un grupo propio, geometrías en espacio de mundo, escala de análisis ~100 u, sin NaN.
  - Verify: log de `Box3` 75 × 40 × 100 aprox.; consola limpia.
  - Files: `src/bellas-artes.js`

- [x] **T2. Recortar la losa de terreno**
  - Acceptance: sin coches, árboles ni plaza fuera de la huella; escalinatas, pórtico y curvas conservados; sin triángulos degenerados.
  - Verify: capturas superior y frontal; comparar con la inspección.
  - Files: `src/bellas-artes.js`

- [x] **T3. Nivel de suelo y base de piedra**
  - Acceptance: el edificio apoya en la base; sin flotar/hundirse; bordes de corte ocultos.
  - Verify: captura lateral, `Box3` en Y.
  - Files: `src/bellas-artes.js`

## Fase B — Material, escala y orientación

- [x] **T4. Convertir a material iluminado**
  - Acceptance: mismas texturas, `MeshStandardMaterial`, sombras activas, sin lavado ni negro.
  - Verify: hero + close-up; comparar con textura original.
  - Files: `src/bellas-artes.js`

- [x] **T5. Escala, rotación y posición**
  - Acceptance: fachada hacia la Alameda/sur; altura de cubierta 42.5 ±3 m; sin invadir vecinos; centrado en el OBB OSM.
  - Verify: `Box3`, capturas frontal/hero, comprobación de solapes.
  - Files: `src/bellas-artes.js`

## Fase C — Arranque, fallback y label

- [x] **T6. Carga con timeout y fallback**
  - Acceptance: `loadBellasArtes` devuelve el asset o `null`; timeout 15 s; sin error visible; el procedural aparece si falta.
  - Verify: renombrar `public/bellasartes.glb` y recargar; consola.
  - Files: `src/bellas-artes.js`, `src/main.js`

- [x] **T7. Integrar en `buildCity`**
  - Acceptance: sin duplicados; resto de la ciudad sin cambios; GLB o fallback.
  - Verify: escena/`renderer.info`, capturas; comparar con baseline.
  - Files: `src/city.js`, `src/main.js`

- [x] **T8. Label dinámico**
  - Acceptance: etiqueta sobre el Palacio real, sin quedar dentro/bajo la cúpula.
  - Verify: captura hero; mover cámara.
  - Files: `src/main.js`, `src/city.js`

## Fase D — Integración visual

- [x] **T9. Ajuste visual**
  - Acceptance: palacio reconocible, luz coherente, sin z-fighting ni sombras raras.
  - Verify: hero y close-up; probar 2–3 orientaciones de cámara.
  - Files: `src/bellas-artes.js`, `src/main.js`

## Fase E — Exportaciones y licencia

- [x] **T10. Atribución en exportaciones y docs**
  - Acceptance: crédito en footer, README y `THIRD_PARTY_NOTICES.md`; atribución en extras del GLB.
  - Verify: revisar HTML/README/GLB JSON.
  - Files: `src/export.js`, `index.html`, `src/style.css`, `README.md`, `THIRD_PARTY_NOTICES.md`

- [x] **T11. GLB completo y ligero**
  - Acceptance: el completo incluye las 4 mallas; el ligero se regenera, carga con `DRACOLoader` y conserva la atribución; tamaños actualizados.
  - Verify: exportar, comprimir con `@gltf-transform/cli`, validar JSON y visor.
  - Files: `public/bellasartes.glb`, `public/bellas-artes-pocket-city-draco.glb`, `index.html`, `README.md`

## Fase F — Cierre

- [x] **T12. Build, capturas y regresión**
  - Acceptance: `npm run build` limpio; `preview.png` final; resto de hitos y botones OK.
  - Verify: build, Chrome headless, `git status`.
  - Files: `preview.png`, docs

- [x] **T13. Commit**
  - Acceptance: activo + código + spec + avisos + preview commiteados; sin `dist/` ni temporales.
  - Verify: `git status`, `git show --stat`.
  - Files: todo el cambio
