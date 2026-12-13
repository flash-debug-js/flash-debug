<!-- Synced from the repository root by scripts/sync-readme.ts. Do not edit directly. -->

# flash-debug

[English](https://github.com/flash-debug-js/flash-debug/blob/main/README.md) · **简体中文**

> 本地运行的远程调试日志台：任何端只要能调用接口，就能把日志上报到同一个实时面板；移动端还可直接接入 ADB / HDC 采集设备日志，并通过公网 Tunnel 在任意设备上打开。

[![npm version](https://img.shields.io/npm/v/flash-debug.svg)](https://www.npmjs.com/package/flash-debug)
[![node](https://img.shields.io/node/v/flash-debug.svg)](https://nodejs.org)

![Flash Debug Inspector](https://raw.githubusercontent.com/flash-debug-js/flash-debug/main/.github/assets/inspector.png)

---

## 为什么需要它

日志上报一直有个矛盾：一边是 99% 的日志上报毫无作用，一边又怕埋点不够细致，真出问题时无法复现完整链路。

`flash-debug` 想缓解这个矛盾——把支付、订单这类重要的日志留给 SLS、观测云等付费厂商，繁杂而全面的日志交给 `flash-debug`：一次 `npx` 就能启动，本地跑一个 Inspector，顺带开一条公网临时地址。

它不限定客户端类型：**只要你的程序能发起 HTTP 请求，就能上报日志**，Web、桌面、后端服务、移动端、脚本都可以。当设备或运行环境不在手边时，也能直接把链接发给同事，不用再靠截图复述。

```text
Web / Desktop / Server / Mobile / CLI ──HTTPS──┐
                                               ├── Cloudflare Tunnel ──> 本地 Nitro 服务
Android ADB · HarmonyOS HDC ───────────────────┤
Browser Inspector ─────────────────────────────┘
```

> 更多背景可阅读：[一个随时启动的日志收集工具](https://imba97.com/post/821)

## 功能

- **统一日志视图**：任意客户端通过接口上报的日志、Android `logcat`、HarmonyOS `HiLog` 汇入同一个列表，按来源、级别、设备区分。
- **协议简单**：一条 JSON 事件就是一条日志，`POST /api/v1/logs/batch` 即可接入，不绑语言和框架。
- **实时推送**：基于 SSE 的实时日志流，断线后自动用事件游标补齐缺失日志，不清空已有内容。
- **公网访问**：一条命令开启 Tunnel，生成可分享的地址和二维码；也支持固定子域名的 named 模式。
- **设备接入**：内置 ADB 与 HDC 适配器，自动枚举设备并持续采集日志，设备断开可恢复（不使用设备时无需安装 `adb` / `hdc`）。
- **高密度 Inspector**：虚拟滚动长列表、多选与区间选择、搜索与按级别/来源过滤、暂停跟随、复制原始 JSON、粘贴外部 JSON 日志对照查看。
- **结构化详情**：展开单条日志查看正文、错误与堆栈、属性和设备信息；JSON / JSONC / JSONL / YAML / ANSI 内容自动识别并高亮。
- **可配置采集筛选**：适配器声明支持的筛选项，Inspector 据此生成控件，调整后重启采集会话而不丢失已收到的日志。

## 环境要求

- Node.js **>= 22.14**
- 仅在使用设备适配器时需要：Android 调试需要 `adb`；HarmonyOS 调试需要 `hdc`（可来自 DevEco Studio SDK，或用 `--hdc-path` 指定）

## 快速开始

在项目目录下直接运行：

```bash
npx flash-debug
```

启动后终端会输出本地与公网地址：

```text
Inspector  http://127.0.0.1:4517
Public     https://xxxx.trycloudflare.com
```

浏览器打开任一地址即可使用。只想本地查看、不开公网 Tunnel：

```bash
npx flash-debug --no-tunnel
```

## 上报日志

### 任意客户端（HTTP 接口）

把日志以批量接口上报到启动时得到的地址即可，任何语言、任何运行时都可以接入：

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

每条日志都是完整、不可变的 JSON 事件，`id` 用于幂等去重。`source` 可以是任意自定义值，Inspector 会据此自动生成来源分类。需要鉴权时设置环境变量 `FLASH_DEBUG_INGEST_TOKEN`，客户端以 `Authorization: Bearer <token>` 发送。

### Android（设备适配器）

```bash
npx flash-debug --adapter adb --device <device-id>
```

`adb` 不在 PATH 中时用 `--adb-path` 指定可执行文件。

### HarmonyOS（设备适配器）

```bash
npx flash-debug --adapter hdc --device <device-id>
```

```bash
npx flash-debug --adapter hdc --hdc-path "C:/DevEco Studio/sdk/default/HarmonyOS/toolchains/hdc.exe"
```

HDC 默认只采集应用日志的 Warning / Error / Fatal 级别，可在 Inspector 中继续按类型、级别、Domain、Tag、PID 和正则表达式调整。

### Flutter 应用

Flutter 端同样通过上面的批量接口上报，或在 SDK 中把 Logger 输出接入为一个 sink，附带错误信息和请求上下文一并发送。

## AI 辅助接入

如果使用 AI 编程助手（如 GitHub Copilot、Claude Code、Cursor 等），可以直接安装 `flash-debug` 官方技能，让助手按你的项目语言和框架生成上报代码：

```bash
pnpx skills add flash-debug-js/skills
```

安装后向助手描述需求（例如「把 flash-debug 日志上报接入这个 Express 服务」），它会读取技能中的协议说明与示例，直接产出可用代码和配置。

## 配置

CLI 会从当前目录读取 `flash-debug.config.ts` / `.mjs` / `.json`，并默认加载 `.env`。配置文件中的选项都可以被同名命令行参数覆盖。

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

JSON 配置无需 `defineConfig`：

```json
{
  "tunnel": {
    "mode": "named",
    "zone": "example.com",
    "subdomain": "fd-{rand:4}"
  }
}
```

也可以用环境变量，优先级高于配置文件：

```env
FLASH_DEBUG_MODE=named
FLASH_DEBUG_ZONE=example.com
FLASH_DEBUG_SUBDOMAIN=fd-{rand:4}
FLASH_DEBUG_PORT=4517
FLASH_DEBUG_HOST=127.0.0.1
```

| 选项 | 说明 | 默认值 |
| --- | --- | --- |
| `server.host` / `--host` | 本地服务监听地址 | `127.0.0.1` |
| `server.port` / `--port` | 本地服务端口 | `4517` |
| `--no-tunnel` | 只启动本地 Inspector | 开启 Tunnel |
| `tunnel.mode` / `--mode` | `quick` 临时域名；`named` 固定域名 | `quick` |
| `tunnel.zone` / `--zone` | named 模式的 DNS 域名 | — |
| `tunnel.subdomain` / `--subdomain` | 子域名模板，`{rand:N}` 每次启动随机生成 | `fd-{rand}`（4 位随机） |
| `clients.adapter` / `--adapter` | 日志适配器：`adb` 或 `hdc` | — |
| `clients.device` / `--device` | 目标设备 ID，多设备时必填 | 单设备自动选择 |
| `--env-file` | 指定环境变量文件 | `cwd/.env` |

`named` 模式需要在 `.env` 中提供 Cloudflare 凭据（`CLOUDFLARE_ZONE_ID` 可选）：

```env
CLOUDFLARE_API_TOKEN=...
CLOUDFLARE_ACCOUNT_ID=...
CLOUDFLARE_ZONE_ID=...
```

如果同一份 `.env` 已供 `flash-nexus` 使用，只设置 `FLASH_NEXUS_MODE`、`FLASH_NEXUS_ZONE`、`FLASH_NEXUS_SUBDOMAIN` 也会被沿用。

## Inspector 使用

- 左侧栏按来源（由实际收到的日志动态生成，如 app、ADB、HDC）和设备切换视图，右侧栏展示选中日志的详情。
- 列表支持点击选择、`Ctrl`/`Shift` 多选与区间选择、双击或中键打开详情、`Ctrl+C` 复制原始 JSON。
- `Ctrl+V` 可粘贴外部 JSON 日志，与实时日志分开查看、互不干扰。
- 顶栏可查看 Tunnel 与设备连接状态、复制连接信息、打开二维码、结束会话。
- 默认保留最近 5000 条日志在 Inspector 中，更早的记录从列表滚出；详情按需加载，列表保持流畅。

常用快捷键：

| 快捷键 | 作用 |
| --- | --- |
| `/` | 聚焦搜索框 |
| `X` | 切换实时日志 / 粘贴日志视图 |
| `Q` | 显示连接二维码 |
| `Esc` | 关闭弹窗 |
| `Ctrl+C` | 复制选中日志的 JSON |

## 常见问题

**Tunnel 地址打不开？**
确认本地端口未被占用，且 `--no-tunnel` 未开启；`named` 模式需检查 Cloudflare 凭据与 Zone 配置。

**日志没有出现在页面上？**
页面会先拉取历史日志再连接 SSE。若客户端上报时设置了 `FLASH_DEBUG_INGEST_TOKEN`，请确保请求头中的 Bearer token 一致。

**多台设备想同时调试？**
当前一次运行接入一个设备日志会话，可启动多个实例并分别使用不同端口。

## 许可证

MIT
