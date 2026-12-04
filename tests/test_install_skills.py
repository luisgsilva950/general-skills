"""Verify the directory installer leaves existing skills and their resources intact."""

import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts/install-skills.py"


class InstallSkillsTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory(prefix="general skills ")
        self.addCleanup(temp.cleanup)
        self.workspace = Path(temp.name)
        self.destination = self.workspace / "custom skills"

    def install(self, *options):
        return subprocess.run(
            [sys.executable, str(SCRIPT), "--dest", str(self.destination), *options],
            cwd=self.workspace,
            env={**os.environ, "PYTHONIOENCODING": "utf-8"},
            capture_output=True,
            encoding="utf-8",
            check=True,
        )

    def test_dry_run_does_not_create_destination(self):
        self.install("--dry-run")
        self.assertFalse(self.destination.exists())

    def test_copy_preserves_resources_and_never_overwrites(self):
        reference = Path("interactive-lesson/references/lesson-design.md")
        source = ROOT / "skills" / reference
        installed = self.destination / reference
        self.install("--copy")
        self.assertEqual(installed.read_bytes(), source.read_bytes())
        self.assertFalse(installed.parents[1].is_symlink())
        installed.write_text("Local lesson notes", encoding="utf-8")
        self.install("--copy")
        self.assertEqual(installed.read_text(encoding="utf-8"), "Local lesson notes")

    def test_links_fill_missing_skills_without_replacing_dangling_links(self):
        self.destination.mkdir()
        occupied = self.destination / "interactive-lesson"
        missing = self.workspace / "missing"
        try:
            occupied.symlink_to(missing, target_is_directory=True)
        except OSError as error:
            if os.name == "nt" and getattr(error, "winerror", None) == 1314:
                self.skipTest("The Windows user cannot create symlinks")
            raise
        self.install()
        self.assertEqual(occupied.readlink(), missing)
        linked = self.destination / "write-simple-code"
        source = ROOT / "skills/write-simple-code"
        self.assertEqual(linked.readlink(), source)
        self.install()
        self.assertEqual(linked.readlink(), source)
        self.assertFalse((linked / linked.name).exists())


if __name__ == "__main__":
    unittest.main()
