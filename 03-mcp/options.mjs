import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAgent } from '../lib/agents.mjs';
import { workflowOutputSchema } from '../lib/workflow-output.mjs';

const lessonDirectory = path.dirname(fileURLToPath(import.meta.url));
const supportServer = path.join(lessonDirectory, 'support-mcp', 'server.js');
const lookupTools = ['mcp__support__get_customer', 'mcp__support__get_transaction'];

// n8n: Customer Context Agent + "Get row(s) in Data table".
// SDK: one support MCP server connected read-only to customer-context-agent (even after you add CRUD tools in Step 3b!).
// Check your work with: npm run check:3
export function buildOptions() {
  return {
    // STEP 3A: start from your Step 2 options. cwd is this lesson's claude-project.
    // STEP 3A: mcpServers → { support: { type: 'stdio', command: 'node', args: [supportServer] } } (n8n: the data table tool).
    // STEP 3A: agents → add 'customer-context-agent': loadAgent('customer-context-agent', lookupTools).
    //          Only this sub-agent gets the read-only lookup tools. risk-agent and customer-reply-agent keep tools: [].
    // STEP 3A: allowedTools → ['Agent', ...lookupTools]: read lookups run without a prompt, while write/delete CRUD tools stay blocked.
  };
}
