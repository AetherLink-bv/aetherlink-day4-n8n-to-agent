// n8n: the Structured Output Parser ({"priority":"","message":""}).
// SDK: a JSON Schema that the answer must match.
export const prioritySchema = {
  type: 'object',
  properties: {
    priority: { type: 'string', enum: ['low', 'medium', 'high'] },
    message: { type: 'string' },
  },
  required: ['priority', 'message'],
  additionalProperties: false,
};
