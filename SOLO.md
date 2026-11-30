# Workshop 4 · Translate Day 3 (n8n) 1-to-1 to the Claude Agent SDK

You rebuild your Day 3 n8n support workflow (`n8n/day3-review-queue.json`) as a Claude Agent SDK app. The plumbing is already built: the runner, the Switch, the read-only MCP server and the offline checks. You fill in the Agent SDK parts, one Day 3 block at a time.

The Day 4 slides set the order. Optional extras are in [`bonus/BONUS.md`](bonus/BONUS.md).

## How each assignment works

1. **See the Day 3 block.** Know which n8n node you are translating into code.
2. **Write your prompt in Claude Code.** State the source (`n8n/day3-review-queue.json`), the files to edit, and the check that must pass. Open the example below if you get stuck.
3. **Offline check goes green.** `npm run check:1`, `check:2` or `check:3` verifies your files with no model call. A red check at the start is expected.
4. **One live run in Terminal 2.** Test your agent on the exact Day 3 tickets (`WL-1026`, `WL-1027`, `WL-9001`, `WL-9002`).

## Your two terminals

- **Terminal 1 (Claude Code):** edit files and run offline checks with `!` (for example `!npm run check:1`). Switch modes with `Shift+Tab` (`Plan` for reading, `Manual` for reviewing edits).
- **Terminal 2 (regular shell):** run live lessons (`npm run lesson1 -- WL-1026`) and interactive chat (`npm run chat`). These start a separate Claude process, so keep them outside Claude Code.

## 1-to-1 source map

`n8n/day3-review-queue.json` is the single source for Day 4. It contains no credentials. Do not import or activate it.

| Day 3 phase | Day 3 n8n node | Day 4 Agent SDK file | Assignment |
| --- | --- | --- | --- |
| Judge & Sort | `When chat message received` + `Simple Memory` | `lib/chat.mjs` (`resume: sessionId`) | Built (tested in 1b) |
| Judge & Sort | `AI Agent` -> System Message | `01-single-agent/claude-project/CLAUDE.md` | 1 |
| Judge & Sort | `AI Agent` -> Settings | `01-single-agent/options.mjs` (`query()` options) | 1 |
| Judge & Sort | `Structured Output Parser` (`{priority, message}`) | `01-single-agent/priority-schema.mjs` (`outputFormat`) | 1 |
| Judge & Sort | `Switch` (`low`, `medium`, `high`) | `lib/switch.mjs` | Built |
| Ask helpers | `Risk Agent` + `Customer Reply Agent` | `.claude/agents/*.md` + `02-subagents/options.mjs` | 2 |
| Ask helpers | `Customer Context Agent` + `Get row(s)` + Sam's desk notes | `03-mcp/notes-mcp/server.js` (your CRUD MCP) + `.claude/agents/customer-context-agent.md` + `03-mcp/options.mjs` | 3a, 3b |
| Wait for a person | `Save Low / Medium / High draft` (`replies` table) | `day4-sdk-parity/route-and-save.mjs` -> `review-drafts/` | 4 |

---

## Assignment 0 · Read the Day 3 n8n flow · 16 minutes

**Mode:** Plan mode (read-only; changes no file).

Start Claude Code in your clone (see `README.md`). Run both offline checks first:

```text
!npm run doctor
!npm run verify
```

Then ask Claude Code to map every node in `n8n/day3-review-queue.json` to its Day 4 Agent SDK file.

<details>
<summary>Stuck? Compare your prompt with this example.</summary>

```text
Read n8n/day3-review-queue.json and the 1-to-1 source map in SOLO.md. Change no file. Show one table with three columns: Day 3 n8n node, what it does, and the Day 4 Agent SDK file or option that replaces it (built or TODO). Include chat, Simple Memory, AI Agent, System Message, Structured Output Parser, Switch, Customer Reply Agent, Risk Agent, Customer Context Agent, Get row(s), and all three Save draft nodes. Stop.
```

</details>

**Visible result:** `doctor` shows Node.js v22+ and Claude Code `meets minimum`, `verify` passes all four steps (tests with `fail 0`, MCP smoke check, and both dry runs), and you can point from `When chat message received` to `Save High draft`.

