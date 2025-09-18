import { configureStore } from '@reduxjs/toolkit';
import connectionSlice from './slices/connectionSlice';
import chatSlice from './slices/chatSlice';
import dtnSlice from './slices/dtnSlice';
import meshSlice from './slices/meshSlice';
import appSlice from './slices/appSlice';

export const store = configureStore({
  reducer: {
    connection: connectionSlice,
    chat: chatSlice,
    dtn: dtnSlice,
    mesh: meshSlice,
    app: appSlice,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST'],
        ignoredPaths: [
          '_persist',
          'connection.availableDevices.lastSeen',
          'mesh.relayNodes.lastSeen',
        ],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
