# Validation

The scripts were exercised through deterministic tests and an actual Blender modeling workflow. These establish specific behavior; they do not constitute a general benchmark for autonomous modeling.

## Automated checks

The publication validation passed **9 comparator tests** and **9 integration tests in Blender 5.2.1 LTS on macOS ARM64**. The tests in this repository are the executable record of the supported checks.

| Suite | Behavior covered |
|---|---|
| [Comparator](../tests/test_compare.py) | Known masks, translation and alignment, landmark coordinates, region counts, explicit dimension fitting, empty masks, opaque visual-only input, invalid input and overwrite protection |
| [Scene probe](../tests/test_scene_probe.py) | Evaluated geometry, world-space diagnostics, transparent capture, projection, restoration after success and failure, stale or canceled renders, unsupported capture settings, overwrite protection and collection-instance limitations |

Run from the repository root with `uv` and Blender available:

```sh
uv run --python 3.12 --with numpy==2.2.6 \
  --with opencv-python-headless==4.12.0.88 --with Pillow==12.3.0 \
  python -m unittest discover -s tests -p 'test_compare.py'
blender --background --factory-startup --python-exit-code 1 --python tests/test_scene_probe.py
```

The comparator was rechecked with Pillow 12.3.0 after updating the original image-library pin for published security fixes. Dependency versions are declared in the script.

These tests use temporary fixtures. The Blender suite runs in a separate factory-startup process; it does not need an open user project.

Review led to checks for canceled renders, multi-camera overwrite failures, linked input protection and collection-instance labeling. Capture requires completed rendering and a fresh image. Reports use explicit `in_progress`, `complete` and `failed` states so an interrupted overwrite cannot present mixed images as an older completed run. The comparator protects inputs even when an output is a hard link. A literal failing Blender CLI invocation was also verified to return exit code 1 with the flag shown above.

## Cone workflow smoke test

A hollow orange cone with a rounded square base was modeled from two reference views. An agent created, revised, rendered and saved the scene through the Blender Foundation Lab MCP. A fresh client process then read the live scene through MCP. The viewport and completed F12 render were also inspected in Blender's interface.

The installed scripts produced geometry diagnostics and image comparisons. Feedback revealed a camera mismatch and proportion differences. The next iterations changed an orthographic camera to perspective, widened the base and lower shell, and refined lighting and framing.

| Measurement | Initial view A | Final view A | Final view B |
|---|---:|---:|---:|
| Raw silhouette IoU | 0.6882 | 0.8958 | 0.7409 |
| Mean raw contour distance | 29.97 px | 8.78 px | 18.60 px |
| Bounding-box-aligned IoU | 0.7882 | 0.8970 | 0.8065 |

Higher IoU and lower contour distance indicate closer agreement for the selected masks. View A used a 704 x 734 comparison canvas; view B used 486 x 516. Pixel distances should not be compared across those resolutions as though they were a common physical unit.

The reference foreground was selected with an explicit orange HSV range: H 0..35, S 90..255, V 45..255 in OpenCV's convention. Candidate foreground used rendered alpha. This approximation can include the orange opening's visible interior and omit bright or dark reference pixels. Segmented hole counts were therefore not interpreted as physical opening counts.

## What the example establishes

The workflow can create a model through MCP, inspect actual renders and geometry, and use the results to guide an observable improvement. Camera, framing and geometry changed together, so the measurements do not isolate geometry improvement or quantify the tool's causal benefit. View B remains an approximate camera match, with visible differences in lighting, highlights, base curvature and proportions.

Both evaluated meshes were edge-closed and consistently wound, with no reported boundary or overfull edges and no zero-area faces. The base and hollow shell remained **two separate objects**, not a verified fused solid. These diagnostics do not prove absence of self-intersections, printability, CAD validity or the original object's hidden geometry.

The cone exercise is a practical smoke test, not a packaged reproducibility benchmark or a claim of exact reconstruction. Raw task logs and machine-specific reports are not part of this public repository. Use the automated suites to check the scripts, and evaluate any new modeling task against its own references and deliverable requirements.
