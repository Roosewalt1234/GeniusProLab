# GeniusProLabs — Design Specification

**Date:** 2026-05-03  
**Status:** Approved  
**Project:** D:\ClawX (GeniusProLabs Electron Desktop App)

---

## 1. Overview

GeniusProLabs is an Electron desktop application that merges two open-source projects:

- **ClawX** — OpenClaw desktop GUI (chat, channels, skills, cron, providers)
- **Paperclip** — AI company orchestration (org chart, goals, tasks, budgets, approvals)

The result is a single native desktop app that lets any user — from a solo freelancer to a small business owner to a power developer — run AI agents like a real business, locally, without a web server.

**Tagline:** *The desktop app that runs your AI business.*

---

## 2. Target Users

GeniusProLabs serves three user types in a single product:

| User | Who they are | What they care about |
|------|-------------|----------------------|
| **Solo Operator** | Freelancer / solo entrepreneur | Chat, Telegram bot, auto tasks, simplicity |
| **Small Business Owner** | 2–15 person team | Org chart, budgets, approvals, dashboard |
| **Power Builder** | Developer / AI enthusiast | Multi-agent, providers, live logs, skills |

The app scales with the user via **Progressive Unlock** — simple by default, powerful on demand.

---

## 3. Architecture: Progressive Unlock

The app has two operational modes activated by a single toggle in Settings.

### 3.1 Solo Mode (Default)

Shown on first launch. Clean, focused, no org charts or budgets.

**Features available:**
- Mission Control Dashboard (agents running + activity feed)
- Chat with AI agents (markdown, code, LaTeX, file preview)
- Channels (Telegram, WhatsApp, Discord, WeChat, and others)
- Skills browser and installer
- Cron / scheduled tasks
- Provider & model switcher (OpenClaw, Claude, Codex, Gemini, etc.)
- Settings (including Backup & Restore)
- Onboarding wizard

### 3.2 Business Mode (Unlocked)

Activated by clicking **"Unlock Business Mode"** in the sidebar or Settings. Adds the full Paperclip orchestration layer on top of Solo Mode.

**Additional features:**
- Goals & mission alignment (goal trees with progress tracking)
- Task Board (Kanban — create, assign, approve agent work)
- Org Chart (hire agents into roles: CEO, marketer, coder, support, etc.)
- Budget & cost tracking (per-agent spend, daily limits, alerts)
- Inbox & Approvals (agents pause and request human sign-off)
- Routines (recurring scheduled agent work — daily reports, weekly reviews)
- Analytics (activity charts, agent performance, cost over time, success rates)
- Multi-agent coordination (OpenClaw, Claude, Codex, Gemini in one org)

### 3.3 Mode Persistence

The selected mode is stored in the local app config (`~/.geniusprolabs/config.json`). Once unlocked, Business Mode stays active unless manually switched back. All Business Mode data (goals, tasks, org structure) is preserved when switching back to Solo Mode — nothing is deleted.

---

## 4. Application Shell

### 4.1 Window Layout

```
┌──────────────────────────────────────────────────────────────┐
│  [●][●][●]  GeniusProLabs — My AI Company          v1.0.0   │
├────┬────────────┬─────────────────────────────────────────────┤
│    │            │                                             │
│Icon│  Expanded  │              Main Content                   │
│Rail│  Sidebar   │                                             │
│    │  (labels)  │                                             │
│ 44 │   130px    │              flex: 1                        │
│ px │            │                                             │
└────┴────────────┴─────────────────────────────────────────────┘
```

### 4.2 Navigation — Collapsible Sidebar (Option D)

Two-part sidebar that collapses and expands:

- **Icon rail (44px):** Always visible. Icons for each section. Click any icon to navigate. Collapse/expand button at the bottom.
- **Expanded panel (130px):** Shows section labels and named nav items. Toggles open/closed. State persists across sessions.

**Solo Mode sidebar sections:**
```
[G logo]
─────────
🏠 Dashboard
📥 Inbox        [badge]
💬 Chat
─────────
📡 Channels
🔧 Skills
⏰ Cron
─────────
⚙️ Settings
[profile avatar]
```

