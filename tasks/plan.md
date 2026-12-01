# Plan de implementación — Palacio de Bellas Artes desde `bellasartes.glb`

**Spec:** [SPEC-bellasartes-glb.md](../SPEC-bellasartes-glb.md) (aprobada 2026-12-01)  
**Proyecto:** `E:\AAD\3D\pocket3D\Latinogit`  
**Estado:** implementado y verificado (2026-12-01)

## 1. Resultado esperado

El Palacio de Bellas Artes del diorama pasa a ser el modelo fotogramétrico `bellasartes.glb`, recortado a su huella, escalado y orientado, con material iluminado, integrado en la escena, en la sombra de contacto y en las dos exportaciones. El Palacio procedural actual queda como fallback si el GLB no está disponible.

Decisiones ya cerradas: licencia CC-BY-NC-SA-4.0 aceptada; trabajo en `Latinogit`; sustitución completa con fallback; material iluminado; ambos GLB incluyen el modelo; recorte a la huella; crédito en footer/README/avisos; commit del activo y los cambios.

## 2. Lo que ya sabemos del activo

- `public/bellasartes.glb`, 10.9 MB, Sketchfab 15.68.0.
- 4 mallas / 4 materiales `KHR_materials_unlit` / 4 texturas de 1024² / 126 282 triángulos.
- Normales y UVs presentes; sin animaciones.
- Contiene el Palacio **más** una losa de terreno, plaza, coches y árboles perimetrales.
- Eje largo en Z; fachada principal hacia +Z; base plana.
- Bounding box normalizado (max 100): 75.16 × 39.6 × 100.
- Licencia: autor Miguel Bandera, Sketchfab, CC-BY-NC-SA-4.0.

## 3. Arquitectura y flujo

```
main.js
  ├─ muestra indicador de carga
  ├─ loadBellasArtes()  ──► GLTFLoader /bellasartes.glb (timeout 15 s)
  ├─ buildCity(scene, renderer, { bellasAsset })
  │    ├─ si hay asset: addBellasArtes() → recorte, alineación, material iluminado, base
  │    ├─ si no: buildBellasArtes() procedural (fallback)
  │    └─ resto de la ciudad sin cambios
  ├─ labelAnchor desde el modelo (o desde DATA.meta.label en fallback)
  └─ render loop
```

Componentes:

- **`src/bellas-artes.js` (nuevo)**: carga, normalización, recorte por triángulos, conversión a material iluminado, base y transformación final. Expone `loadBellasArtes()` y `addBellasArtes()`.
- **`src/main.js`**: arranque asíncrono, indicador de carga, timeout, fallback, label.
- **`src/city.js`**: firma `buildCity(scene, renderer, options)`; elige GLB o procedural; devuelve información del modelo y label.
- **`src/export.js`**: incluye el grupo importado (ya lo hace con mallas normales); añade atribución a los extras.
- **`index.html` / `style.css`**: indicador, crédito con enlaces, tamaño del GLB ligero.
- **`README.md` / `THIRD_PARTY_NOTICES.md`**: licencia, crédito y regeneración.
- **`public/bellas-artes-pocket-city-draco.glb`**: regenerar después del cambio.
- **`preview.png`**: captura final.

## 4. Orden de implementación

### Fase A — Recorte y base (independiente)

1. Cargar el GLB en un harness temporal (ya validado en la inspección).
2. Hornear las 4 geometrías a espacio de mundo, normalizar a ~100 unidades para estabilidad numérica.
3. Calcular la huella del edificio con los vértices por encima de un umbral de altura (percentiles para descartar árboles/coches) y un margen de 2–4 m.
4. Recortar triángulos contra 4 planos verticales con interpolación de posición/normal/UV; eliminar degenerados.
5. Determinar el nivel del suelo con un histograma de Y o inspección visual; recortar la parte inferior de la losa y añadir una base de piedra fina para ocultar los bordes abiertos.
6. Verificar en vistas superior/frontal que no quedan coches, árboles ni losa fuera del Palacio, y que escalinatas/pórtico se conservan.

