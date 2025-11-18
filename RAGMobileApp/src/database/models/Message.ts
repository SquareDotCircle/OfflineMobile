import {Model} from '@nozbe/watermelondb';
import {field, date, relation} from '@nozbe/watermelondb/decorators';
import {Associations} from '@nozbe/watermelondb/Model';
import ChatSession from './ChatSession';

export default class Message extends Model {
  static table = 'messages';
  static associations: Associations = {
    chat_sessions: {type: 'belongs_to', key: 'session_id'},
  };

  @field('session_id') sessionId!: string;
  @field('role') role!: string;
  @field('content') content!: string;
  @field('metadata') metadata!: string;
  @date('created_at') createdAt!: Date;

  @relation('chat_sessions', 'session_id') session!: ChatSession;
}

