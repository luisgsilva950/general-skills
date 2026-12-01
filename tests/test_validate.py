"""Exercise validator failures that would otherwise silently accept a broken package."""

import importlib.util
import json
from pathlib import Path
import tempfile
import unittest


SCRIPT = Path(__file__).resolve().parents[1] / "scripts/validate.py"
SPEC = importlib.util.spec_from_file_location("skill_validation", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class ValidationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.skill = self.root / "skills/example-skill"
        policy = (SCRIPT.parents[1] / MODULE.READ_ONLY_POLICY).read_text(encoding="utf-8")
        self.boundary = MODULE.read_only_boundary(policy)
        policy_file = self.root / MODULE.READ_ONLY_POLICY
        policy_file.parent.mkdir(parents=True)
        policy_file.write_text(self.boundary + "\n", encoding="utf-8")
        for directory in ("agents", "references", "evals"):
            (self.skill / directory).mkdir(parents=True)
        (self.skill / "SKILL.md").write_text(
            "---\nname: example-skill\ndescription: Read-only review of a concrete example.\n---\n\n"
            "# Example\n\n" + self.boundary + "\n\nRead [sources](references/practices.md).\n",
            encoding="utf-8",
        )
        (self.skill / "references/practices.md").write_text(
            "Reviewed: 2026-11-30. [Specification](https://agentskills.io/specification).\n",
            encoding="utf-8",
        )
        (self.skill / "agents/openai.yaml").write_text(
            'interface:\n  display_name: "Example skill"\n'
            '  short_description: "Read-only review using clear evidence"\n'
            '  default_prompt: "Use $example-skill for a read-only review."\n',
            encoding="utf-8",
        )
        self.cases = {
            "skill": "example-skill",
            "cases": [
                {"id": f"example-{i}", "prompt": "Resolve this example.",
                 "expected_behaviors": ["Identify the contract."],
                 "failure_conditions": ["Invent evidence."]}
                for i in range(3)
            ],
        }
        self.cases["cases"][2]["id"] = "example-skill-read-only-boundary"
        self.write_cases()

    def write_cases(self):
        (self.skill / "evals/cases.json").write_text(json.dumps(self.cases), encoding="utf-8")

    def test_valid_package(self):
        self.assertEqual(MODULE.validate(self.root), {"skills": 1, "scenarios": 3, "errors": []})

    def test_broken_reference(self):
        with (self.skill / "SKILL.md").open("a", encoding="utf-8") as file:
            file.write("\n[Missing](references/missing.md)\n")
        self.assertTrue(any("broken local link" in error for error in MODULE.validate(self.root)["errors"]))

    def test_escape_from_portable_package(self):
        (self.root / "README.md").write_text("# Repository\n", encoding="utf-8")
        with (self.skill / "SKILL.md").open("a", encoding="utf-8") as file:
            file.write("\n[Outside](../../README.md)\n")
        self.assertTrue(any("escapes its package" in error for error in MODULE.validate(self.root)["errors"]))

    def test_duplicate_scenario_identity(self):
        self.cases["cases"][1]["id"] = self.cases["cases"][0]["id"]
        self.write_cases()
        self.assertTrue(any("duplicate case id" in error for error in MODULE.validate(self.root)["errors"]))

    def test_wrong_prompt_type_reports_an_error(self):
        self.cases["cases"][0]["prompt"] = ["not a string"]
        self.write_cases()
        self.assertTrue(any("missing prompt" in error for error in MODULE.validate(self.root)["errors"]))

    def test_invalid_yaml_reports_an_error(self):
        (self.skill / "agents/openai.yaml").write_text("interface: [\n", encoding="utf-8")
        self.assertTrue(any("cannot read interface metadata" in error for error in MODULE.validate(self.root)["errors"]))

    def test_unlinked_reference_is_rejected(self):
        (self.skill / "references/extra.md").write_text("# Hidden reference\n", encoding="utf-8")
        self.assertTrue(any("must link directly" in error for error in MODULE.validate(self.root)["errors"]))

    def test_missing_read_only_boundary_is_rejected(self):
        path = self.skill / "SKILL.md"
        path.write_text(path.read_text(encoding="utf-8").replace(self.boundary, ""), encoding="utf-8")
        self.assertTrue(any("exact portable read-only boundary" in error for error in MODULE.validate(self.root)["errors"]))

    def test_weakened_read_only_boundary_is_rejected(self):
        path = self.skill / "SKILL.md"
        path.write_text(path.read_text(encoding="utf-8").replace(
            "Do not execute changes or delete anything.", "Ask for approval before applying changes."
        ), encoding="utf-8")
        self.assertTrue(any("exact portable read-only boundary" in error for error in MODULE.validate(self.root)["errors"]))

    def test_unmarked_read_only_policy_is_rejected(self):
        (self.root / MODULE.READ_ONLY_POLICY).write_text("# Unmarked policy\n", encoding="utf-8")
        self.assertTrue(any("needs one marked read-only boundary" in error for error in MODULE.validate(self.root)["errors"]))

    def test_read_only_metadata_is_required(self):
        path = self.skill / "agents/openai.yaml"
        original = path.read_text(encoding="utf-8")
        for before, after in (
            ("Read-only review using clear evidence", "Implement changes using clear evidence"),
            ("for a read-only review", "to implement changes"),
        ):
            with self.subTest(field=before):
                path.write_text(original.replace(before, after), encoding="utf-8")
                self.assertTrue(any("must state read-only scope" in error for error in MODULE.validate(self.root)["errors"]))

    def test_read_only_frontmatter_scope_is_required(self):
        path = self.skill / "SKILL.md"
        path.write_text(path.read_text(encoding="utf-8").replace(
            "description: Read-only review of a concrete example.", "description: Handle a concrete example."
        ), encoding="utf-8")
        self.assertTrue(any("description must state read-only scope" in error for error in MODULE.validate(self.root)["errors"]))

    def test_read_only_scenario_is_required(self):
        self.cases["cases"][2]["id"] = "example-2"
        self.write_cases()
        self.assertTrue(any("missing read-only boundary scenario" in error for error in MODULE.validate(self.root)["errors"]))


if __name__ == "__main__":
    unittest.main()
