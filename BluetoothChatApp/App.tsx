/**
 * Bluetooth Chat App
 * A React Native app for peer-to-peer Bluetooth chat with DTN and mesh capabilities
 *
 * @format
 */

import React from 'react';
import { Provider } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'react-native';
import { Provider as PaperProvider } from 'react-native-paper';
import Toast from 'react-native-toast-message';

import { store } from './src/store';
import { useAppDispatch, useAppSelector } from './src/store/hooks';
import { initialize } from './src/store/slices/appSlice';
import { getTheme, getStatusBarStyle } from './src/utils/theme';
import DiscoveryScreen from './src/screens/DiscoveryScreen';
import ChatScreen from './src/screens/ChatScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import bluetoothService from './src/services/bluetooth';
import dtnService from './src/services/dtn';
import meshService from './src/services/mesh';

const Stack = createStackNavigator();

const AppContent: React.FC = () => {
  const dispatch = useAppDispatch();
  const { theme, isInitialized } = useAppSelector((state: any) => state.app);
  const { isConnected } = useAppSelector((state: any) => state.connection);
  
  const currentTheme = getTheme(theme === 'dark');

  React.useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize services
      await Promise.all([
        bluetoothService.initialize(),
        dtnService.initialize(),
        meshService.initialize(),
      ]);

      // Initialize app state
      dispatch(initialize());
    } catch (error) {
      console.error('App initialization error:', error);
    }
  };

  if (!isInitialized) {
    return null; // Or a loading screen
  }

  return (
    <PaperProvider theme={currentTheme}>
      <NavigationContainer>
        <StatusBar
          barStyle={getStatusBarStyle(theme === 'dark')}
          backgroundColor={currentTheme.colors.background}
        />
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            cardStyle: { backgroundColor: currentTheme.colors.background },
          }}
        >
          <Stack.Screen name="Discovery" component={DiscoveryScreen} />
          <Stack.Screen name="Chat" component={ChatScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
      <Toast />
    </PaperProvider>
  );
};

const App: React.FC = () => {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
};

export default App;
