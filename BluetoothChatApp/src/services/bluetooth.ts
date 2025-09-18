import { BleManager, Device as BleDevice, State, Characteristic } from 'react-native-ble-plx';
import { Platform, PermissionsAndroid, Alert } from 'react-native';
import { Device, BluetoothServiceConfig } from '../types';

class BluetoothService {
  private manager: BleManager;
  private connectedDevice: BleDevice | null = null;
  private isScanning = false;
  private scanTimeout: any = null;
  private onDeviceFound?: (device: Device) => void;
  private onDeviceConnected?: (device: Device) => void;
  private onDeviceDisconnected?: () => void;
  private onMessageReceived?: (message: string) => void;
  private onError?: (error: string) => void;

  // BLE Configuration
  private readonly config: BluetoothServiceConfig = {
    serviceUUID: '12345678-1234-1234-1234-123456789ABC',
    characteristicUUID: '87654321-4321-4321-4321-CBA987654321',
    scanDuration: 10000, // 10 seconds
    connectionTimeout: 5000, // 5 seconds
  };

  constructor() {
    this.manager = new BleManager();
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.manager.onStateChange((state: State) => {
      console.log('Bluetooth state changed:', state);
      if (state === State.PoweredOff) {
        this.onError?.('Bluetooth is turned off. Please turn on Bluetooth.');
      } else if (state === State.Unauthorized) {
        this.onError?.('Bluetooth permission denied. Please grant permission.');
      }
    }, true);
  }

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'android') {
      const androidVersion = Platform.Version;
      
      if (androidVersion >= 31) {
        // Android 12+ permissions
        const permissions = [
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        ];

        const granted = await PermissionsAndroid.requestMultiple(permissions);
        return Object.values(granted).every(permission => permission === PermissionsAndroid.RESULTS.GRANTED);
      } else {
        // Legacy Android permissions
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'This app needs location permission to scan for Bluetooth devices.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }
    }
    
    // iOS permissions are handled in Info.plist
    return true;
  }

  async initialize(): Promise<boolean> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        this.onError?.('Bluetooth permissions not granted');
        return false;
      }

      const state = await this.manager.state();
      if (state !== State.PoweredOn) {
        this.onError?.('Bluetooth is not available');
        return false;
      }

      return true;
    } catch (error) {
      console.error('Bluetooth initialization error:', error);
      this.onError?.('Failed to initialize Bluetooth');
      return false;
    }
  }

  async startScanning(): Promise<void> {
    if (this.isScanning) {
      return;
    }

    try {
      this.isScanning = true;
      this.onDeviceFound = undefined; // Reset callback

      console.log('Starting BLE scan...');
      console.log('Looking for service UUID:', this.config.serviceUUID);

      // Start advertising to make this device discoverable
      await this.startAdvertising();

      // Scan for devices - try both with and without service filter
      await this.manager.startDeviceScan(
        null, // Scan for all devices, not just specific service
        { allowDuplicates: false },
        (error, device) => {
          if (error) {
            console.error('Scan error:', error);
            this.onError?.(error.message);
            this.stopScanning();
            return;
          }

          if (device) {
            console.log('Found device:', {
              id: device.id,
              name: device.name,
              rssi: device.rssi,
              isConnectable: device.isConnectable,
              serviceUUIDs: device.serviceUUIDs,
              localName: device.localName
            });
            this.handleDeviceFound(device);
          }
        }
      );

      // Set scan timeout
      this.scanTimeout = setTimeout(() => {
        console.log('Scan timeout reached, stopping scan');
        this.stopScanning();
      }, this.config.scanDuration);

    } catch (error) {
      console.error('Start scanning error:', error);
      this.onError?.('Failed to start scanning');
      this.isScanning = false;
    }
  }

  async stopScanning(): Promise<void> {
    if (!this.isScanning) {
      return;
    }

    try {
      this.manager.stopDeviceScan();
      this.isScanning = false;

      if (this.scanTimeout) {
        clearTimeout(this.scanTimeout);
        this.scanTimeout = null;
      }

      // Stop advertising
      await this.stopAdvertising();

      console.log('Stopped scanning');
    } catch (error) {
      console.error('Stop scanning error:', error);
    }
  }

  async startAdvertising(): Promise<void> {
    try {
      console.log('Starting BLE advertising...');
      // Note: react-native-ble-plx doesn't support advertising directly
      // This is a limitation - we'll need to use a different approach
      console.log('Advertising not supported by react-native-ble-plx');
    } catch (error) {
      console.error('Start advertising error:', error);
    }
  }

  async stopAdvertising(): Promise<void> {
    try {
      console.log('Stopping BLE advertising...');
      // Note: react-native-ble-plx doesn't support advertising directly
      console.log('Advertising not supported by react-native-ble-plx');
    } catch (error) {
      console.error('Stop advertising error:', error);
    }
  }

  private handleDeviceFound(bleDevice: BleDevice): void {
    // Filter out devices that are too weak or not connectable
    if (bleDevice.rssi && bleDevice.rssi < -80) {
      console.log('Skipping weak signal device:', bleDevice.id, 'RSSI:', bleDevice.rssi);
      return;
    }

    const device: Device = {
      id: bleDevice.id,
      name: bleDevice.name || bleDevice.localName || `Device ${bleDevice.id.slice(-4)}`,
      rssi: bleDevice.rssi || undefined,
      isConnectable: bleDevice.isConnectable || undefined,
      localName: bleDevice.localName || undefined,
      serviceUUIDs: bleDevice.serviceUUIDs || undefined,
      txPowerLevel: bleDevice.txPowerLevel || undefined,
      manufacturerData: bleDevice.manufacturerData || undefined,
      serviceData: bleDevice.serviceData || undefined,
      isConnected: false,
      lastSeen: new Date().toISOString(),
    };

    console.log('Device found:', {
      id: device.id,
      name: device.name,
      rssi: device.rssi,
      isConnectable: device.isConnectable,
      serviceUUIDs: device.serviceUUIDs
    });
    
    this.onDeviceFound?.(device);
  }

  async connectToDevice(deviceId: string): Promise<boolean> {
    try {
      await this.stopScanning();

      const device = await this.manager.connectToDevice(deviceId);
      this.connectedDevice = device;

      // Discover services and characteristics
      const services = await device.discoverAllServicesAndCharacteristics();
      const service = await services.services();
      const characteristics = await service[0]?.characteristics();

      if (!characteristics || characteristics.length === 0) {
        throw new Error('No characteristics found');
      }

      // Set up characteristic monitoring
      const characteristic = characteristics[0];
      await this.setupCharacteristicMonitoring(characteristic);

      // Convert to our Device type
      const connectedDevice: Device = {
        id: device.id,
        name: device.name || device.localName || 'Connected Device',
        rssi: device.rssi || undefined,
        isConnectable: device.isConnectable || undefined,
        localName: device.localName || undefined,
        serviceUUIDs: device.serviceUUIDs || undefined,
        txPowerLevel: device.txPowerLevel || undefined,
        manufacturerData: device.manufacturerData || undefined,
        serviceData: device.serviceData || undefined,
        isConnected: true,
        lastSeen: new Date().toISOString(),
      };

      this.onDeviceConnected?.(connectedDevice);
      return true;

    } catch (error) {
      console.error('Connection error:', error);
      this.onError?.(`Failed to connect: ${error}`);
      return false;
    }
  }

  private async setupCharacteristicMonitoring(characteristic: Characteristic): Promise<void> {
    try {
      await characteristic.monitor((error, characteristic) => {
        if (error) {
          console.error('Characteristic monitoring error:', error);
          return;
        }

        if (characteristic?.value) {
          // Convert base64 to string
          const message = Buffer.from(characteristic.value, 'base64').toString('utf-8');
          this.onMessageReceived?.(message);
        }
      });
    } catch (error) {
      console.error('Setup monitoring error:', error);
    }
  }

  async disconnect(): Promise<void> {
    try {
      if (this.connectedDevice) {
        await this.connectedDevice.cancelConnection();
        this.connectedDevice = null;
        this.onDeviceDisconnected?.();
      }
    } catch (error) {
      console.error('Disconnection error:', error);
    }
  }

  async sendMessage(message: string): Promise<boolean> {
    if (!this.connectedDevice) {
      this.onError?.('No device connected');
      return false;
    }

    try {
      const services = await this.connectedDevice.services();
      const service = services.find(s => s.uuid === this.config.serviceUUID);
      
      if (!service) {
        throw new Error('Service not found');
      }

      const characteristics = await service.characteristics();
      const characteristic = characteristics.find(c => c.uuid === this.config.characteristicUUID);
      
      if (!characteristic) {
        throw new Error('Characteristic not found');
      }

      const messageBuffer = Buffer.from(message, 'utf-8').toString('base64');
      await characteristic.writeWithResponse(messageBuffer);
      
      return true;
    } catch (error) {
      console.error('Send message error:', error);
      this.onError?.(`Failed to send message: ${error}`);
      return false;
    }
  }

  // Event handlers
  setOnDeviceFound(callback: (device: Device) => void): void {
    this.onDeviceFound = callback;
  }

  setOnDeviceConnected(callback: (device: Device) => void): void {
    this.onDeviceConnected = callback;
  }

  setOnDeviceDisconnected(callback: () => void): void {
    this.onDeviceDisconnected = callback;
  }

  setOnMessageReceived(callback: (message: string) => void): void {
    this.onMessageReceived = callback;
  }

  setOnError(callback: (error: string) => void): void {
    this.onError = callback;
  }

  // Getters
  get isConnected(): boolean {
    return this.connectedDevice !== null;
  }

  get connectedDeviceId(): string | null {
    return this.connectedDevice?.id || null;
  }

  get scanning(): boolean {
    return this.isScanning;
  }

  // Cleanup
  destroy(): void {
    this.stopScanning();
    this.disconnect();
    this.manager.destroy();
  }
}

export default new BluetoothService();
