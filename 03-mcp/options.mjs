import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAgent } from '../lib/agents.mjs';
import { workflowOutputSchema } from '../lib/workflow-output.mjs';

const lessonDirectory = path.dirname(fileURLToPath(import.meta.url));
const supportServer = path.join(lessonDirectory, 'support-mcp', 'server.js');
const lookupTools = ['mcp__support__get_customer', 'mcp__support__get_transaction'];

// n8n: Customer Context Agent + "Get row(s) in Data table".
// SDK: one support MCP server connected read-only to customer-context-agent (write/delete CRUD tools stay blocked).
export function buildOptions() {
  return {
    cwd: path.join(lessonDirectory, 'claude-project'),
    settingSources: ['project', 'user'],
    systemPrompt: { type: 'preset', preset: 'claude_code' },
    disallowedTools: ['WebSearch', 'WebFetch', 'Bash'],
    mcpServers: {
      support: { type: 'stdio', command: 'node', args: [supportServer] },
    },
    agents: {
      'customer-context-agent': loadAgent('customer-context-agent', lookupTools),
      'risk-agent': loadAgent('risk-agent'),
      'customer-reply-agent': loadAgent('customer-reply-agent'),
    },
    tools: ['Agent'],
    allowedTools: ['Agent', ...lookupTools],
    maxTurns: 10,
    outputFormat: { type: 'json_schema', schema: workflowOutputSchema },
  };
}
