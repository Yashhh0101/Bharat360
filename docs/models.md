# Bharat360 3D assets

## What is included

The build serves 30 local binary glTF 2.0 files from [public/models](../public/models). [MODEL_MANIFEST.json](../MODEL_MANIFEST.json) records author, licence, source, method, file size, SHA-256 and triangle count per asset. These files total 24,509,288 bytes. The viewer loads the selected model on demand.

| Coverage | Count | Interpretation |
| --- | ---: | --- |
| Verified survey or photogrammetry replicas | 0 | No authenticated, redistributable scan of a featured site was obtained. |
| Named landmark illustrations | 18 | AI-generated GLBs from Mint. All 18 correspond to imported destinations. |
| Geographic reconstructions | 4 | India Gate, Lotus Temple, Amber Fort and a second Taj Mahal model. Site plans follow map geometry. Details and missing heights are estimated. |
| Shared category dioramas | 8 | Beach, mountain, lake, garden, café, forest, heritage and waterfall. |

There are 21 distinct destinations with individual models. The Taj Mahal has both a landmark illustration and a geographic site view. The eight dioramas serve other places by category. Their labels explicitly identify them as illustrative. None of the models should be used for measurements or access planning.

## Controls

Drag or use one finger to rotate. Use the mouse wheel, pinch gesture or plus and minus buttons to zoom. Right-drag, use two fingers, switch on pan mode or focus the canvas and use the arrow keys to move the view. Home resets the camera. The controls also provide top view, continuous orbit, day, evening and night lighting, graphics quality, fullscreen and surroundings. Surroundings switch to a wider view for geographic models and show a display base for illustrative models. The navigation arrow on the Taj Mahal opens its geographic reconstruction.

The India explorer loads the 36 state and territory shapes from [states.geojson](../public/maps/states.geojson). The renderer extrudes boundaries in an equirectangular projection with a 22° standard parallel. Relief shading is georeferenced. Extrusion depth and selection lift are UI effects. Small union territories have extra clickable markers. An SVG selector and the separate region list remain available without WebGL 2. The model panel shows a map link if WebGL or a GLB is unavailable.

## Sources and rights

### Mint

