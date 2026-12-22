"""Observable CLI tests. Run using the script's pinned dependencies with uv."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from PIL import Image, ImageDraw


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "compare.py"


class ComparisonCLI(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.reference = self.make("reference.png")
        self.candidate = self.make("candidate.png")

    def make(self, name, box=(12, 16, 39, 45), size=(64, 64), opaque=False):
        image = Image.new("RGBA", size, (0, 0, 0, 255 if opaque else 0))
        if box:
            ImageDraw.Draw(image).rectangle(box, fill=(240, 130, 30, 255))
        path = self.root / name
        image.save(path)
        return path

    def call(self, *extra, success=True):
        result = subprocess.run([sys.executable, str(SCRIPT), "--reference", str(self.reference),
            "--candidate", str(self.candidate), "--out", str(self.root / "output"), *extra],
            capture_output=True, text=True)
        if success:
            self.assertEqual(result.returncode, 0, result.stderr)
            report = json.loads(result.stdout, parse_constant=lambda value: self.fail(value))
            self.assertEqual(json.loads(Path(report["artifacts"]["report"]).read_text()), report)
            for filename in report["artifacts"].values():
                self.assertTrue(Path(filename).is_file())
            return report
        self.assertEqual(result.returncode, 2, result.stdout + result.stderr)
        self.assertFalse(result.stdout)
        return json.loads(result.stderr)

    def test_identical_and_alignment_preserve_raw(self):
        report = self.call("--align", "bbox")
        self.assertEqual(report["raw"]["silhouette_iou"], 1)
        self.assertEqual(report["aligned"]["symmetric_contour_distance_px"], {"mean": 0, "p95": 0})
        self.assertEqual(report["raw"]["reference"]["bbox_xyxy"], [12, 16, 40, 46])

    def test_shifted_mask_and_landmark_alignment(self):
        self.candidate = self.make("shifted.png", box=(18, 19, 45, 48))
        spec = self.root / "spec.json"
        spec.write_text(json.dumps({"landmarks": [{"name": "corner", "reference": [12, 16], "candidate": [18, 19]}]}))
        report = self.call("--align", "bbox", "--spec", str(spec))
        self.assertLess(report["raw"]["silhouette_iou"], 1)
        self.assertEqual(report["raw"]["centroid_delta_xy"], [6, 3])
        self.assertGreater(report["raw"]["symmetric_contour_distance_px"]["p95"], 0)
        self.assertEqual(report["aligned"]["silhouette_iou"], 1)
        self.assertEqual(report["aligned_landmarks"][0]["distance_px"], 0)

    def test_empty_mask_has_finite_null_measurements(self):
        self.candidate = self.make("empty.png", box=None)
        report = self.call("--align", "bbox")
        self.assertEqual(report["raw"]["status"], "empty_candidate")
        self.assertEqual(report["raw"]["silhouette_iou"], 0)
        self.assertIsNone(report["raw"]["symmetric_contour_distance_px"]["mean"])
        self.assertFalse(report["alignment"]["applied"])
        self.reference = self.candidate
        report = self.call("--overwrite")
        self.assertEqual(report["raw"]["status"], "empty_both")
        self.assertIsNone(report["raw"]["silhouette_iou"])

    def test_dimension_mismatch_needs_explicit_fit(self):
        self.candidate = self.make("larger.png", size=(80, 80))
        self.assertIn("--fit", self.call(success=False)["error"])
        report = self.call("--fit", "pad")
        self.assertEqual(report["raw"]["silhouette_iou"], 1)
        self.assertEqual(report["comparison_dimensions_wh"], [80, 80])

    def test_missing_input_and_output_overwrite(self):
        candidate = self.candidate
        self.candidate = self.root / "missing.png"
        self.call(success=False)
        self.assertFalse((self.root / "output").exists())
        self.candidate = candidate
        self.call()
        self.assertIn("already exists", self.call(success=False)["error"])
        self.call("--overwrite")

    def test_overwrite_cannot_replace_an_input(self):
        (self.root / "output").mkdir()
        self.candidate = self.make("output/overlay.png")
        original = self.candidate.read_bytes()
        self.assertIn("overwrite an input", self.call("--overwrite", success=False)["error"])
        self.assertEqual(self.candidate.read_bytes(), original)

    def test_opaque_is_visual_only_until_explicit_segmentation(self):
        self.reference = self.make("opaque.png", opaque=True)
        report = self.call()
        self.assertEqual(report["status"], "visual_only")
        self.assertIsNone(report["raw"]["silhouette_iou"])
        self.assertIsNone(report["raw"]["reference"])
        self.assertGreater(report["raw"]["candidate"]["area_px"], 0)
        spec = self.root / "spec.json"
        spec.write_text(json.dumps({"reference": {"hsv": {"lower": [0, 90, 60], "upper": [30, 255, 255]}}}))
        report = self.call("--spec", str(spec), "--overwrite")
        self.assertEqual(report["raw"]["silhouette_iou"], 1)

    def test_overwrite_cannot_modify_a_hard_linked_input(self):
        output = self.root / "output"
        output.mkdir()
        try:
            (output / "overlay.png").hardlink_to(self.candidate)
        except OSError as exc:
            self.skipTest(f"Hard links unavailable: {exc}")
        original = self.candidate.read_bytes()
        self.assertIn("overwrite an input", self.call("--overwrite", success=False)["error"])
        self.assertEqual(self.candidate.read_bytes(), original)
        self.assertFalse((output / "report.json").exists())

    def test_region_component_and_hole_counts(self):
        image = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
        draw = ImageDraw.Draw(image)
        draw.rectangle((5, 5, 25, 25), fill="orange")
        draw.rectangle((11, 11, 17, 17), fill=(0, 0, 0, 0))
        draw.rectangle((40, 5, 48, 15), fill="orange")
        image.save(self.reference)
        image.save(self.candidate)
        spec = self.root / "spec.json"
        spec.write_text(json.dumps({"regions": [{"name": "upper", "rect": [0, 0, 1, 0.5]}]}))
        report = self.call("--spec", str(spec))
        counts = report["regions"][0]["raw"]["reference"]
        self.assertEqual(counts["components"], 2)
        self.assertEqual(counts["enclosed_holes"], 1)


if __name__ == "__main__":
    unittest.main()
