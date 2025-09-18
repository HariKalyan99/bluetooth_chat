import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  startScan,
  stopScan,
  deviceFound,
  deviceConnected,
  deviceDisconnected,
  setError,
  clearError,
} from '../store/slices/connectionSlice';
import { setCurrentChat } from '../store/slices/chatSlice';
import { getTheme } from '../utils/theme';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import bluetoothService from '../services/bluetooth';
import { Device } from '../types';

const DiscoveryScreen: React.FC = () => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const { isScanning, isConnected, connectedDevice, availableDevices, error } = useAppSelector(
    state => state.connection
  );
  const { theme } = useAppSelector((state: any) => state.app);
  
  const [refreshing, setRefreshing] = useState(false);
  const currentTheme = getTheme(theme === 'dark');

  useEffect(() => {
    initializeBluetooth();
    setupBluetoothCallbacks();

    return () => {
      bluetoothService.destroy();
    };
  }, []);

  const initializeBluetooth = async () => {
    const success = await bluetoothService.initialize();
    if (!success) {
      dispatch(setError('Failed to initialize Bluetooth'));
    }
  };

  const setupBluetoothCallbacks = () => {
    bluetoothService.setOnDeviceFound((device: Device) => {
      dispatch(deviceFound(device));
    });

    bluetoothService.setOnDeviceConnected((device: Device) => {
      dispatch(deviceConnected(device));
      dispatch(setCurrentChat(device.id));
      navigation.navigate('Chat' as never);
    });

    bluetoothService.setOnDeviceDisconnected(() => {
      dispatch(deviceDisconnected());
    });

    bluetoothService.setOnError((error: string) => {
      dispatch(setError(error));
    });
  };

  const handleStartScan = async () => {
    dispatch(clearError());
    dispatch(startScan());
    await bluetoothService.startScanning();
  };

  const handleStopScan = async () => {
    dispatch(stopScan());
    await bluetoothService.stopScanning();
  };

  const handleConnect = async (device: Device) => {
    try {
      const success = await bluetoothService.connectToDevice(device.id);
      if (!success) {
        Alert.alert('Connection Failed', 'Could not connect to the selected device');
      }
    } catch (error) {
      Alert.alert('Connection Error', 'An error occurred while connecting');
    }
  };

  const handleDisconnect = async () => {
    await bluetoothService.disconnect();
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    dispatch(clearError());
    
    if (isScanning) {
      await bluetoothService.stopScanning();
    }
    
    await bluetoothService.startScanning();
    setRefreshing(false);
  };

  const renderDeviceItem = ({ item }: { item: Device }) => (
    <Card
      theme={currentTheme}
      style={styles.deviceCard}
      onPress={() => !isConnected && handleConnect(item)}
    >
      <View style={styles.deviceInfo}>
        <View style={styles.deviceHeader}>
          <Text style={[styles.deviceName, { color: currentTheme.colors.text }]}>
            {item.name}
          </Text>
          {item.isConnected && (
            <View style={[styles.connectedBadge, { backgroundColor: currentTheme.colors.success }]}>
              <Text style={styles.connectedText}>Connected</Text>
            </View>
          )}
        </View>
        
        <Text style={[styles.deviceId, { color: currentTheme.colors.textSecondary }]}>
          {item.id}
        </Text>
        
        {item.rssi && (
          <Text style={[styles.deviceRssi, { color: currentTheme.colors.textSecondary }]}>
            Signal: {item.rssi} dBm
          </Text>
        )}
        
        {item.lastSeen && (
          <Text style={[styles.deviceLastSeen, { color: currentTheme.colors.textSecondary }]}>
            Last seen: {new Date(item.lastSeen).toLocaleTimeString()}
          </Text>
        )}
      </View>
      
      {!item.isConnected && (
        <Button
          title="Connect"
          onPress={() => handleConnect(item)}
          variant="primary"
          size="small"
          theme={currentTheme}
          style={styles.connectButton}
        />
      )}
    </Card>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={[styles.emptyTitle, { color: currentTheme.colors.text }]}>
        No Devices Found
      </Text>
      <Text style={[styles.emptySubtitle, { color: currentTheme.colors.textSecondary }]}>
        {isScanning 
          ? 'Scanning for nearby devices...' 
          : 'Start scanning to discover nearby Bluetooth devices'
        }
      </Text>
    </View>
  );

  const renderError = () => (
    <View style={styles.errorContainer}>
      <Text style={[styles.errorText, { color: currentTheme.colors.error }]}>
        {error}
      </Text>
      <Button
        title="Try Again"
        onPress={handleStartScan}
        variant="outline"
        theme={currentTheme}
        style={styles.retryButton}
      />
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
      <StatusBar
        barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={currentTheme.colors.background}
      />
      
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={[styles.title, { color: currentTheme.colors.text }]}>
            Bluetooth Chat
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Settings' as never)}
            style={styles.settingsButton}
          >
            <Text style={[styles.settingsButtonText, { color: currentTheme.colors.primary }]}>
              ⚙️
            </Text>
          </TouchableOpacity>
        </View>
        
        {isConnected && connectedDevice && (
          <View style={styles.connectionInfo}>
            <Text style={[styles.connectedTo, { color: currentTheme.colors.textSecondary }]}>
              Connected to: {connectedDevice.name}
            </Text>
            <Button
              title="Disconnect"
              onPress={handleDisconnect}
              variant="outline"
              size="small"
              theme={currentTheme}
            />
          </View>
        )}
      </View>

      <View style={styles.controls}>
        {!isScanning ? (
          <Button
            title="Start Scanning"
            onPress={handleStartScan}
            variant="primary"
            theme={currentTheme}
            disabled={isConnected}
          />
        ) : (
          <Button
            title="Stop Scanning"
            onPress={handleStopScan}
            variant="secondary"
            theme={currentTheme}
          />
        )}
      </View>

      {error && renderError()}

      <View style={styles.deviceList}>
        {isScanning && availableDevices.length === 0 && !error && (
          <LoadingSpinner
            text="Scanning for devices..."
            theme={currentTheme}
            style={styles.loadingSpinner}
          />
        )}

        <FlatList
          data={availableDevices}
          renderItem={renderDeviceItem}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={!isScanning ? renderEmptyState : null}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={currentTheme.colors.primary}
            />
          }
          contentContainerStyle={styles.listContent}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  settingsButton: {
    padding: 8,
  },
  settingsButtonText: {
    fontSize: 20,
  },
  connectionInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  connectedTo: {
    fontSize: 14,
    flex: 1,
  },
  controls: {
    padding: 16,
    alignItems: 'center',
  },
  errorContainer: {
    padding: 16,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 12,
  },
  retryButton: {
    minWidth: 120,
  },
  deviceList: {
    flex: 1,
  },
  listContent: {
    padding: 16,
  },
  deviceCard: {
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deviceInfo: {
    flex: 1,
  },
  deviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  connectedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  connectedText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  deviceId: {
    fontSize: 12,
    marginBottom: 2,
  },
  deviceRssi: {
    fontSize: 12,
    marginBottom: 2,
  },
  deviceLastSeen: {
    fontSize: 12,
  },
  connectButton: {
    marginLeft: 12,
    minWidth: 80,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingSpinner: {
    paddingVertical: 48,
  },
});

export default DiscoveryScreen;
