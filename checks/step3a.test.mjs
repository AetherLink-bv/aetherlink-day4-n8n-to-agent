import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const notesServer = path.join(root, '03-mcp', 'notes-mcp', 'server.js');

async function withNotesClient(run) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'day4-notes-mcp-'));
  const notesFile = path.join(dir, 'notes.json');
  const client = new Client({ name: 'notes-check', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [notesServer],
    env: { ...process.env, NOTES_FILE: notesFile },
  });
  await client.connect(transport);
  const call = async (name, args) => {
    const result = await client.callTool({ name, arguments: args });
    const text = result.content.map((block) => block.text ?? '').join('');
    return { isError: Boolean(result.isError), text, value: result.isError ? null : JSON.parse(text) };
  };
  try {
    return await run(client, call);
  } finally {
    await client.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

test('Step 3a: your notes MCP server exposes all four CRUD tools with clear hints', async () => {
  await withNotesClient(async (client) => {
    const { tools } = await client.listTools();
    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));
    assert.deepEqual(Object.keys(byName).sort(), ['create_note', 'delete_note', 'list_notes', 'update_note']);
    assert.equal(byName.list_notes.annotations?.readOnlyHint, true, 'list_notes is marked readOnlyHint: true');
    assert.equal(byName.create_note.annotations?.readOnlyHint, false, 'create_note is marked readOnlyHint: false');
    assert.equal(byName.update_note.annotations?.readOnlyHint, false, 'update_note is marked readOnlyHint: false');
    assert.equal(byName.delete_note.annotations?.destructiveHint, true, 'delete_note is marked destructiveHint: true');
  });
});

test('Step 3a: create, read, update and delete work end-to-end on Sam’s ticket notes', async () => {
  await withNotesClient(async (_client, call) => {
    // Create
    const created = await call('create_note', {
      ticket_id: 'WL-1026',
      author: 'Sam',
      text: 'Customer charged twice on Ticket 147.',
    });
    assert.equal(created.isError, false);
    assert.equal(created.value.id, 'NOTE-1');
    assert.equal(created.value.ticket_id, 'WL-1026');
    assert.equal(created.value.status, 'open');

    // Read (filtered and unfiltered)
    const matching = await call('list_notes', { ticket_id: 'WL-1026' });
    assert.equal(matching.value.length, 1);
    assert.equal(matching.value[0].id, 'NOTE-1');
    const other = await call('list_notes', { ticket_id: 'WL-1027' });
    assert.deepEqual(other.value, []);

    // Update
    const updated = await call('update_note', {
      id: 'NOTE-1',
      status: 'reviewed',
      text: 'Confirmed duplicate charge for GlobalPay Commerce.',
    });
    assert.equal(updated.isError, false);
    assert.equal(updated.value.status, 'reviewed');
    assert.match(updated.value.text, /GlobalPay Commerce/);
    const missingUpdate = await call('update_note', { id: 'NOTE-999', status: 'resolved' });
    assert.ok(missingUpdate.isError && /note not found/i.test(missingUpdate.text));

    // Delete
    const deleted = await call('delete_note', { id: 'NOTE-1' });
    assert.equal(deleted.isError, false);
    assert.equal(deleted.value.deleted, 'NOTE-1');
    const afterDelete = await call('list_notes', {});
    assert.deepEqual(afterDelete.value, []);
    const missingDelete = await call('delete_note', { id: 'NOTE-999' });
    assert.ok(missingDelete.isError && /note not found/i.test(missingDelete.text));
  });
});
