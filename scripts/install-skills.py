#!/usr/bin/env python3
"""Install the local skill catalog without replacing existing entries."""

import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys


DIRECTORIES = {
    **dict.fromkeys(("shared", "codex", "cursor", "gemini", "opencode", "copilot-cli"), ".agents/skills"),
    "claude": ".claude/skills",
    "vscode": ".copilot/skills",
}


def log(icon, message):
    print(f"{icon}  {message}", flush=True)


def install_directories(skills, destination, copy, dry_run):
    action = "Copy" if copy else "Link"
    log("📂", f"Destination: {destination} ({action.lower()} mode)")
    if not dry_run:
        destination.mkdir(parents=True, exist_ok=True)
    else:
        for path in (destination, *destination.parents):
            if os.path.lexists(path) and not path.is_dir():
                raise NotADirectoryError(f"Destination path is not a directory: {path}")

    added = linked = kept = 0
    for source in skills:
        target = destination / source.name
        if os.path.lexists(target):
            if target.is_symlink() and target.exists() and target.samefile(source):
                log("↪️", f"Already linked: {source.name}")
                linked += 1
            else:
                log("⚠️", f"Kept existing entry: {target}")
                kept += 1
        else:
            log("📦" if copy else "🔗", f"{action}: {source.name}")
            if not dry_run:
                if copy:
                    shutil.copytree(source, target)
                else:
                    target.symlink_to(source, target_is_directory=True)
            added += 1

    result = "would be added" if dry_run else "added"
    log("📊", f"{added} {result} · {linked} already linked · {kept} existing entries kept")


def install_omp(root, dry_run):
    name = json.loads((root / "package.json").read_text(encoding="utf-8"))["name"]
    log("🔎", "Checking the OMP user plugin directory for the active profile.")
    output = subprocess.check_output(["omp", "plugin", "doctor", "--json"], cwd=root, text=True)
    checks = {entry["name"]: entry for entry in json.loads(output)}
    directory = checks.get("plugins_directory", {})
    status = directory.get("status")
    message = directory.get("message", "")
    # Ask OMP for its resolved directory rather than deriving profile or XDG paths.
    prefix = "Found at "
    if status == "ok" and message.startswith(prefix):
        target = Path(message.removeprefix(prefix)) / "node_modules" / name
        log("📂", f"Plugin path: {target}")
        if os.path.lexists(target):
            registered = f"plugin:{name}" in checks
            if registered and target.exists() and target.samefile(root):
                log("↪️", f"Already linked: {name}; registration left unchanged.")
                return
            raise FileExistsError(f"Kept existing OMP plugin path: {target}")
    elif status != "warning" or message != "Not created yet":
        raise RuntimeError("Could not determine the OMP plugin directory; nothing was linked.")

    if f"plugin:{name}" in checks or f"orphan:{name}" in checks:
        raise FileExistsError(f"Kept existing OMP plugin registration: {name}")

    log("🔗", f"Link OMP plugin: {name} → {root}")
    if not dry_run:
        subprocess.run(["omp", "plugin", "link", str(root)], cwd=root, check=True)
        log("📊", f"Linked {name}. Run `omp skill list` to check discovery.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    target = parser.add_mutually_exclusive_group(required=True)
    target.add_argument("harness", nargs="?", choices=("omp", *DIRECTORIES))
    target.add_argument("--dest", metavar="DIRECTORY", type=Path, help="custom skill discovery directory")
    parser.add_argument("--copy", action="store_true", help="copy skill folders instead of linking them")
    parser.add_argument("--dry-run", action="store_true", help="report what would change without installing it")
    args = parser.parse_args()
    if args.harness == "omp" and args.copy:
        parser.error("--copy requires a directory-based harness or --dest")

    root = Path(__file__).resolve().parents[1]
    try:
        skills = sorted(manifest.parent for manifest in (root / "skills").glob("*/SKILL.md") if manifest.is_file())
        if not skills:
            raise FileNotFoundError(f"No skill packages found in {root / 'skills'}")
        log("🚀", f"General Skills · {len(skills)} packages · {args.harness or 'custom destination'}")
        log("📍", f"Catalog: {root / 'skills'}")
        if args.dry_run:
            log("🧪", "Dry run: no installation changes will be made.")

        if args.harness == "omp":
            install_omp(root, args.dry_run)
        else:
            destination = args.dest.expanduser().absolute() if args.dest else Path.home() / DIRECTORIES[args.harness]
            install_directories(skills, destination, args.copy, args.dry_run)
        log("✅", "Preview complete." if args.dry_run else "Installation complete.")
        return 0
    except (OSError, RuntimeError, ValueError, subprocess.CalledProcessError) as error:
        print(f"❌  {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