The [Mint public catalog](https://github.com/mintdotgg/free-3d-models) and the [Indian cultural architecture collection](https://mint.gg/free-3d-models/collection/indian-cultural-architecture) publish AI-generated illustrations under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Commercial use, adaptation and redistribution are allowed without mandatory attribution. [The pinned catalog subset](../scripts/mint_catalog.json) contains each model's canonical page, download URL, original hash, publication date, byte count and triangle count. A representative page is [Taj Mahal](https://mint.gg/free-3d-models/taj-mahal).

The 18 original downloads totaled 59,646,740 bytes. The web copies total 20,826,032 bytes. Meshoptimizer reorders triangles and vertices for the cache. The build uses 16-bit indices and resizes the embedded material maps with Sharp. The image edge defaults to 1,024 pixels, or 512 pixels for the occlusion, roughness and metalness map. Mesh triangle counts stay unchanged. The files work with Three.js GLTFLoader without a hosted decoder or separate texture fetches.

The publisher-generated architecture has approximate shapes and details. This is particularly apparent in latticework, small carvings and some roof profiles. The Khajuraho illustration represents a temple motif within the group of monuments.

### Geographic data and reconstructed scenery

The [geographic extract](../data/model-footprints.json) includes 533 ways with selected tags from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), retrieved via [Overpass](https://overpass-api.de/) with base timestamp 2026-12-16T09:50:36Z. The extract and derived geographic GLBs are made available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Preserve these credits, licence and access to the extract when distributing this work. The data file contains the recorded origin of each scene, individual way IDs, tags and longitude/latitude pairs. The code for reproducing the derived files is in [build-scenes.mjs](../scripts/build-scenes.mjs).

The generator converts coordinates to metres around each site and builds a local plan. It uses available building heights, levels and sloped roof tags. It extrudes selected footprints and constructs nearby paths, gardens, walls and water features from the available ways. It estimates heights and widths where tags are missing. India Gate's arch and cornices are original geometry placed on the mapped footprint. The Taj model uses the mapped plinth, tomb and minaret locations with estimated porches, cupolas and trim informed by the [official architectural overview](https://www.tajmahal.gov.in/the-taj-interiors.aspx) and [exterior description](https://www.tajmahal.gov.in/the-taj-exteriors.aspx). Lotus Temple roof pieces use mapped slope tags. Amber Fort has a partial layout of mapped walls and buildings. The local ground is flat. Surroundings and roof details are incomplete.

The eight category GLBs are original procedural compositions from the same generator. They use no externally sourced meshes or textures.

The India map uses [Natural Earth shaded relief at 1:50m, v3.2.0](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/), by Tom Patterson, Nathaniel Vaughn Kelso and contributors. [Public-domain terms](https://www.naturalearthdata.com/about/terms-of-use/) allow modification, redistribution and commercial use. The source [SR_50M.zip](https://naturalearth.s3.amazonaws.com/50m_raster/SR_50M.zip) contains a 30-pixels-per-degree raster. The web version uses the area from 66° to 100° E, 4° to 40° N, with contrast adjustment and WebP compression. The administrative geometry is documented separately in [geography.md](geography.md).

### Other sources evaluated

The supplied [Simpoly India Gate listing on Fab](https://www.fab.com/listings/06306e01-c286-4b39-ad4f-bb80d0deefd8) described a low-poly model by Premisul with free GLB, glTF and USDZ downloads. The public licence field showed a dash. Standalone web redistribution could not be confirmed, so the package uses an original geographic reconstruction. No purchase, login or extraction from a web viewer was used.

[Sketchfab](https://sketchfab.com/tags/tajmahal) has individual creator licences and authenticated download requirements. [Open Heritage 3D](https://openheritage3d.org/data), [Smithsonian 3D](https://3d.si.edu/) and [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:STL_files_of_buildings) did not yield a verified, readily reusable scan of the priority landmarks during this build. [Project Tirtha](https://smlab.niser.ac.in/project/tirtha/models/India__Maharashtra__Pune__Parvati_Temple/9sHboFbEMaS9QT8j/) lists non-commercial restrictions. These sources are excluded from the shipped models.

## Rebuilding

Run from the project root with the project's Node dependencies installed and Python 3.11 or newer. Runtime viewing needs no external key or model download.

~~~sh
npm ci
python scripts/fetch_3d_models.py --max-mb 80
python scripts/optimize_models.py --edge 1024
python scripts/generate_procedural_models.py
npm run import
~~~

The download and optimization scripts accept an optional space-separated list of IDs. The first script validates host, declared licence, GLB header, buffer bounds, original file length, faces and pinned SHA-256. It downloads to .local/models, resumes interrupted transfers, retries with backoff and logs failures to .local/models/errors.json. A source checksum failure requires reviewing the new version. The procedural generator needs only the bundled extract and npm dependencies.

To refresh the geographic extract, run this small query once using an authorized Overpass endpoint, save its JSON response, then pass the file to the generator. Use a self-hosted service for large batches.

~~~overpass
[out:json][timeout:45];
(
  way(around:325,27.175144,78.042136);
  way(around:260,28.612912,77.229520);
  way(around:330,26.9855,75.8513);
  way(around:235,28.553492,77.258826);
);
out geom;
~~~

~~~sh
python scripts/generate_procedural_models.py --overpass path/to/overpass.json
~~~

Review any changed way IDs, shapes and generated placement before publishing an update. Reimport the manifest and rebuild the web application after changes.

## Validation

The [per-file validation report](../data/reports/validated-models.json) was generated with Khronos glTF Validator 2.0.0-dev.3.10. All 30 files had zero errors. Each Mint file had one MESH_PRIMITIVE_GENERATED_TANGENT_SPACE warning. Three.js generates the tangent space at runtime for normal mapping, so lighting may vary with another renderer. The 12 locally generated GLBs had no warnings. All final file lengths and SHA-256 values matched the manifest.

An isolated Playwright run with Chrome and SwiftShader rendered the map, selected Uttar Pradesh, exercised Taj Mahal zoom, rotation and evening lighting, and rendered the Delhi, Agra and Amber geographic models, the other three featured destinations, Red Fort, Qutub Minar and a forest diorama. Software rendering is useful for visual checks and does not establish a mobile performance score.
