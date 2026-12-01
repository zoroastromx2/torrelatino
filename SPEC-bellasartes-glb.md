# SPEC — Integrar `bellasartes.glb` como Palacio de Bellas Artes

**Estado:** implementada y verificada (2026-12-01)  
**Fecha:** 2026-12-01  
**Proyecto:** Bellas Artes — Pocket City (`E:\AAD\3D\pocket3D\Latinogit`)  
**Alcance:** una sola capacidad; no aplica mapa de capacidades (Fase 0).

## 0. Decisiones aprobadas (2026-12-01)

- Licencia **CC-BY-NC-SA-4.0 aceptada**, con atribución visible y aviso de no comercialidad.
- Se trabaja en **`Latinogit`**; el GLB ya está en `public/bellasartes.glb`.
- **Sustitución completa** del Palacio procedural, conservándolo como fallback.
- **Material iluminado** (`MeshStandardMaterial`) integrado con el sol de la escena.
- El Palacio fotogramétrico se incluye en **ambos GLB**; se regenera el ligero Draco.
- **Recorte a la huella del Palacio**: eliminar la losa de terreno, coches, árboles y plaza que rodean el edificio en el escaneo.
- Crédito en **footer + README + `THIRD_PARTY_NOTICES.md`**.
- Se **commitea** el activo de 10.9 MB y los cambios.

## 1. Decisiones confirmadas

Estas son las decisiones aprobadas; sustituyen a las suposiciones del borrador:

1. El proyecto objetivo es **`Latinogit`**; el activo ya está en `public/bellasartes.glb` y se commitea.
2. El modelo sustituye **completamente** al Palacio procedural actual. El código procedural se conserva únicamente como *fallback* si el GLB falla o no existe.
3. La huella de OSM del Palacio es la referencia de posición y orientación; el GLB se recorta, escala y rota para encajar en ella.
4. La licencia **CC-BY-NC-SA-4.0** está aceptada: el proyecto es no comercial, con atribución y compartir-igual.
5. Se mantiene el estilo del diorama; no se retocará la geometría del palacio ni se hará retopología más allá del recorte.
6. Las dos exportaciones (GLB completo y GLB ligero Draco) incluirán el palacio fotogramétrico y su atribución; el GLB ligero se regenerará.
7. No se añadirán dependencias de runtime más allá de los addons de `three` (`GLTFLoader`); el activo no está comprimido con Draco.
8. El objetivo principal es escritorio; el activo de 10.9 MB es aceptable.
9. Se recorta el escaneo a la huella del Palacio; la losa de terreno, la plaza, los coches y los árboles del perímetro se eliminan.
10. El crédito aparece en footer, README y `THIRD_PARTY_NOTICES.md`, y en los extras del GLB exportado.

> La decisión 4 es legal, no estética: el proyecto no puede ser comercial sin permiso del autor.

## 2. Objetivo

Sustituir el Palacio de Bellas Artes generado por código por el modelo fotogramétrico `bellasartes.glb`, colocado en su huella real del Centro Histórico, con escala/orientación correctas, integrándolo visualmente en el diorama y en las dos exportaciones, sin romper el resto de la ciudad ni el fallback.

**Historias de usuario**

- Como visitante, reconozco el Palacio real (fachada, cúpulas, escala) en la vista principal y al acercarme.
- Como visitante, no veo un palacio duplicado ni elementos procedurales atravesando el modelo.
- Como mantenedor, si el GLB falta o falla, la aplicación sigue funcionando con el Palacio procedural.
- Como usuario que exporta, obtengo el palacio real en el GLB completo y en el ligero, con la atribución correcta.

## 3. Activo: hechos verificados