**Stop:** after you have read the table.

---

## Assignment 1 · One agent that fills in the form · 35 minutes

**Day 3 equivalent:** `AI Agent` + `System Message` + `Structured Output Parser` (`{priority, message}`) + `Switch`.

**Mode:** Manual mode (review each proposed edit before approving).

Translate the main AI Agent and Structured Output Parser from `n8n/day3-review-queue.json` into the three Step 1 files under `01-single-agent/`. Keep the sub-agents out for now.

<details>
<summary>Stuck? Compare your prompt with this example.</summary>

```text
Run npm run check:1 and show what is red. Read the STEP 1 TODOs in 01-single-agent and the AI Agent and Structured Output Parser nodes in n8n/day3-review-queue.json. Fill in 01-single-agent/options.mjs, 01-single-agent/priority-schema.mjs (with priority and message), and 01-single-agent/claude-project/CLAUDE.md (policy only, leave the sub-agents out). Change no other file. Run npm run check:1 until it passes. Do not run lesson1. Ask me for the WL-1026 output I observed in Terminal 2, or mark it OPEN if unavailable. Then show one table: each option in options.mjs, the Day 3 n8n setting it replaces, and what goes wrong without it. Stop.
```

</details>

Run the offline check in Claude Code, then run Sam's Ticket 147 (`WL-1026`) in Terminal 2:

```text
!npm run check:1
```

```sh
npm run lesson1 -- WL-1026
```

**Visible result:** `npm run check:1` passes (`fail 0`), and `WL-1026` prints `{ priority: "high", message: "..." }` plus the fixed Switch route (`escalate`).

**Why:** `CLAUDE.md` is your versioned System Message, `tools: []` guarantees no tool use, `outputFormat` enforces `{ priority, message }`, and `lib/switch.mjs` routes deterministically. Unlike n8n, `npm run check:1` verifies every setting offline in seconds.

**Stop:** after you have read the options table.

---

### Assignment 1b · Prove session memory in code · 25 minutes

**Day 3 equivalent:** `Simple Memory` (Day 3 Assignment 2: `"My favorite color is red"`).

**Mode:** Plan mode (read-only; changes no file).

First inspect your Step 1 configuration offline with `--dry-run`, then run the exact same Simple Memory test from Day 3 using `npm run chat` in Terminal 2.

<details>
<summary>Stuck? Compare your prompt with this example.</summary>

```text
Guide me through the Assignment 1b dry run and the two chat sessions in Terminal 2. Explain how lib/chat.mjs uses sessionId to replace n8n Simple Memory. I will type the messages myself and share what each chat answers. Label missing live results OPEN. Change no file.
```

</details>

1. In Terminal 2, inspect the configuration offline (dry run, no model call):

```sh
npm run lesson1 -- WL-1026 --dry-run
```

2. In Terminal 2, start the first chat (`you>`):

```sh
npm run chat
```

   Send `My favorite color is red`, wait for the answer, then send `What is my favorite color?`. It remembers `red` because `lib/chat.mjs` passes the same `sessionId` to `query()`.

3. Type `exit`. Start a fresh `npm run chat` in Terminal 2 and send only `What is my favorite color?`. It does not know: a new session starts empty, just like clicking Reset in n8n Simple Memory. Type `exit`.

**Visible result:** the dry run shows your `outputFormat` and options (setup evidence, not a model call); chat 1 remembers `red`; chat 2 does not.

**Stop:** after comparing both chat sessions.

---

## Assignment 2 · A main agent and two sub-agents · 25 minutes

**Day 3 equivalent:** `Risk Agent` and `Customer Reply Agent` (`AI Agent Tool` nodes).

**Mode:** Manual mode (review the three permitted files before approving).

Translate the `Risk Agent` and `Customer Reply Agent` nodes from `n8n/day3-review-queue.json` into `.claude/agents/risk-agent.md`, `.claude/agents/customer-reply-agent.md`, and `02-subagents/options.mjs`.

<details>
<summary>Stuck? Compare your prompt with this example.</summary>

