import AsyncStorage from '@react-native-async-storage/async-storage';
import SQLite from 'react-native-sqlite-storage';
import { Message, MessageStatus, MessageType } from '../types';

// SQLite configuration
SQLite.DEBUG(true);
SQLite.enablePromise(true);

class DTNService {
  private db: any = null;
  private isProcessing = false;
  private processingInterval: any = null;
  private onMessageDelivered?: (messageId: string) => void;
  private onMessageFailed?: (messageId: string, error: string) => void;

  // Storage keys
  private readonly STORAGE_KEYS = {
    MESSAGE_QUEUE: 'dtn_message_queue',
    OFFLINE_MESSAGES: 'dtn_offline_messages',
    LAST_PROCESSED: 'dtn_last_processed',
  };

  // Database configuration
  private readonly DB_CONFIG = {
    name: 'BluetoothChatDTN.db',
    location: 'default',
  };

  async initialize(): Promise<boolean> {
    try {
      // Initialize SQLite database
      this.db = await SQLite.openDatabase(this.DB_CONFIG);
      
      // Create tables
      await this.createTables();
      
      // Start processing queue
      this.startQueueProcessing();
      
      return true;
    } catch (error) {
      console.error('DTN initialization error:', error);
      return false;
    }
  }

  private async createTables(): Promise<void> {
    if (!this.db) return;

    const createMessagesTable = `
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        sender_id TEXT NOT NULL,
        receiver_id TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        status TEXT NOT NULL,
        message_type TEXT NOT NULL,
        is_relay INTEGER DEFAULT 0,
        relay_path TEXT,
        ttl INTEGER DEFAULT 10,
        created_at INTEGER DEFAULT (strftime('%s', 'now'))
      );
    `;

    const createMessageQueueTable = `
      CREATE TABLE IF NOT EXISTS message_queue (
        id TEXT PRIMARY KEY,
        message_id TEXT NOT NULL,
        retry_count INTEGER DEFAULT 0,
        max_retries INTEGER DEFAULT 3,
        next_retry INTEGER NOT NULL,
        created_at INTEGER DEFAULT (strftime('%s', 'now')),
        FOREIGN KEY (message_id) REFERENCES messages (id)
      );
    `;

    const createOfflineMessagesTable = `
      CREATE TABLE IF NOT EXISTS offline_messages (
        id TEXT PRIMARY KEY,
        message_id TEXT NOT NULL,
        delivered_at INTEGER,
        created_at INTEGER DEFAULT (strftime('%s', 'now')),
        FOREIGN KEY (message_id) REFERENCES messages (id)
      );
    `;

    await this.db.executeSql(createMessagesTable);
    await this.db.executeSql(createMessageQueueTable);
    await this.db.executeSql(createOfflineMessagesTable);
  }

  async queueMessage(message: Message): Promise<boolean> {
    try {
      if (!this.db) return false;

      // Store message in database
      await this.storeMessage(message);

      // Add to queue
      const queueEntry = {
        id: `queue_${message.id}`,
        message_id: message.id,
        retry_count: 0,
        max_retries: 3,
        next_retry: Date.now() + 5000, // Retry in 5 seconds
      };

      await this.db.executeSql(
        'INSERT OR REPLACE INTO message_queue (id, message_id, retry_count, max_retries, next_retry) VALUES (?, ?, ?, ?, ?)',
        [queueEntry.id, queueEntry.message_id, queueEntry.retry_count, queueEntry.max_retries, queueEntry.next_retry]
      );

      // Also store in AsyncStorage for quick access
      await this.addToAsyncStorageQueue(message);

      return true;
    } catch (error) {
      console.error('Queue message error:', error);
      return false;
    }
  }

