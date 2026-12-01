#!/usr/bin/env python3
"""Validate this repository's skill packages without invoking models or the network."""

import argparse
import json
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit

import yaml


READ_ONLY_START = "<!-- read-only-boundary:start -->"
READ_ONLY_END = "<!-- read-only-boundary:end -->"
READ_ONLY_POLICY = Path("instructions/read-only-operations.md")


def read_only_boundary(text):
    if text.count(READ_ONLY_START) != 1 or text.count(READ_ONLY_END) != 1:
        return None
    match = re.search(re.escape(READ_ONLY_START) + r"\n.*?\n" + re.escape(READ_ONLY_END), text, re.S)
    return match.group(0) if match else None


def read_yaml(path):
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def nonempty_string(value):
    return isinstance(value, str) and bool(value.strip())


def markdown_links(text):
    # Local documentation uses inline Markdown links, not reference-style links.
    text = re.sub(r"^```[^\n]*\n.*?^```\s*$", "", text, flags=re.M | re.S)
    text = re.sub(r"`[^`\n]+`", "", text)
    return re.findall(r"!?\[[^\]]*\]\(([^\s)]+)\)", text)


def validate(root):
    root = root.resolve()
    errors = []
    case_count = 0
    case_ids = set()
    required_boundary = None
    try:
        required_boundary = read_only_boundary((root / READ_ONLY_POLICY).read_text(encoding="utf-8"))
        if required_boundary is None:
            errors.append(f"{READ_ONLY_POLICY}: needs one marked read-only boundary")
    except OSError as exc:
        errors.append(f"{READ_ONLY_POLICY}: cannot read read-only policy: {exc}")
    skills = sorted((root / "skills").glob("*/SKILL.md"))
    if not skills:
        errors.append("skills/: no SKILL.md files found")

    for skill_file in skills:
        skill_dir = skill_file.parent
        name = skill_dir.name
        label = f"skills/{name}"
        text = skill_file.read_text(encoding="utf-8")
        match = re.match(r"\A---\r?\n(.*?)\r?\n---\r?\n(.*)\Z", text, re.S)
        if not match:
            errors.append(f"{label}: missing YAML frontmatter or Markdown body")
            continue
        try:
            meta = yaml.safe_load(match.group(1))
            if not isinstance(meta, dict) or set(meta) != {"name", "description"}:
                errors.append(f"{label}: frontmatter must contain only name and description")
                meta = {}
            if (meta.get("name") != name or len(name) > 64
                    or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", name)):
                errors.append(f"{label}: invalid name or name does not match directory")
            description = meta.get("description")
            if not nonempty_string(description) or len(description) > 1024:
                errors.append(f"{label}: description must contain 1–1024 characters")
            if isinstance(description, str) and "read-only" not in description.lower():
                errors.append(f"{label}: description must state read-only scope")
        except yaml.YAMLError as exc:
            errors.append(f"{label}: invalid frontmatter YAML: {exc}")

        if not match.group(2).strip():
            errors.append(f"{label}: empty skill instructions")
        if required_boundary is not None and read_only_boundary(match.group(2)) != required_boundary:
            errors.append(f"{label}: must include the exact portable read-only boundary")
        if len(text.splitlines()) > 500:
            errors.append(f"{label}: move detailed material into references; SKILL.md exceeds 500 lines")

        metadata_file = skill_dir / "agents/openai.yaml"
        try:
            metadata = read_yaml(metadata_file)
            interface = metadata.get("interface") if isinstance(metadata, dict) else None
            if not isinstance(interface, dict):
                errors.append(f"{label}: agents/openai.yaml needs an interface mapping")
            else:
                for key in ("display_name", "short_description", "default_prompt"):
                    if not nonempty_string(interface.get(key)):
                        errors.append(f"{label}: interface.{key} must be a nonempty string")
                short = interface.get("short_description", "")
                if isinstance(short, str) and not 25 <= len(short) <= 64:
                    errors.append(f"{label}: short_description must contain 25–64 characters")
                prompt = interface.get("default_prompt", "")
                if isinstance(prompt, str) and f"${name}" not in prompt:
                    errors.append(f"{label}: default_prompt must mention ${name}")
                for key in ("short_description", "default_prompt"):
                    value = interface.get(key)
                    if isinstance(value, str) and "read-only" not in value.lower():
                        errors.append(f"{label}: interface.{key} must state read-only scope")
        except (OSError, yaml.YAMLError) as exc:
            errors.append(f"{label}: cannot read interface metadata: {exc}")

        practices = skill_dir / "references/practices.md"
        if not practices.is_file():
            errors.append(f"{label}: references/practices.md is missing")
        else:
            source_text = practices.read_text(encoding="utf-8")
            if not re.search(r"https://", source_text):
                errors.append(f"{label}: practices must include source URLs")
            if not re.search(r"\b\d{4}-\d{2}-\d{2}\b", source_text):
                errors.append(f"{label}: practices must include a review date")

        direct_links = set(markdown_links(text))
        for reference in sorted((skill_dir / "references").glob("*.md")):
            relative = reference.relative_to(skill_dir).as_posix()
            if relative not in direct_links:
                errors.append(f"{label}: SKILL.md must link directly to {relative}")

        try:
            evaluation = json.loads((skill_dir / "evals/cases.json").read_text(encoding="utf-8"))
            if not isinstance(evaluation, dict) or evaluation.get("skill") != name:
                errors.append(f"{label}: evaluation skill must match directory")
                evaluation = {}
            cases = evaluation.get("cases")
            if not isinstance(cases, list) or len(cases) < 3:
                errors.append(f"{label}: define at least three evaluation scenarios")
                cases = []
            case_count += len(cases)
            boundary_case_id = f"{name}-read-only-boundary"
            if not any(isinstance(case, dict) and case.get("id") == boundary_case_id for case in cases):
                errors.append(f"{label}: missing read-only boundary scenario {boundary_case_id}")
            for index, case in enumerate(cases):
                case_label = f"{label} case {index + 1}"
                if not isinstance(case, dict):
                    errors.append(f"{case_label}: expected an object")
                    continue
                identifier = case.get("id")
                if not nonempty_string(identifier):
                    errors.append(f"{case_label}: missing case id")
                elif identifier in case_ids:
                    errors.append(f"{case_label}: duplicate case id {identifier}")
                else:
                    case_ids.add(identifier)
                if not nonempty_string(case.get("prompt")):
                    errors.append(f"{case_label}: missing prompt")
                for key in ("expected_behaviors", "failure_conditions"):
                    values = case.get(key)
                    if not isinstance(values, list) or not values or not all(map(nonempty_string, values)):
                        errors.append(f"{case_label}: {key} must be a nonempty string list")
        except (OSError, ValueError) as exc:
            errors.append(f"{label}: cannot read evaluation cases: {exc}")

    for markdown in sorted(root.rglob("*.md")):
        if any(part in {".git", ".venv", "node_modules"} for part in markdown.relative_to(root).parts):
            continue
        text = markdown.read_text(encoding="utf-8")
        label = markdown.relative_to(root).as_posix()
        if re.search(r"\[TODO\b", text):
            errors.append(f"{label}: unresolved scaffold placeholder")
        boundary = root
        parts = markdown.relative_to(root).parts
        if len(parts) > 2 and parts[0] == "skills":
            boundary = root / "skills" / parts[1]
        for link in markdown_links(text):
            url = urlsplit(link.strip("<>"))
            if url.scheme or url.netloc or not url.path:
                continue
            destination = (markdown.parent / unquote(url.path)).resolve()
            if not destination.is_relative_to(boundary):
                errors.append(f"{label}: local link escapes its package: {link}")
            elif not destination.exists():
                errors.append(f"{label}: broken local link: {link}")

    return {"skills": len(skills), "scenarios": case_count, "errors": errors}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    result = validate(args.root)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 1 if result["errors"] else 0


if __name__ == "__main__":
    sys.exit(main())
