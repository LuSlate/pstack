# pstack in Antigravity

pstack skills use Cursor names. In Antigravity, read this file once per session, then map each Cursor name in a skill with the tables below. `<pstack>` means the installed plugin folder that holds `skills/` and `docs/` (`~/.gemini/config/plugins/pstack` globally, or `.agents/plugins/pstack` in a workspace). If a Cursor field has no row, drop it and say so. Never pass a field or value an Antigravity tool schema rejects.

## Tools

| Cursor | Antigravity |
| --- | --- |
| `Task` | `invoke_subagent` (pass `TypeName`, `Role`, `Prompt`, and optional `Model` and `Workspace`). Use `send_message` to follow up with an active subagent by `conversationId`, and `manage_subagents` to list or kill subagents. |
| `AskQuestion` | `ask_question` for multiple-choice questions. For simple yes/no questions or headless `-p` mode, ask in plain text. |
| Open a todolist, or copy steps into the todolist tool | Use `update_steps` (3–12 short imperative steps). For 1–2 steps, keep a concise checklist in your reply. |
| Run another pstack skill (`/name` or "the **name** skill") | Call `read_file` on `<pstack>/skills/<name>/SKILL.md` and follow it. When telling the user to invoke a skill via slash command, write `/<name>`. Note: Antigravity also has a built-in `/swarm` command for its native Swarm board; when referring to pstack's fan-out skill, clarify "the `pstack` `swarm` skill" if `/swarm` would be ambiguous. |
| `Grep`, `Glob` | Use Antigravity workspace search tools (such as `batch_search` or built-in search tools), or `run_command` with `rg`. |

## Subagent fields

| Cursor | Antigravity |
| --- | --- |
| `subagent_type: generalPurpose` | `TypeName: "self"` (inherits parent configuration, tools, and MCP servers). |
| `poteto-agent`, `comment-sicko` | `TypeName: "poteto-agent"`, `TypeName: "comment-sicko"` (loaded from `<pstack>/agents/`). |
| The `model:` line in `poteto-agent`'s file | Set to `pro` in this Antigravity package so Antigravity loads the agent. Pass `Model` on `invoke_subagent` calls when overriding per role, using only values accepted by `invoke_subagent`'s `Model` enum. |
| `readonly: true` | `TypeName: "research"` (read-only sandbox with no network access). When read-only shell, network, or MCP access is needed, use `TypeName: "self"`, state "do not edit files" in `Prompt`, and check `git status` afterward. |
| `readonly: false` | `TypeName: "self"` (keeps MCP servers and write tools). |
| `environment: "cloud"` | `Workspace: "branch"` (isolated clone) or `Workspace: "share"` (isolated working copy sharing repo storage). Name the target branch or commit in `Prompt`. |
| `environment: "local"` | `Workspace: "inherit"` (default; omit). |
| `cloud_base_branch: <b>` | Instruct the subagent in `Prompt` to check out `<b>` first in its isolated workspace. |
| `run_in_background: true` | Omit. `invoke_subagent` always runs in the background and notifies the parent automatically when finished; never poll in a loop. |
| `resume` | Call `send_message` with the subagent's `conversationId` if it is still active; otherwise spawn a new subagent with `invoke_subagent` and include the earlier result or file paths in `Prompt`. |
| `file_attachments` | List the absolute file paths in `Prompt`. |

## Models

| Cursor | Antigravity |
| --- | --- |
| `claude-` slugs (`claude-opus-5-5-xhigh-fast`, `claude-opus-5-5-high-fast`, `claude-fable-*`, etc.) | Map to an available value accepted by `invoke_subagent`'s `Model` enum (tier aliases `inherit`, `pro`, `flash`, `flash_lite`, or exact display names exposed in the active session's `Model` enum; drop `-fast`). Never pass a slug the tool schema rejects. |
| `grok-` and `gpt-` slugs | Not available in Antigravity; substitute an available model from `agy models` / `invoke_subagent`'s `Model` enum (or `pro` / `inherit`) and note the substitution. |
| `gemini-4-neon-*` slugs | Map to the matching Antigravity `Model` enum value (for example `Gemini Neon (XHigh)`, `Gemini Neon (High)`, or `pro`), or use `inherit`. |
| `auto` or `inherit-parent` | Pass `Model: "inherit"` (or omit `Model`). |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | `~/.gemini/config/rules/pstack-models.md`. Antigravity loads `~/.gemini/config/rules/*.md` globally into new sessions when it has valid YAML frontmatter (`trigger: always_on`). If the file or a role line is missing, fall back to the skill's default mapped through this table. |

## setup-pstack

Antigravity loads modular global rules from `~/.gemini/config/rules/*.md` into each new session, so `setup-pstack` writes its rule there. Follow its steps with these changes:

- Detect: Run `agy models` and check the `Model` enum exposed by `invoke_subagent` in the active session. Never write a model value that is not confirmed available.
- Defaults: Map each default slug with the Models table above (using only values accepted by `invoke_subagent`'s `Model` enum, or `inherit-parent` / `auto`).
- Write: Write `~/.gemini/config/rules/pstack-models.md` with Antigravity YAML frontmatter:

```markdown
---
trigger: always_on
description: pstack per-role model choices (overrides skill defaults)
---
```

  Then include the comment lines, `# defaults: 3`, `# budget`, and one line per role from step 5. Overwrite the whole file so re-runs stay idempotent.

## Paths

| Cursor | Antigravity |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.agents/skills/` (workspace), `~/.gemini/config/skills/` (global). |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `~/.gemini/config/plugins/pstack/` (global), `.agents/plugins/pstack/` (workspace), with manifest `plugin.json`. |
| `.cursor/rules/`, `.cursor/rules/*.mdc`, always-applied rules | `.agents/rules/*.md` (with `trigger: always_on` / `model_decision` / `glob` / `manual` frontmatter) or `AGENTS.md` / `GEMINI.md` (workspace); `~/.gemini/config/rules/*.md` or `~/.gemini/config/AGENTS.md` (global). Antigravity never reads `.mdc` files. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when that file exists. The plugin ships `skills/`, `agents/`, `docs/guide/`, `docs/harness/antigravity.md`, `assets/logo.png`, and `README.md`. Read the local copy instead of fetching it; give the user the URL when they need a link. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | `~/.gemini/antigravity-cli/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` (Antigravity CLI; use `~/.gemini/antigravity/brain/...` for Antigravity App). Read `transcript_full.jsonl` only for specific lines containing `truncated_fields`, and restrict to conversations belonging to the active workspace. |

## Cursor-only features

Antigravity has no Cursor Automations (`automations/benny`, routines, `update_state`, `api2.cursor.sh/automations`, `SendToUser`), Bugbot triggers, Cursor cloud agents dashboard, or built-in PR tool. When a step needs one, put one line in your reply, `Skipped in Antigravity: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line.

| Cursor | Antigravity |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| Bugbot | Bugbot comments on a GitHub PR are ordinary review threads, so triage them with the forge command (`gh`) that the step gives. Skip a step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents | `environment: "cloud"` maps to `Workspace: "branch"` or `"share"`, as in Subagent fields. Skip a step that needs the cloud agent itself, such as its dashboard status or its own machine. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |
