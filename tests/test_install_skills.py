"""Verify installation preserves existing skills and OMP registrations."""

import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest import mock


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts/install-skills.py"
SPEC = importlib.util.spec_from_file_location("install_skills", SCRIPT)
INSTALLER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(INSTALLER)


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


class InstallSkillsPreflightTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory(prefix="general skills preflight ")
        self.addCleanup(temp.cleanup)
        self.workspace = Path(temp.name)
        self.catalog = self.workspace / "catalog"
        self.catalog.mkdir()
        (self.catalog / "package.json").write_text('{"name": "general-skills"}', encoding="utf-8")
        self.plugins = self.workspace / "plugins"
        self.plugins.mkdir()
        commands = mock.patch.multiple(INSTALLER.subprocess, check_output=mock.DEFAULT, run=mock.DEFAULT)
        self.commands = commands.start()
        self.addCleanup(commands.stop)
        logging = mock.patch.object(INSTALLER, "log")
        logging.start()
        self.addCleanup(logging.stop)

    def doctor_reports(self, *entries, directory=None):
        self.commands["check_output"].return_value = json.dumps([
            {"name": "plugins_directory", "status": "ok", "message": f"Found at {directory or self.plugins}"},
            *entries,
        ])

    def make_symlink(self, link, target):
        try:
            link.symlink_to(target, target_is_directory=True)
        except OSError as error:
            if os.name == "nt" and getattr(error, "winerror", None) == 1314:
                self.skipTest("The Windows user cannot create symlinks")
            raise

    def test_omp_rejects_registration_without_target(self):
        for kind in ("plugin", "orphan"):
            for dry_run in (False, True):
                with self.subTest(kind=kind, dry_run=dry_run):
                    self.doctor_reports({"name": f"{kind}:general-skills", "status": "warning"})
                    with self.assertRaisesRegex(FileExistsError, "Kept existing OMP plugin registration"):
                        INSTALLER.install_omp(self.catalog, dry_run=dry_run)
                    self.commands["run"].assert_not_called()
                    self.assertFalse((self.plugins / "node_modules").exists())

    def test_omp_keeps_matching_registered_link(self):
        target = self.plugins / "node_modules/general-skills"
        target.parent.mkdir()
        self.make_symlink(target, self.catalog)
        self.doctor_reports({"name": "plugin:general-skills", "status": "ok"})
        for dry_run in (False, True):
            with self.subTest(dry_run=dry_run):
                INSTALLER.install_omp(self.catalog, dry_run=dry_run)
                self.commands["run"].assert_not_called()
                self.assertEqual(target.readlink(), self.catalog)

    def test_omp_keeps_conflicting_files_and_broken_links(self):
        for kind in ("file", "broken-link"):
            directory = self.plugins / kind
            target = directory / "node_modules/general-skills"
            target.parent.mkdir(parents=True)
            if kind == "file":
                target.write_text("Keep this entry", encoding="utf-8")
            else:
                self.make_symlink(target, self.workspace / "missing")
            self.doctor_reports(directory=directory)
            for dry_run in (False, True):
                with self.subTest(kind=kind, dry_run=dry_run):
                    with self.assertRaisesRegex(FileExistsError, "Kept existing OMP plugin path"):
                        INSTALLER.install_omp(self.catalog, dry_run=dry_run)
                    self.commands["run"].assert_not_called()
                    if kind == "file":
                        self.assertEqual(target.read_text(encoding="utf-8"), "Keep this entry")
                    else:
                        self.assertEqual(target.readlink(), self.workspace / "missing")

    def test_omp_links_missing_plugin_only_outside_dry_run(self):
        self.doctor_reports()
        INSTALLER.install_omp(self.catalog, dry_run=True)
        self.commands["run"].assert_not_called()
        INSTALLER.install_omp(self.catalog, dry_run=False)
        self.commands["run"].assert_called_once_with(
            ["omp", "plugin", "link", str(self.catalog)], cwd=self.catalog, check=True,
        )

    def test_dry_run_rejects_invalid_destination_ancestors(self):
        for kind in ("file", "broken-link"):
            with self.subTest(kind=kind):
                ancestor = self.workspace / kind
                if kind == "file":
                    ancestor.write_text("Keep this entry", encoding="utf-8")
                else:
                    self.make_symlink(ancestor, self.workspace / "missing")
                destination = ancestor / "nested/skills"
                with self.assertRaises(NotADirectoryError):
                    INSTALLER.install_directories([], destination, copy=False, dry_run=True)
                self.assertFalse(os.path.lexists(destination))

    def test_directory_install_keeps_existing_file(self):
        destination = self.workspace / "skills"
        destination.mkdir()
        target = destination / "example-skill"
        target.write_text("Keep this entry", encoding="utf-8")
        with mock.patch.object(INSTALLER.shutil, "copytree") as copytree, mock.patch.object(Path, "symlink_to") as link:
            for copy in (False, True):
                with self.subTest(copy=copy):
                    INSTALLER.install_directories([self.catalog / target.name], destination, copy=copy, dry_run=False)
                    self.assertEqual(target.read_text(encoding="utf-8"), "Keep this entry")
            copytree.assert_not_called()
            link.assert_not_called()


if __name__ == "__main__":
    unittest.main()
