"""Actual Blender integration checks; run in a disposable background process.

Blender --background --factory-startup --python-exit-code 1 --python tests/test_scene_probe.py
No source files or Blender preferences are saved by this test.
"""
import json
import os
from pathlib import Path
import runpy
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import bpy
from mathutils import Vector


MODULE = runpy.run_path(str(Path(__file__).parents[1] / "scripts" / "scene_probe.py"), run_name="scene_probe_tests")
RUN = MODULE["run"]
ROOT = Path(tempfile.mkdtemp(prefix="scene-probe-test-"))


class SceneProbeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.scene = bpy.data.scenes.new("ProbeFixture")
        bpy.context.window.scene = cls.scene
        cls.scene.render.engine = "CYCLES"
        cls.scene.cycles.device = "CPU"
        cls.scene.cycles.samples = 2
        cls.scene.render.resolution_x = 80
        cls.scene.render.resolution_y = 64
        cls.scene.render.resolution_percentage = 75
        cls.scene.render.image_settings.file_format = "OPEN_EXR"
        cls.scene.render.image_settings.color_mode = "RGBA"
        cls.scene.render.image_settings.color_depth = "16"
        cls.scene.render.filepath = str(ROOT / "never-write-source.exr")

        bpy.ops.mesh.primitive_cube_add(size=2)
        cls.solid = bpy.context.object
        cls.solid.name = "ProbeSolid"
        cls.solid.scale.x = 2
        bpy.ops.mesh.primitive_cube_add(size=2, location=(5, 0, 0))
        cls.modified = bpy.context.object
        cls.modified.name = "ProbeModified"
        modifier = cls.modified.modifiers.new("Subdivision", "SUBSURF")
        modifier.levels = 1
        modifier.render_levels = 2
        bpy.ops.mesh.primitive_plane_add(size=2, location=(-5, 0, 0))
        cls.plane = bpy.context.object
        cls.plane.name = "ProbeOpen"
        mesh = bpy.data.meshes.new("ProbeLooseMesh")
        mesh.from_pydata([(0, 0, 0), (1, 0, 0), (3, 0, 0)], [(0, 1)], [])
        cls.loose = bpy.data.objects.new("ProbeLoose", mesh)
        cls.scene.collection.objects.link(cls.loose)

        cls.cameras = []
        for index, location in enumerate(((0, -12, 8), (10, -15, 10))):
            camera = bpy.data.objects.new(f"ProbeCamera{index}", bpy.data.cameras.new(f"ProbeCameraData{index}"))
            cls.scene.collection.objects.link(camera)
            camera.location = location
            camera.rotation_euler = (-camera.location).to_track_quat("-Z", "Y").to_euler()
            cls.cameras.append(camera)
        cls.scene.camera = cls.cameras[0]
        light = bpy.data.objects.new("ProbeLight", bpy.data.lights.new("ProbeLightData", "AREA"))
        cls.scene.collection.objects.link(light)
        light.location = (3, -4, 8)
        light.data.energy = 1000
        light.data.size = 5
        bpy.context.view_layer.update()

    def snapshot(self):
        return {
            "settings": MODULE["render_settings"](self.scene),
            "camera": self.scene.camera.name,
            "filepath": self.scene.render.filepath,
            "visibility": {obj.name: obj.hide_render for obj in self.scene.objects},
            "mesh_count": len(bpy.data.meshes),
        }

    def test_01_evaluated_geometry(self):
        before = self.snapshot()
        report = RUN({"out": str(ROOT / "geometry"), "render": False})
        self.assertEqual(self.snapshot(), before)
        objects = {item["name"]: item for item in report["objects"]}
        solid = objects["ProbeSolid"]["geometry"]
        self.assertEqual(solid["vertices"], 8)
        self.assertEqual(solid["triangles"], 12)
        self.assertEqual(solid["dimensions"], [4, 2, 2])
        self.assertEqual(solid["nonmanifold_edges"], 0)
        self.assertEqual(solid["inconsistently_wound_edges"], 0)
        self.assertAlmostEqual(solid["signed_volume_world_cubed"], 16)
        self.assertEqual(objects["ProbeOpen"]["geometry"]["boundary_edges"], 4)
        self.assertIsNone(objects["ProbeOpen"]["geometry"]["signed_volume_world_cubed"])
        self.assertEqual(objects["ProbeLoose"]["geometry"]["connected_components"], 2)
        self.assertEqual(objects["ProbeLoose"]["geometry"]["loose_edges"], 1)
        self.assertGreater(objects["ProbeModified"]["geometry"]["vertices"], 8)
        self.assertTrue(objects["ProbeModified"]["render_geometry_may_differ"])
        self.assertEqual(report["dependency_graph_mode"], "VIEWPORT")
        self.assertEqual(report["status"], "complete")
        self.assertEqual(json.loads(Path(report["report"]).read_text())["schema"], "blender-workbench.scene-probe.v1")

    def test_02_capture_and_restore(self):
        before = self.snapshot()
        report = RUN({
            "out": str(ROOT / "capture"), "objects": ["ProbeSolid"], "cameras": ["ProbeCamera1"],
            "width": 64, "height": 48, "samples": 1,
            "landmarks": [{"name": "center", "object": "ProbeSolid", "point": [0, 0, 0]}],
        })
        self.assertEqual(self.snapshot(), before)
        capture = report["captures"][0]
        self.assertTrue(Path(capture["image"]).is_file())
        landmark = capture["landmarks"][0]
        self.assertTrue(landmark["inside_frame"])
        self.assertTrue(landmark["in_front_of_camera"])
        self.assertEqual(landmark["occlusion"], "unknown")
        self.assertAlmostEqual(landmark["pixel"][0], 32, places=3)
        self.assertAlmostEqual(landmark["pixel"][1], 24, places=3)
        image = bpy.data.images.load(capture["image"], check_existing=False)
        self.assertEqual(list(image.size), [64, 48])
        alpha = list(image.pixels)[3::4]
        self.assertEqual(min(alpha), 0)
        self.assertEqual(max(alpha), 1)
        bpy.data.images.remove(image)
        self.assertEqual(report["capture_semantics"]["alpha"], "filtered_scene_alpha")

    def test_03_injected_failure_restores(self):
        before = self.snapshot()
        original_capture = RUN.__globals__["capture"]

        def fail(scene, camera, *args, **kwargs):
            scene.camera = camera
            raise RuntimeError("Intentional render failure")

        RUN.__globals__["capture"] = fail
        try:
            with self.assertRaisesRegex(RuntimeError, "Intentional render failure"):
                RUN({"out": str(ROOT / "failed"), "objects": ["ProbeSolid"],
                     "cameras": ["ProbeCamera1"], "width": 64, "height": 48, "samples": 1})
        finally:
            RUN.__globals__["capture"] = original_capture
        self.assertEqual(self.snapshot(), before)
        failed = json.loads((ROOT / "failed" / "scene-probe.json").read_text())
        self.assertEqual(failed["status"], "failed")
        self.assertEqual(failed["captures"], [])

    def test_04_refuses_existing_and_invalid_capture(self):
        with self.assertRaises(FileExistsError):
            RUN({"out": str(ROOT / "geometry"), "render": False})
        self.scene.render.use_border = True
        try:
            with self.assertRaisesRegex(ValueError, "borders"):
                RUN({"out": str(ROOT / "invalid-border")})
        finally:
            self.scene.render.use_border = False
        self.assertFalse((ROOT / "invalid-border").exists())
        self.cameras[0].data.type = "PANO"
        try:
            with self.assertRaisesRegex(ValueError, "perspective"):
                RUN({"out": str(ROOT / "invalid-pano")})
        finally:
            self.cameras[0].data.type = "PERSP"
        self.assertFalse((ROOT / "invalid-pano").exists())

    def test_05_cancelled_or_missing_render_never_reuses_old_image(self):
        before = self.snapshot()
        for label, status, error in (("cancelled", {"CANCELLED"}, "did not finish"),
                                     ("missing", {"FINISHED"}, "fresh image")):
            with self.subTest(label=label):
                out = ROOT / label
                out.mkdir()
                image = out / "00-ProbeCamera1.png"
                image.write_bytes(b"previous image evidence")
                report = out / "scene-probe.json"
                report.write_text('{"previous_report": true}\n')
                with patch.object(bpy.ops, "render", SimpleNamespace(render=lambda **kwargs: status)):
                    with self.assertRaisesRegex(RuntimeError, error):
                        RUN({"out": str(out), "overwrite": True, "objects": ["ProbeSolid"],
                             "cameras": ["ProbeCamera1"], "width": 64, "height": 48, "samples": 1})
                self.assertEqual(image.read_bytes(), b"previous image evidence")
                failed = json.loads(report.read_text())
                self.assertEqual(failed["status"], "failed")
                self.assertEqual(failed["captures"], [])
                self.assertEqual(self.snapshot(), before)

    def test_06_subset_reports_remaining_collection_instance(self):
        source_collection = bpy.data.collections.new("ProbeInstanceSource")
        source = bpy.data.objects.new("ProbeInstanceMesh", self.solid.data)
        source_collection.objects.link(source)
        instancer = bpy.data.objects.new("ProbeCollectionInstance", None)
        instancer.instance_type = "COLLECTION"
        instancer.instance_collection = source_collection
        instancer.location = (4, 0, 0)
        self.scene.collection.objects.link(instancer)
        bpy.context.view_layer.update()
        before = self.snapshot()
        report = RUN({"out": str(ROOT / "instance"), "objects": ["ProbeSolid"],
                      "cameras": ["ProbeCamera1"], "width": 64, "height": 48, "samples": 1})
        self.assertEqual(self.snapshot(), before)
        self.assertGreater(report["instances"]["count"], 0)
        self.assertFalse(report["instances"]["geometry_audited"])
        self.assertEqual(report["capture_semantics"]["alpha"], "filtered_scene_alpha")
        self.assertIn("instances are not individually filtered", report["capture_semantics"]["alpha_qualification"])
        counts = []
        for path in (ROOT / "capture" / "00-ProbeCamera1.png", Path(report["captures"][0]["image"])):
            image = bpy.data.images.load(str(path), check_existing=False)
            counts.append(sum(alpha > 0.5 for alpha in list(image.pixels)[3::4]))
            bpy.data.images.remove(image)
        self.assertGreater(counts[1], counts[0], "Unfiltered instance should add visible foreground pixels.")

    def test_07_later_camera_failure_invalidates_old_complete_report(self):
        out = ROOT / "multi-camera-failure"
        out.mkdir()
        first = out / "00-ProbeCamera0.png"
        second = out / "01-ProbeCamera1.png"
        first.write_bytes(b"old first capture")
        second.write_bytes(b"old second capture")
        report_path = out / "scene-probe.json"
        report_path.write_text(json.dumps({"status": "complete", "old_evidence": True}))
        before = self.snapshot()
        original_capture = RUN.__globals__["capture"]
        observed_statuses = []

        def later_failure(scene, camera, depsgraph, output, index, landmarks):
            observed_statuses.append(json.loads(report_path.read_text())["status"])
            if index == 1:
                raise RuntimeError("Intentional second-camera failure")
            return original_capture(scene, camera, depsgraph, output, index, landmarks)

        RUN.__globals__["capture"] = later_failure
        try:
            with self.assertRaisesRegex(RuntimeError, "second-camera failure"):
                RUN({"out": str(out), "overwrite": True, "objects": ["ProbeSolid"],
                     "cameras": ["ProbeCamera0", "ProbeCamera1"], "width": 64, "height": 48, "samples": 1})
        finally:
            RUN.__globals__["capture"] = original_capture
        self.assertEqual(self.snapshot(), before)
        self.assertEqual(observed_statuses, ["in_progress", "in_progress"])
        self.assertTrue(first.read_bytes().startswith(b"\x89PNG\r\n\x1a\n"))
        self.assertEqual(second.read_bytes(), b"old second capture")
        failed = json.loads(report_path.read_text())
        self.assertEqual(failed["status"], "failed")
        self.assertNotIn("old_evidence", failed)
        self.assertEqual(failed["captures"], [{"camera": "ProbeCamera0", "image": str(first.resolve())}])

    def test_08_report_replacement_does_not_truncate_linked_input(self):
        out = ROOT / "linked-report"
        out.mkdir()
        original = ROOT / "preserved-input.json"
        original.write_text('{"preserved": true}\n')
        report_path = out / "scene-probe.json"
        os.link(original, report_path)
        report = RUN({"out": str(out), "overwrite": True, "render": False})
        self.assertEqual(report["status"], "complete")
        self.assertEqual(original.read_text(), '{"preserved": true}\n')
        self.assertNotEqual(original.stat().st_ino, report_path.stat().st_ino)

    def test_09_source_blend_cannot_be_a_report_or_capture_destination(self):
        source = ROOT / "preserved-source.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(source), check_existing=False)
        original = source.read_bytes()
        for label, filename in (("source-report", "scene-probe.json"),
                                ("source-capture", "00-ProbeCamera0.png")):
            with self.subTest(label=label):
                out = ROOT / label
                out.mkdir()
                (out / filename).symlink_to(source)
                before = self.snapshot()
                with self.assertRaisesRegex(ValueError, "source Blender file"):
                    RUN({"out": str(out), "overwrite": True, "objects": ["ProbeSolid"],
                         "cameras": ["ProbeCamera0"], "width": 64, "height": 48, "samples": 1})
                self.assertEqual(self.snapshot(), before)
                self.assertEqual(source.read_bytes(), original)
                self.assertTrue((out / filename).is_symlink())


if __name__ == "__main__":
    result = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(SceneProbeTests))
    print("SCENE_PROBE_TEST_ARTIFACTS=" + str(ROOT))
    if not result.wasSuccessful():
        raise SystemExit(1)