```text
Run npm run check:2 and show what is red. Read the STEP 2 TODOs in 02-subagents/options.mjs and .claude/agents, and the Risk Agent and Customer Reply Agent nodes in n8n/day3-review-queue.json. Fill in .claude/agents/risk-agent.md, .claude/agents/customer-reply-agent.md and 02-subagents/options.mjs. Copy each n8n tool description and system message. Change no other file. Run npm run check:2 until it passes. Do not run lesson2. Ask me for the WL-1026 trace I observed in Terminal 2, or mark it OPEN if unavailable. Then explain in five lines: how the main agent chooses a sub-agent, why each sub-agent has its own context, and why neither sub-agent has a tool. Stop.
```

</details>

Run the offline check in Claude Code, then run Sam's Ticket 147 (`WL-1026`) in Terminal 2:

```text
!npm run check:2
```

```sh
npm run lesson2 -- WL-1026
```

**Visible result:** `npm run check:2` passes (`fail 0`), and the trace shows `risk-agent` before `customer-reply-agent`, both returning to the main agent.

**Why:** each n8n `AI Agent Tool` becomes one readable `.md` file in `.claude/agents/`. Its `description` tells the main agent when to call it, and `tools: []` in code enforces that neither sub-agent can touch external data.

**Stop:** after you have checked the trace order and read the draft in `message`.

---

## Assignment 3a · Build your own CRUD MCP server · 22 minutes

**Sam's story:** Sam already has a read-only customer lookup (`03-mcp/support-mcp/server.js`). Now Sam's support team needs its own MCP server so anyone on the desk can **Create, Read, Update and Delete** short triage notes on tickets like `WL-1026`.

**Mode:** Manual mode (approve only `03-mcp/notes-mcp/server.js`).

Read `03-mcp/support-mcp/server.js` first to see how `McpServer`, Zod `inputSchema`, `annotations` and `StdioServerTransport` work. Then implement the four CRUD tools (`create_note`, `list_notes`, `update_note`, `delete_note`) in `03-mcp/notes-mcp/server.js`.

<details>
<summary>Stuck? Compare your prompt with this example.</summary>

```text
Run npm run check:mcp and show what is red. Read 03-mcp/support-mcp/server.js as a reference, then read the STEP 3A TODOs in 03-mcp/notes-mcp/server.js. Implement all four CRUD tools (create_note, list_notes, update_note, delete_note) with their Zod schemas and annotations in 03-mcp/notes-mcp/server.js. Change no other file. Run npm run check:mcp until it passes. Then explain in four lines what an MCP server does over stdio and why list_notes has readOnlyHint while delete_note has destructiveHint. Stop.
```

</details>

Run the offline MCP CRUD check in Claude Code:

```text
!npm run check:mcp
```

**Visible result:** `npm run check:mcp` starts your `notes-mcp/server.js` over stdio and passes (`fail 0`) across Create, Read, Update, Delete and missing-note errors — with no model call.

**Why:** an MCP server is just a small local program exposing typed tools over a standard protocol. Building all four CRUD tools yourself shows how `inputSchema` validates input and how `readOnlyHint` vs `destructiveHint` mark safe vs risky tools.

**Stop:** once `npm run check:mcp` is green.

---

## Assignment 3b · Connect MCP to your agent · 19 minutes

**Day 3 equivalent:** `Customer Context Agent` + `Get row(s) in Data table` (`customer context`), plus your new `notes` MCP server with strict tool permissions.

**Mode:** Manual mode (approve only `.claude/agents/customer-context-agent.md` and `03-mcp/options.mjs`).

Translate the `Customer Context Agent` node from `n8n/day3-review-queue.json` into `.claude/agents/customer-context-agent.md` and wire **both** `support` (read-only lookup) and `notes` (your CRUD server) in `03-mcp/options.mjs`. Grant `customer-context-agent` only `get_customer`, `get_transaction`, `list_notes` and `create_note` — keep `update_note` and `delete_note` blocked so the agent can leave a note for Sam without deleting Sam's notes.

<details>
<summary>Stuck? Compare your prompt with this example.</summary>

