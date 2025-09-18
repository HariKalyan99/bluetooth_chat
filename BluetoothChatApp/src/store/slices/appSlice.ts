import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AppState {
  theme: 'light' | 'dark';
  isInitialized: boolean;
  isBackgroundMode: boolean;
  lastActiveTime: string | null;
}

const initialState: AppState = {
  theme: 'light',
  isInitialized: false,
  isBackgroundMode: false,
  lastActiveTime: null,
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    toggleTheme: (state) => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
    },
    setTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
      state.theme = action.payload;
    },
    initialize: (state) => {
      state.isInitialized = true;
      state.lastActiveTime = new Date().toISOString();
    },
    setBackgroundMode: (state, action: PayloadAction<boolean>) => {
      state.isBackgroundMode = action.payload;
      if (!action.payload) {
        state.lastActiveTime = new Date().toISOString();
      }
    },
    updateLastActiveTime: (state) => {
      state.lastActiveTime = new Date().toISOString();
    },
  },
});

export const {
  toggleTheme,
  setTheme,
  initialize,
  setBackgroundMode,
  updateLastActiveTime,
} = appSlice.actions;

export default appSlice.reducer;
