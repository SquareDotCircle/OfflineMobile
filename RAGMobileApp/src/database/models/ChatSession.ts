import {Model} from '@nozbe/watermelondb';
import {field, date, children} from '@nozbe/watermelondb/decorators';
import {Associations} from '@nozbe/watermelondb/Model';

export default class ChatSession extends Model {
  static table = 'chat_sessions';
  static associations: Associations = {
    messages: {type: 'has_many', foreignKey: 'session_id'},
  };

  @field('title') title!: string;
  @field('rag_enabled') ragEnabled!: boolean;
  @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;

  @children('messages') messages: any;
}

