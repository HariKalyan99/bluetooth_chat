import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ConnectionState, Device } from '../../types';

const initialState: ConnectionState = {
  isScanning: false,
  isConnected: false,
  connectedDevice: undefined,
  availableDevices: [],
  error: undefined,
};

const connectionSlice = createSlice({
  name: 'connection',
  initialState,
  reducers: {
    startScan: (state) => {
      state.isScanning = true;
      state.error = undefined;
    },
    stopScan: (state) => {
      state.isScanning = false;
    },
    deviceFound: (state, action: PayloadAction<Device>) => {
      const device = action.payload;
      const existingIndex = state.availableDevices.findIndex(d => d.id === device.id);
      
      if (existingIndex >= 0) {
        // Update existing device
        state.availableDevices[existingIndex] = {
          ...state.availableDevices[existingIndex],
          ...device,
          lastSeen: new Date().toISOString(),
        };
      } else {
        // Add new device
        state.availableDevices.push({
          ...device,
          lastSeen: new Date().toISOString(),
        });
      }
    },
    deviceConnected: (state, action: PayloadAction<Device>) => {
      state.isConnected = true;
      state.connectedDevice = action.payload;
      state.isScanning = false;
      state.error = undefined;
    },
    deviceDisconnected: (state) => {
      state.isConnected = false;
      state.connectedDevice = undefined;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.isScanning = false;
    },
    clearError: (state) => {
      state.error = undefined;
    },
    clearDevices: (state) => {
      state.availableDevices = [];
    },
    updateDeviceConnectionStatus: (state, action: PayloadAction<{ deviceId: string; isConnected: boolean }>) => {
      const { deviceId, isConnected } = action.payload;
      const device = state.availableDevices.find(d => d.id === deviceId);
      if (device) {
        device.isConnected = isConnected;
      }
    },
  },
});

export const {
  startScan,
  stopScan,
  deviceFound,
  deviceConnected,
  deviceDisconnected,
  setError,
  clearError,
  clearDevices,
  updateDeviceConnectionStatus,
} = connectionSlice.actions;

export default connectionSlice.reducer;
