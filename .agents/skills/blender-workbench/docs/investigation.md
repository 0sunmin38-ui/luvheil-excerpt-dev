# Why a small inspection layer

An agent can already model through Blender's Python API or an MCP connection. The missing piece is often evidence: a reproducible way to inspect a difficult silhouette, compare a repeated detail, or check the geometry behind a convincing render.

Blender Workbench keeps those responsibilities separate. Blender creates the scene. The agent chooses the goal and makes edits. Two optional scripts provide images and measurements that can inform the next decision.

## The approach

| Need | Implementation | Result |
|---|---|---|
| Inspect the actual scene | Blender dependency graph and mesh diagnostics | Evaluated bounds, topology counts and explicitly limited geometry checks |
| Capture a reference view | Blender cameras and transparent renders | PNGs with recorded camera and capture settings |
| Compare a difficult feature | Explicit masks, contours, regions and landmarks | Annotated images plus structured JSON |
| Investigate framing error | Optional bounding-box alignment | Additional aligned measurements, with raw results retained |
| Improve a candidate | A bounded review loop | A specific edit followed by the relevant check |

`scene_probe.py` runs inside Blender and uses its bundled Python. `compare.py` uses pinned NumPy, OpenCV and Pillow dependencies declared inline for `uv`. The scripts need no database, background service or model API. MCP is an optional modeling connection, not a dependency of the inspection scripts.

See [inspection usage](../references/inspection.md) for commands, measurement definitions and capture limitations.

## Decisions grounded in existing tools

**Use the scene Blender actually evaluates.** The probe reads evaluated objects rather than assuming source mesh data includes modifiers. Evaluation currently uses the viewport dependency graph, so render geometry can differ. Temporary evaluated meshes are released after inspection. [Blender dependency graph documentation](https://docs.blender.org/api/current/bpy.types.Depsgraph.html).

**Treat image measurements as image measurements.** Contours, bounding boxes and connected components are established primitives. They are useful when foreground selection is explicit. A segmented hole is a two-dimensional region, not proof of a physical opening in a mesh. Opaque images without explicit foreground selection remain visual-only. [OpenCV structural analysis](https://docs.opencv.org/4.x/d3/dc0/group__imgproc__shape.html).

**Record projection without pretending it solves correspondence.** Blender's camera projection maps named object-local points into image coordinates. It does not establish whether a point is visible or matches the intended feature in the reference. [Blender camera projection](https://docs.blender.org/api/current/bpy_extras.object_utils.html#bpy_extras.object_utils.world_to_camera_view).

**Keep execution small and portable.** Inline dependencies give the comparator an isolated, cached environment without adding a package manager configuration to each modeling task. The scene probe needs only Blender. [uv script execution](https://docs.astral.sh/uv/guides/scripts/), [Blender command-line execution](https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html).

**Prefer a focused modeling connection.** The [Blender Foundation Lab MCP](https://projects.blender.org/lab/blender_mcp) supplies scene, Python and render tools without making an inspection toolkit responsible for modeling. Follow its [official setup instructions](https://www.blender.org/lab/mcp-server/) and the workbench's [setup guide](../references/setup.md). Other Blender connections can still run the same probe.

## A restrained review loop

The [Gauntlet Loop](https://somethingbig.ai/gauntlet-loop) provides a useful pattern: inspect actual outputs, identify a concrete discrepancy, revise and inspect again. Reproducible capture and actual runtime checks make each iteration reviewable. No external agent-loop framework is required here.

The workbench adapts the process rather than imposing it on every task:

1. Pick the feature, view and acceptance condition that matter to the user.
2. Build and render a candidate.
3. Add measurements only when ordinary visual inspection leaves a useful question unresolved.
4. Make a targeted edit, repeat the check and inspect other important views for regressions.
5. Stop when the requested result is achieved or the task's budget is reached.

An independent critic can help with difficult work, but measurements and another model's opinion are still evidence to interpret. Neither is an automatic approval gate. See the [optional review loop](../references/review-loop.md).

## Deliberate boundaries

A single reference cannot establish hidden geometry. Silhouette agreement does not establish material quality. An edge-closed mesh does not establish a valid manufactured part. Bounding-box alignment removes some framing differences; it does not calibrate the camera.

The workbench therefore reports separate observations instead of a universal quality score. It preserves raw comparisons, labels unsupported checks and leaves artistic judgment with the modeling task. The [validation record](validation.md) shows what has been exercised and where the evidence stops.
