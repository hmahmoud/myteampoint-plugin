# MyTeamPoint plugin

MyTeamPoint looks after computers and servers for IT providers, IT teams and
people who run their own servers. This plugin connects your AI assistant to
your MyTeamPoint account and adds five skills for everyday IT work.

You need a MyTeamPoint account. The plugin connects to the remote MyTeamPoint
service at https://api.myteampoint.com/mcp. Claude and GitHub Copilot use
the same five skills.

[MyTeamPoint](https://myteampoint.com) | [Claude integration](https://myteampoint.com/integrations/claude) | [ChatGPT integration](https://myteampoint.com/integrations/chatgpt)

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
  of your conversation. The connection itself sends it to nobody else.
- MyTeamPoint keeps an audit record of every call the assistant makes.
- The plugin itself stores nothing and collects nothing.

[Privacy policy](https://myteampoint.com/privacy)

## What the tools can do in your name

The MyTeamPoint server has up to 100 tools. Which ones you get depends on your
role and on your choice at sign-in. With **read only** you get the tools that
read, and none of the changes below.

**Read (73 tools).** Devices, their state, logs, updates and backups, alerts,
checks, security findings, tickets and chats, invoices and contracts,
appointments, Microsoft 365 users and devices, the audit record, and rows from
the databases you connected to MyTeamPoint. One of these tools, `run_report`,
also saves the finished report in MyTeamPoint. None of them changes a device
or contacts anyone.

**Prepare a change (27 tools).** These tools only write a draft. The draft
waits in MyTeamPoint under "Waiting for approval" until a person with the
right role approves it there. The assistant cannot approve it. After the
approval, a draft can:

- **Send.** Email a ticket reply to your client, email the invitations of an
  appointment, or show a message on the screen of a device.
- **Delete.** Delete or overwrite data in a database, remove files and
  container images to free disk space, or remove a threat that Microsoft
  Defender found. A backup run also removes older backups that its retention
  rules no longer keep.
- **Change access.** A database change can also change what a database user may
  do. No tool changes who can sign in to MyTeamPoint, a person's role or what
  is shared with whom.
- **Change a device.** Restart it now or at a planned time, apply updates,
  start, stop or restart a service or a container, end a process, run a
  backup, a virus scan or a scan for updates, refresh the virus definitions,
  scan your network, or run a script that your organization approved before.
  Such a script does whatever it was written to do.
- **Write a record.** Open a ticket, add a note to a ticket or an alert,
  acknowledge an alert, book an appointment, or create a draft invoice.

Automation rules that your organization set up in MyTeamPoint react to an
approved change as they do to any other.

**Pay and publish.** No tool pays, charges a card, moves money or publishes
anything in public. A draft invoice is not sent to the client: a person checks
it and issues it in MyTeamPoint.

No tool opens a remote screen. The plugin itself is text and one web
connection; nothing in it runs on your computer.

## Example questions

- "Run my morning check."
- "Why is the web server of Northwind slow?"
- "Is it safe to update the file server tonight?"
- "Sort my open tickets and draft replies for the urgent ones."
- "Write the monthly review for Northwind."

## Support

[MyTeamPoint support](https://myteampoint.com/support)

## License

MIT. See `LICENSE`.
