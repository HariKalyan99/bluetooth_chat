import React, { useEffect } from 'react';
import { Provider } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'react-native';
import { Provider as PaperProvider } from 'react-native-paper';
import Toast from 'react-native-toast-message';

import { store } from './store';
import { useAppDispatch, useAppSelector } from './store/hooks';
import { initialize } from './store/slices/appSlice';
import { getTheme, getStatusBarStyle } from './utils/theme';
import DiscoveryScreen from './screens/DiscoveryScreen';
import ChatScreen from './screens/ChatScreen';
import bluetoothService from './services/bluetooth';
import dtnService from './services/dtn';
import meshService from './services/mesh';

const Stack = createStackNavigator();

const AppContent: React.FC = () => {
  const dispatch = useAppDispatch();
  const { theme, isInitialized } = useAppSelector(state => state.app);
  const { isConnected } = useAppSelector(state => state.connection);
  
  const currentTheme = getTheme(theme === 'dark');

  useEffect(() => {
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