**Business Mode sidebar sections:**
```
[G logo]
─────────────
COMMAND
  🏠 Dashboard
  📥 Inbox     [badge]
  💬 Chat
─────────────
COMPANY
  🎯 Goals
  🗂️ Tasks
  🏢 Org Chart
  💰 Budget
─────────────
OPERATIONS
  🤖 Agents
  📡 Channels
  🔧 Skills
  ⏰ Routines
─────────────
  ⚙️ Settings
[profile avatar]
```

### 4.3 Title Bar

Native Electron title bar. Displays:
- App name + current company name (e.g. "GeniusProLabs — My AI Company")
- Version number (right-aligned)
- System tray icon (minimise to tray on close, not quit)

---

## 5. Dashboard — Mission Control

The home screen. Opens on every launch. Shows the live state of the AI business at a glance.

### 5.1 Layout

```
┌─────────────────────────────────────────────────────┐
│ Mission Control          ● 3 agents running  [+ New Task] │
├──────────┬──────────┬──────────┬──────────────────────┤
│ Agents   │  Tasks   │  Spend   │   Need Approval      │
│ Active   │  Open    │  Today   │                      │
│    3     │   12     │  $4.20   │       2              │
├──────────┴──────────┴──────────┴──────────────────────┤
│                          │                            │
│    Active Agents         │     Live Activity          │
│  ● Marketing  writing…   │  ✓ Blog draft done  2m ago │
│  ● Support    replying…  │  ⏳ Approval needed 5m ago │
│  ⚠ Research   approval   │  ✓ Telegram reply  8m ago  │
│  ○ Coder      idle       │  ✓ Daily report    1h ago  │
│                          │                            │
└──────────────────────────┴────────────────────────────┘
```

### 5.2 Metric Tiles (top row)

Four always-visible stat tiles:
1. **Agents Active** (green) — count of currently running agents
2. **Open Tasks** (purple) — total unresolved tasks on the board
3. **Today's Spend** (amber) — cumulative AI API cost since midnight
4. **Need Approval** (red) — tasks paused waiting for human sign-off

Clicking any tile navigates to the relevant section.

### 5.3 Active Agents Panel (bottom-left)

