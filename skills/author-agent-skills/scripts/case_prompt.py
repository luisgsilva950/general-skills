"""Print one evaluation prompt without exposing its ID or grading criteria."""

import argparse
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cases", type=Path, help="Path to a skill's evals/cases.json")
    parser.add_argument("case_id", help="Exact case ID")
    args = parser.parse_args()

    try:
        data = json.loads(args.cases.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        parser.error(str(error))

    cases = data.get("cases") if isinstance(data, dict) else None
    if not isinstance(cases, list) or not all(isinstance(case, dict) for case in cases):
        parser.error("Expected a cases array of objects")
    matches = [case for case in cases if case.get("id") == args.case_id]
    if len(matches) != 1:
        parser.error(f"Expected one matching case, found {len(matches)}")
    prompt = matches[0].get("prompt")
    if not isinstance(prompt, str) or not prompt.strip():
        parser.error("The selected case needs a nonempty prompt")
    print(prompt)


if __name__ == "__main__":
    main()
