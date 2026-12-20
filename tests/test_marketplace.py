"""Ensure the Claude Code groups cover the same skills as the local installer."""

import json
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[1]


class MarketplaceTests(unittest.TestCase):
    def test_each_skill_is_listed_once_in_a_local_plugin(self):
        manifest = ROOT / ".claude-plugin/marketplace.json"
        marketplace = json.loads(manifest.read_text(encoding="utf-8"))
        plugins = marketplace["plugins"]
        self.assertEqual(len({plugin["name"] for plugin in plugins}), len(plugins))

        listed = []
        for plugin in plugins:
            with self.subTest(plugin=plugin["name"]):
                self.assertEqual(plugin["source"], "./")
                self.assertIsInstance(plugin["skills"], list)
                self.assertTrue(plugin["skills"])
                listed.extend(plugin["skills"])

        packages = [
            f"./skills/{entry.parent.name}"
            for entry in (ROOT / "skills").glob("*/SKILL.md") if entry.is_file()
        ]
        self.assertCountEqual(listed, packages)
