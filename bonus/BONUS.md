# Bonus exercises (optional)

These optional exercises build on your completed Day 4 agent. Do them after Assignment 4 if you finish early or want to explore further after the session.

## Bonus 1 · Try your own fictional support message

Test how your Day 4 app handles a fictional ticket you write yourself. First add `--dry-run` to inspect the SDK options without calling a model:

```sh
node day4-sdk-parity/run.mjs --customer CUST-001 --message "Can you send my invoice?" --dry-run
```

Then run it live (in Terminal 2) without `--dry-run` and check the saved draft in `day4-sdk-parity/review-drafts/`.

## Bonus 2 · Look up a payment with a transaction ID

In Day 3, the Customer Context Agent only looked up customers in a Data table. In code, our MCP server (`03-mcp/support-mcp/server.js`) also exposes a second read-only tool, `get_transaction`, reading `docs/transactions.xlsx`.

Run `MSG-08` (which names transaction `TX-1014`) in Terminal 2:

```sh
npm run lesson3 -- MSG-08
```

Check the trace: `customer-context-agent` calls both `get_customer` and `get_transaction`, and every fact in the draft matches a tool result.

## Bonus 3 · Challenge the triage policy

Test how sensitive classification is to wording in `01-single-agent/claude-project/CLAUDE.md`.

1. Run `npm run lesson1 -- MSG-01` and `npm run lesson1 -- MSG-06` in Terminal 2 and note their priorities. (`MSG-06` says `URGENT!!!` about a wrong logo, so the real policy predicts `medium`.)
2. Save a backup copy of `01-single-agent/claude-project/CLAUDE.md`, make one temporary edit to the priority rules, and rerun both tickets.
3. Restore your exact original `CLAUDE.md` and run `npm run check:1` to confirm your accepted policy is back.

## Bonus 4 · Curated memory file per ticket

Session memory (`npm run chat`) ends when the chat ends. To hand a ticket across fresh sessions without sharing transcripts or leaking facts between tickets, build one short reviewed memory file per ticket from `docs/memory-lab/T-001.md` and `docs/memory-lab/T-002.md`:

1. In Claude Code, read only `docs/memory-lab/T-001.md` and propose `tickets/T-001/memory.md` with four headings: `Confirmed facts`, `Decisions`, `Open questions`, and `Next step`, with a source label on every line. Approve before writing.
2. Exit Claude Code (`/exit`) and start a fresh session. Read only `tickets/T-001/memory.md` and verify it resumes cleanly.
3. Exit again, start a third session, build `tickets/T-002/memory.md` from `docs/memory-lab/T-002.md` only, and compare both files yourself to confirm no `T-001` fact leaked into `T-002`.
