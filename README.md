# Bellas Artes — Pocket City

An interactive 3D pocket-city model of the Palacio de Bellas Artes, the eastern
edge of the Alameda Central, and the Torre Latinoamericana in the Centro
Histórico of Ciudad de México. The diorama is 400 m across (200 m radius) and
centres on `19.434242, -99.140864`.

![Preview of the Bellas Artes pocket city](preview.png)

## Run

```bash
npm install
npm run dev
```

Build a static site with `npm run build` and serve it with `npm run preview`.
The production output is written to `dist/`.

Drag to orbit and scroll to zoom. **Reset view** returns to the Alameda-side
hero view; **Light GLB** downloads the 5.7 MB Draco-compressed copy and
**Export GLB** generates the full binary glTF.

## Export

Two downloads are available in the lower-right corner:

- **Export GLB** bakes the live scene — instanced windows, trees, cars and street
  props are flattened into real geometry — and downloads
  `bellas-artes-pocket-city.glb` (~54 MB). Textures are embedded, no
  `EXT_mesh_gpu_instancing` extension is required, and the file opens in
  Blender, three.js, model-viewer and other glTF 2.0 tools. The screen-only
  contact shadows and page backdrop are left out; the board and plaque are
  included.
- **Light GLB** downloads a precompressed copy,
  `bellas-artes-pocket-city-draco.glb` (**5.7 MB**), generated from the same
  scene with `KHR_draco_mesh_compression` (Draco). It keeps the geometry,
  colours, materials and textures; the non-standard bump extension used for
  micro-relief is not preserved by the compressor. Viewers need Draco support
  (Blender, three.js, model-viewer and Babylon all provide it). The light file
  embeds the CC BY-NC-SA photogrammetry of the Palacio; see the credits below.

To regenerate the light file after changing the model, export the full GLB from
the app and run:

```bash
npx @gltf-transform/cli draco bellas-artes-pocket-city.glb public/bellas-artes-pocket-city-draco.glb
```

## Model

The city is built from the buildings, street network, parks and fountains in
OpenStreetMap. The Palacio de Bellas Artes uses a photogrammetry asset; the rest
of the architecture is procedural:

- **Landmarks.** The Palacio de Bellas Artes is the photogrammetry model
  [`bellasartes.glb`](public/bellasartes.glb): a four-tile aerial scan of the
  palace, cropped to its footprint, scaled and rotated to the OpenStreetMap
  envelope, converted from the baked unlit material to a lit material and set on
  a stone base. It carries the marble body, ribbed amber domes, west loggia,
  south portico, balustrade and barrel vaults of the real building. If the asset
  is missing or fails to load, the app falls back to the original procedural
  palace. The Torre Latinoamericana is modelled with its stone podium,
  glass-and-aluminium curtain wall, 44-storey shaft, observation gallery, sign
  band, stepped crown and lattice mast (182 m, antenna above 200 m). The Palacio
  Postal carries a cantera facade, mansard roof and clock tower; the Palacio de
  Minería its two courtyards; the Casa de los Azulejos a talavera-tiled skin;
  and the parish churches a tiled nave, crossing dome and bell tower.
- **Other buildings** use OpenStreetMap `height`, `building:levels`,
  `roof:shape`, `roof:colour` and `building:colour` tags where present. Heights,
  roof types and facade colours are inferred where the source is silent.
- **Facades** are generated: window bays with arched or rectangular openings,
  frames and sills, balconies, cornices, parapets, shopfronts and awnings.
  Rooftops receive water tanks (tinacos), stair bulkheads, AC units and
  antennas.
- **Streetscape** includes raised sidewalks and curbs, lane markings, zebra
  crossings, street lamps, cars, pedestrians, benches, flagpoles and fountains.
- **Trees** mix broadleaf canopy, jacaranda and cypress across the Alameda and
  the street verges.
- **Materials and light** are procedural (plaster, cantera, tezontle, marble,
  talavera, glass, tile, paving, grass and water textures) and lit by a warm
  directional sun, sky ambient, soft shadows and contact shading.

This is an architectural study, not a survey or construction document. Heights
and roof types without a matching OSM tag are inferred; the procedural
landmarks are stylised rather than measured models. The Palacio de Bellas Artes
model is photogrammetry, not a measured survey.

## Credits and licence

The Palacio de Bellas Artes photogrammetry is by **Miguel Bandera**:

- Title: *Palace of Fine Arts photogrammetry (aerial)*
- Source: [Sketchfab](https://sketchfab.com/3d-models/palace-of-fine-arts-photogrammetry-aerial-5eb98df6ad204542af3054071e3c4883)
- Licence: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- Changes: cropped to the palace footprint, scaled, rotated, converted to a lit
  material, and placed on a stone base.

The project is **non-commercial**. The model and its adaptations must not be
used commercially without the author's permission, and derivative works must be
shared under the same licence with attribution. The attribution is also embedded
in the scene extras of both exported GLB files. See
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for the full notice.

## Data

- Building footprints, streets, land use, trees, fountains and places:
  [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  ODbL 1.0. Extract downloaded 22 November 2026.
- Landmark dimensions: Palacio de Bellas Artes, 42.5 m to the roof and 53 m to
  the dome finial ([Wikipedia](https://es.wikipedia.org/wiki/Palacio_de_Bellas_Artes_%28Ciudad_de_M%C3%A9xico%29));
  Torre Latinoamericana, 182 m and 44 storeys
  ([Wikipedia](https://en.wikipedia.org/wiki/Torre_Latinoamericana)).
- Palacio de Bellas Artes photogrammetry: Miguel Bandera,
  [Sketchfab](https://sketchfab.com/3d-models/palace-of-fine-arts-photogrammetry-aerial-5eb98df6ad204542af3054071e3c4883),
  CC BY-NC-SA 4.0. Modified as described above; the source GLB is kept at
  `public/bellasartes.glb`.
- `tools/prepare_data.py` regenerates `src/city-data.json` from
  `data/osm-context.osm` (requires `shapely`).

The app bundles its data and does not make runtime requests to the source.