Live list of all configured agents with:
- Status dot: green (running), amber (awaiting approval), grey (idle)
- Agent name
- Current activity description (what it's doing right now)

### 5.4 Live Activity Feed (bottom-right)

Chronological feed of recent agent events:
- Task completions
- Approval requests
- Channel messages sent/received
- Cron job executions
- Errors or warnings

Events animate in when they arrive. Feed is limited to the last 50 entries.

---

## 6. Feature Specifications

### 6.1 Chat

Direct conversation with any AI agent. Source: ClawX.

- Markdown rendering (headers, bold, italic, lists, tables)
- Code blocks with syntax highlighting (Monaco editor)
- LaTeX / KaTeX math rendering
- File preview panel (images, diffs, PDFs)
- Agent selector (switch which agent you're talking to)
- Conversation history persisted locally
- "New Chat" shortcut: Cmd/Ctrl+N

### 6.2 Channels

Messaging platform integrations. Source: ClawX.

Supported channels:
- Telegram
- WhatsApp (via Baileys)
- Discord
- WeChat
- QQ Bot
- Lark / DingTalk

Each channel:
- Per-channel agent session routing
- Allowlist/denylist for senders
- Enable/disable toggle
- View incoming messages in the app

### 6.3 Skills

Agent capability marketplace. Source: ClawX + Paperclip.

- Browse available skills (search, filter by category)
- One-click install / uninstall
- Enable/disable per agent
- View skill documentation
- Skills Manager shows installed vs available

### 6.4 Cron / Routines (unified)

Scheduled agent tasks. ClawX cron + Paperclip routines merged into one section.

- Create schedule with cron expression or plain-language picker (daily, weekly, custom)
- Assign to a specific agent
- Set input prompt/variables
- View run history and last output
- Enable/disable without deleting
- In Business Mode: routines can reference goals and create tasks automatically

### 6.5 Goals (Business Mode)

Mission alignment layer. Source: Paperclip.

- Create top-level company goal (e.g. "Reach $1M MRR")
- Add sub-goals (milestones, OKRs)
- Every task on the board links back to a goal
- Goal tree visualisation with progress bars (% of linked tasks complete)
- Goals feed into agent instructions automatically

### 6.6 Task Board (Business Mode)

Kanban board for agent work. Source: Paperclip.

Columns: **Backlog → In Progress → Review → Done**

Each task card:
- Title and description
- Assigned agent
- Linked goal
- Status and priority
- Approval gate toggle (if on: agent pauses before completing)
- Comment thread (human + agent messages)
- Created/updated timestamps

Views: Kanban board, List view, My tasks (filtered to current user's approvals).

### 6.7 Org Chart (Business Mode)

Visual agent hierarchy. Source: Paperclip.

- Drag-and-drop tree of agents and their roles
- Roles: CEO, CTO, Engineer, Marketer, Support, Designer, Researcher, Custom
- Each node shows: agent name, role, current status, provider
- Click a node to open agent detail (config, recent work, cost)
- Export org chart as SVG/PNG
- "Hire" button opens new agent wizard

### 6.8 Budget & Costs (Business Mode)

Financial controls for AI spend. Source: Paperclip.

- Per-agent daily/monthly budget cap
- Real-time spend counter (updates as tokens are used)
- Spend chart: cost over time, per agent breakdown
- Alert when agent hits 80% of budget
- Hard stop when agent hits 100% of budget (tasks pause, notification sent)
- Total company spend summary

### 6.9 Inbox & Approvals (Business Mode)

Human-in-the-loop review queue. Source: Paperclip.

- Unified inbox for all approval requests from agents
- Each item shows: agent, task, what it wants to do, context
- Actions: Approve / Request Changes / Reject
- Badge count on sidebar item
- Desktop notification when new approval arrives
- Approval history (audit trail)

### 6.10 Analytics (Business Mode)

Agent performance visibility. Source: Paperclip.

- Activity chart: tasks created/completed per day
- Agent performance: success rate, avg time to complete
- Cost over time: daily/weekly/monthly spend chart
- Priority breakdown: how many tasks per priority level
- Issue status chart: % in each kanban column

### 6.11 Providers & Models

AI provider configuration. Source: ClawX.

- Supported providers: OpenClaw (primary), Claude, OpenAI, Codex, Gemini, Groq, Ollama, and others
- OAuth and API key auth flows
- Primary model selector
- Per-agent model override
- Model usage stats (token counts, cost per model)

---

## 7. Settings — Backup & Restore

Git-powered backup of the OpenClaw configuration directory.

### 7.1 Backup Location

- Default path: `D:\openclaw-backups` (matches existing setup)
- Configurable via "Change…" button
- The folder is a git repository (auto-initialised if not already)

### 7.2 Actions

**Backup Now**
1. Copy `~/.openclaw` → `{backup-repo}/snapshot/` using robocopy (Windows) or rsync (Mac/Linux)
2. Run `git add -A`
3. Run `git commit -m "backup: {YYYY-MM-DD HH-mm-ss} — manual"`
4. Show success toast with commit hash

**Update Last Backup**
1. If no commits exist yet in the repo, fall back to "Backup Now" behaviour (create a new commit instead of amending)
2. Copy `~/.openclaw` → `{backup-repo}/snapshot/`
3. Run `git add -A`
4. Run `git commit --amend --no-edit`
5. Show success toast ("Last backup updated")

**Restore ↩ (from history)**
1. Show confirmation dialog: "This will overwrite ~/.openclaw. A safety backup will be created first."
2. Run Backup Now silently (creates safety commit labelled `pre-restore-safety: {timestamp}`)
3. Run `git checkout {selected-hash} -- snapshot/`
4. Copy `{backup-repo}/snapshot/` → `~/.openclaw`
5. Show success toast: "Restore complete. Restart the OpenClaw gateway to apply."

### 7.3 Backup History

Shows git log for the backup repository:
- Commit hash (short, 6 chars)
- Commit message
- Badge: "latest" on the most recent, "pre-restore" on safety commits
- Relative timestamp (e.g. "14 min ago", "yesterday")
- "Restore ↩" button on each row

### 7.4 Auto Backup

- Toggle to enable nightly backup (midnight local time)
- Implemented via the app's internal cron system
- Creates a new commit labelled `backup: {timestamp} — scheduled`
- Appears in the backup history list alongside manual backups

### 7.5 Status Bar

Persistent status line at the bottom of the Backup & Restore page:
- Green dot + "Last backup: `{hash}` · {time ago} · git repo healthy"
- Red dot + error message if the git repo is missing or corrupt

---

## 8. Technical Stack

| Layer | Technology |
|-------|-----------|
| Desktop shell | Electron 40+ |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| UI components | Radix UI primitives + shadcn/ui |
| State management | Zustand |
| AI gateway | OpenClaw (bundled, embedded process) |
| Database | electron-store (JSON, local) for app config; SQLite (via better-sqlite3) for tasks/goals/costs |
| Git operations | Node.js `child_process` calling system git |
| File copy (backup) | Node.js `child_process` calling robocopy (Win) / rsync (Mac/Linux) |
| Scheduling | Internal cron engine (from ClawX) |
| i18n | i18next (EN primary; existing JA, ZH, RU locale files carried over) |
| Auto-update | electron-updater |
| Packaging | electron-builder (NSIS on Windows, DMG on Mac, AppImage on Linux) |

### 8.1 Process Architecture

```
GeniusProLabs.exe
├── Electron Main Process
│   ├── Window management
│   ├── Tray icon
│   ├── IPC handlers
│   ├── OpenClaw gateway supervisor (spawns openclaw process)
│   ├── Backup service (git operations)
│   └── Cron/scheduler engine
└── Electron Renderer Process (React app)
    ├── Dashboard
    ├── Chat
    ├── All feature pages
    └── Settings
```

### 8.2 Data Storage

| Data | Storage |
|------|---------|
| App config, mode (Solo/Business), provider keys | `~/.geniusprolabs/config.json` via electron-store |
| OpenClaw config, sessions, skills, memory | `~/.openclaw/` (managed by OpenClaw) |
| Tasks, goals, org chart, budgets, costs | SQLite DB at `~/.geniusprolabs/db.sqlite` |
| Window state | `~/.geniusprolabs/window-state.json` |
| Backups | `D:\openclaw-backups` (git repo, configurable) |

---

## 9. Onboarding Flow

First launch experience:

1. **Welcome screen** — "Welcome to GeniusProLabs" with logo
2. **Mode selection** — "Start in Solo Mode (recommended)" or "Start in Business Mode"
3. **Provider setup** — connect at least one AI provider (OpenClaw token, or Claude/OpenAI key)
4. **First agent** — create or name the default agent
5. **Channels (optional)** — skip or connect Telegram/WhatsApp
6. **Done** — lands on Mission Control dashboard

Business Mode onboarding (if selected or when unlocked later):
- Name your company
- Define your first goal
- Create your first agent role in the org chart

---

## 10. Out of Scope (v1)

The following are explicitly deferred to keep v1 focused:

- Cloud sync or remote deployment (local-only in v1)
- Multi-user / team access (single user per install)
- Clipmart / company template marketplace
- CEO Chat (conversational company management)
- Self-organization (agents proposing structural changes)
- Mobile app
- Plugin system (extensibility deferred to v2)

---

## 11. Success Criteria

A successful v1 ships when:

1. Solo Mode works end-to-end: user installs app, connects OpenClaw, chats, receives Telegram messages
2. Business Mode activates cleanly from Solo Mode with no data loss
3. Mission Control dashboard shows real live data (agents, costs, tasks)
4. Backup Now creates a verifiable git commit in the backup repo
5. Restore from history returns `~/.openclaw` to its previous state
6. App builds to a working `.exe` installer on Windows
7. All existing ClawX branding is replaced with GeniusProLabs throughout
