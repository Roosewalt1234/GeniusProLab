# GeniusProLabs — AI Assistant Knowledge Base

> **For AI agents (OpenClaw, Claude, etc.):** This document is your primary reference for answering user questions about the GeniusProLabs desktop app. Read the relevant section, then explain it clearly to the user. Always refer to this guide before saying "I don't know" — the answer is likely here.

---

## What is GeniusProLabs?

GeniusProLabs is a **desktop application** (Windows, Mac, Linux) that lets you run AI agents like a real business — from your own computer, with no web server or cloud account required. It is local-first and private by default.

It combines two capabilities in one app:

| Capability | What it means |
|-----------|--------------|
| **Personal AI assistant** | Chat with AI, connect messaging channels (Telegram, WhatsApp), automate tasks on a schedule |
| **AI company control centre** | Hire AI agents into roles, set goals, assign tasks, track spending, approve work |

You start with the simple personal assistant (Solo Mode). When you're ready, you unlock the full business layer with one click (Business Mode).

**Built on:** OpenClaw AI gateway (the AI brain), Electron (the desktop shell), React (the interface)

---

## The Two Modes

### Solo Mode (Default — starts here)

Solo Mode is what you see when you first open GeniusProLabs. It is clean and focused.

**What's available in Solo Mode:**
- Mission Control dashboard (see what your agents are doing)
- Chat — talk directly to your AI agent
- Channels — connect Telegram, WhatsApp, Discord, WeChat bots
- Skills — install extra capabilities for your agent
- Cron — schedule agents to run automatically at set times
- Settings — configure providers, backup, appearance

**Who it's for:** Solo entrepreneurs, freelancers, anyone who wants a personal AI assistant that connects to their messaging apps.

### Business Mode (Unlocked — one click)

Business Mode adds the full AI company layer on top of Solo Mode. Nothing from Solo Mode is removed.

**What's added in Business Mode:**
- Goals — define your company mission and track progress
- Task Board — Kanban board for agent work (Backlog → In Progress → Review → Done)
- Org Chart — hire agents into roles (CEO, marketer, coder, support, etc.)
- Budget & Costs — set spending limits per agent, see real-time costs
- Inbox & Approvals — agents pause and ask permission before big decisions
- Routines — recurring scheduled agent work (daily reports, weekly reviews)
- Analytics — activity charts, agent performance, cost over time

**Who it's for:** Small business owners who want AI agents working autonomously 24/7 under human oversight.

### How to switch modes

1. Open **Settings** (gear icon in the sidebar)
2. Find the **App Mode** section at the top
3. Click **⚡ Unlock Business Mode** to activate / **Switch to Solo Mode** to go back
4. The sidebar updates immediately — no restart needed

Your data is never deleted when switching modes. Goals, tasks, and org structure are preserved even when you switch back to Solo Mode.

---

## The Dashboard — Mission Control

The dashboard is the **home screen** that opens every time you launch GeniusProLabs.

### What you see

**Four metric tiles (top row):**

| Tile | Colour | What it shows | Click to go to |
|------|--------|--------------|----------------|
| Agents Active | 🟢 Green | How many AI agents are running right now | Agents page |
| Open Tasks | 🟣 Purple | Total tasks not yet marked Done | Task Board |
| Today's Spend | 🟡 Amber | Total AI API cost since midnight (USD) | Budget page |
| Need Approval | 🔴 Red | Tasks waiting for your sign-off | Inbox |

**Active Agents panel (bottom-left):**
Lists every configured agent with a status dot:
- 🟢 Green = running (working right now)
- 🟡 Amber = awaiting your approval
- ⚫ Grey = idle (ready but not running)
- 🔴 Red = error

**Live Activity feed (bottom-right):**
A real-time stream of what your agents have done recently — task completions, Telegram messages sent, approval requests, scheduled jobs, errors. Newest events appear at the top.

### Common dashboard questions

**"Why does it show $0.00 spend?"**
Cost tracking requires Business Mode to be active and at least one task to have run. In Solo Mode costs show $0.

**"The activity feed is empty"**
This is normal on a fresh install. Activity appears as agents run tasks, receive messages, or complete scheduled jobs.

