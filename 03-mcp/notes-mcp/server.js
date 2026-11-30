import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

// Your own MCP server for Sam's support desk: CRUD triage notes stored in a local JSON file.
// Look at 03-mcp/support-mcp/server.js for a working read-only reference.
// Check your work with: npm run check:mcp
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

// STEP 3A (Create): registerTool('create_note', ...)
//   inputSchema: { ticket_id: z.string().regex(ticketIdPattern), author: z.string().min(1), text: z.string().min(1) }
//   annotations: { title: 'Create note', readOnlyHint: false, openWorldHint: false }
//   behavior: readNotes(), append { id: nextId(notes), ticket_id, author, text, status: 'open' }, writeNotes(notes), return found(note).

// STEP 3A (Read): registerTool('list_notes', ...)
//   inputSchema: { ticket_id: z.string().regex(ticketIdPattern).optional() }
//   annotations: { title: 'List notes', readOnlyHint: true, openWorldHint: false }
//   behavior: readNotes(), filter by ticket_id if given, return found(result).

// STEP 3A (Update): registerTool('update_note', ...)
//   inputSchema: { id: z.string().regex(noteIdPattern), text: z.string().min(1).optional(), status: statusEnum.optional() }
//   annotations: { title: 'Update note', readOnlyHint: false, idempotentHint: true, openWorldHint: false }
//   behavior: find note by id; if missing return missing(`note not found: ${id}`); update text/status if given, writeNotes(notes), return found(note).

// STEP 3A (Delete): registerTool('delete_note', ...)
//   inputSchema: { id: z.string().regex(noteIdPattern) }
//   annotations: { title: 'Delete note', readOnlyHint: false, destructiveHint: true, openWorldHint: false }
//   behavior: find note by id; if missing return missing(`note not found: ${id}`); remove it, writeNotes(notes), return found({ deleted: id }).

await server.connect(new StdioServerTransport());
