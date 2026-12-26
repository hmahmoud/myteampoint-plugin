# The ChatGPT package

The same server and the same skills as the plugin at the root of this
repository, packed the way the ChatGPT plugin directory takes them.

## Build

```
npm run build:openai
```

Needs Node 20 or newer and nothing else. It writes
`dist/myteampoint-openai-<version>.zip` with:

- `plugin.json`: the listing details, the test cases and the release notes.
- `mcp.json`: one connection to `https://api.myteampoint.com/mcp`, with
  browser sign-in.
- `skills/`: the five skills from the root `skills/` folder, copied in, and
  `get-started` from this folder.
- `assets/`: the icons.

The same command checks the package and stops on the first problem list: the
layout, every limit of the listing fields, the icons, the skill headers, the
test cases, and that there is no hook, no key and no address that is not
https. `npm run check:openai` runs the checks and writes nothing.

## What is where

| File | Purpose |
| --- | --- |
| `plugin.json` | Manifest and listing. |
| `mcp.json` | The connection. |
| `skills/get-started/SKILL.md` | The first-steps skill the directory asks for. |
| `assets/` | Square icons for light and dark, as SVG. |
| `review/video-script.md` | The walkthrough that goes with a submission. |

Nothing in this folder is read by the plugin at the root.