**Salida:** función `cropAndPrepareBellas(gltf)` que devuelve un `Group` con la geometría recortada, su base y su bbox.

### Fase B — Material, escala y orientación

1. Convertir cada `MeshBasicMaterial` a `MeshStandardMaterial` con `map` sRGB, `roughness 0.9`, `metalness 0`, `envMapIntensity 0.4`; `castShadow/receiveShadow`.
2. Aplicar escala uniforme: `min(targetWidth / cropWidth, targetLength / cropLength)`, priorizando no invadir; centrar en el OBB OSM.
3. Rotar para alinear el eje largo con el OSM (≈ -2.3°) y la fachada +Z con el sur/Alameda; validar con capturas frontal y hero.
4. Apoyar la base en `GROUND`; ajustar la base de piedra y el contacto.
5. Verificar altura de cubierta ≈ 42.5 m y planta sin solaparse con vecinos.

**Salida:** `addBellasArtes(scene, asset, building)` devuelve `{ model, bounds, labelHeight }`.

### Fase C — Arranque, fallback y label

1. Añadir `loadBellasArtes(url, timeoutMs = 15000)` con `GLTFLoader.loadAsync`, `BASE_URL` y timeout; devuelve `null` si falla.
2. `main.js`: cargar el asset, mostrar “Cargando Palacio de Bellas Artes…”, construir la ciudad, ocultar el indicador; si falla, construir con fallback.
3. `city.js`: aceptar `options.bellasAsset`; si existe, `addBellasArtes`; si no, `buildBellasArtes`.
4. Evitar duplicados: no construir el procedural cuando el asset se usa; liberar geometrías del asset si falla la colocación.
5. Recalcular `labelAnchor` desde la caja del modelo; mantener nombre/detalle.

**Salida:** la app arranca con el Palacio real y cae al procedural si el archivo no está.

### Fase D — Integración visual

1. Capturas hero y primer plano; ajustar color/exposición del material iluminado para que la luz horneada no se duplique.
2. Revisar sombras proyectadas/recibidas, contacto, z-fighting con el suelo y la base.
3. Revisar que el recorte no deja árboles/coches ni bordes visibles; ajustar margen/base.
4. Verificar que no se ha movido ningún otro edificio ni el label.

**Salida:** capturas aprobadas de hero y detalle.

### Fase E — Exportaciones y licencia

1. `export.js`: añadir `attribution` al `userData` del root exportado; verificar que el grupo importado se incluye.
2. Exportar el GLB completo desde la app; comprobar 4 mallas nuevas, texturas y atribución.
3. Regenerar el GLB ligero con:

   ```bash
   npx @gltf-transform/cli draco bellas-artes-pocket-city.glb public/bellas-artes-pocket-city-draco.glb
   ```

4. Verificar con `DRACOLoader` que el Palacio se ve y que la atribución sobrevive.
5. Actualizar tamaño del ligero en `index.html` (`aria-label`/`title`), README y botón.
6. Añadir crédito en footer (con enlaces y `pointer-events`), README y `THIRD_PARTY_NOTICES.md`.

**Salida:** ambos GLB con el Palacio y la licencia; textos actualizados.

### Fase F — Verificación y commit

1. `npm run build`, `npm run dev`, capturas finales, consola limpia.
2. Probar fallback renombrando `public/bellasartes.glb`.
3. Verificar exportaciones y el GLB ligero.
4. Actualizar `preview.png` y README.
5. Revisar `git diff`, commit del activo (10.9 MB) + código + spec + avisos + preview.

## 5. Tareas con aceptación y verificación