**"An agent shows red / error"**
Click the agent name to open its detail view. The error message will be shown there. Common causes: API key expired, provider rate limit hit, network issue.

---

## The Sidebar

The sidebar has two parts:

**Icon rail (narrow strip on the left — always visible):**
Small icons for every section. Hover over an icon to see its name. Click to navigate.

**Expanded panel (wider strip — toggle open/close):**
Shows section names and labels. Click the **›** arrow at the bottom of the icon rail to expand, **‹** to collapse.

**Solo Mode sections:**
- Dashboard, Inbox, Chat
- Channels, Skills, Cron
- Settings

**Business Mode sections (grouped):**
- **COMMAND:** Dashboard, Inbox, Chat
- **COMPANY:** Goals, Tasks, Org Chart, Budget
- **OPERATIONS:** Agents, Channels, Skills, Routines
- Settings

---

## Chat

Chat is where you have direct conversations with your AI agent.

### How to use Chat
1. Click **Chat** in the sidebar (or press **Ctrl+2** / **Cmd+2**)
2. Type your message and press Enter
3. The AI responds in the conversation thread

### What Chat supports
- **Markdown** — bold, italic, headings, bullet lists, tables all render properly
- **Code** — syntax-highlighted code blocks with copy button
- **Maths** — LaTeX equations render inline (e.g. `$E=mc^2$`)
- **Files** — drag and drop a file into chat to share it with the agent
- **Diffs** — code changes appear as side-by-side Monaco diff views

### Starting a new conversation
Press **Ctrl+N** (Windows/Linux) or **Cmd+N** (Mac) to start a fresh chat. Previous conversations are saved and accessible from the chat history.

### Switching agents
Use the agent selector dropdown at the top of the Chat page to switch which agent you are talking to.

---

## Channels

Channels let your AI agent receive and reply to messages on external platforms.

### Supported channels

| Channel | Notes |
|---------|-------|
| Telegram | Most common. Requires a Telegram Bot Token from @BotFather |
| WhatsApp | Uses the Baileys library. Scan a QR code to connect |
| Discord | Requires a Discord Bot Token |
| WeChat | Requires WeChat developer credentials |
| QQ Bot | Tencent QQ platform |
| Lark / DingTalk | Enterprise messaging platforms |

### How to add a Telegram bot
1. Message **@BotFather** on Telegram and create a new bot
2. Copy the bot token (format: `1234567890:ABC...`)
3. In GeniusProLabs, go to **Channels** in the sidebar
4. Click **Add Channel** → **Telegram**
5. Paste the bot token and save
6. Set the **Allowlist** — add your Telegram user ID so only you (or your team) can message the bot
7. Enable the channel with the toggle

**Finding your Telegram user ID:** Message **@userinfobot** on Telegram — it replies with your numeric user ID.

### How to test a channel
After setting up a channel, send a message to your bot from your phone. The message appears in the Live Activity feed on the dashboard within seconds.

### Allowlist / Denylist
- **Allowlist:** Only the user IDs you add can message the bot. Everyone else is ignored.
- **DM Policy:** Set to `allowlist` to restrict access, `open` to allow anyone.

---

## Skills

Skills are add-on capabilities that give your agent new tools — web browsing, file reading, code execution, memory, and more.

### How to install a skill
1. Go to **Skills** in the sidebar
2. Browse or search the available skills
3. Click **Install** on the skill you want
4. The skill is ready immediately — no restart needed

### How to enable/disable a skill
Each skill has a toggle on its detail page. Disabling a skill does not uninstall it.

### Common skills
- **browser** — lets the agent browse websites
- **memory-core** — gives the agent long-term memory between conversations
- **file-transfer** — lets the agent read and write files on your computer
- **nano-pdf** — lets the agent read PDF files
- **summarize** — gives the agent a summarise-long-content capability

---

## Cron / Routines

Cron (Solo Mode) and Routines (Business Mode) are the same feature — scheduled jobs that run your agent automatically.