| Dato | Valor |
|---|---|
| Archivo | `Latinogit/public/bellasartes.glb` |
| Tamaño | 10 958 684 bytes |
| Formato | glTF 2.0 binario, Sketchfab 15.68.0 |
| Contenido | `Palace of Fine Arts photogrammetry (aerial)` |
| Autor | Miguel Bandera — <https://sketchfab.com/miguelbandera> |
| Fuente | <https://sketchfab.com/3d-models/palace-of-fine-arts-photogrammetry-aerial-5eb98df6ad204542af3054071e3c4883> |
| Licencia declarada | **CC-BY-NC-SA-4.0** — <https://creativecommons.org/licenses/by-nc-sa/4.0/> |
| Mallas / primitivas | 4 / 4 |
| Triángulos | 126 282 |
| Vértices de upload | 179 169 |
| Materiales | 4, `KHR_materials_unlit`, `doubleSided`, `OPAQUE` |
| Texturas | 4 JPEG de 1024×1024 (~3.7 MB) |
| Animaciones / skins | 0 / 0 |
| Unidades | arbitrarias; el bounding box del grafo es enorme y requiere escala |
| Draco | no |
| Contenido real del escaneo | Palacio + losa de terreno, plaza, coches y vegetación perimetral |
| Orientación observada | eje largo en Z; fachada principal hacia +Z; base plana en Y=0 |
| Bounding box normalizado (max 100) | 75.16 × 39.6 × 100 (ancho × alto × largo) |

La inspección visual confirma que el escaneo **no es solo el palacio**: incluye una losa rectangular de terreno con coches, árboles y plaza. El recorte es obligatorio para que no invada la Alameda ni la ciudad procedural. La losa se cortará con planos verticales alrededor del edificio y se añadirá una base fina para ocultar los bordes abiertos.

La escala y la orientación se fijarán con una transformación única documentada. El modelo no incluye unidades métricas; el bounding box del grafo no es directamente utilizable.

Consecuencias directas:

- El modelo es **fotogrametría con luz horneada**; su material original es *unlit* y se convertirá a material iluminado para integrarlo con el sol.
- La escala no es métrica. La orientación y la presencia de suelo/entorno deben comprobarse visualmente.
- La licencia **no permite uso comercial** y exige atribución y compartir-igual. Si el proyecto es comercial o se publica sin cumplir, este activo no se puede usar.

## 4. Requisitos funcionales

### FR-1 — Entrega y carga del activo

- Copiar el GLB a `public/bellasartes.glb`; servirlo con Vite en desarrollo y copiarlo a `dist` en build.
- Cargarlo con `GLTFLoader` de `three/addons`, sin red externa en runtime.
- No usar Draco para este activo.
- Configurar `texture.colorSpace = THREE.SRGBColorSpace` y anisotropía razonable.
- No bloquear el render para siempre si el archivo tarda: timeout de 15 s.

### FR-2 — Arranque y fallback

- `main.js` carga el activo y espera el resultado antes de construir la ciudad (o construye sin él si falla).
- Mostrar un indicador breve de carga (texto accesible, no un spinner pesado) mientras se espera.
- Si la carga falla, hace timeout o el archivo no existe: construir el Palacio procedural actual y continuar; advertir en consola, sin errores visibles.
- Nunca debe haber dos palacios visibles a la vez.

### FR-3 — Recorte y alineación con la huella OSM

- Referencia: la huella del edificio `Palacio de Bellas Artes` en `src/city-data.json`, con su *oriented bounding box* (centro, ejes, largo, ancho): 112.85 × 76.22 m, centro ≈ (-41.89, -136.53), eje largo ≈ -87.7°.
- **Recorte primero, alineación después.** Antes de escalar, eliminar la losa de terreno, plaza, coches y árboles perimetrales:
  - Estimar la huella del edificio a partir de los vértices por encima de ~3 m de altura (el suelo y los vehículos quedan por debajo).
  - Construir un rectángulo de recorte de esa huella + 2–4 m de margen; cortar los triángulos fuera de él con planos verticales y conservar el suelo interior como plataforma.
  - Añadir una base fina de piedra bajo el recorte para ocultar los bordes abiertos de la losa y apoyar el modelo en `GROUND`.
