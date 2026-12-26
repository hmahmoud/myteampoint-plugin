# MyTeamPoint plugin

MyTeamPoint looks after computers and servers for IT providers, IT teams and
people who run their own servers. This plugin connects your AI assistant to
your MyTeamPoint account and adds five skills for everyday IT work.

You need a MyTeamPoint account. Create one at https://myteampoint.com.

## What the plugin contains

- One connection to the MyTeamPoint server at `https://api.myteampoint.com/mcp`.
- Five skills, each a plain text file under `skills/`.

There are no hooks, no scripts, no local server and nothing to install or run
on your computer.

## Install

The same plugin works in Claude and in GitHub Copilot.

**GitHub Copilot in VS Code**

1. Open the Command Palette and run `Chat: Install Plugin from Source`.
2. Enter `https://github.com/hmahmoud/myteampoint-plugin`.
3. Ask a question in agent mode, for example "Run my morning check". VS Code
   opens the MyTeamPoint sign-in page the first time.

**GitHub Copilot CLI**

```
copilot plugin install hmahmoud/myteampoint-plugin
```

**Claude**

Follow the steps at https://myteampoint.com/integrations/claude.

**ChatGPT**

Follow the steps at https://myteampoint.com/integrations/chatgpt. The package
for ChatGPT is built from `openai/` with `npm run build:openai`; see
`openai/README.md`.

`plugin.json` and `mcp.json` at the root follow the Agent Plugins standard
that GitHub Copilot reads. `.claude-plugin/plugin.json` and `.mcp.json` are
the same plugin for Claude. Both point at the same server and the same skills.

## Skills

| Skill | What it does |
| --- | --- |
| `morning-check` | Offline devices, open alerts, failed jobs and pending updates across your clients, most urgent first. |
| `diagnose-device` | Finds why one device is slow or failing, with the evidence and the next step. |
| `update-readiness` | Says whether it is safe to update a device now: backups, disk space, what runs on it, planned restarts. |
| `ticket-triage` | Sorts open tickets, ties them to device facts and drafts replies for your approval. |
| `client-review` | A monthly summary for one client: health, security score, work done and open risks. |

## How it connects

The first time a skill needs MyTeamPoint, your assistant opens the MyTeamPoint
sign-in page in your browser. You sign in and choose:

- **Read only** or **read and propose**.
- Which organizations the assistant may see.

You can change or remove the connection at any time in MyTeamPoint under
AI assistant, Connected apps.

## What data goes where

- The assistant reads information from your MyTeamPoint account through the
  connection: devices and their state, alerts, checks, updates, tickets,
  reports, invoices and appointments, within your own role and the
  organizations you chose.
- What it reads is sent to the AI provider you use the plugin with, as part
  of your conversation. MyTeamPoint sends nothing to any other party.
- MyTeamPoint keeps an audit record of every call the assistant makes.
- The plugin itself stores nothing and collects nothing.

Privacy policy: https://myteampoint.com/privacy

## What it can propose

With "read and propose", the assistant can prepare a change, for example
restarting a service, replying to a ticket or drafting an invoice. A prepared
change waits in MyTeamPoint under "Waiting for approval" until a person
approves it there. Nothing changes on a device, and nothing is sent to a
client, before that approval.

The assistant cannot approve changes, open a remote screen or run commands by
itself.

## Example questions

- "Run my morning check."
- "Why is the web server of Northwind slow?"
- "Is it safe to update the file server tonight?"
- "Sort my open tickets and draft replies for the urgent ones."
- "Write the monthly review for Northwind."

## Support

https://myteampoint.com/support

## License

MIT. See `LICENSE`.
