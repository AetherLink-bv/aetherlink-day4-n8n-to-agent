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
export function buildOptions() {
  return {
    cwd: path.join(lessonDirectory, 'claude-project'),
    settingSources: ['project', 'user'],
    systemPrompt: { type: 'preset', preset: 'claude_code' },
    disallowedTools: ['WebSearch', 'WebFetch', 'Bash'],
    mcpServers: {
      support: { type: 'stdio', command: 'node', args: [supportServer] },
      notes: { type: 'stdio', command: 'node', args: [notesServer] },
    },
    agents: {
      'customer-context-agent': loadAgent('customer-context-agent', contextTools),
      'risk-agent': loadAgent('risk-agent'),
      'customer-reply-agent': loadAgent('customer-reply-agent'),
    },
    tools: ['Agent'],
    allowedTools: ['Agent', ...contextTools],
    maxTurns: 10,
    outputFormat: { type: 'json_schema', schema: workflowOutputSchema },
  };
}