- Aplicar una **escala uniforme** al recorte para encajar en la huella OSM. Si la relación de aspecto del recorte difiere de la OSM, priorizar el ancho para no invadir los edificios vecinos y documentar la diferencia; no deformar el modelo.
- La fachada principal observada está en **+Z**; rotarla para que mire hacia el sur/la Alameda y su eje largo coincida con el eje largo de la OSM (≈ -2.3° de corrección). Verificarlo con capturas frontales.
- La base debe apoyarse en `GROUND` sin flotar ni hundirse.
- Altura objetivo: 42.5 m de cubierta, tolerancia ±3 m; el remate de cúpulas puede llegar a ~53 m.
- Huella horizontal: sin invadir de forma visible los edificios vecinos; tolerancia de posición ±3 m y de tamaño ±10 % si el recorte no reproduce exactamente la relación OSM.
- Toda la transformación (recorte, escala, rotación, traslación) se almacena en una constante documentada de `src/bellas-artes.js`.

### FR-4 — Integración visual

- El modelo debe conservar su textura horneada y ser reconocible.
- **Decisión aprobada: material iluminado.** Convertir cada `MeshBasicMaterial` del GLB a `MeshStandardMaterial`:
  - `map` original en `SRGBColorSpace`, `roughness ≈ 0.88–0.92`, `metalness = 0`, `envMapIntensity ≈ 0.4`.
  - Conservar `DoubleSide` si es necesario para evitar agujeros en la fotogrametría.
  - `castShadow = true` y `receiveShadow = true`; añadir la sombra de contacto suave del Palacio.
- Ajustar `color`/exposición lo mínimo para que la iluminación horneada no se duplique ni desentone; comparar hero y primer plano.
- Evitar z-fighting con el suelo, la base y la sombra de contacto; ajustar `polygonOffset` o altura si hace falta.
- No modificar los demás edificios, calles o el resto de hitos.

### FR-5 — Eliminación del palacio procedural

- Cuando el GLB está disponible, no ejecutar `buildBellasArtes(...)`.
- El código procedural se mantiene como fallback, no se borra.
- Eliminar el ancla/label actual basada solo en `DATA.meta.label.height`; recalcularla desde el modelo cargado (parte superior) o un valor derivado.

### FR-6 — Exportaciones

- El GLB completo (`Export GLB`) debe incluir el palacio fotogramétrico recortado (4 mallas), sus texturas, la base y la atribución.
- El GLB ligero (`Light GLB`) debe regenerarse desde el GLB completo con Draco y verificarse con `DRACOLoader`.
- Actualizar el tamaño mostrado en `index.html` (`aria-label`, `title`), README y cualquier texto que diga “3.2 MB”.
- Añadir la atribución a los `extras` de la escena exportada (autor, título, fuente, licencia, cambios: recortado/escalado/rotado).
- No incluir sombras de contacto o planos de pantalla en la exportación.
- El GLB ligero debe conservar la atribución y cargar el Palacio con la misma geometría recortada.

### FR-7 — Licencia y atribución

- Mostrar crédito visible en la UI (footer de créditos) y en README:
  “Palacio de Bellas Artes 3D: Miguel Bandera — Sketchfab — CC BY-NC-SA 4.0”.
- Crear `THIRD_PARTY_NOTICES.md` con autor, título, URL, licencia, cambios realizados y enlace al texto legal.
- Mantener el aviso de OSM.
- Si el proyecto se usa comercialmente, **no usar este activo** sin permiso del autor; sustituirlo o eliminarlo.

### FR-8 — Rendimiento y calidad

- Presupuesto: añadir ≲ 130k triángulos y ≲ 25 MB de VRAM de texturas al baseline.
- Evitar descargas repetidas en la misma sesión (caché del navegador).
- El tiempo de carga local no debe superar ~2 s; en producción, mostrar el indicador si tarda más de ~300 ms.
- Sin errores de consola; sin conflictos de profundidad visibles.

### FR-9 — Documentación

- README: qué activo se usa, licencia, crédito, cómo se alinea, cómo se regenera el GLB ligero.
- Spec actualizada si cambia alguna decisión aprobada (recorte, escala, material, exportación).

## 5. Comandos

