# Reader checks for engineering documents

## An example with two plausible readings

A design note says “Switch traffic after validation.” The approved decision permits a pilot for internal accounts only. The runbook draft says “Enable the new route.” The operator may reasonably read that as a full rollout.

A useful revision says “Keep the default route unchanged. Confirm that the pilot allowlist contains only internal accounts. If any account cannot be classified, pause and ask the release owner to check the list.” Link the decision and identify the evidence for the allowlist. If the owner or check is unknown, flag the missing prerequisite before the action. Never invent a command just to make the procedure look complete.

| Reader question | Evidence the draft should provide |
| --- | --- |
| Can I proceed today? | Decision status, prerequisites and scope |
| How do I tell that it worked? | Observable result and what would contradict it |
| What if a prerequisite fails? | Stop condition, safe recovery or responsible role |
| Which parts are still proposals? | Status next to the claim and the supporting decision |

If an independent reader is available within scope, give them just the draft and one realistic question. Record their answer in terms of the decision they would make. A plausible but wrong action calls for a revision at the point of ambiguity. If you review it yourself, describe that accurately. Keep draft notes and private source material out of the published text.

## Sources

Reviewed 2026-12-19.

- [Anthropic doc-coauthoring](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/doc-coauthoring/SKILL.md) inspired the progression from gathering context to revising the draft and testing it with a reader. The reviewed directory contained no separate license file. The workflow and pilot example here use original wording and require no particular chat client.
- [Google Technical Writing on audience](https://developers.google.com/tech-writing/one/audience) connects the audience's existing knowledge to what the document needs to teach.
- [Diátaxis](https://diataxis.fr/) distinguishes different reader needs in documentation. The proposal and operational checks above are local engineering examples.
