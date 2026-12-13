<!-- Synced from the repository root by scripts/sync-readme.ts. Do not edit directly. -->

# flash-debug

[简体中文](https://github.com/flash-debug-js/flash-debug/blob/main/README_CN.md) · **English**

> A local-first remote debugging log console: any platform that can make an HTTP request can report logs into one live panel. Mobile devices can additionally stream logs via ADB / HDC, and everything is reachable from anywhere through a public tunnel.

[![npm version](https://img.shields.io/npm/v/flash-debug.svg)](https://www.npmjs.com/package/flash-debug)
[![node](https://img.shields.io/node/v/flash-debug.svg)](https://nodejs.org)

![Flash Debug Inspector](https://raw.githubusercontent.com/flash-debug-js/flash-debug/main/.github/assets/inspector.png)

---

## Why

Log reporting has a built-in tension: 99% of what you report is never looked at, yet the fear of under-instrumenting means you can't reproduce the full flow when something actually breaks.

`flash-debug` eases that tension. Keep the logs that matter — payments, orders — with paid vendors like Alibaba Cloud SLS or 观测云, and hand the messy, comprehensive ones to `flash-debug`: one `npx` starts a local Inspector and, when needed, a temporary public address.

It's not tied to a client type: **if your program can send an HTTP request, it can report logs** — web, desktop, backend services, mobile apps and scripts all work. And when the device or environment isn't in your hands, you can just send the link to a colleague instead of describing screenshots over chat.

```text
Web / Desktop / Server / Mobile / CLI ──HTTPS──┐
                                               ├── Cloudflare Tunnel ──> local Nitro server
Android ADB · HarmonyOS HDC ───────────────────┤
Browser Inspector ─────────────────────────────┘
```

> Background reading: [一个随时启动的日志收集工具](https://imba97.com/post/821) (Chinese)

## Features

- **Unified log view** — logs reported by any client over HTTP, Android `logcat` and HarmonyOS `HiLog` land in one list, separated by source, level and device.
- **Simple protocol** — one JSON event is one log; `POST /api/v1/logs/batch` is all you need, with no language or framework lock-in.
- **Live streaming** — SSE-based real-time updates with cursor-based recovery after reconnects; existing logs are never cleared.
- **Public access** — one command opens a tunnel and prints a shareable URL and QR code; named mode gives you a stable subdomain.
- **Device adapters** — built-in ADB and HDC adapters enumerate devices and stream logs, recovering from disconnects (no `adb`/`hdc` needed if you don't use them).
- **Dense Inspector** — virtualized long lists, multi-select and range select, search plus level/source filters, pause-follow, copy raw JSON, and paste external JSON logs for side-by-side inspection.
- **Structured details** — expand a log to see its body, error and stack trace, attributes and device info; JSON / JSONC / JSONL / YAML / ANSI content is detected and highlighted.
- **Declarative capture filters** — adapters declare the filters they support and the Inspector renders the controls; applying a change restarts capture without dropping received logs.

## Requirements

- Node.js **>= 22.14**
- Only when using device adapters: Android requires `adb`; HarmonyOS requires `hdc` (bundled with the DevEco Studio SDK, or pass `--hdc-path`)

## Quick start

Run it in your project directory:

```bash
npx flash-debug
```

The CLI prints both addresses:

```text
Inspector  http://127.0.0.1:4517
Public     https://xxxx.trycloudflare.com
```

Open either one in a browser. To keep everything local without a tunnel:

```bash
npx flash-debug --no-tunnel
```

## Reporting logs

### Any client (HTTP API)

Post logs in batches to the URL returned at startup — any language and any runtime works:

```text
POST /api/v1/logs/batch
Content-Type: application/json

{
  "protocolVersion": 1,
  "clientId": "web-console",
  "items": [
    {
      "id": "boot-1-42",
      "timestamp": "2026-11-13T10:00:00.000Z",
      "level": "error",
      "source": "app",
      "tag": "AI_API",
      "message": "request failed"
    }
  ]
}
```

Every log is a complete, immutable JSON event; `id` is used for idempotent deduplication. `source` accepts any custom value, and the Inspector builds source filters from whatever it receives. To require authentication, set `FLASH_DEBUG_INGEST_TOKEN` and send `Authorization: Bearer <token>` from the client.

### Android (device adapter)

```bash
npx flash-debug --adapter adb --device <device-id>
```

Use `--adb-path` when `adb` is not on your PATH.

### HarmonyOS (device adapter)

```bash
npx flash-debug --adapter hdc --device <device-id>
```

```bash
npx flash-debug --adapter hdc --hdc-path "C:/DevEco Studio/sdk/default/HarmonyOS/toolchains/hdc.exe"
```

HDC captures Warning / Error / Fatal app logs by default; refine by type, level, domain, tag, PID or regular expression from the Inspector.

### Flutter apps

Flutter reports through the same batch endpoint, or wires its Logger output into a sink so errors and request context are sent together.

## AI-assisted integration

If you use an AI coding assistant (GitHub Copilot, Claude Code, Cursor, …), install the official `flash-debug` skill and let it generate integration code for your language and framework:

```bash
pnpx skills add flash-debug-js/skills
```

Then describe what you need — e.g. "add flash-debug log reporting to this Express service" — and the assistant follows the protocol docs and examples in the skill to produce working code and config.

## Configuration

The CLI reads `flash-debug.config.ts` / `.mjs` / `.json` from the current directory and loads `.env` by default. Any config option can be overridden by the matching CLI flag.

```ts
import { defineConfig } from 'flash-debug'

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 4517,
  },
  tunnel: {
    mode: 'named',
    zone: 'example.com',
    subdomain: 'fd-{rand:4}',
  },
  clients: {
    adapter: 'adb',
    device: 'emulator-5554',
  },
})
```

JSON config needs no `defineConfig`:

```json
{
  "tunnel": {
    "mode": "named",
    "zone": "example.com",
    "subdomain": "fd-{rand:4}"
  }
}
```

Environment variables also work and take precedence over the config file:

```env
FLASH_DEBUG_MODE=named
FLASH_DEBUG_ZONE=example.com
FLASH_DEBUG_SUBDOMAIN=fd-{rand:4}
FLASH_DEBUG_PORT=4517
FLASH_DEBUG_HOST=127.0.0.1
```

| Option | Description | Default |
| --- | --- | --- |
| `server.host` / `--host` | Local listen address | `127.0.0.1` |
| `server.port` / `--port` | Local port | `4517` |
| `--no-tunnel` | Start the local Inspector only | Tunnel on |
| `tunnel.mode` / `--mode` | `quick` temporary host; `named` stable host | `quick` |
| `tunnel.zone` / `--zone` | DNS zone for named mode | — |
| `tunnel.subdomain` / `--subdomain` | Subdomain template; `{rand:N}` regenerates each run | `fd-{rand}` (4 random chars) |
| `clients.adapter` / `--adapter` | Log adapter: `adb` or `hdc` | — |
| `clients.device` / `--device` | Target device ID, required with multiple devices | auto-picked if single |
| `--env-file` | Custom environment file | `cwd/.env` |

Named mode requires Cloudflare credentials in `.env` (`CLOUDFLARE_ZONE_ID` is optional):

```env
CLOUDFLARE_API_TOKEN=...
CLOUDFLARE_ACCOUNT_ID=...
CLOUDFLARE_ZONE_ID=...
```

If the same `.env` is already used by `flash-nexus`, setting only `FLASH_NEXUS_MODE`, `FLASH_NEXUS_ZONE` and `FLASH_NEXUS_SUBDOMAIN` works too.

## Using the Inspector

- The left rail switches between sources (built dynamically from received logs, e.g. app, ADB, HDC) and devices; the right panel shows details for the selected log.
- Click to select, `Ctrl`/`Shift` for multi- and range-select, double-click or middle-click to open details, `Ctrl+C` to copy the raw JSON.
- `Ctrl+V` pastes external JSON logs into a separate view that never mixes with live logs.
- The header shows tunnel and device connection status, copy-connection info, a QR code, and session controls.
- The Inspector keeps the latest 5000 logs; older records roll off while details load on demand to keep the list smooth.

Common shortcuts:

| Shortcut | Action |
| --- | --- |
| `/` | Focus search |
| `X` | Toggle live / pasted log view |
| `Q` | Show connection QR code |
| `Esc` | Close dialog |
| `Ctrl+C` | Copy selected logs as JSON |

## FAQ

**The tunnel URL doesn't load.**
Check the local port isn't taken and that `--no-tunnel` isn't set; named mode also needs valid Cloudflare credentials and zone config.

**Logs don't show up.**
The page fetches history first, then connects via SSE. If `FLASH_DEBUG_INGEST_TOKEN` is set, make sure the client sends the same Bearer token.

**Multiple devices at once?**
One run attaches one device log session; start several instances on different ports instead.

## License

MIT