### How to create a scheduled task
1. Go to **Cron** (or **Routines** in Business Mode) in the sidebar
2. Click **New Schedule**
3. Fill in:
   - **Name** — what to call this schedule
   - **Agent** — which agent runs it
   - **Prompt** — what to tell the agent when it runs
   - **Schedule** — pick from presets (daily, weekly) or enter a cron expression
4. Enable the toggle and save

### Schedule presets
| Preset | Cron expression | When it runs |
|--------|-----------------|-------------|
| Every hour | `0 * * * *` | At the top of every hour |
| Daily at 9am | `0 9 * * *` | Every day at 9:00am |
| Daily at midnight | `0 0 * * *` | Every day at 00:00 |
| Weekly (Monday 9am) | `0 9 * * 1` | Every Monday at 9am |
| Every 30 minutes | `*/30 * * * *` | Every 30 minutes |

### Viewing run history
Each scheduled task has a **Run History** tab showing when it last ran, how long it took, and the output.

---

## Goals (Business Mode)

Goals give your AI company a mission. Every task links back to a goal so agents always know *why* they are doing something.

### Creating a goal
1. Go to **Goals** in the sidebar
2. Click **New Goal**
3. Write a clear mission statement (e.g. *"Grow our YouTube channel to 10,000 subscribers"*)
4. Optionally add sub-goals (milestones under the main goal)

### Goal progress
Progress is calculated automatically from linked tasks. When all tasks under a goal are marked Done, the goal shows 100%.

### Linking tasks to goals
When you create a task on the Task Board, you can select which goal it belongs to. The agent is automatically told the goal context when working on the task.

---

## Task Board (Business Mode)

The Task Board is a Kanban board for managing agent work.

### Columns
| Column | Meaning |
|--------|---------|
| Backlog | Work not yet started |
| In Progress | Agent is working on this |
| Review | Agent has finished, waiting for human review |
| Done | Complete |

### Creating a task
1. Go to **Tasks** in the sidebar
2. Click **+ New Task**
3. Fill in: title, description, assigned agent, linked goal, priority
4. Toggle **Requires Approval** if you want the agent to pause and ask before completing

### Approval gate
When a task has **Requires Approval** turned on:
1. The agent works on the task
2. Before marking it done, it pauses and sends an approval request
3. You see the request in the **Inbox** (red badge on sidebar)
4. You click **Approve** or **Request Changes**
5. If approved, the task moves to Done

---

## Org Chart (Business Mode)

The Org Chart shows your AI company's structure — who reports to whom, what role each agent has.

### Adding an agent to the org chart
1. Go to **Org Chart** in the sidebar
2. Click **Hire**
3. Select an existing agent or create a new one
4. Assign a role: CEO, CTO, Engineer, Marketer, Support, Designer, Researcher, or Custom
5. Choose who they report to (their manager in the hierarchy)

### Available roles and what they mean
| Role | Typical responsibilities |
|------|------------------------|
| CEO | High-level strategy, goal setting, delegation |
| CTO | Technical decisions, architecture |
| Engineer | Writing code, debugging, building |
| Marketer | Content creation, social media, outreach |
| Support | Replying to customers, answering questions |
| Designer | UI/UX, graphics, visual content |
| Researcher | Gathering information, analysis, reports |
| Custom | You define the role and responsibilities |

---

## Budget & Costs (Business Mode)

Budget controls prevent AI costs from running out of control.

### Setting a budget for an agent
1. Go to **Budget** in the sidebar
2. Find the agent
3. Set a **Daily Cap** (maximum spend per day in USD)
4. Set a **Monthly Cap** (maximum spend per month in USD)

### What happens when an agent hits the limit
- At **80% of budget** — you receive a warning notification
- At **100% of budget** — the agent's tasks pause automatically and you receive an alert
- You can manually increase the budget or wait for the next day/month reset

### Reading the spend chart
The spend chart shows daily AI API costs over time, broken down by agent. Hover over a bar to see the exact amount for that day.

---

## Inbox & Approvals (Business Mode)

The Inbox collects everything that needs your attention.

### What appears in Inbox
- Tasks waiting for your approval (approval gate triggered)
- Budget alerts (agent near or at limit)
- Agent error reports