```bash
npm install
npm run dev                 # http://localhost:5173 (o el puerto configurado)
npm run build               # genera dist/
npm run preview             # sirve dist/
node --check src/bellas-artes.js
node --check src/city.js
node --check src/main.js

# Regenerar el GLB ligero después de exportar el completo:
npx @gltf-transform/cli draco bellas-artes-pocket-city.glb public/bellas-artes-pocket-city-draco.glb
```

No hay suite de tests automatizada. La verificación es build + navegador headless + inspección visual y de consola.

## 6. Estructura del proyecto

```
src/
  main.js          → arranque, carga del activo, render loop, UI
  city.js          → ensamblado de la ciudad; elige GLB o fallback
  bellas-artes.js  → NUEVO: loadBellasArtes(), alignment y aplicación del modelo
  landmarks.js     → palacio procedural (fallback) y otros hitos
  detail.js        → fachadas y utilidades
  materials.js     → texturas/materiales
  export.js        → exportación GLB; atribución en extras
  style.css        → indicador de carga, crédito
public/
  bellasartes.glb  → NUEVO: activo copiado
  bellas-artes-pocket-city-draco.glb → regenerar
index.html         → indicador de carga, crédito, botones
README.md
THIRD_PARTY_NOTICES.md → NUEVO
SPEC-bellasartes-glb.md → este documento
```

## 7. Estilo de código

Módulos ES, 2 espacios, comillas dobles, punto y coma, nombres `camelCase`, funciones exportadas con nombre. Mantener la separación `main`/`city`/`detail` existente. Ejemplo de la interfaz prevista:

```js
// src/bellas-artes.js
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export async function loadBellasArtes(url, timeoutMs = 15000) {
  // ...
}

export function placeBellasArtes(scene, model, building, options = {}) {
  // ...
}
```

No introducir frameworks de estado ni dependencias nuevas para esta capacidad.

## 8. Estrategia de verificación

1. **Build:** `npm run build` sin errores; el GLB aparece en `dist/`.
2. **Desarrollo:** `npm run dev`; consola sin errores 404/errores JS.
3. **Capturas:** vista hero (oeste/Alameda) y primer plano del palacio; comparar con la referencia y con el estado anterior.
4. **Alineación numérica:** comprobar con `Box3` que la huella y la altura quedan dentro de las tolerancias; revisar que la base toca el suelo.
5. **Duplicados:** confirmar que no hay mallas del palacio procedural visibles; `renderer.info` y `scene` coherentes.
6. **Fallback:** renombrar temporalmente `bellasartes.glb` → debe aparecer el palacio procedural y no romperse nada.
7. **Exportaciones:** GLB completo incluye 4 mallas nuevas y atribución; el ligero se regenera, contiene `KHR_draco_mesh_compression` y carga con `DRACOLoader`.
8. **Licencia:** crédito visible, README y `THIRD_PARTY_NOTICES.md` correctos.
9. **Rendimiento:** sin caída perceptible en la vista hero; revisar `renderer.info` y memoria de texturas.
10. **Regresión:** resto de hitos (Torre, Postal, iglesias, Minería, etc.), botones y exportación completa siguen funcionando.

## 9. Límites

- **Siempre:** ejecutar build antes de terminar; mantener atribución OSM y del activo; conservar el fallback; verificar capturas; documentar cambios; mantener el recorte dentro de la huella.
- **Preguntar primero:** añadir dependencias; cambiar la cámara hero o la UI más allá del crédito/indicador; publicar o desplegar; modificar la licencia o el crédito.
- **Nunca:** usar el activo comercialmente sin permiso; eliminar metadatos o avisos de licencia; borrar el fallback; modificar otros hitos o los datos OSM para “hacer sitio”; commitear secretos.

## 10. Criterios de aceptación

