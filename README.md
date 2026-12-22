# NX-1 architectural tour

An independent, illustrative study of a 4.5 MW compute zone. The building and equipment models are procedural. The Model data panel documents references, assumed tolerances, sizing limits and a sample thermal balance. This is not a surveyed facility, a construction drawing or a validated simulation.

## Preview and publish

Serve this directory over HTTP, for example with `python3 -m http.server 8000`, and open [the local preview](http://localhost:8000). Use a browser with WebGL 2 enabled. Opening the HTML via a file URL can block ES modules.

For GitHub Pages, put `index.html`, `style.css`, `tour.js`, `model.js`, `.nojekyll` and the `vendor` directory at the root of the publishing branch. In the repository's Pages settings select **Deploy from a branch**, that branch and **/(root)**. No build or server-side components are required. All runtime files use relative paths. The local Three.js r169 copy includes its MIT license.

## Controls

Scroll, swipe up or down, use the arrow keys, or choose a numbered chapter. Home and End jump to the first and last view. Layers toggles individual systems. Model data changes with the chapter. Reduced motion follows the OS preference.

## Model

Geometry is in metres, with +Y up and Y = 0 at finished floor. The entry is at X = −15 m. Model dimensions are nominal. Layer names in the scene match those of the controls. Camera paths and projected callouts live in tour.js. Flow markers are illustrative and do not encode velocity.

## Optional packaging

From the source workspace, run `python3 package_site.py` to rebuild the self-contained `NX-1.html` preview and `NX-1-pages.zip` after edits. The preview embeds Three.js and can be opened directly. Extract the ZIP before publishing its contents.
