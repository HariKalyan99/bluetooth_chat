// Core types for the Bluetooth Chat App

export interface Device {
  id: string;
  name: string;
  rssi?: number;
  isConnectable?: boolean;
  localName?: string;
  serviceUUIDs?: string[];
  txPowerLevel?: number;
  manufacturerData?: string;
  serviceData?: { [key: string]: string };
  isConnected?: boolean;
  lastSeen?: string;
}

export interface Message {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  timestamp: string;
  status: MessageStatus;
  isRelay?: boolean;
  relayPath?: string[];
  ttl?: number;
  messageType: MessageType;
}

export enum MessageStatus {
  SENDING = 'sending',
  SENT = 'sent',
  DELIVERED = 'delivered',
  FAILED = 'failed',
  RELAYED = 'relayed'
}

export enum MessageType {
  TEXT = 'text',
  SYSTEM = 'system',
  RELAY = 'relay'
}

export interface ConnectionState {
  isScanning: boolean;
  isConnected: boolean;
  connectedDevice?: Device;
  availableDevices: Device[];
  error?: string;
}

export interface ChatState {
  messages: Message[];
  currentChatId?: string;
  isTyping: boolean;
  unreadCount: number;
}

export interface DTNState {
  messageQueue: Message[];
  offlineMessages: Message[];
  isProcessingQueue: boolean;
}

export interface MeshState {
  relayNodes: Device[];
  messageRelays: { [messageId: string]: string[] };
  isRelaying: boolean;
}

export interface AppState {
  connection: ConnectionState;
  chat: ChatState;
  dtn: DTNState;
  mesh: MeshState;
  theme: 'light' | 'dark';
  isInitialized: boolean;
}

export interface BluetoothServiceConfig {
  serviceUUID: string;
  characteristicUUID: string;
  scanDuration: number;
  connectionTimeout: number;
}

export interface RelayMessage {
  originalMessage: Message;
  relayPath: string[];
  ttl: number;
  timestamp: string;
}

// Action types
export type ConnectionAction = 
  | { type: 'CONNECTION_START_SCAN' }
  | { type: 'CONNECTION_STOP_SCAN' }
  | { type: 'CONNECTION_DEVICE_FOUND'; payload: Device }
  | { type: 'CONNECTION_DEVICE_CONNECTED'; payload: Device }
  | { type: 'CONNECTION_DEVICE_DISCONNECTED' }
  | { type: 'CONNECTION_ERROR'; payload: string }
  | { type: 'CONNECTION_CLEAR_ERROR' };

export type ChatAction =
  | { type: 'CHAT_MESSAGE_RECEIVED'; payload: Message }
  | { type: 'CHAT_MESSAGE_SENT'; payload: Message }
  | { type: 'CHAT_MESSAGE_STATUS_UPDATE'; payload: { messageId: string; status: MessageStatus } }
  | { type: 'CHAT_SET_CURRENT_CHAT'; payload: string }
  | { type: 'CHAT_CLEAR_MESSAGES' }
  | { type: 'CHAT_SET_TYPING'; payload: boolean };

export type DTNAction =
  | { type: 'DTN_QUEUE_MESSAGE'; payload: Message }
  | { type: 'DTN_PROCESS_QUEUE' }
  | { type: 'DTN_QUEUE_PROCESSED' }
  | { type: 'DTN_OFFLINE_MESSAGE_ADDED'; payload: Message }
  | { type: 'DTN_OFFLINE_MESSAGE_DELIVERED'; payload: string };

export type MeshAction =
  | { type: 'MESH_ADD_RELAY_NODE'; payload: Device }
  | { type: 'MESH_REMOVE_RELAY_NODE'; payload: string }
  | { type: 'MESH_START_RELAYING' }
  | { type: 'MESH_STOP_RELAYING' }
  | { type: 'MESH_MESSAGE_RELAYED'; payload: { messageId: string; relayPath: string[] } };

export type AppAction = ConnectionAction | ChatAction | DTNAction | MeshAction | { type: 'APP_TOGGLE_THEME' } | { type: 'APP_INITIALIZE' };
