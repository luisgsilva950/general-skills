"""Copy Factory and its skills into one project's .omp without overwriting files."""
import argparse
from pathlib import Path
import shutil

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('project', type=Path)
parser.add_argument('--dry-run', action='store_true')
args = parser.parse_args()
source = Path(__file__).resolve().parent
if not args.project.is_dir():
    parser.error('Choose an existing project directory.')
target = args.project.resolve() / '.omp'
files = [source / 'extensions/factory.ts', *sorted(source.glob('agents/factory-*.md')),
         *sorted((source / 'factory').glob('*.ts')), *sorted((source / 'factory/web').glob('*'))]
skills = source.parent / 'skills'
if not (skills / 'deliver-software-changes/SKILL.md').is_file():
    parser.error('Run this installer from the general-skills checkout.')
files.extend(path for path in skills.rglob('*') if path.is_file() and '__pycache__' not in path.parts)
plan = []
for path in files:
    if path.name.endswith('.test.ts'):
        continue
    relative = path.relative_to(source) if path.is_relative_to(source) else path.relative_to(source.parent)
    dest = target / relative
    if not dest.resolve().is_relative_to(target) or dest.is_symlink():
        parser.error(f'Unsafe destination: {dest}')
    if dest.exists():
        if not dest.is_file() or path.read_bytes() != dest.read_bytes():
            parser.error(f'Conflict: {dest}. No files copied.')
    else:
        plan.append((path, dest))
if not args.dry_run:
    for path, dest in plan:
        dest.parent.mkdir(exist_ok=True, parents=True)
        with path.open('rb') as src, dest.open('xb') as out:
            shutil.copyfileobj(src, out)
print(f'{target}: {len(plan)} files {"planned" if args.dry_run else "installed"}.')
