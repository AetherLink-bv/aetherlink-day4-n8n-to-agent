import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const supportServer = path.join(root, '03-mcp', 'support-mcp', 'server.js');
const sourceCsv = path.join(root, 'docs', 'customer_context.csv');

async function withSupportClient(run) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'day4-support-mcp-'));
  const tempCsv = path.join(dir, 'customer_context.csv');
  copyFileSync(sourceCsv, tempCsv);
  const client = new Client({ name: 'support-crud-check', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [supportServer],
    env: { ...process.env, CUSTOMER_CONTEXT_CSV: tempCsv },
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

test('Step 3b: support-mcp exposes Read plus Create, Update and Delete tools with clear hints', async () => {
  await withSupportClient(async (client) => {
    const { tools } = await client.listTools();
    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));
    assert.deepEqual(
      Object.keys(byName).sort(),
      ['add_customer', 'delete_customer', 'get_customer', 'get_transaction', 'update_customer'],
    );
    assert.equal(byName.get_customer.annotations?.readOnlyHint, true, 'get_customer stays readOnlyHint: true');
    assert.equal(byName.add_customer.annotations?.readOnlyHint, false, 'add_customer is readOnlyHint: false');
    assert.equal(byName.update_customer.annotations?.readOnlyHint, false, 'update_customer is readOnlyHint: false');
    assert.equal(byName.update_customer.annotations?.idempotentHint, true, 'update_customer is idempotentHint: true');
    assert.equal(byName.delete_customer.annotations?.destructiveHint, true, 'delete_customer is destructiveHint: true');
  });
});

test('Step 3b: add, get, update and delete work end-to-end on a temporary copy of customer_context.csv', async () => {
  await withSupportClient(async (_client, call) => {
    // Create
    const created = await call('add_customer', {
      customer_id: 'CUST-099',
      customer_name: 'Nordic Pay',
      customer_type: 'Premium',
      transactions_per_hour: 450,
      previous_incidents: 0,
      critical: false,
    });
    assert.equal(created.isError, false);
    assert.equal(created.value.customer_id, 'CUST-099');
    assert.equal(created.value.customer_name, 'Nordic Pay');
    assert.equal(created.value.critical, false);

    // Duplicate Create fails cleanly
    const duplicate = await call('add_customer', {
      customer_id: 'CUST-003',
      customer_name: 'Duplicate',
      customer_type: 'Standard',
      transactions_per_hour: 1,
      previous_incidents: 0,
      critical: false,
    });
    assert.ok(duplicate.isError && /already exists/i.test(duplicate.text));

    // Read (uses existing get_customer)
    const fetched = await call('get_customer', { customer_id: 'CUST-099' });
    assert.equal(fetched.isError, false);
    assert.equal(fetched.value.customer_name, 'Nordic Pay');

    // Update
    const updated = await call('update_customer', {
      customer_id: 'CUST-099',
      previous_incidents: 2,
      critical: true,
    });
    assert.equal(updated.isError, false);
    assert.equal(updated.value.previous_incidents, 2);
    assert.equal(updated.value.critical, true);
    const missingUpdate = await call('update_customer', { customer_id: 'CUST-999', critical: true });
    assert.ok(missingUpdate.isError && /customer not found/i.test(missingUpdate.text));

    // Delete
    const deleted = await call('delete_customer', { customer_id: 'CUST-099' });
    assert.equal(deleted.isError, false);
    assert.equal(deleted.value.deleted, 'CUST-099');
    const afterDelete = await call('get_customer', { customer_id: 'CUST-099' });
    assert.ok(afterDelete.isError && /customer not found/i.test(afterDelete.text));
    const missingDelete = await call('delete_customer', { customer_id: 'CUST-999' });
    assert.ok(missingDelete.isError && /customer not found/i.test(missingDelete.text));
  });
});
