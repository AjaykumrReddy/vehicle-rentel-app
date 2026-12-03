import React, { useState, useEffect, useRef } from 'react';
import { View, FlatList, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../../contexts/ThemeContext';
import { chatAPI } from '../../api/chatAPI';
import websocketService from '../../services/websocketService';
import { getAuthToken } from '../../utils/storage';
import { formatTime } from '../../utils/format';
import AppText from '../../components/ui/AppText';
import BackButton from '../../components/ui/BackButton';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import { fonts } from '../../theme/tokens';

const STATUS = {
  connected: { label: 'Connected', tone: 'success' },
  connecting: { label: 'Connecting…', tone: 'textSecondary' },
  disconnected: { label: 'Offline – messages may be delayed', tone: 'error' },
  error: { label: 'Offline – messages may be delayed', tone: 'error' },
};

export default function ChatScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { booking } = route.params;
  const bookingId = booking.booking_id || booking.id;
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [otherUserStatus, setOtherUserStatus] = useState('offline');
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [notice, setNotice] = useState('');
  const flatListRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    loadMessages();
    initializeWebSocket();
    return () => {
      clearTimeout(typingTimeoutRef.current);
      websocketService.off('new_message', handleNewMessage);
      websocketService.off('typing_status', handleTypingStatus);
      websocketService.off('user_status', handleUserStatus);
      websocketService.off('connected', handleWebSocketConnected);
    };
  }, []);

  const initializeWebSocket = async () => {
    const token = await getAuthToken();
    if (!token) {
      setConnectionStatus('error');
      setNotice('Log in again to use chat.');
      return;
    }
    websocketService.connect(token);
    websocketService.on('new_message', handleNewMessage);
    websocketService.on('typing_status', handleTypingStatus);
    websocketService.on('user_status', handleUserStatus);
    websocketService.on('connected', handleWebSocketConnected);
    websocketService.on('disconnected', () => setConnectionStatus('disconnected'));
    websocketService.on('error', () => setConnectionStatus('error'));
  };

  const loadMessages = async () => {
    try {
      const response = await chatAPI.getConversation(bookingId);
      if (response.success) {
        setMessages(response.data.messages || []);
        if (response.data.conversation_id) await chatAPI.markAsRead(response.data.conversation_id);
      }
    } catch (error) {
      setNotice('Could not load earlier messages.');
    } finally {
      setLoading(false);
    }
  };

  const handleWebSocketConnected = (data) => {
    setConnectionStatus('connected');
    if (data && data.user_id) {
      const otherUserId = booking.owner_id === data.user_id ? booking.renter_id : booking.owner_id;
      if (otherUserId) websocketService.getUserStatus(otherUserId);
    }
  };

  const handleNewMessage = (data) => {
    if (data.booking_id === bookingId) {
      setMessages((prev) => {
        if (prev.find((msg) => msg.id === data.id)) return prev;
        return [...prev, { id: data.id, sender_id: data.sender_id, message_text: data.message_text, created_at: data.created_at }];
      });
      setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
    }
  };

  const handleTypingStatus = (data) => {
    if (data.booking_id === bookingId) setOtherUserTyping(data.is_typing);
  };

  const handleUserStatus = (data) => setOtherUserStatus(data.status);

  const sendMessage = async () => {
    const messageText = inputText.trim();
    if (!messageText) return;
    setInputText('');
    setNotice('');
    try {
      const response = await chatAPI.sendMessage(bookingId, messageText);
      if (response.success) {
        setMessages((prev) => [
          ...prev,
          { id: response.data?.message_id || Date.now(), sender_id: websocketService.userId, message_text: messageText, created_at: new Date().toISOString() },
        ]);
        setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
      }
    } catch (error) {
      setNotice('Message not sent. Check your connection and try again.');
      setInputText(messageText);
    }
  };

  const handleInputChange = (text) => {
    setInputText(text);
    if (!websocketService.userId || !booking) return;
    const otherUserId = booking.owner_id === websocketService.userId ? booking.renter_id : booking.owner_id;
    if (text.length > 0 && !isTyping && otherUserId) {
      setIsTyping(true);
      websocketService.sendTyping(bookingId, otherUserId, true);
    }
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (otherUserId) {
        setIsTyping(false);
        websocketService.sendTyping(bookingId, otherUserId, false);
      }
    }, 1000);
  };

  const renderMessage = ({ item, index }) => {
    const mine = item.sender_id === websocketService.userId;
    const showTime = index === 0 || new Date(item.created_at).getTime() - new Date(messages[index - 1]?.created_at).getTime() > 300000;
    return (
      <View style={styles.messageContainer}>
        {showTime && <AppText variant="caption" color="textSecondary" style={styles.timeStamp}>{formatTime(item.created_at)}</AppText>}
        <View
          style={[
            styles.bubble,
            mine
              ? { backgroundColor: colors.primary, alignSelf: 'flex-end', borderBottomRightRadius: 6 }
              : { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, alignSelf: 'flex-start', borderBottomLeftRadius: 6 },
          ]}
        >
          <AppText color={mine ? 'onPrimary' : 'text'}>{item.message_text}</AppText>
        </View>
      </View>
    );
  };

  const status = STATUS[connectionStatus] || STATUS.connecting;
  const subtitle = connectionStatus === 'connected' ? (otherUserTyping ? 'Typing…' : otherUserStatus === 'online' ? 'Online' : 'Offline') : status.label;
  const canSend = inputText.trim().length > 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <BackButton onPress={() => navigation.goBack()} />
        <View style={styles.headerInfo}>
          <AppText variant="heading" numberOfLines={1}>{booking.vehicle?.brand} {booking.vehicle?.model}</AppText>
          <AppText variant="caption" color={connectionStatus === 'connected' && otherUserStatus === 'online' ? 'success' : status.tone}>{subtitle}</AppText>
        </View>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {loading ? (
          <View style={styles.messagesContent}>
            <Skeleton height={44} width="60%" radius={16} style={{ marginBottom: 12 }} />
            <Skeleton height={44} width="45%" radius={16} style={{ marginBottom: 12, alignSelf: 'flex-end' }} />
            <Skeleton height={44} width="55%" radius={16} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item, index) => String(item.id ?? index)}
            style={styles.flex}
            contentContainerStyle={[styles.messagesContent, messages.length === 0 && styles.flex]}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
            ListEmptyComponent={<EmptyState icon="chatbubbles-outline" title="No messages yet" message="Say hello and confirm pick-up details." />}
          />
        )}

        {notice ? (
          <View style={[styles.notice, { backgroundColor: colors.errorSoft }]}>
            <AppText variant="caption" color="error">{notice}</AppText>
          </View>
        ) : null}

        <View style={[styles.inputRow, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
          <TextInput
            style={[styles.input, { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border }]}
            value={inputText}
            onChangeText={handleInputChange}
            placeholder="Message"
            placeholderTextColor={colors.textSecondary}
            multiline
            maxLength={1000}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            onPress={sendMessage}
            disabled={!canSend}
            style={[styles.send, { backgroundColor: canSend ? colors.primary : colors.border }]}
          >
            <Ionicons name="send" size={18} color={colors.onPrimary} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  headerInfo: { flex: 1, marginLeft: 12 },
  messagesContent: { padding: 16 },
  messageContainer: { marginBottom: 10 },
  timeStamp: { textAlign: 'center', marginBottom: 8 },
  bubble: { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  notice: { marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, borderWidth: 1, borderRadius: 22, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, marginRight: 10, maxHeight: 110, fontFamily: fonts.regular, fontSize: 15 },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});
