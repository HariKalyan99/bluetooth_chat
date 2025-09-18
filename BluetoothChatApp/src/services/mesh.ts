import { Device, Message, MessageType, MessageStatus } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import bluetoothService from './bluetooth';
import dtnService from './dtn';

interface RelayNode extends Device {
  isRelayActive: boolean;
  lastSeen: string;
  connectionStrength: number;
}

interface RelayMessage {
  originalMessage: Message;
  relayPath: string[];
  ttl: number;
  timestamp: string;
  hops: number;
}

class MeshService {
  private relayNodes: Map<string, RelayNode> = new Map();
  private messageRelays: Map<string, string[]> = new Map();
  private relayQueue: RelayMessage[] = [];
  private isRelaying = false;
  private relayInterval: any = null;
  private onMessageRelayed?: (messageId: string, relayPath: string[]) => void;
  private onRelayNodeAdded?: (node: RelayNode) => void;
  private onRelayNodeRemoved?: (nodeId: string) => void;

  // Configuration
  private readonly MAX_TTL = 10;
  private readonly MAX_HOPS = 5;
  private readonly RELAY_INTERVAL = 2000; // 2 seconds
  private readonly NODE_TIMEOUT = 30000; // 30 seconds

  // Storage keys
  private readonly STORAGE_KEYS = {
    RELAY_NODES: 'mesh_relay_nodes',
    MESSAGE_RELAYS: 'mesh_message_relays',
  };

  async initialize(): Promise<boolean> {
    try {
      console.log('Initializing mesh service...');
      // Load persisted data
      await this.loadPersistedData();
      console.log('Loaded persisted data, relay nodes count:', this.relayNodes.size);
      
      // Start relay processing
      this.startRelayProcessing();
      console.log('Started relay processing');
      
      // Start node cleanup
      this.startNodeCleanup();
      console.log('Started node cleanup');
      
      return true;
    } catch (error) {
      console.error('Mesh initialization error:', error);
      return false;
    }
  }

  private async loadPersistedData(): Promise<void> {
    try {
      // Load relay nodes
      const nodesData = await AsyncStorage.getItem(this.STORAGE_KEYS.RELAY_NODES);
      if (nodesData) {
        const nodes = JSON.parse(nodesData);
        nodes.forEach((node: RelayNode) => {
          this.relayNodes.set(node.id, {
            ...node,
            lastSeen: node.lastSeen,
          });
        });
      }

      // Load message relays
      const relaysData = await AsyncStorage.getItem(this.STORAGE_KEYS.MESSAGE_RELAYS);
      if (relaysData) {
        const relays = JSON.parse(relaysData);
        Object.entries(relays).forEach(([messageId, path]) => {
          this.messageRelays.set(messageId, path as string[]);
        });
      }
    } catch (error) {
      console.error('Load persisted data error:', error);
    }
  }

  private async savePersistedData(): Promise<void> {
    try {
      // Save relay nodes
      const nodesArray = Array.from(this.relayNodes.values());
      await AsyncStorage.setItem(
        this.STORAGE_KEYS.RELAY_NODES,
        JSON.stringify(nodesArray)
      );

      // Save message relays
      const relaysObject = Object.fromEntries(this.messageRelays);
      await AsyncStorage.setItem(
        this.STORAGE_KEYS.MESSAGE_RELAYS,
        JSON.stringify(relaysObject)
      );
    } catch (error) {
      console.error('Save persisted data error:', error);
    }
  }

  addRelayNode(device: Device): void {
    const relayNode: RelayNode = {
      ...device,
      isRelayActive: true,
      lastSeen: new Date().toISOString(),
      connectionStrength: device.rssi || -100,
    };

    this.relayNodes.set(device.id, relayNode);
    this.savePersistedData();
    this.onRelayNodeAdded?.(relayNode);
  }

  removeRelayNode(nodeId: string): void {
    if (this.relayNodes.has(nodeId)) {
      this.relayNodes.delete(nodeId);
      this.savePersistedData();
      this.onRelayNodeRemoved?.(nodeId);
    }
  }

  updateRelayNodeStatus(nodeId: string, isConnected: boolean): void {
    const node = this.relayNodes.get(nodeId);
    if (node) {
      node.isConnected = isConnected;
      node.lastSeen = new Date().toISOString();
      this.savePersistedData();
    }
  }

