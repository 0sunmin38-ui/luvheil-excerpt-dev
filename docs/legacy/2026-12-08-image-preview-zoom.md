# Image Preview Zoom Implementation Plan

> 완료된 계획의 기록이다. 현재 미완료 작업은 [변경사항](../../변경사항.md)을 따른다.

> **For agentic workers:** Implement in the current session; keep existing saved image data compatible.

**Goal:** Make image previews zoom with Shift drag, touch pinch, and trackpad two finger scrolling; simplify new image ratio choices.

**Architecture:** Extend the shared `cropField` gesture state for image blocks, decoration images, and avatar crops. The theme background editor has its own CSS preview and needs equivalent gesture handling tied to `bgSize`. Preserve rendering support for saved image blocks using the old `fill` ratio.

**Tech Stack:** Static HTML, CSS, JavaScript, browser QA.

## Tasks

- [x] Confirm the body margin limit and report its fixed 0–80px, 2px step rule.
- [x] Hide `fill` from new image ratio choices, default new images to `original`, and keep saved `fill` images renderable.
- [x] Add Shift drag and wheel zoom to `cropField`, keeping zoom anchored under the pointer and slider values synchronized; preserve existing touch pinch behavior.
- [x] Add matching Shift drag and wheel zoom to the CSS based theme background preview and synchronize its zoom slider.
- [x] Verify the four requested preview types in a browser at desktop and touch sized viewports; check image movement, zoom limits, and saved crop state.
