# Bluetooth Chat App

A React Native application for peer-to-peer Bluetooth chat with Delay Tolerant Networking (DTN) and mesh capabilities. This app enables users to discover nearby devices, connect via Bluetooth Low Energy (BLE), and exchange messages even when devices are offline through DTN and mesh relaying.

## Features

### Core Features
- **Device Discovery**: Scan and list nearby Bluetooth devices
- **Real-time Chat**: Send and receive text messages in real-time
- **Delay Tolerant Networking (DTN)**: Messages are cached locally and delivered when recipients come online
- **Mesh Networking**: Messages can be relayed through intermediate devices when direct connection isn't possible
- **Connection Management**: Handle connection loss and reconnection gracefully

### Platform Support
- **iOS**: Uses Bluetooth Low Energy (BLE) with proper permission handling
- **Android**: Supports BLE with Android 12+ permission model
- **Cross-platform**: Consistent experience across both platforms

### UI/UX Features
- **Modern Design**: Clean, card-based interface with smooth animations
- **Dark/Light Theme**: Toggle between themes with system preference support
- **Real-time Status**: Connection status, message delivery status, and typing indicators
- **Responsive Layout**: Optimized for different screen sizes

## Technical Architecture

### State Management
- **Redux Toolkit**: Centralized state management with TypeScript support
- **Modular Slices**: Separate slices for connection, chat, DTN, and mesh states

### Services
- **Bluetooth Service**: Handles BLE device discovery, connection, and message transmission
- **DTN Service**: Manages message queuing, offline storage, and delivery
- **Mesh Service**: Implements message relaying and routing algorithms
- **Navigation Service**: Centralized navigation management

### Data Storage
- **SQLite**: Persistent storage for messages and relay history
- **AsyncStorage**: Quick access to frequently used data
- **Message Queue**: Reliable message delivery with retry logic

## Installation

### Prerequisites
- Node.js (v16 or higher)
- React Native CLI
- Xcode (for iOS development)
- Android Studio (for Android development)

### Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd BluetoothChatApp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **iOS Setup**
   ```bash
   cd ios
   pod install
   cd ..
   ```

4. **Android Setup**
   - Ensure Android SDK is installed
   - No additional setup required

### Running the App

#### iOS
```bash
npx react-native run-ios
```

#### Android
```bash
npx react-native run-android
```

## Configuration

### Permissions

#### iOS (Info.plist)
The app requires the following permissions:
- `NSBluetoothAlwaysUsageDescription`: For Bluetooth connectivity
- `NSBluetoothPeripheralUsageDescription`: For device discovery
- `NSLocationWhenInUseUsageDescription`: For Bluetooth scanning

#### Android (AndroidManifest.xml)
The app requires the following permissions:
- `BLUETOOTH` and `BLUETOOTH_ADMIN`: For Bluetooth functionality
- `ACCESS_FINE_LOCATION`: For device discovery
- `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`, `BLUETOOTH_ADVERTISE`: For Android 12+

### BLE Configuration
The app uses a custom BLE service with the following UUIDs:
- Service UUID: `12345678-1234-1234-1234-123456789ABC`
- Characteristic UUID: `87654321-4321-4321-4321-CBA987654321`

## Usage

### Device Discovery
1. Open the app and tap "Start Scanning"
2. Wait for nearby devices to appear in the list
3. Tap "Connect" next to the desired device

### Chatting
1. Once connected, you'll automatically navigate to the chat screen
2. Type messages in the input field and tap "Send"
3. Messages will be delivered in real-time when possible

### DTN Features
- Messages sent to offline devices are automatically queued
- When the recipient comes online, queued messages are delivered
- Message status is shown (Sending, Sent, Delivered, Failed)

### Mesh Features
- When direct connection isn't possible, messages are relayed through nearby devices
- Relay path is tracked and displayed
- TTL (Time To Live) prevents infinite message loops

## Development

### Project Structure
```
src/
├── components/          # Reusable UI components
│   └── common/         # Common components (Button, Card, Input, etc.)
├── screens/            # Screen components
│   ├── DiscoveryScreen.tsx
│   ├── ChatScreen.tsx
│   └── SettingsScreen.tsx
├── services/           # Business logic services
│   ├── bluetooth.ts    # Bluetooth management
│   ├── dtn.ts         # Delay Tolerant Networking
│   ├── mesh.ts        # Mesh networking
│   └── navigation.ts   # Navigation service
├── store/             # Redux store and slices
│   ├── slices/        # Redux slices
│   └── hooks.ts       # Typed Redux hooks
├── types/             # TypeScript type definitions
└── utils/             # Utility functions and themes
```

### Key Dependencies
- `react-native-ble-plx`: Bluetooth Low Energy functionality
- `@reduxjs/toolkit`: State management
- `react-native-paper`: UI components
- `@react-navigation/native`: Navigation
- `react-native-sqlite-storage`: Local database
- `@react-native-async-storage/async-storage`: Async storage
- `react-native-reanimated`: Animations

### Adding New Features
1. **New UI Components**: Add to `src/components/`
2. **New Screens**: Add to `src/screens/`
3. **New Services**: Add to `src/services/`
4. **State Changes**: Update Redux slices in `src/store/slices/`
5. **Types**: Add new types to `src/types/index.ts`

## Troubleshooting

### Common Issues

#### Bluetooth Not Working
- Ensure Bluetooth is enabled on the device
- Check that location permissions are granted
- Verify the app has Bluetooth permissions

#### Devices Not Discovered
- Make sure both devices have Bluetooth enabled
- Check that the devices are in range
- Ensure the app is actively scanning

#### Messages Not Delivered
- Check connection status
- Verify DTN queue is processing
- Check mesh relay nodes are available

### Debug Mode
Enable debug logging by setting `__DEV__` to `true` in the app configuration.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Future Enhancements

- [ ] File sharing capabilities
- [ ] Group chat support
- [ ] Message encryption
- [ ] Advanced mesh routing algorithms
- [ ] Voice message support
- [ ] Message search functionality
- [ ] Custom themes
- [ ] Offline message sync
- [ ] Message backup/restore
- [ ] Multi-language support