import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { DTNState, Message } from '../../types';

const initialState: DTNState = {
  messageQueue: [],
  offlineMessages: [],
  isProcessingQueue: false,
};

const dtnSlice = createSlice({
  name: 'dtn',
  initialState,
  reducers: {
    queueMessage: (state, action: PayloadAction<Message>) => {
      const message = action.payload;
      // Check if message is already in queue to avoid duplicates
      const existingMessage = state.messageQueue.find(m => m.id === message.id);
      if (!existingMessage) {
        state.messageQueue.push({
          ...message,
          status: 'sending' as any,
        });
      }
    },
    startProcessingQueue: (state) => {
      state.isProcessingQueue = true;
    },
    stopProcessingQueue: (state) => {
      state.isProcessingQueue = false;
    },
    messageDelivered: (state, action: PayloadAction<string>) => {
      const messageId = action.payload;
      // Remove from queue
      state.messageQueue = state.messageQueue.filter(m => m.id !== messageId);
      // Remove from offline messages
      state.offlineMessages = state.offlineMessages.filter(m => m.id !== messageId);
    },
    addOfflineMessage: (state, action: PayloadAction<Message>) => {
      const message = action.payload;
      // Check if message is already in offline messages
      const existingMessage = state.offlineMessages.find(m => m.id === message.id);
      if (!existingMessage) {
        state.offlineMessages.push(message);
      }
    },
    removeOfflineMessage: (state, action: PayloadAction<string>) => {
      const messageId = action.payload;
      state.offlineMessages = state.offlineMessages.filter(m => m.id !== messageId);
    },
    clearQueue: (state) => {
      state.messageQueue = [];
    },
    clearOfflineMessages: (state) => {
      state.offlineMessages = [];
    },
    updateQueueMessageStatus: (state, action: PayloadAction<{ messageId: string; status: any }>) => {
      const { messageId, status } = action.payload;
      const message = state.messageQueue.find(m => m.id === messageId);
      if (message) {
        message.status = status;
      }
    },
  },
});

export const {
  queueMessage,
  startProcessingQueue,
  stopProcessingQueue,
  messageDelivered,
  addOfflineMessage,
  removeOfflineMessage,
  clearQueue,
  clearOfflineMessages,
  updateQueueMessageStatus,
} = dtnSlice.actions;

export default dtnSlice.reducer;
