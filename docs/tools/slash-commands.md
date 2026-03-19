# Slash Commands

This page lists the built-in OpenClaw slash commands that operators can use from chat surfaces.

## Session

- `/new` — Start a new session.
- `/reset` — Reset the current session.
- `/compact` — Compact the session context.
- `/stop` — Stop the current run.

## Options

- `/think` — Set thinking level.
- `/thinking` — Alias for `/think`.
- `/t` — Short alias for `/think`.
- `/model` — Show or set the model.
- `/models` — List model providers or provider models.
- `/verbose` — Toggle verbose mode.
- `/v` — Short alias for `/verbose`.
- `/reasoning` — Toggle reasoning visibility.
- `/reason` — Alias for `/reasoning`.
- `/elevated` — Toggle elevated mode.
- `/elev` — Alias for `/elevated`.
- `/exec` — Set exec defaults for this session.
- `/queue` — Adjust queue settings.
- `/config` — Show or set config values.
- `/debug` — Set runtime debug overrides.

## Status

- `/help` — Show a concise help summary.
- `/commands` — List all slash commands.
- `/status` — Show current status.
- `/whoami` — Show your sender id.
- `/id` — Alias for `/whoami`.
- `/context` — Explain how context is built and used.
- `/usage` — Show usage footer or cost summary.
- `/export-session` — Export the current session to HTML.
- `/export` — Alias for `/export-session`.

## Management

- `/allowlist` — List, add, or remove allowlist entries.
- `/approve` — Approve or deny exec requests.
- `/restart` — Restart OpenClaw.
- `/activation` — Set group activation mode.
- `/send` — Set send policy.

## Media

- `/tts` — Control text-to-speech.

## Tools

- `/skill` — Run a skill by name.
- `/skill-lab` — Run the offline skill lab and inspect promotion artifacts.

### `/skill-lab` subcommands

- `/skill-lab run <skill>`
- `/skill-lab report <run-id>`
- `/skill-lab report-json <run-id>`
- `/skill-lab promote <run-id> [candidate-id]`
- `/skill-lab apply <run-id> [candidate-id]`

- `/subagents` — List, kill, log, spawn, or steer subagent runs for this session.
- `/kill` — Kill a running subagent.
- `/steer` — Send guidance to a running subagent.
- `/tell` — Alias for `/steer`.
- `/bash` — Run host shell commands.

## Docks

- `/dock-telegram` — Switch replies to Telegram.
- `/dock_telegram` — Alias for `/dock-telegram`.
- `/dock-discord` — Switch replies to Discord.
- `/dock_discord` — Alias for `/dock-discord`.
- `/dock-slack` — Switch replies to Slack.
- `/dock_slack` — Alias for `/dock-slack`.