| Id | Tarea | Aceptación | Verificación | Archivos |
|---|---|---|---|---|
| T1 | Hornear y normalizar geometrías | 4 mallas en un grupo, coordenadas estables ~100 u | Consola: bbox 75×40×100 aprox. | `src/bellas-artes.js` |
| T2 | Detectar y recortar la losa | Sin coches/árboles/losa fuera; escalinatas y pórtico intactos | Capturas top/frontal | `src/bellas-artes.js` |
| T3 | Base de piedra y nivel de suelo | Base oculta cortes; edificio apoyado, sin flotar/hundirse | Captura lateral; bbox Y | `src/bellas-artes.js` |
| T4 | Material iluminado | Mismas texturas; recibe luz/sombras; no se ve negro ni lavado | Hero + close-up | `src/bellas-artes.js` |
| T5 | Escala/orientación | Fachada al oeste/sur; altura 42.5 ±3 m; sin invadir vecinos | `Box3`, capturas | `src/bellas-artes.js` |
| T6 | Carga con timeout/fallback | Sin errores; si falta el GLB aparece el procedural | Renombrar asset | `src/bellas-artes.js`, `main.js` |
| T7 | Integración en la ciudad | Sin duplicados; resto igual | `scene`/capturas | `city.js`, `main.js` |
| T8 | Label desde el modelo | Etiqueta a altura correcta | Capturas | `main.js`, `city.js` |
| T9 | Atribución en export + docs | Crédito en footer/README/avisos/extras | Revisión + GLB JSON | `export.js`, `index.html`, `style.css`, `README.md`, `THIRD_PARTY_NOTICES.md` |
| T10 | GLB ligero regenerado | Incluye Palacio; carga con DRACOLoader; tamaño actualizado | Validador + visor | `public/*.glb`, `index.html`, `README.md` |
| T11 | Build/capturas/commit | Build limpio, capturas finales, commit | `npm run build`, `git status` | todo |

## 6. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| El recorte corta escalinatas o deja agujeros | Margen 3–4 m, base de piedra, revisión top/frontal; ajustar el rectángulo |
| Relación de aspecto del escaneo ≠ OSM | Escala uniforme por el ancho, dentro de la huella; documentar diferencia |
| Luz horneada + sol = doble sombra | `MeshStandardMaterial` con color/rugosidad ajustados; comparar capturas |
| Carga de 10.9 MB bloquea el arranque | Indicador, timeout 15 s, fallback; el asset se sirve local |
| GLB ligero obsoleto o más grande | Regenerar tras el export; actualizar textos; validar con DRACOLoader |
| Atribución perdida en el GLB | `root.userData.attribution`; verificar JSON del GLB y del ligero |
| Repo +10.9 MB | Commit aprobado; no incluir `dist/`; revisar `.gitignore` |
| Git sin usuario configurado | Comprobar antes del commit; si falta, no inventar identidad |

## 7. Checkpoints de verificación

- **CP1 (tras T1–T3):** modelo recortado y apoyado; capturas superior/frontal sin losa ni coches.
- **CP2 (tras T4–T5):** hero y close-up con escala/orientación correctas, material iluminado aceptable.
- **CP3 (tras T6–T8):** fallback probado, sin duplicados, label correcto.
- **CP4 (tras T9–T10):** GLB completo y ligero con Palacio, atribución y tamaños; footer/README.
- **CP5 (T11):** build, capturas finales, `preview.png`, commit.

## 8. Definición de terminado

- El Palacio visible es el GLB recortado; no hay restos procedurales.
- Escala, orientación, base y label cumplen las tolerancias de la spec.
- Fallback funcional y sin errores de consola.
- Ambos GLB incluyen el Palacio y la atribución; el ligero se regenera y carga.
- Crédito y licencia visibles y documentados.
- `npm run build` pasa; `preview.png` actualizado; commit creado.

## 9. Decisiones de implementación a afinar con capturas

No bloquean el plan; se resuelven en la implementación:

1. Margen exacto del recorte (2–4 m) y umbral de altura.
2. Nivel de suelo/altura de la base de piedra.
3. Valores de `color`, `roughness` y exposición del material iluminado.
4. Altura final del label.
5. Tamaño final del GLB ligero y su texto en la UI.
