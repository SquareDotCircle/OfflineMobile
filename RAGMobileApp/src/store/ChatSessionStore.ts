import {makeAutoObservable, runInAction} from 'mobx';
import {Q} from '@nozbe/watermelondb';
import {database} from '../database';
import {ChatSession, Message} from '../database/models';
import {ChatMessage, User} from '../types';
import {generateId} from '../utils';

/**
 * Chat Session Store
 * 
 * Manages chat sessions and messages using WatermelonDB
 */

class ChatSessionStore {
  activeSessionId: string | null = null;
  sessions: any[] = []; // WatermelonDB query results

  constructor() {
    makeAutoObservable(this);
    this.loadSessions();
  }

  /**
   * Load all sessions from database
   */
  async loadSessions(): Promise<void> {
    try {
      const sessionsCollection = database.get<ChatSession>('chat_sessions');
      const allSessions = await sessionsCollection
        .query()
        .fetch();
      
      runInAction(() => {
        this.sessions = allSessions;
      });
    } catch (error) {
      console.error('Error loading sessions:', error);
    }
  }

  /**
   * Get active session
   */
  get activeSession(): any | null {
    if (!this.activeSessionId) return null;
    return this.sessions.find(s => s.id === this.activeSessionId) || null;
  }

  /**
   * Create a new chat session
   */
  async createSession(title: string = 'New Chat', ragEnabled: boolean = true): Promise<string> {
    try {
      const newSession = await database.write(async () => {
        const sessionsCollection = database.get<ChatSession>('chat_sessions');
        return await sessionsCollection.create(session => {
          session.title = title;
          session.ragEnabled = ragEnabled;
        });
      });

      await this.loadSessions();
      
      runInAction(() => {
        this.activeSessionId = newSession.id;
      });

      return newSession.id;
    } catch (error) {
      console.error('Error creating session:', error);
      throw error;
    }
  }

  /**
   * Set active session
   */
  setActiveSession(sessionId: string): void {
    runInAction(() => {
      this.activeSessionId = sessionId;
    });
  }

  /**
   * Delete a session
   */
  async deleteSession(sessionId: string): Promise<void> {
    try {
      await database.write(async () => {
        const session = await database.get<ChatSession>('chat_sessions').find(sessionId);
        
        // Delete all messages in the session
        const messages = await session.messages.fetch();
        await Promise.all(messages.map(msg => msg.markAsDeleted()));
        
        // Delete the session
        await session.markAsDeleted();
      });

      await this.loadSessions();

      if (this.activeSessionId === sessionId) {
        runInAction(() => {
          this.activeSessionId = null;
        });
      }
    } catch (error) {
      console.error('Error deleting session:', error);
      throw error;
    }
  }

  /**
   * Update session title
   */
  async updateSessionTitle(sessionId: string, title: string): Promise<void> {
    try {
      await database.write(async () => {
        const session = await database.get<ChatSession>('chat_sessions').find(sessionId);
        await session.update(s => {
          s.title = title;
        });
      });

      await this.loadSessions();
    } catch (error) {
      console.error('Error updating session title:', error);
      throw error;
    }
  }

  /**
   * Add a message to the active session
   */
  async addMessage(
    sessionId: string,
    role: 'user' | 'assistant' | 'system',
    content: string,
    metadata?: any,
  ): Promise<string> {
    try {
      const newMessage = await database.write(async () => {
        const messagesCollection = database.get<Message>('messages');
        return await messagesCollection.create(message => {
          message.sessionId = sessionId;
          message.role = role;
          message.content = content;
          message.metadata = JSON.stringify(metadata || {});
        });
      });

      // Update session's updatedAt
      await database.write(async () => {
        const session = await database.get<ChatSession>('chat_sessions').find(sessionId);
        await session.update(() => {
          // This will update the updatedAt timestamp automatically
        });
      });

      return newMessage.id;
    } catch (error) {
      console.error('Error adding message:', error);
      throw error;
    }
  }

  /**
   * Update message content (for streaming)
   */
  async updateMessage(messageId: string, content: string): Promise<void> {
    try {
      await database.write(async () => {
        const message = await database.get<Message>('messages').find(messageId);
        await message.update(m => {
          m.content = content;
        });
      });
    } catch (error) {
      console.error('Error updating message:', error);
      throw error;
    }
  }

  /**
   * Update message metadata (for completion stats)
   */
  async updateMessageMetadata(messageId: string, metadata: any): Promise<void> {
    try {
      await database.write(async () => {
        const message = await database.get<Message>('messages').find(messageId);
        await message.update(m => {
          m.metadata = JSON.stringify(metadata);
        });
      });
    } catch (error) {
      console.error('Error updating message metadata:', error);
      throw error;
    }
  }

  /**
   * Get messages for a session
   */
  async getMessages(sessionId: string): Promise<ChatMessage[]> {
    try {
      const messagesCollection = database.get<Message>('messages');
      const messages = await messagesCollection
        .query(Q.where('session_id', sessionId))
        .fetch();

      return messages.map(msg => ({
        id: msg.id,
        role: msg.role as 'user' | 'assistant' | 'system',
        content: msg.content,
        createdAt: msg.createdAt.getTime(),
        metadata: msg.metadata ? JSON.parse(msg.metadata) : undefined,
      }));
    } catch (error) {
      console.error('Error getting messages:', error);
      return [];
    }
  }

  /**
   * Clear all sessions (for testing/reset)
   */
  async clearAllSessions(): Promise<void> {
    try {
      await database.write(async () => {
        const sessions = await database.get<ChatSession>('chat_sessions').query().fetch();
        const messages = await database.get<Message>('messages').query().fetch();
        
        await Promise.all([
          ...messages.map(msg => msg.markAsDeleted()),
          ...sessions.map(session => session.markAsDeleted()),
        ]);
      });

      await this.loadSessions();
      
      runInAction(() => {
        this.activeSessionId = null;
      });
    } catch (error) {
      console.error('Error clearing sessions:', error);
      throw error;
    }
  }
}

export const chatSessionStore = new ChatSessionStore();

