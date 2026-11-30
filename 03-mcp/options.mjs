import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAgent } from '../lib/agents.mjs';
import { workflowOutputSchema } from '../lib/workflow-output.mjs';

const lessonDirectory = path.dirname(fileURLToPath(import.meta.url));
const supportServer = path.join(lessonDirectory, 'support-mcp', 'server.js');
const notesServer = path.join(lessonDirectory, 'notes-mcp', 'server.js');
const contextTools = [
  'mcp__support__get_customer',
  'mcp__support__get_transaction',
  'mcp__notes__list_notes',
  'mcp__notes__create_note',
];

// n8n: Customer Context Agent + Data table Tool. SDK: support-mcp (read-only) + your notes-mcp (list & create only; delete stays blocked).
// Check your work with: npm run check:3
export function buildOptions() {
  return {
    // STEP 3: start from your Step 2 options. cwd is this lesson's claude-project.
    // STEP 3: mcpServers → connect BOTH local stdio servers:
    //         support: { type: 'stdio', command: 'node', args: [supportServer] }
    //         notes:   { type: 'stdio', command: 'node', args: [notesServer] }
    // STEP 3: agents → add 'customer-context-agent': loadAgent('customer-context-agent', contextTools).
    //         Only customer-context-agent gets contextTools (never delete_note). risk-agent and customer-reply-agent keep tools: [].
    // STEP 3: allowedTools → ['Agent', ...contextTools]: read/create notes and customer lookup run without a permission prompt, while update_note and delete_note stay blocked.
  };
}
