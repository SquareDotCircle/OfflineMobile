import {appSchema, tableSchema} from '@nozbe/watermelondb';

export default appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'chat_sessions',
      columns: [
        {name: 'title', type: 'string'},
        {name: 'rag_enabled', type: 'boolean'},
        {name: 'created_at', type: 'number'},
        {name: 'updated_at', type: 'number'},
      ],
    }),
    tableSchema({
      name: 'messages',
      columns: [
        {name: 'session_id', type: 'string', isIndexed: true},
        {name: 'role', type: 'string'}, // 'user' | 'assistant' | 'system'
        {name: 'content', type: 'string'},
        {name: 'metadata', type: 'string'}, // JSON stringified
        {name: 'created_at', type: 'number'},
      ],
    }),
    tableSchema({
      name: 'settings',
      columns: [
        {name: 'key', type: 'string', isIndexed: true},
        {name: 'value', type: 'string'}, // JSON stringified
        {name: 'updated_at', type: 'number'},
      ],
    }),
  ],
});