```text
Run npm run check:3 and show what is red. Read the STEP 3 TODOs in 03-mcp/options.mjs and .claude/agents/customer-context-agent.md, and the Customer Context Agent node in n8n/day3-review-queue.json. Fill in .claude/agents/customer-context-agent.md and 03-mcp/options.mjs so mcpServers connects both support and notes, only customer-context-agent gets get_customer, get_transaction, list_notes and create_note, and delete_note stays blocked. Change no other file, and do not edit 03-mcp/support-mcp/server.js. Run npm run smoke:mcp, npm run check:mcp and npm run check:3 until all pass. Do not run lesson3. Ask me for the WL-9002 trace I observed in Terminal 2, or mark it OPEN if unavailable. Then match each customer fact in the answer to get_customer, and explain why delete_note stays off for the agent. Stop.
```

</details>

Run the offline checks in Claude Code, then run Day 3's critical-customer ticket (`WL-9002`, `CUST-006` City Tickets) in Terminal 2:

```text
!npm run smoke:mcp
!npm run check:mcp
!npm run check:3
```

```sh
npm run lesson3 -- WL-9002
```

**Visible result:** `smoke:mcp`, `check:mcp` and `check:3` all pass (`fail 0`), and the live trace shows `customer-context-agent` calling `get_customer` (`CUST-006`, City Tickets, `critical: true`) and optionally logging a triage note, followed by `risk-agent` and `customer-reply-agent`.

**Why:** your MCP server can offer full CRUD, while `options.mjs` enforces least privilege: only `customer-context-agent` gets lookup + `list_notes`/`create_note`, `delete_note` stays blocked, and Risk and Reply keep `tools: []`.

**Stop:** after matching every fact in the draft to a tool result.

---

## Assignment 4 · Save three drafts for human review · 22 minutes

**Day 3 equivalent:** `Save Low draft`, `Save Medium draft`, `Save High draft` (`replies` Data table, status `waiting for approval`).

**Mode:** Manual mode (offline check writes only temporary sample drafts).

Open `day4-sdk-parity/options.mjs` and `day4-sdk-parity/route-and-save.mjs`. Compare one setting (like `outputFormat` or `agents`) with the code you built in Assignments 1 to 3. Notice how fixed application code validates `{ priority, message }`, routes via `lib/switch.mjs`, and saves one local draft per ticket — it never sends a message to a customer.

Run the offline parity check in Claude Code:

```text
!node day4-sdk-parity/verify.mjs
```

Then run Day 3's three exact ticket routes in Terminal 2 (`WL-1027` low, `WL-9001` medium, `WL-1026` high):

```sh
node day4-sdk-parity/run.mjs WL-1027
node day4-sdk-parity/run.mjs WL-9001
node day4-sdk-parity/run.mjs WL-1026
```

Open `day4-sdk-parity/review-drafts/` and inspect the saved files. Compare one saved draft with a row in your Day 3 `replies` table: same priority, same route, same `waiting for approval` status, no internal risk note in the customer reply.

**Visible result:** `verify.mjs` passes offline; three live runs save three local drafts waiting for Sam (or stay `LIVE OPEN` if no model access). Nothing is sent to a customer.

**Stop:** after inspecting the saved drafts. Ready for more? See [`bonus/BONUS.md`](bonus/BONUS.md).

---

## Setup and evidence rules

- Use Node.js 22+ and a logged-in Claude Code CLI. See [`docs/SETUP.md`](docs/SETUP.md) if setup fails. No personal API key is needed.
- An offline check proves your configuration. Only a live run proves model behavior. Record any unobserved live result as `OPEN`.
- Keep credentials out of prompts and commits. All tickets and data are fictional.

## Trainer

The solved steps live on the `trainer/solution` branch. Keep your trainer clone separate from any participant checkout:

```sh
git clone --branch trainer/solution --single-branch https://github.com/AetherLink-bv/aetherlink-day4-n8n-to-agent.git aetherlink-day4-trainer
cd aetherlink-day4-trainer
npm ci
npm run verify
npm run check:1 && npm run check:2 && npm run check:mcp && npm run check:3
node day4-sdk-parity/verify.mjs
```

Participants stay on `main` throughout the session and never copy files from `trainer/solution`.
