import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { buildOptions } from '../03-mcp/options.mjs';
import { workflowOutputSchema } from '../lib/workflow-output.mjs';
import { assertAgentFile, assertBaseOptions } from './helpers.mjs';

const contextTools = [
  'mcp__support__get_customer',
  'mcp__support__get_transaction',
  'mcp__notes__list_notes',
  'mcp__notes__create_note',
];

test('Step 3: the context sub-agent looks up facts, checks notes, and never guesses', () => {
  const body = assertAgentFile(assert, 'customer-context-agent');
  assert.match(body, /get_customer/, 'customer-context-agent uses get_customer');
  assert.match(body, /get_transaction/, 'customer-context-agent uses get_transaction');
  assert.match(body, /list_notes/, 'customer-context-agent checks existing notes with list_notes');
  assert.match(body, /create_note/, 'customer-context-agent can log a short triage note with create_note');
  assert.match(body, /customer not found/i, 'it says "customer not found" when no row matches');
  assert.match(body, /never guess/i, 'it never guesses');
});

test('Step 3: only the context sub-agent reaches support + notes MCP, and delete stays blocked', () => {
  const options = buildOptions();
  assertBaseOptions(assert, options, '03-mcp');

  const support = options.mcpServers?.support;
  assert.equal(support?.type, 'stdio', 'mcpServers.support is a stdio server');
  assert.equal(support?.command, 'node');
  assert.ok(existsSync(support?.args?.[0] ?? ''), 'mcpServers.support starts support-mcp/server.js');

  const notes = options.mcpServers?.notes;
  assert.equal(notes?.type, 'stdio', 'mcpServers.notes is a stdio server');
  assert.equal(notes?.command, 'node');
  assert.ok(existsSync(notes?.args?.[0] ?? ''), 'mcpServers.notes starts notes-mcp/server.js');

  assert.deepEqual(Object.keys(options.agents ?? {}).sort(), ['customer-context-agent', 'customer-reply-agent', 'risk-agent']);
  assert.deepEqual([...options.agents['customer-context-agent'].tools].sort(), [...contextTools].sort(), 'customer-context-agent has lookup + list/create note tools');
  assert.deepEqual(options.agents['risk-agent'].tools, [], 'risk-agent has no tools');
  assert.deepEqual(options.agents['customer-reply-agent'].tools, [], 'customer-reply-agent has no tools');

  assert.deepEqual(options.tools, ['Agent'], "tools is ['Agent']: the main agent may only delegate");
  assert.deepEqual([...(options.allowedTools ?? [])].sort(), ['Agent', ...contextTools].sort());
  assert.ok(!(options.allowedTools ?? []).includes('mcp__notes__delete_note'), 'delete_note stays blocked from the agent');
  assert.ok(!(options.allowedTools ?? []).includes('mcp__notes__update_note'), 'update_note stays blocked from the agent');
  assert.equal(options.maxTurns, 10, 'maxTurns is 10');
  assert.deepEqual(options.outputFormat, { type: 'json_schema', schema: workflowOutputSchema });
});