### Processing an approval
1. Click **Inbox** in the sidebar (shows red badge with count)
2. Click on an approval request
3. Read what the agent wants to do and the context it provides
4. Click **Approve** (agent continues), **Request Changes** (agent revises), or **Reject** (task is cancelled)

---

## Providers & Models

Providers are the AI services that power your agents.

### Supported providers
- **OpenClaw** (primary — connects to your existing OpenClaw gateway)
- **Claude** (Anthropic) — requires API key
- **GPT / OpenAI** — requires API key
- **Codex** — requires OAuth login
- **Gemini** (Google) — requires API key
- **Groq** — requires API key
- **Ollama** — runs locally, no API key needed

### How to add a provider
1. Go to **Settings** → **Providers**
2. Click the provider you want to add
3. Enter your API key (or complete OAuth for providers that use it)
4. Set it as the **Primary Model** if you want it to be the default

### Switching models
In Settings → Providers, use the **Primary Model** dropdown to change which model all agents use by default. Individual agents can override this in their own settings.

---

## Backup & Restore

GeniusProLabs backs up your OpenClaw configuration (settings, sessions, skills, memory) as git commits so you can restore any previous state.

### How to back up now
1. Go to **Settings** → **Backup & Restore**
2. Click **💾 Backup Now**
3. A git commit is created in your backup repository with a timestamp
4. You see the commit hash in the history list

### How to update the last backup
If you just backed up and made a small change, click **🔄 Update Last Backup** instead of creating a new commit. This amends the previous commit rather than creating a new entry.

### How to restore a previous backup
1. Go to **Settings** → **Backup & Restore**
2. Find the backup you want in the **Backup History** list
3. Click **Restore ↩** next to it
4. Confirm the dialog (a safety backup is created automatically before restoring)
5. Restart the OpenClaw gateway when prompted

### Automatic backup
Toggle **Scheduled Backup** to enable a nightly backup at midnight. These appear in the history list labelled `— scheduled`.

### Where backups are stored
Default location: `D:\openclaw-backups` (Windows). This folder is a git repository. You can change the path in Settings.

---

## Settings Reference

| Setting | Where to find it | What it does |
|---------|-----------------|--------------|
| App Mode toggle | Settings → App Mode | Switch between Solo and Business Mode |
| Theme | Settings → General | Light / Dark / System |
| Language | Settings → General | Change the UI language |
| Launch at startup | Settings → General | Start GeniusProLabs when Windows/Mac starts |
| Gateway port | Settings → Gateway | Change OpenClaw's local port (default 18789) |
| Proxy | Settings → Gateway | Route traffic through a proxy server |
| Provider keys | Settings → Providers | Add/remove AI provider API keys |
| Backup & Restore | Settings → Backup | Git-powered backup of OpenClaw config |
| Auto-update | Settings → Updates | Check for and install app updates |
| Dev mode | Settings → Advanced | Unlock developer/debug features |

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Ctrl/Cmd + 1 | Go to Dashboard |
| Ctrl/Cmd + 2 | Go to Chat |
| Ctrl/Cmd + 3 | Go to Channels |
| Ctrl/Cmd + 4 | Go to Skills |
| Ctrl/Cmd + 5 | Go to Cron / Routines |
| Ctrl/Cmd + N | New Chat |
| Ctrl/Cmd + , | Open Settings |

---

## Troubleshooting

### "No agents running" on the dashboard

**Cause:** No agent is configured, or the OpenClaw gateway is not running.

**Fix:**
1. Check the gateway status — look at the system tray icon (should be green)
2. If the gateway is stopped, go to Settings → Gateway and click **Start Gateway**
3. If no agents are configured, go to Agents in the sidebar and set one up

### "Telegram bot is not responding"

**Cause:** Usually the bot token is wrong, the bot is disabled, or your Telegram user ID is not on the allowlist.

**Fix:**
1. Go to Channels → Telegram
2. Verify the bot token matches what @BotFather gave you
3. Make sure the channel toggle is **enabled**
4. Check that your Telegram user ID is in the Allowlist
5. Make sure the OpenClaw gateway is running (green in system tray)

