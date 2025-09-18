import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ChatState, Message, MessageStatus } from '../../types';

const initialState: ChatState = {
  messages: [],
  currentChatId: undefined,
  isTyping: false,
  unreadCount: 0,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    messageReceived: (state, action: PayloadAction<Message>) => {
      const message = action.payload;
      state.messages.push(message);
      
      // Update unread count if message is not from current chat
      if (state.currentChatId !== message.senderId) {
        state.unreadCount += 1;
      }
    },
    messageSent: (state, action: PayloadAction<Message>) => {
      state.messages.push(action.payload);
    },
    updateMessageStatus: (state, action: PayloadAction<{ messageId: string; status: MessageStatus }>) => {
      const { messageId, status } = action.payload;
      const message = state.messages.find(m => m.id === messageId);
      if (message) {
        message.status = status;
      }
    },
    setCurrentChat: (state, action: PayloadAction<string>) => {
      state.currentChatId = action.payload;
      state.unreadCount = 0; // Reset unread count when switching to a chat
    },
    clearMessages: (state) => {
      state.messages = [];
      state.unreadCount = 0;
    },
    setTyping: (state, action: PayloadAction<boolean>) => {
      state.isTyping = action.payload;
    },
    markMessagesAsRead: (state, action: PayloadAction<string>) => {
      const chatId = action.payload;
      // Reset unread count for the specific chat
      if (state.currentChatId === chatId) {
        state.unreadCount = 0;
      }
    },
    addSystemMessage: (state, action: PayloadAction<{ content: string; chatId?: string }>) => {
      const { content, chatId } = action.payload;
      const systemMessage: Message = {
        id: `system_${Date.now()}`,
        content,
        senderId: 'system',
        receiverId: chatId || 'all',
        timestamp: new Date().toISOString(),
        status: MessageStatus.DELIVERED,
        messageType: 'system' as any,
      };
      state.messages.push(systemMessage);
    },
  },
});

export const {
  messageReceived,
  messageSent,
  updateMessageStatus,
  setCurrentChat,
  clearMessages,
  setTyping,
  markMessagesAsRead,
  addSystemMessage,
} = chatSlice.actions;

export default chatSlice.reducer;
