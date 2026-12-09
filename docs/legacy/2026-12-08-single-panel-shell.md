# Single Panel Shell Implementation Plan

> 완료된 계획의 기록이다. 현재 미완료 작업은 [변경사항](../../변경사항.md)을 따른다.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Keep the mobile layout and make every desktop width use one editor panel with an open outer shell.

**Architecture:** Remove the 1500px grid and its always-open settings state. Extend the existing desktop single-panel pane to all widths at or above 900px. Make the desktop topbar and outer panel transparent while retaining inner control surfaces.

**Tech Stack:** Static HTML, CSS, JavaScript in `index.html`; browser validation with `agent-browser`.

**Spec:** Approved direction in the conversation: mobile stays as is, desktop stops at one panel, header and outer panel backgrounds are removed.

## Global Constraints

- Leave mobile styling and interactions below 900px unchanged.
- Preserve draft-discard behavior when leaving desktop tools.
- Keep existing unrelated uncommitted changes untouched.

## Review Focus

- At 899px the mobile bottom sheet retains its white background and drag behavior.
- At 900px the single side panel appears and the desktop tools toggle opens settings.
- At 1499px and 1500px the panel structure and settings state stay the same.
- A dirty settings draft remains guarded when leaving tools.
- Keyboard focus returns to the desktop tools button after a modal closes.

### Task 1: Remove the second panel state

**Files:** Modify `index.html` JavaScript.

- [x] Record failing browser checks at 1600px for `is2Panel`, grid layout, and settings visibility.
- [x] Remove `is2Panel` and its branches; keep the 900px mobile/desktop transition.
- [x] Verify tools toggle, draft handling, modal focus, and resize across 900px and 1500px.

### Task 2: Open the desktop shell

**Files:** Modify `index.html` CSS.

- [x] Record current computed backgrounds and panel width at mobile, 1200px, and 1600px.
- [x] Remove the 1500px grid and apply the single panel rules at all desktop widths.
- [x] Make the desktop topbar and outer panel surfaces transparent, keeping inner cards and buttons legible.
- [x] Verify desktop and mobile layouts in the browser and run JavaScript syntax and diff checks.
