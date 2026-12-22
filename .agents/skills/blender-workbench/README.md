# Blender Workbench

A small Codex skill for modeling in Blender, with optional tools for inspecting reference images and scene geometry. Use Blender's Python API or an MCP connection to build; add measurements when a render leaves an important detail uncertain.

- **Compare images:** foreground contours, silhouette overlap, local regions and named landmarks, with annotated PNGs and JSON results.
- **Inspect scenes:** evaluated bounds and topology diagnostics, camera captures and projected 3D landmarks.
- **Review deliberately:** a short, optional build/review loop for difficult targets. Ordinary modeling can stay simple.

The package is two Python scripts and a skill index with focused references. No service, database or model API is required by the inspection tools.

## Install

Clone directly into Codex's [user skills directory](https://learn.chatgpt.com/docs/customization/overview#skills). On macOS or Linux:

```sh
git clone https://github.com/1Pio/blender-workbench.git \
  "$HOME/.agents/skills/blender-workbench"
```

On Windows PowerShell, use `"$env:USERPROFILE\.agents\skills\blender-workbench"` as the destination. If your Codex setup uses another skills directory, use that location instead. Keep any existing non-Git copy as a backup outside the skills directory before cloning.

Start a new Codex session and invoke `$blender-workbench`, or ask for a Blender modeling task. The skill can also be selected automatically when relevant.

Use your existing Blender setup. For image comparison, install [uv](https://docs.astral.sh/uv/getting-started/installation/); it manages the script's pinned Python dependencies on first use. Scene inspection runs in Blender's bundled Python. See [Blender and MCP setup](references/setup.md) if you need a connection.

## Update

```sh
git -C "$HOME/.agents/skills/blender-workbench" pull --ff-only
```

Use your actual installation path if different, then start a new Codex session. Use a separate checkout for development so the installed copy can update cleanly. `--ff-only` stops when the histories have diverged. Blender and MCP follow their own [update routes](references/setup.md#updating-dependencies).

## Use

For example, ask Codex:

> Use $blender-workbench to model this object from the reference. Inspect the render, and use the comparison tools if they help resolve proportion differences.

Both scripts also work independently of the skill. Run these examples from the repository root:

```sh
uv run --python 3.12 scripts/compare.py \
  --reference reference.png --candidate render.png --out review/compare-01

blender -b scene.blend --python-exit-code 1 --python scripts/scene_probe.py -- \
  --out review/capture-01 --cameras Camera --width 704 --height 734
```

The comparator writes `side_by_side.png`, `overlay.png` and `report.json`. Transparent images can use alpha; opaque references need an explicit mask or color selector for measurements. Without one, the comparison remains visual-only. The scene probe writes camera PNGs and `scene-probe.json`, and restores the settings it changes without saving the source scene.

Read [inspection usage](references/inspection.md) for masks, regions, landmarks, alignment, MCP execution and failure handling. Use fresh output directories for revisions. Reports contain source paths and scene names, so review them before sharing.

## Small annotation example

The cone below is one workflow smoke test. Magenta traces the reference; cyan traces the candidate. Labels 1-3 mark approximate, manually selected pairs: opening center, left base shoulder and front-left rounded base corner. These are deterministic outputs from the comparator, not automatically recognized object features.

<p>
  <a href="docs/images/cone-comparison.png"><img src="docs/images/cone-comparison.png" width="480" alt="Unannotated reference and candidate cone renders side by side"></a>
  <a href="docs/images/cone-overlay.png"><img src="docs/images/cone-overlay.png" width="240" alt="Cone comparison with foreground contours and named landmarks"></a>
</p>

The comparison helped identify camera and proportion differences. View A's raw silhouette overlap rose from 0.69 to 0.90 across revisions. The [validation record](docs/validation.md) explains the segmentation assumptions, second-view result and remaining differences.

## Scope and verification

Image measurements describe projections. Mesh diagnostics describe evaluated geometry. Neither is a universal quality score, a proof of hidden shape, or a manufacturing check. Inspection is supplementary and leaves the creative goal with the modeling task.

- [Skill index](SKILL.md): choose modeling, inspection, review or setup guidance.
- [Investigation](docs/investigation.md): design choices and primary sources.
- [Validation](docs/validation.md): executable tests, observed results and limits.

MIT licensed. Blender and the optional MCP server are separate projects with their own licenses.
