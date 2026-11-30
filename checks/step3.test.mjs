import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { buildOptions } from '../03-mcp/options.mjs';
import { workflowOutputSchema } from '../lib/workflow-output.mjs';
import { assertAgentFile, assertBaseOptions } from './helpers.mjs';

const lookupTools = ['mcp__support__get_customer', 'mcp__support__get_transaction'];
const blockedWriteTools = [
  'mcp__support__add_customer',
  'mcp__support__update_customer',
  'mcp__support__delete_customer',
];

test('Step 3: the context sub-agent looks up facts and never guesses', () => {
  const body = assertAgentFile(assert, 'customer-context-agent');
  assert.match(body, /get_customer/, 'customer-context-agent uses get_customer');
  assert.match(body, /get_transaction/, 'customer-context-agent uses get_transaction');
  assert.match(body, /customer not found/i, 'it says "customer not found" when no row matches');
  assert.match(body, /never guess/i, 'it never guesses');
});

test('Step 3: only the context sub-agent reaches support-mcp read-only, and CRUD write/delete tools stay blocked', () => {
  const options = buildOptions();
  assertBaseOptions(assert, options, '03-mcp');
  const server = options.mcpServers?.support;
  assert.equal(server?.type, 'stdio', 'mcpServers.support is a stdio server');
  assert.equal(server?.command, 'node');
  assert.ok(existsSync(server?.args?.[0] ?? ''), 'mcpServers.support starts support-mcp/server.js');

  assert.deepEqual(Object.keys(options.agents ?? {}).sort(), ['customer-context-agent', 'customer-reply-agent', 'risk-agent']);
  assert.deepEqual([...options.agents['customer-context-agent'].tools].sort(), [...lookupTools].sort(), 'customer-context-agent has only the read-only lookup tools');
  assert.deepEqual(options.agents['risk-agent'].tools, [], 'risk-agent has no tools');
  assert.deepEqual(options.agents['customer-reply-agent'].tools, [], 'customer-reply-agent has no tools');

  assert.deepEqual(options.tools, ['Agent'], "tools is ['Agent']: the main agent may only delegate");
  assert.deepEqual([...(options.allowedTools ?? [])].sort(), ['Agent', ...lookupTools].sort());
  for (const blocked of blockedWriteTools) {
    assert.ok(!(options.allowedTools ?? []).includes(blocked), `${blocked} stays blocked from the support agent`);
  }
  assert.equal(options.maxTurns, 10, 'maxTurns is 10');
  assert.deepEqual(options.outputFormat, { type: 'json_schema', schema: workflowOutputSchema });
});
