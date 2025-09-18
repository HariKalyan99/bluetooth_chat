import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { toggleTheme } from '../store/slices/appSlice';
import { clearMessages } from '../store/slices/chatSlice';
import { clearQueue, clearOfflineMessages } from '../store/slices/dtnSlice';
import { clearRelayNodes, clearRelayHistory } from '../store/slices/meshSlice';
import { getTheme } from '../utils/theme';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const SettingsScreen: React.FC = () => {
  const dispatch = useAppDispatch();
  const { theme } = useAppSelector(state => state.app);
  const { messages } = useAppSelector(state => state.chat);
  const { messageQueue, offlineMessages } = useAppSelector(state => state.dtn);
  const { relayNodes } = useAppSelector(state => state.mesh);
  
  const currentTheme = getTheme(theme === 'dark');

  const handleThemeToggle = () => {
    dispatch(toggleTheme());
  };

  const handleClearChat = () => {
    dispatch(clearMessages());
  };

  const handleClearQueue = () => {
    dispatch(clearQueue());
  };

  const handleClearOfflineMessages = () => {
    dispatch(clearOfflineMessages());
  };

  const handleClearRelayNodes = () => {
    dispatch(clearRelayNodes());
  };

  const handleClearRelayHistory = () => {
    dispatch(clearRelayHistory());
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
      <StatusBar
        barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={currentTheme.colors.background}
      />
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.title, { color: currentTheme.colors.text }]}>
          Settings
        </Text>

        <Card theme={currentTheme} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>
            Appearance
          </Text>
          
          <View style={styles.settingRow}>
            <Text style={[styles.settingLabel, { color: currentTheme.colors.text }]}>
              Dark Theme
            </Text>
            <Switch
              value={theme === 'dark'}
              onValueChange={handleThemeToggle}
              trackColor={{ false: currentTheme.colors.border, true: currentTheme.colors.primary }}
              thumbColor={theme === 'dark' ? '#FFFFFF' : currentTheme.colors.primary}
            />
          </View>
        </Card>

        <Card theme={currentTheme} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>
            Data Management
          </Text>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.text }]}>
                Chat Messages
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.textSecondary }]}>
                {messages.length} messages
              </Text>
            </View>
            <Button
              title="Clear"
              onPress={handleClearChat}
              variant="outline"
              size="small"
              theme={currentTheme}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.text }]}>
                Message Queue
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.textSecondary }]}>
                {messageQueue.length} queued messages
              </Text>
            </View>
            <Button
              title="Clear"
              onPress={handleClearQueue}
              variant="outline"
              size="small"
              theme={currentTheme}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.text }]}>
                Offline Messages
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.textSecondary }]}>
                {offlineMessages.length} offline messages
              </Text>
            </View>
            <Button
              title="Clear"
              onPress={handleClearOfflineMessages}
              variant="outline"
              size="small"
              theme={currentTheme}
            />
          </View>
        </Card>

        <Card theme={currentTheme} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>
            Mesh Network
          </Text>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.text }]}>
                Relay Nodes
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.textSecondary }]}>
                {relayNodes.length} known nodes
              </Text>
            </View>
            <Button
              title="Clear"
              onPress={handleClearRelayNodes}
              variant="outline"
              size="small"
              theme={currentTheme}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.text }]}>
                Relay History
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.textSecondary }]}>
                Clear message relay history
              </Text>
            </View>
            <Button
              title="Clear"
              onPress={handleClearRelayHistory}
              variant="outline"
              size="small"
              theme={currentTheme}
            />
          </View>
        </Card>

        <Card theme={currentTheme} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: currentTheme.colors.text }]}>
            About
          </Text>
          
          <Text style={[styles.aboutText, { color: currentTheme.colors.textSecondary }]}>
            Bluetooth Chat App v1.0.0
          </Text>
          <Text style={[styles.aboutText, { color: currentTheme.colors.textSecondary }]}>
            A peer-to-peer chat application with Delay Tolerant Networking (DTN) and mesh capabilities.
          </Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 14,
  },
  aboutText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
});

export default SettingsScreen;
