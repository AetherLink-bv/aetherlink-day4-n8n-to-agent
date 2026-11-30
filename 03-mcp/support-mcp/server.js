import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import readXlsxFile from 'read-excel-file/node';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

// n8n: the "Get row(s) in Data table" tool on Sam's customer context sheet.
// SDK: one MCP server over stdio. Read tools (Step 3a) + CRUD tools (Step 3b) on customer_context.csv.
const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'docs');
const customersPath = () => process.env.CUSTOMER_CONTEXT_CSV ?? path.join(docs, 'customer_context.csv');
const transactionsPath = process.env.TRANSACTIONS_XLSX ?? path.join(docs, 'transactions.xlsx');

const customerHeaders = [
  'customer_id',
  'customer_name',
  'customer_type',
  'transactions_per_hour',
  'previous_incidents',
  'critical',
];
const transactionFields = {
  'Transaction ID': 'transaction_id',
  Customer: 'customer',
  Amount: 'amount',
  Status: 'status',
  Date: 'date',
  Currency: 'currency',
  'Issue Details': 'issue_details',
  'Fraud Flag': 'fraud_flag',
};
const customerIdPattern = /^CUST-\d{3}$/;
const csvCell = z.string().min(1).regex(/^[^,\r\n]+$/);
const readOnly = { readOnlyHint: true, openWorldHint: false };
const found = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value) }] });
const missing = (text) => ({ isError: true, content: [{ type: 'text', text }] });

function parseCustomerRow(headers, values) {
  const row = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']));
  return {
    ...row,
    transactions_per_hour: row.transactions_per_hour === '' ? 0 : Number(row.transactions_per_hour),
    previous_incidents: row.previous_incidents === '' ? 0 : Number(row.previous_incidents),
    critical: row.critical.toLowerCase() === 'true',
  };
}

function formatCustomerRow(customer) {
  return [
    customer.customer_id,
    customer.customer_name,
    customer.customer_type,
    String(customer.transactions_per_hour),
    String(customer.previous_incidents),
    customer.critical ? 'True' : 'False',
  ].join(',');
}

async function readCustomers() {
  const [headerLine, ...lines] = (await readFile(customersPath(), 'utf8')).trim().split(/\r?\n/);
  const headers = headerLine.split(',');
  return lines.filter(Boolean).map((line) => parseCustomerRow(headers, line.split(',')));
}

async function writeCustomers(customers) {
  const body = [customerHeaders.join(','), ...customers.map(formatCustomerRow)].join('\n');
  await writeFile(customersPath(), `${body}\n`, 'utf8');
}

async function findCustomer(id) {
  const customers = await readCustomers();
  return customers.find((customer) => customer.customer_id === id) ?? null;
}

async function findTransaction(id) {
  const sheets = await readXlsxFile(transactionsPath);
  const [headers, ...rows] = Array.isArray(sheets) && sheets[0]?.data ? sheets[0].data : sheets;
  const row = rows.find((values) => values[headers.indexOf('Transaction ID')] === id);
  if (!row) {
    return null;
  }
  return Object.fromEntries(headers.flatMap((header, index) => (
    transactionFields[header] ? [[transactionFields[header], row[index]]] : []
  )));
}

const server = new McpServer({ name: 'support', version: '1.0.0' });

server.registerTool('get_customer', {
  description: 'Look up one customer by customer ID: name, type, transactions per hour, previous incidents and critical.',
  inputSchema: { customer_id: z.string().regex(customerIdPattern) },
  annotations: { title: 'Get customer', ...readOnly },
}, async ({ customer_id }) => {
  const customer = await findCustomer(customer_id);
  return customer ? found(customer) : missing(`customer not found: ${customer_id}`);
});

server.registerTool('get_transaction', {
  description: 'Look up one transaction by transaction ID: customer, amount, status, date, issue details and fraud flag.',
  inputSchema: { transaction_id: z.string().regex(/^TX-\d{4}$/) },
  annotations: { title: 'Get transaction', ...readOnly },
}, async ({ transaction_id }) => {
  const transaction = await findTransaction(transaction_id);
  return transaction ? found(transaction) : missing(`transaction not found: ${transaction_id}`);
});

server.registerTool('add_customer', {
  description: 'Add a new customer row to Sam’s customer_context.csv sheet.',
  inputSchema: {
    customer_id: z.string().regex(customerIdPattern),
    customer_name: csvCell,
    customer_type: z.enum(['Standard', 'Premium', 'Enterprise']),
    transactions_per_hour: z.number().int().min(0),
    previous_incidents: z.number().int().min(0),
    critical: z.boolean(),
  },
  annotations: { title: 'Add customer', readOnlyHint: false, openWorldHint: false },
}, async (customer) => {
  const customers = await readCustomers();
  if (customers.some((entry) => entry.customer_id === customer.customer_id)) {
    return missing(`customer already exists: ${customer.customer_id}`);
  }
  customers.push(customer);
  await writeCustomers(customers);
  return found(customer);
});

server.registerTool('update_customer', {
  description: 'Update an existing customer row in Sam’s customer_context.csv sheet.',
  inputSchema: {
    customer_id: z.string().regex(customerIdPattern),
    customer_type: z.enum(['Standard', 'Premium', 'Enterprise']).optional(),
    transactions_per_hour: z.number().int().min(0).optional(),
    previous_incidents: z.number().int().min(0).optional(),
    critical: z.boolean().optional(),
  },
  annotations: { title: 'Update customer', readOnlyHint: false, idempotentHint: true, openWorldHint: false },
}, async ({ customer_id, customer_type, transactions_per_hour, previous_incidents, critical }) => {
  const customers = await readCustomers();
  const customer = customers.find((entry) => entry.customer_id === customer_id);
  if (!customer) {
    return missing(`customer not found: ${customer_id}`);
  }
  if (customer_type !== undefined) customer.customer_type = customer_type;
  if (transactions_per_hour !== undefined) customer.transactions_per_hour = transactions_per_hour;
  if (previous_incidents !== undefined) customer.previous_incidents = previous_incidents;
  if (critical !== undefined) customer.critical = critical;
  await writeCustomers(customers);
  return found(customer);
});

server.registerTool('delete_customer', {
  description: 'Delete a customer row from Sam’s customer_context.csv sheet by customer ID.',
  inputSchema: { customer_id: z.string().regex(customerIdPattern) },
  annotations: { title: 'Delete customer', readOnlyHint: false, destructiveHint: true, openWorldHint: false },
}, async ({ customer_id }) => {
  const customers = await readCustomers();
  const index = customers.findIndex((entry) => entry.customer_id === customer_id);
  if (index === -1) {
    return missing(`customer not found: ${customer_id}`);
  }
  customers.splice(index, 1);
  await writeCustomers(customers);
  return found({ deleted: customer_id });
});

await server.connect(new StdioServerTransport());