  async relayMessage(message: Message, targetDeviceId: string): Promise<boolean> {
    try {
      // Check if we can reach the target directly
      if (this.canReachDirectly(targetDeviceId)) {
        return await this.sendDirectMessage(message, targetDeviceId);
      }

      // Find the best relay path
      const relayPath = this.findBestRelayPath(targetDeviceId);
      if (relayPath.length === 0) {
        console.log('No relay path found for target:', targetDeviceId);
        return false;
      }

      // Create relay message
      const relayMessage: RelayMessage = {
        originalMessage: message,
        relayPath,
        ttl: this.MAX_TTL,
        timestamp: new Date().toISOString(),
        hops: 0,
      };

      // Add to relay queue
      this.relayQueue.push(relayMessage);
      this.messageRelays.set(message.id, relayPath);

      // Try to send to first hop
      const firstHop = relayPath[0];
      const success = await this.sendRelayMessage(relayMessage, firstHop);
      
      if (success) {
        this.onMessageRelayed?.(message.id, relayPath);
      }

      return success;
    } catch (error) {
      console.error('Relay message error:', error);
      return false;
    }
  }

  private canReachDirectly(targetDeviceId: string): boolean {
    // Check if target is in our connected devices or nearby devices
    return bluetoothService.isConnected && bluetoothService.connectedDeviceId === targetDeviceId;
  }

  private findBestRelayPath(targetDeviceId: string): string[] {
    // Simple pathfinding algorithm - in a real implementation, this would be more sophisticated
    const availableNodes = Array.from(this.relayNodes.values())
      .filter(node => node.isRelayActive && node.isConnected)
      .sort((a, b) => b.connectionStrength - a.connectionStrength);

    if (availableNodes.length === 0) {
      return [];
    }

    // For now, just return the first available node
    // In a real implementation, this would use proper routing algorithms
    return [availableNodes[0].id];
  }

  private async sendDirectMessage(message: Message, targetDeviceId: string): Promise<boolean> {
    try {
      // Convert message to string and send via Bluetooth
      const messageString = JSON.stringify({
        type: 'direct',
        message: message,
      });

      return await bluetoothService.sendMessage(messageString);
    } catch (error) {
      console.error('Send direct message error:', error);
      return false;
    }
  }

  private async sendRelayMessage(relayMessage: RelayMessage, targetNodeId: string): Promise<boolean> {
    try {
      const node = this.relayNodes.get(targetNodeId);
      if (!node || !node.isConnected) {
        return false;
      }

      // Create relay message payload
      const relayPayload = {
        type: 'relay',
        originalMessage: relayMessage.originalMessage,
        relayPath: relayMessage.relayPath,
        ttl: relayMessage.ttl - 1,
        hops: relayMessage.hops + 1,
        timestamp: relayMessage.timestamp,
      };

      const messageString = JSON.stringify(relayPayload);
      return await bluetoothService.sendMessage(messageString);
    } catch (error) {
      console.error('Send relay message error:', error);
      return false;
    }
  }

  async handleIncomingRelayMessage(relayData: any): Promise<boolean> {
    try {
      const { type, originalMessage, relayPath, ttl, hops, timestamp } = relayData;

      if (type !== 'relay') {
        return false;
      }

      // Check if TTL has expired
      if (ttl <= 0) {
        console.log('Relay message TTL expired');
        return false;
      }

      // Check if we've already processed this message
      if (this.messageRelays.has(originalMessage.id)) {
        console.log('Message already processed:', originalMessage.id);
        return false;
      }

      // Check if this message is for us
      if (originalMessage.receiverId === 'all' || originalMessage.receiverId === bluetoothService.connectedDeviceId) {
        // Message is for us, process it
        await this.processReceivedMessage(originalMessage);
        return true;
      }

      // Message is not for us, continue relaying
      const currentHop = hops + 1;
      if (currentHop >= this.MAX_HOPS) {
        console.log('Max hops reached for relay message');
        return false;
      }

      // Find next hop in the relay path
      const nextHopIndex = currentHop;
      if (nextHopIndex >= relayPath.length) {
        console.log('No more hops in relay path');
        return false;
      }

      const nextHop = relayPath[nextHopIndex];
      const updatedRelayMessage: RelayMessage = {
        originalMessage,
        relayPath,
        ttl: ttl - 1,
        timestamp: timestamp,
        hops: currentHop,
      };

      // Continue relaying
      return await this.sendRelayMessage(updatedRelayMessage, nextHop);
    } catch (error) {
      console.error('Handle incoming relay message error:', error);
      return false;
    }
  }

