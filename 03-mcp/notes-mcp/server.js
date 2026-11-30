import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

// Your own MCP server for Sam's support desk: CRUD triage notes stored in a local JSON file.
const defaultNotesPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'notes.json');
const notesPath = () => process.env.NOTES_FILE ?? defaultNotesPath;

const ticketIdPattern = /^(WL-\d{4}|MSG-\d{2})$/;
const noteIdPattern = /^NOTE-\d+$/;
const statusEnum = z.enum(['open', 'reviewed', 'resolved']);

const found = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value) }] });
const missing = (text) => ({ isError: true, content: [{ type: 'text', text }] });

async function readNotes() {
  try {
    const raw = await readFile(notesPath(), 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error?.code === 'ENOENT') return [];
    throw error;
  }
}

async function writeNotes(notes) {
  await mkdir(path.dirname(notesPath()), { recursive: true });
  await writeFile(notesPath(), `${JSON.stringify(notes, null, 2)}\n`, 'utf8');
}

function nextId(notes) {
  const max = notes.reduce((highest, note) => {
    const num = Number(String(note.id ?? '').replace(/^NOTE-/, ''));
    return Number.isFinite(num) ? Math.max(highest, num) : highest;
  }, 0);
  return `NOTE-${max + 1}`;
}

const server = new McpServer({ name: 'notes', version: '1.0.0' });

server.registerTool('create_note', {
  description: 'Create a triage note for a support ticket and save it to Sam’s desk notes.',
  inputSchema: {
    ticket_id: z.string().regex(ticketIdPattern),
    author: z.string().min(1),
    text: z.string().min(1),
  },
  annotations: { title: 'Create note', readOnlyHint: false, openWorldHint: false },
}, async ({ ticket_id, author, text }) => {
  const notes = await readNotes();
  const note = { id: nextId(notes), ticket_id, author, text, status: 'open' };
  notes.push(note);
  await writeNotes(notes);
  return found(note);
});

server.registerTool('list_notes', {
  description: 'List Sam’s desk notes, optionally filtered by ticket ID.',
  inputSchema: {
    ticket_id: z.string().regex(ticketIdPattern).optional(),
  },
  annotations: { title: 'List notes', readOnlyHint: true, openWorldHint: false },
}, async ({ ticket_id }) => {
  const notes = await readNotes();
  const matching = ticket_id ? notes.filter((note) => note.ticket_id === ticket_id) : notes;
  return found(matching);
});

server.registerTool('update_note', {
  description: 'Update the text or status of an existing desk note by note ID.',
  inputSchema: {
    id: z.string().regex(noteIdPattern),
    text: z.string().min(1).optional(),
    status: statusEnum.optional(),
  },
  annotations: { title: 'Update note', readOnlyHint: false, idempotentHint: true, openWorldHint: false },
}, async ({ id, text, status }) => {
  const notes = await readNotes();
  const note = notes.find((entry) => entry.id === id);
  if (!note) {
    return missing(`note not found: ${id}`);
  }
  if (text !== undefined) note.text = text;
  if (status !== undefined) note.status = status;
  await writeNotes(notes);
  return found(note);
});

server.registerTool('delete_note', {
  description: 'Delete a desk note by note ID.',
  inputSchema: {
    id: z.string().regex(noteIdPattern),
  },
  annotations: { title: 'Delete note', readOnlyHint: false, destructiveHint: true, openWorldHint: false },
}, async ({ id }) => {
  const notes = await readNotes();
  const index = notes.findIndex((entry) => entry.id === id);
  if (index === -1) {
    return missing(`note not found: ${id}`);
  }
  notes.splice(index, 1);
  await writeNotes(notes);
  return found({ deleted: id });
});

await server.connect(new StdioServerTransport());