### "The agent replies but does nothing"

**Cause:** The agent needs a skill to take actions (like browsing, file access, etc.).

**Fix:** Go to Skills and install the relevant skill (e.g. `browser` for web tasks, `file-transfer` for file tasks).

### "Today's Spend shows $0 but I've been using agents"

**Cause:** Cost tracking only records costs from tasks created through the Business Mode Task Board. Direct chat usage is not yet tracked in the spend tiles.

### "The dashboard is blank / not loading"

**Fix:**
1. Check that the OpenClaw gateway is running (Settings → Gateway)
2. Restart the app
3. If the problem persists, check Settings → Advanced → Run Doctor for diagnostics

### "I accidentally deleted data — can I recover it?"

**Fix:** Yes — go to Settings → Backup & Restore and restore from a previous backup. A safety backup is always created automatically before any restore operation.

---

## Frequently Asked Questions

**Q: Is my data stored on the cloud?**
A: No. GeniusProLabs is completely local-first. Your conversations, agent configurations, skills, and all data stay on your computer. Nothing is sent to a cloud server (except to the AI provider APIs you have configured, which is where the actual AI processing happens).

**Q: Can I use multiple AI providers at the same time?**
A: Yes. You can configure multiple providers and assign different agents to different providers. For example, use Claude for your marketer and GPT-4 for your coder.

**Q: How is GeniusProLabs different from just using ChatGPT?**
A: GeniusProLabs connects AI to your messaging apps (Telegram, WhatsApp), schedules agents to work automatically, and in Business Mode lets you run a full team of AI agents with goals, tasks, and budgets — all from your desktop, privately.

**Q: Can I connect GeniusProLabs to my existing OpenClaw installation?**
A: Yes. GeniusProLabs uses your existing OpenClaw configuration at `~/.openclaw`. If you already have OpenClaw running, GeniusProLabs will pick up your existing agents, skills, and settings.

**Q: What happens to my data if I uninstall the app?**
A: The app stores data in two places. Uninstalling GeniusProLabs does NOT delete your OpenClaw data in `~/.openclaw` — that is preserved. If you want to also remove the app's Business Mode data, you would need to delete `~/.geniusprolabs` manually.

**Q: How do I update the app?**
A: Go to Settings → Updates and click **Check for Updates**. If an update is available, click **Download and Install**. The app will restart automatically after updating.

**Q: Can multiple people use GeniusProLabs on the same computer?**
A: The current version is designed for a single user per installation. Multi-user team access is on the roadmap for a future version.

**Q: My agents cost money to run — how do I control spending?**
A: In Business Mode, go to Budget and set a daily cap per agent. The agent will automatically stop working when it reaches the limit. You'll also receive a warning notification at 80% of the budget.

---

## Glossary

| Term | Meaning |
|------|---------|
| **Agent** | An AI instance configured with a specific role, model, and set of skills |
| **OpenClaw** | The AI gateway software that runs underneath GeniusProLabs — handles all AI communication |
| **Gateway** | The background process (OpenClaw) that connects the app to AI providers |
| **Skill** | A plugin that gives an agent extra capabilities (browsing, file access, memory, etc.) |
| **Channel** | A messaging platform integration (Telegram, WhatsApp, etc.) |
| **Cron** | A scheduled task that runs automatically at a set time |
| **Routine** | Same as Cron, but in Business Mode — can also create tasks and reference goals |
| **Solo Mode** | The default mode — personal AI assistant features only |
| **Business Mode** | Unlocked mode — adds full company orchestration (goals, tasks, org chart, budgets) |
| **Mission Control** | The name of the dashboard home screen |
| **Approval gate** | A setting on a task that makes the agent pause and ask for human approval before completing |
| **Org Chart** | The visual hierarchy of AI agents in your company |
| **Budget cap** | The maximum amount (in USD) an agent is allowed to spend per day or month |
| **Allowlist** | A list of user IDs permitted to message your bot on a channel |

---

*Document version: 1.0 — GeniusProLabs v0.4.0 (Plan 1 Foundation)*
*Maintained at: `docs/GENIUSPROLABS-GUIDE.md`*
