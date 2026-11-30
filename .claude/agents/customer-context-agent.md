---
name: customer-context-agent
description: TODO (Step 3): copy the tool description of the Customer Context Agent node in n8n/day3-review-queue.json.
---
TODO (Step 3): copy the system message of the Customer Context Agent node in n8n/day3-review-queue.json. Replace "the Get row(s) tool" with "get_customer". Add: if the ticket also names a transaction ID (TX-0000), look it up with get_transaction; if no record matches, say "transaction not found". Also check existing desk notes with list_notes and, if helpful for Sam, log one short triage note with create_note.