- [ ] En desarrollo y en producción, el Palacio de Bellas Artes visible es `bellasartes.glb` recortado.
- [ ] No hay palacio procedural duplicado ni domos/muros procedurales atravesando el modelo.
- [ ] El recorte elimina la losa, coches y árboles perimetrales; el palacio conserva escalinatas y pórtico.
- [ ] La base no flota ni se hunde; no invade de forma visible los edificios vecinos; la fachada mira hacia la Alameda.
- [ ] La altura de cubierta queda en 42.5 m ±3 m y la posición ±3 m; la diferencia de proporciones está documentada.
- [ ] El fallback procedural funciona si el GLB no carga y no hay errores de consola.
- [ ] `npm run build` pasa y `dist/` contiene el activo.
- [ ] El GLB completo y el ligero incluyen el palacio; el ligero se regenera y carga con `DRACOLoader`.
- [ ] Crédito visible en UI, README y `THIRD_PARTY_NOTICES.md`; atribución en los extras del GLB exportado.
- [ ] El activo y los cambios están commiteados; no se usa en un contexto comercial sin permiso.
- [ ] Documentación y `preview.png` actualizados.

## 11. Decisiones resueltas y riesgos de implementación

**Resueltas:** licencia aceptada; proyecto `Latinogit`; sustitución completa con fallback; material iluminado; palacio en ambos GLB y regeneración del ligero; recorte a la huella; crédito en footer/README/avisos; commit del activo y los cambios.

**Riesgos a vigilar durante la implementación:**

1. **Recorte.** La losa incluye coches, árboles y plaza; el rectángulo de corte debe conservar escalinatas, pórtico y curvas del palacio. Riesgo de agujeros en los bordes → base fina que los oculte.
2. **Relación de aspecto.** El recorte (≈75:100) y la huella OSM (76:113) no coinciden; se prioriza el ancho y se documenta la diferencia. No deformar.
3. **Iluminación.** La textura ya trae luz horneada; el sol puede duplicar sombras. Ajustar color/exposición con capturas.
4. **Peso y carga.** 10.9 MB + texturas; usar indicador, timeout y fallback. No bloquear el primer render más de lo necesario.
5. **Exportaciones.** El GLB completo crecerá y el ligero cambiará de tamaño; regenerar y actualizar textos. La atribución debe sobrevivir a gltf-transform.
6. **Git.** El activo de 10.9 MB se commitea; revisar que no entre en `dist` por error.

## 12. Fuera de alcance

- Retopología, limpieza UV, *de-lighting* o reconstrucción de texturas del escaneo.
- Animación, USDZ, AR o impresión 3D.
- Asesoría legal sobre la licencia; solo se documenta y se respeta.
- Rediseño de la cámara, la UI o los demás hitos.
- Cambios en los datos OSM o en `tools/prepare_data.py`.

## 13. Siguiente paso

La spec está aprobada e implementada. El plan técnico y la lista de tareas están en `tasks/plan.md` y `tasks/todo.md`; el commit incluye el activo, el código, la spec y los avisos.

## 14. Resultado de la implementación

- **Carga:** `src/bellas-artes.js` carga `public/bellasartes.glb` con `GLTFLoader`, timeout de 15 s y fallback procedural verificado (renombrando el GLB).
- **Recorte:** las cuatro mallas se hornean a espacio de mundo, se normalizan, se recortan con planos verticales sobre la huella de muros superiores (margen asimétrico de 0,6–3,8 m) y se corta la losa de terreno por encima del nivel detectado. La base de piedra oculta los bordes.
- **Alineación:** escala uniforme, rotación al eje OSM y centro en el OBB. Resultado: ~77 × 116,6 m de planta y ~45 m de altura, dentro de las tolerancias de la spec.
- **Aspecto:** material `MeshStandardMaterial` iluminado, textura base sRGB, sombras y relleno direccional suave; el Palacio es reconocible en hero y primer plano.
- **Exportaciones:** GLB completo de **53,68 MB / 535 310 triángulos**; GLB ligero Draco de **5,74 MB**, verificado con `DRACOLoader`. Ambos conservan la atribución en los extras de la raíz.
- **Licencia y crédito:** footer de la UI, README, `THIRD_PARTY_NOTICES.md` y extras del GLB; aviso de uso no comercial.
- **Build:** `npm run build` y `npm run preview` verificados; el GLB y el archivo ligero están en `dist/`.
- **Cierre:** commit final incluido en este cambio (activo, código, spec, tareas, avisos y preview).
