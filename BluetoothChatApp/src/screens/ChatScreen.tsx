import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  messageSent,
  messageReceived,
  updateMessageStatus,
  markMessagesAsRead,
} from '../store/slices/chatSlice';
import { queueMessage } from '../store/slices/dtnSlice';
import { getTheme } from '../utils/theme';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import LoadingSpinner from '../components/common/LoadingSpinner';
import bluetoothService from '../services/bluetooth';
import dtnService from '../services/dtn';
import meshService from '../services/mesh';
import { Message, MessageStatus, MessageType } from '../types';

const ChatScreen: React.FC = () => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const { messages, currentChatId, isTyping } = useAppSelector((state: any) => state.chat);
  const { isConnected, connectedDevice } = useAppSelector((state: any) => state.connection);
  const { theme } = useAppSelector((state: any) => state.app);
  
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  
  const currentTheme = getTheme(theme === 'dark');

  useEffect(() => {
    setupBluetoothCallbacks();
    setupDTNCallbacks();
    setupMeshCallbacks();

    // Mark messages as read when entering chat
    if (currentChatId) {
      dispatch(markMessagesAsRead(currentChatId));
    }

    return () => {
      // Cleanup callbacks
    };
  }, [currentChatId]);

  const setupBluetoothCallbacks = () => {
    bluetoothService.setOnMessageReceived((messageString: string) => {
      try {
        const messageData = JSON.parse(messageString);
        
        if (messageData.type === 'relay') {
          meshService.handleIncomingRelayMessage(messageData);
        } else if (messageData.type === 'direct') {
          handleReceivedMessage(messageData.message);
        } else {
          // Handle plain text messages
          handleReceivedMessage({
            id: `msg_${Date.now()}`,
            content: messageString,
            senderId: connectedDevice?.id || 'unknown',
            receiverId: 'me',
            timestamp: new Date().toISOString(),
            status: MessageStatus.DELIVERED,
            messageType: MessageType.TEXT,
          });
        }
      } catch (error) {
        // Handle plain text messages
        handleReceivedMessage({
          id: `msg_${Date.now()}`,
          content: messageString,
          senderId: connectedDevice?.id || 'unknown',
          receiverId: 'me',
          timestamp: new Date().toISOString(),
          status: MessageStatus.DELIVERED,
          messageType: MessageType.TEXT,
        });
      }
    });

    bluetoothService.setOnDeviceDisconnected(() => {
      // Handle disconnection
    });
  };

  const setupDTNCallbacks = () => {
    dtnService.setOnMessageDelivered((messageId: string) => {
      dispatch(updateMessageStatus({ messageId, status: MessageStatus.DELIVERED }));
    });

    dtnService.setOnMessageFailed((messageId: string, error: string) => {
      dispatch(updateMessageStatus({ messageId, status: MessageStatus.FAILED }));
    });
  };

  const setupMeshCallbacks = () => {
    meshService.setOnMessageRelayed((messageId: string, relayPath: string[]) => {
      dispatch(updateMessageStatus({ messageId, status: MessageStatus.RELAYED }));
    });
  };

  const handleReceivedMessage = (message: Message) => {
    dispatch(messageReceived(message));
  };

  const handleSendMessage = async () => {
    if (!messageText.trim() || isSending) return;

    const message: Message = {
      id: `msg_${Date.now()}`,
      content: messageText.trim(),
      senderId: 'me',
      receiverId: currentChatId || 'unknown',
      timestamp: new Date().toISOString(),
      status: MessageStatus.SENDING,
      messageType: MessageType.TEXT,
    };

    // Add message to chat immediately
    dispatch(messageSent(message));
    setMessageText('');
    setIsSending(true);

    try {
      if (isConnected && connectedDevice) {
        // Try direct connection first
        const messageString = JSON.stringify({
          type: 'direct',
          message: message,
        });
        
        const success = await bluetoothService.sendMessage(messageString);
        
        if (success) {
          dispatch(updateMessageStatus({ messageId: message.id, status: MessageStatus.SENT }));
        } else {
          // Try mesh relay
          const relaySuccess = await meshService.relayMessage(message, currentChatId || '');
          
          if (relaySuccess) {
            dispatch(updateMessageStatus({ messageId: message.id, status: MessageStatus.RELAYED }));
          } else {
            // Queue for DTN
            dispatch(queueMessage(message));
            dispatch(updateMessageStatus({ messageId: message.id, status: MessageStatus.SENDING }));
          }
        }
      } else {
        // No connection, queue for DTN
        dispatch(queueMessage(message));
        dispatch(updateMessageStatus({ messageId: message.id, status: MessageStatus.SENDING }));
      }
    } catch (error) {
      console.error('Send message error:', error);
      dispatch(updateMessageStatus({ messageId: message.id, status: MessageStatus.FAILED }));
    } finally {
      setIsSending(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isMe = item.senderId === 'me';
    const isSystem = item.messageType === MessageType.SYSTEM;

    if (isSystem) {
      return (
        <View style={styles.systemMessageContainer}>
          <Text style={[styles.systemMessage, { color: currentTheme.colors.textSecondary }]}>
            {item.content}
          </Text>
        </View>
      );
    }

    return (
      <View style={[
        styles.messageContainer,
        isMe ? styles.myMessageContainer : styles.otherMessageContainer
      ]}>
        <Card
          theme={currentTheme}
          style={[
            styles.messageBubble,
            isMe ? styles.myMessageBubble : styles.otherMessageBubble,
            {
              backgroundColor: isMe ? currentTheme.colors.primary : currentTheme.colors.surface,
            }
          ] as any}
          padding="medium"
        >
          <Text style={[
            styles.messageText,
            { color: isMe ? '#FFFFFF' : currentTheme.colors.text }
          ]}>
            {item.content}
          </Text>
          
          <View style={styles.messageFooter}>
            <Text style={[
              styles.messageTime,
              { color: isMe ? 'rgba(255,255,255,0.7)' : currentTheme.colors.textSecondary }
            ]}>
              {new Date(item.timestamp).toLocaleTimeString()}
            </Text>
            
            {isMe && (
              <Text style={[
                styles.messageStatus,
                { color: isMe ? 'rgba(255,255,255,0.7)' : currentTheme.colors.textSecondary }
              ]}>
                {getStatusText(item.status)}
              </Text>
            )}
          </View>
        </Card>
      </View>
    );
  };

  const getStatusText = (status: MessageStatus): string => {
    switch (status) {
      case MessageStatus.SENDING:
        return 'Sending...';
      case MessageStatus.SENT:
        return 'Sent';
      case MessageStatus.DELIVERED:
        return 'Delivered';
      case MessageStatus.RELAYED:
        return 'Relayed';
      case MessageStatus.FAILED:
        return 'Failed';
      default:
        return '';
    }
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={[styles.emptyTitle, { color: currentTheme.colors.text }]}>
        Start a conversation
      </Text>
      <Text style={[styles.emptySubtitle, { color: currentTheme.colors.textSecondary }]}>
        Send a message to begin chatting
      </Text>
    </View>
  );

  const renderTypingIndicator = () => {
    if (!isTyping) return null;

    return (
      <View style={styles.typingContainer}>
        <Text style={[styles.typingText, { color: currentTheme.colors.textSecondary }]}>
          {connectedDevice?.name || 'Someone'} is typing...
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.colors.background }]}>
      <StatusBar
        barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={currentTheme.colors.background}
      />
      
      <View style={[styles.header, { backgroundColor: currentTheme.colors.surface }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={[styles.backButtonText, { color: currentTheme.colors.primary }]}>
            ← Back
          </Text>
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          <Text style={[styles.chatTitle, { color: currentTheme.colors.text }]}>
            {connectedDevice?.name || 'Chat'}
          </Text>
          <Text style={[styles.connectionStatus, { color: currentTheme.colors.textSecondary }]}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </Text>
        </View>
        
        <TouchableOpacity
          onPress={() => navigation.navigate('Settings' as never)}
          style={styles.settingsButton}
        >
          <Text style={[styles.settingsButtonText, { color: currentTheme.colors.primary }]}>
            ⚙️
          </Text>
        </TouchableOpacity>
      </View>
      
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.chatContainer}>
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={renderEmptyState}
            contentContainerStyle={styles.messagesList}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
          />
          
          {renderTypingIndicator()}
        </View>

        <View style={[styles.inputContainer, { backgroundColor: currentTheme.colors.surface }]}>
          <View style={styles.inputRow}>
            <Input
              value={messageText}
              onChangeText={setMessageText}
              placeholder="Type a message..."
              multiline
              numberOfLines={3}
              theme={currentTheme}
              style={styles.messageInput}
              inputStyle={styles.messageInputText}
            />
            
            <Button
              title="Send"
              onPress={handleSendMessage}
              variant="primary"
              size="small"
              disabled={!messageText.trim() || isSending}
              loading={isSending}
              theme={currentTheme}
              style={styles.sendButton}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  chatTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  connectionStatus: {
    fontSize: 12,
    marginTop: 2,
  },
  settingsButton: {
    padding: 8,
  },
  settingsButtonText: {
    fontSize: 20,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    padding: 16,
    flexGrow: 1,
  },
  messageContainer: {
    marginBottom: 12,
  },
  myMessageContainer: {
    alignItems: 'flex-end',
  },
  otherMessageContainer: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
  },
  myMessageBubble: {
    borderBottomRightRadius: 4,
  },
  otherMessageBubble: {
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  messageTime: {
    fontSize: 12,
  },
  messageStatus: {
    fontSize: 12,
    marginLeft: 8,
  },
  systemMessageContainer: {
    alignItems: 'center',
    marginVertical: 8,
  },
  systemMessage: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  emptyState: {
    flex: 1,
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
  },
  typingContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  typingText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  inputContainer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  messageInput: {
    flex: 1,
    marginRight: 12,
    marginBottom: 0,
  },
  messageInputText: {
    minHeight: 40,
    maxHeight: 120,
  },
  sendButton: {
    minWidth: 80,
  },
});

export default ChatScreen;
