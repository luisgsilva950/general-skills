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
        for directory in ("agents", "references", "evals"):
            (self.skill / directory).mkdir(parents=True)
        (self.skill / "SKILL.md").write_text(
            "---\nname: example-skill\ndescription: Handle a concrete example.\n---\n\n"
            "# Example\n\nRead [sources](references/practices.md).\n",
            encoding="utf-8",
        )
        (self.skill / "references/practices.md").write_text(
            "Reviewed: 2026-11-30. [Specification](https://agentskills.io/specification).\n",
            encoding="utf-8",
        )
        (self.skill / "agents/openai.yaml").write_text(
            'interface:\n  display_name: "Example skill"\n'
            '  short_description: "Handle an example with clear evidence"\n'
            '  default_prompt: "Use $example-skill for this task."\n',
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


if __name__ == "__main__":
    unittest.main()