  private async storeMessage(message: Message): Promise<void> {
    if (!this.db) return;

    const relayPath = message.relayPath ? JSON.stringify(message.relayPath) : null;
    
    await this.db.executeSql(
      `INSERT OR REPLACE INTO messages 
       (id, content, sender_id, receiver_id, timestamp, status, message_type, is_relay, relay_path, ttl) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        message.id,
        message.content,
        message.senderId,
        message.receiverId,
        new Date(message.timestamp).getTime(),
        message.status,
        message.messageType,
        message.isRelay ? 1 : 0,
        relayPath,
        message.ttl || 10,
      ]
    );
  }

  private async addToAsyncStorageQueue(message: Message): Promise<void> {
    try {
      const existingQueue = await AsyncStorage.getItem(this.STORAGE_KEYS.MESSAGE_QUEUE);
      const queue = existingQueue ? JSON.parse(existingQueue) : [];
      
      // Check if message already exists in queue
      const exists = queue.some((m: Message) => m.id === message.id);
      if (!exists) {
        queue.push(message);
        await AsyncStorage.setItem(this.STORAGE_KEYS.MESSAGE_QUEUE, JSON.stringify(queue));
      }
    } catch (error) {
      console.error('Add to AsyncStorage queue error:', error);
    }
  }

  async getQueuedMessages(): Promise<Message[]> {
    try {
      const queueData = await AsyncStorage.getItem(this.STORAGE_KEYS.MESSAGE_QUEUE);
      return queueData ? JSON.parse(queueData) : [];
    } catch (error) {
      console.error('Get queued messages error:', error);
      return [];
    }
  }

  async getOfflineMessages(): Promise<Message[]> {
    try {
      const offlineData = await AsyncStorage.getItem(this.STORAGE_KEYS.OFFLINE_MESSAGES);
      return offlineData ? JSON.parse(offlineData) : [];
    } catch (error) {
      console.error('Get offline messages error:', error);
      return [];
    }
  }

  async markMessageAsDelivered(messageId: string): Promise<void> {
    try {
      if (!this.db) return;

      // Update message status
      await this.db.executeSql(
        'UPDATE messages SET status = ? WHERE id = ?',
        [MessageStatus.DELIVERED, messageId]
      );

      // Remove from queue
      await this.db.executeSql(
        'DELETE FROM message_queue WHERE message_id = ?',
        [messageId]
      );

      // Remove from AsyncStorage queue
      await this.removeFromAsyncStorageQueue(messageId);

      this.onMessageDelivered?.(messageId);
    } catch (error) {
      console.error('Mark message as delivered error:', error);
    }
  }

  async markMessageAsFailed(messageId: string, error: string): Promise<void> {
    try {
      if (!this.db) return;

      // Update retry count
      const [results] = await this.db.executeSql(
        'SELECT retry_count, max_retries FROM message_queue WHERE message_id = ?',
        [messageId]
      );

      if (results.rows.length > 0) {
        const retryCount = results.rows.item(0).retry_count;
        const maxRetries = results.rows.item(0).max_retries;

        if (retryCount < maxRetries) {
          // Increment retry count and schedule next retry
          const nextRetry = Date.now() + (5000 * Math.pow(2, retryCount)); // Exponential backoff
          await this.db.executeSql(
            'UPDATE message_queue SET retry_count = ?, next_retry = ? WHERE message_id = ?',
            [retryCount + 1, nextRetry, messageId]
          );
        } else {
          // Max retries reached, mark as failed
          await this.db.executeSql(
            'UPDATE messages SET status = ? WHERE id = ?',
            [MessageStatus.FAILED, messageId]
          );
          await this.db.executeSql(
            'DELETE FROM message_queue WHERE message_id = ?',
            [messageId]
          );
        }
      }

      this.onMessageFailed?.(messageId, error);
    } catch (error) {
      console.error('Mark message as failed error:', error);
    }
  }

  private async removeFromAsyncStorageQueue(messageId: string): Promise<void> {
    try {
      const existingQueue = await AsyncStorage.getItem(this.STORAGE_KEYS.MESSAGE_QUEUE);
      if (existingQueue) {
        const queue = JSON.parse(existingQueue);
        const filteredQueue = queue.filter((m: Message) => m.id !== messageId);
        await AsyncStorage.setItem(this.STORAGE_KEYS.MESSAGE_QUEUE, JSON.stringify(filteredQueue));
      }
    } catch (error) {
      console.error('Remove from AsyncStorage queue error:', error);
    }
  }

  async addOfflineMessage(message: Message): Promise<void> {
    try {
      if (!this.db) return;

      // Store in offline messages table
      await this.db.executeSql(
        'INSERT OR REPLACE INTO offline_messages (id, message_id) VALUES (?, ?)',
        [`offline_${message.id}`, message.id]
      );

      // Store in AsyncStorage
      const existingOffline = await AsyncStorage.getItem(this.STORAGE_KEYS.OFFLINE_MESSAGES);
      const offlineMessages = existingOffline ? JSON.parse(existingOffline) : [];
      
      const exists = offlineMessages.some((m: Message) => m.id === message.id);
      if (!exists) {
        offlineMessages.push(message);
        await AsyncStorage.setItem(this.STORAGE_KEYS.OFFLINE_MESSAGES, JSON.stringify(offlineMessages));
      }
    } catch (error) {
      console.error('Add offline message error:', error);
    }
  }

  async processOfflineMessages(): Promise<Message[]> {
    try {
      if (!this.db) return [];

      const [results] = await this.db.executeSql(
        'SELECT m.* FROM messages m INNER JOIN offline_messages om ON m.id = om.message_id WHERE om.delivered_at IS NULL'
      );

      const messages: Message[] = [];
      for (let i = 0; i < results.rows.length; i++) {
        const row = results.rows.item(i);
        const message: Message = {
          id: row.id,
          content: row.content,
          senderId: row.sender_id,
          receiverId: row.receiver_id,
          timestamp: new Date(row.timestamp).toISOString(),
          status: row.status as MessageStatus,
          messageType: row.message_type as MessageType,
          isRelay: row.is_relay === 1,
          relayPath: row.relay_path ? JSON.parse(row.relay_path) : undefined,
          ttl: row.ttl,
        };
        messages.push(message);
      }

      return messages;
    } catch (error) {
      console.error('Process offline messages error:', error);
      return [];
    }
  }

  private startQueueProcessing(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
    }

    this.processingInterval = setInterval(async () => {
      if (this.isProcessing) return;
      
      this.isProcessing = true;
      await this.processQueue();
      this.isProcessing = false;
    }, 5000); // Process every 5 seconds
  }

  private async processQueue(): Promise<void> {
    try {
      if (!this.db) return;

      const now = Date.now();
      const [results] = await this.db.executeSql(
        'SELECT mq.*, m.* FROM message_queue mq INNER JOIN messages m ON mq.message_id = m.id WHERE mq.next_retry <= ?',
        [now]
      );

      for (let i = 0; i < results.rows.length; i++) {
        const row = results.rows.item(i);
        const message: Message = {
          id: row.id,
          content: row.content,
          senderId: row.sender_id,
          receiverId: row.receiver_id,
          timestamp: new Date(row.timestamp).toISOString(),
          status: row.status as MessageStatus,
          messageType: row.message_type as MessageType,
          isRelay: row.is_relay === 1,
          relayPath: row.relay_path ? JSON.parse(row.relay_path) : undefined,
          ttl: row.ttl,
        };

        // Try to deliver message (this would be implemented with actual delivery logic)
        const delivered = await this.attemptDelivery(message);
        if (delivered) {
          await this.markMessageAsDelivered(message.id);
        } else {
          await this.markMessageAsFailed(message.id, 'Delivery failed');
        }
      }
    } catch (error) {
      console.error('Process queue error:', error);
    }
  }

  private async attemptDelivery(message: Message): Promise<boolean> {
    // This is a placeholder for actual message delivery logic
    // In a real implementation, this would try to send via Bluetooth, mesh, etc.
    console.log('Attempting to deliver message:', message.id);
    return false; // Placeholder - always fails for now
  }

  // Event handlers
  setOnMessageDelivered(callback: (messageId: string) => void): void {
    this.onMessageDelivered = callback;
  }

  setOnMessageFailed(callback: (messageId: string, error: string) => void): void {
    this.onMessageFailed = callback;
  }

  // Cleanup
  async destroy(): Promise<void> {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }

    if (this.db) {
      await this.db.close();
      this.db = null;
    }
  }
}

export default new DTNService();
