import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { MeshState, Device } from '../../types';

const initialState: MeshState = {
  relayNodes: [],
  messageRelays: {},
  isRelaying: false,
};

const meshSlice = createSlice({
  name: 'mesh',
  initialState,
  reducers: {
    addRelayNode: (state, action: PayloadAction<Device>) => {
      const device = action.payload;
      const existingNode = state.relayNodes.find(n => n.id === device.id);
      if (!existingNode) {
        state.relayNodes.push({
          ...device,
          lastSeen: new Date().toISOString(),
        });
      } else {
        // Update existing node
        const index = state.relayNodes.findIndex(n => n.id === device.id);
        state.relayNodes[index] = {
          ...state.relayNodes[index],
          ...device,
          lastSeen: new Date().toISOString(),
        };
      }
    },
    removeRelayNode: (state, action: PayloadAction<string>) => {
      const deviceId = action.payload;
      state.relayNodes = state.relayNodes.filter(n => n.id !== deviceId);
    },
    startRelaying: (state) => {
      state.isRelaying = true;
    },
    stopRelaying: (state) => {
      state.isRelaying = false;
    },
    messageRelayed: (state, action: PayloadAction<{ messageId: string; relayPath: string[] }>) => {
      const { messageId, relayPath } = action.payload;
      state.messageRelays[messageId] = relayPath;
    },
    clearRelayHistory: (state) => {
      state.messageRelays = {};
    },
    updateRelayNodeStatus: (state, action: PayloadAction<{ deviceId: string; isConnected: boolean }>) => {
      const { deviceId, isConnected } = action.payload;
      const node = state.relayNodes.find(n => n.id === deviceId);
      if (node) {
        node.isConnected = isConnected;
      }
    },
    clearRelayNodes: (state) => {
      state.relayNodes = [];
    },
  },
});

export const {
  addRelayNode,
  removeRelayNode,
  startRelaying,
  stopRelaying,
  messageRelayed,
  clearRelayHistory,
  updateRelayNodeStatus,
  clearRelayNodes,
} = meshSlice.actions;

export default meshSlice.reducer;
