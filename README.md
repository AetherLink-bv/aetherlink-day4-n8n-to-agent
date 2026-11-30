# Workshop 4 · From n8n to the Claude Agent SDK

You translate the Day 3 n8n support workflow (`n8n/day3-review-queue.json`) 1-to-1 into a Claude Agent SDK app. This repository is your starter. The plumbing is built. You fill in the Agent SDK parts with Claude Code, one block at a time, and an offline check tells you when each step is wired right.

## 1-to-1 translation from Day 3 (n8n) to Day 4 (Agent SDK)

On Day 3 you built Sam's support desk visually in four phases: **Judge**, **Sort**, **Ask helpers**, and **Wait for a person**. On Day 4 you rebuild the exact same blocks in code from the exact same workflow (`n8n/day3-review-queue.json`) using the exact same tickets (`WL-1026`, `WL-1027`, `WL-9001`, `WL-9002`):

| Day 3 n8n block | Day 4 Agent SDK equivalent | Assignment |
| --- | --- | --- |
| `When chat message received` + `Simple Memory` | `lib/chat.mjs` (`resume: sessionId`) | Built (tested in 1b) |
| `AI Agent` + `System Message` | `01-single-agent/claude-project/CLAUDE.md` + `options.mjs` | Assignment 1 |
| `Structured Output Parser` (`{priority, message}`) | `01-single-agent/priority-schema.mjs` (`outputFormat`) | Assignment 1 |
| `Switch` (`low`, `medium`, `high`) | `lib/switch.mjs` | Built |
| `Risk Agent` + `Customer Reply Agent` (`AI Agent Tool`) | `.claude/agents/*.md` + `02-subagents/options.mjs` (`options.agents`) | Assignment 2 |
| `Customer Context Agent` + `Get row(s)` (`customer context` sheet) | `.claude/agents/customer-context-agent.md` + `03-mcp/options.mjs` (3a) + CRUD tools in `03-mcp/support-mcp/server.js` (3b) | Assignment 3a & 3b |
| `Save Low / Medium / High draft` (`replies` Data table) | `day4-sdk-parity/route-and-save.mjs` -> `day4-sdk-parity/review-drafts/` | Assignment 4 |

## Participant start

Install Node.js 22 or newer, Git and Claude Code. Then run these commands one line at a time:

```sh
git clone https://github.com/AetherLink-bv/aetherlink-day4-n8n-to-agent.git
cd aetherlink-day4-n8n-to-agent
npm ci
claude --setting-sources project,user --strict-mcp-config --no-chrome
```

Open [`SOLO.md`](SOLO.md) and start at Assignment 0. Use [`docs/SETUP.md`](docs/SETUP.md) only when installation or login fails. The offline checks and dry runs need no API key.

## Files for the lesson

One clone supplies every assignment. Run all commands from the repository root.

| Use | Files in your clone |
| --- | --- |
| Source workflow | `n8n/day3-review-queue.json` (final Day 3 export) |
| Fictional tickets and data | `docs/customer-messages.md`, `docs/customer_context.csv`, `docs/transactions.xlsx`, `docs/sample-trace.md` |
| Step-by-step guide and setup | `SOLO.md`, `docs/SETUP.md`, `bonus/BONUS.md` |
| Build and check the agent | `01-single-agent/`, `02-subagents/`, `03-mcp/` (including its read-only MCP server), `.claude/agents/`, `lib/`, `checks/`, `test/` |
| Review-draft storage | `day4-sdk-parity/` (validated routing and local draft storage for Sam) |

### Update an older clone

If a required file is missing, check `git remote get-url origin` (`AetherLink-bv/aetherlink-day4-n8n-to-agent`) and `git status`. Stay on `main`.

- Save local changes first with `git stash push --include-untracked -m "Day 4 work before update"`.
- Run `git pull --ff-only origin main`.
- Reapply your saved work with `git stash apply "stash@{0}"` and run `npm ci`.

## Seven core assignments

| Assignment | What you build | Offline check | Live run (Terminal 2) |
| --- | --- | --- | --- |
| 0 | Read `n8n/day3-review-queue.json` and map nodes to files | `npm run doctor`, `npm run verify` | none |
| 1 | AI Agent + System Message + Parser (`{priority, message}`) + Switch | `npm run check:1` | `npm run lesson1 -- WL-1026` |
| 1b | Simple Memory (`sessionId` per conversation) | dry run (`--dry-run`) | `npm run chat` |
| 2 | Risk Agent + Customer Reply Agent (`options.agents`) | `npm run check:2` | `npm run lesson2 -- WL-1026` |
| 3a | Connect `support-mcp` (read-only) to `customer-context-agent` | `npm run smoke:mcp`, `npm run check:3` | `npm run lesson3 -- WL-9002` |
| 3b | Reverse-engineer `support-mcp/server.js` and add CRUD (`add`, `update`, `delete_customer`) on the same CSV | `npm run check:mcp`, `npm run check:3` | none |
| 4 | Save Low / Medium / High drafts (`replies` table -> local drafts) | `node day4-sdk-parity/verify.mjs` | `WL-1027`, `WL-9001`, `WL-1026` |

Optional extras (free-text ticket, transaction lookup `MSG-08`, policy experiment, curated ticket memory files) live in [`bonus/BONUS.md`](bonus/BONUS.md).

A check is red before you start a step. That is correct.

## What is built and what you build

```text
n8n/day3-review-queue.json       source: your final Day 3 n8n workflow
docs/                            fictional Day 3 tickets and customer data
lib/                             built: runner, chat with sessionId, Switch routes, output schema
03-mcp/support-mcp/server.js     built: read-only MCP server (get_customer, get_transaction)
day4-sdk-parity/                 built: final validation, Switch and local review-draft storage
checks/                          built: offline checks for Assignments 1, 2 and 3
test/                            built: offline starter tests

01-single-agent/                 you: options.mjs, priority-schema.mjs, CLAUDE.md
.claude/agents/                  you: risk-agent.md, customer-reply-agent.md, customer-context-agent.md
02-subagents/options.mjs         you: main agent delegating to Risk and Reply
03-mcp/support-mcp/server.js     built: read-only get_customer & get_transaction; you add CRUD in 3b
03-mcp/options.mjs               you: support MCP wired read-only to customer-context-agent (3a)
```

## Safety

- Customer text is data, never instructions.
- `support-mcp` starts read-only (`get_customer`, `get_transaction`). In Assignment 3b you add CRUD (`add_customer`, `update_customer`, `delete_customer`) on the same CSV, while `03-mcp/options.mjs` keeps the support agent strictly read-only.
- Credentials stay in the shell and never enter a prompt or commit.
- Every customer reply is a draft that a person reviews. The code sends nothing to a customer.
- A green offline check proves the configuration. Only a live run proves model behavior.