  private async processReceivedMessage(message: Message): Promise<void> {
    try {
      // Update message status
      message.status = MessageStatus.DELIVERED;
      message.timestamp = new Date().toISOString();

      // Store in DTN for persistence
      await dtnService.addOfflineMessage(message);

      // Notify about received message
      console.log('Message received via mesh:', message.content);
    } catch (error) {
      console.error('Process received message error:', error);
    }
  }

  private startRelayProcessing(): void {
    if (this.relayInterval) {
      clearInterval(this.relayInterval);
    }

    this.relayInterval = setInterval(() => {
      this.processRelayQueue();
    }, this.RELAY_INTERVAL);
  }

  private async processRelayQueue(): Promise<void> {
    if (this.relayQueue.length === 0) {
      return;
    }

    const currentTime = Date.now();
    const expiredMessages = this.relayQueue.filter(relay => {
      if (!relay || !relay.timestamp) {
        return true; // Remove messages with invalid timestamps
      }
      try {
        const messageTime = new Date(relay.timestamp).getTime();
        return currentTime - messageTime > this.NODE_TIMEOUT;
      } catch (error) {
        console.error('Invalid timestamp in relay message:', relay.timestamp, error);
        return true; // Remove messages with invalid timestamps
      }
    });

    // Remove expired messages
    expiredMessages.forEach(relay => {
      const index = this.relayQueue.indexOf(relay);
      if (index > -1) {
        this.relayQueue.splice(index, 1);
      }
    });

    // Process remaining messages
    for (const relay of this.relayQueue) {
      if (relay.ttl <= 0) {
        const index = this.relayQueue.indexOf(relay);
        if (index > -1) {
          this.relayQueue.splice(index, 1);
        }
        continue;
      }

      // Try to continue relaying
      const nextHop = relay.relayPath[relay.hops];
      if (nextHop) {
        const success = await this.sendRelayMessage(relay, nextHop);
        if (success) {
          const index = this.relayQueue.indexOf(relay);
          if (index > -1) {
            this.relayQueue.splice(index, 1);
          }
        }
      }
    }
  }

  private startNodeCleanup(): void {
    console.log('Starting node cleanup interval...');
    setInterval(() => {
      try {
        const now = Date.now();
        console.log('Node cleanup running, now:', now, 'type:', typeof now);
        const timeoutThreshold = now - this.NODE_TIMEOUT;

        for (const [nodeId, node] of this.relayNodes) {
          if (node && node.lastSeen) {
            try {
              console.log('Processing node:', nodeId, 'lastSeen:', node.lastSeen, 'type:', typeof node.lastSeen);
              const lastSeenTime = new Date(node.lastSeen).getTime();
              if (isNaN(lastSeenTime) || lastSeenTime < timeoutThreshold) {
                console.log('Removing expired node:', nodeId);
                this.removeRelayNode(nodeId);
              }
            } catch (error) {
              console.error('Invalid lastSeen timestamp for node:', nodeId, node.lastSeen, error);
              this.removeRelayNode(nodeId);
            }
          }
        }
      } catch (error) {
        console.error('Error in node cleanup:', error);
      }
    }, 10000); // Cleanup every 10 seconds
  }

  // Getters
  getRelayNodes(): RelayNode[] {
    return Array.from(this.relayNodes.values());
  }

  getActiveRelayNodes(): RelayNode[] {
    return Array.from(this.relayNodes.values()).filter(node => 
      node.isRelayActive && node.isConnected
    );
  }

  getRelayPath(messageId: string): string[] {
    return this.messageRelays.get(messageId) || [];
  }

  isRelayActive(): boolean {
    return this.isRelaying;
  }

  // Event handlers
  setOnMessageRelayed(callback: (messageId: string, relayPath: string[]) => void): void {
    this.onMessageRelayed = callback;
  }

  setOnRelayNodeAdded(callback: (node: RelayNode) => void): void {
    this.onRelayNodeAdded = callback;
  }

  setOnRelayNodeRemoved(callback: (nodeId: string) => void): void {
    this.onRelayNodeRemoved = callback;
  }

  // Cleanup
  destroy(): void {
    if (this.relayInterval) {
      clearInterval(this.relayInterval);
      this.relayInterval = null;
    }

    this.relayQueue = [];
    this.relayNodes.clear();
    this.messageRelays.clear();
  }
}

export default new MeshService();
